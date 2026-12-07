import crypto from "node:crypto";
import type { DraftStatus, PipelineStage, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  QuotaExceededError,
  recordUsageQuota,
  renderEmailFromTemplate,
  synthesizeBridge,
  type SharedTieInput,
} from "@/lib/ai/draft-generator";
import type { ExtractedCandidateFacts } from "@/lib/ai/extract-profile";
import { sendEmailSafe, type OutreachSendStage } from "@/lib/mail/mailer";

const IST_OFFSET_MS = 330 * 60 * 1000;

export function randomJitterSeconds(minSec = 90, maxSec = 240): number {
  return minSec + Math.floor(Math.random() * Math.max(1, maxSec - minSec + 1));
}

/**
 * Computes the next valid 09:30–17:30 IST business slot (Mon–Sat) with randomized jitter.
 */
export function computeNextIstWindowSlot(
  baseDate: Date = new Date(),
  minJitterSec = 90,
  maxJitterSec = 240
): Date {
  const jitterSec = randomJitterSeconds(minJitterSec, maxJitterSec);
  const shifted = new Date(baseDate.getTime() + IST_OFFSET_MS + jitterSec * 1000);
  const startMins = 9 * 60 + 30;
  const endMins = 17 * 60 + 30;

  const advanceIfWeekend = () => {
    while (shifted.getUTCDay() === 0) {
      shifted.setUTCDate(shifted.getUTCDate() + 1);
    }
  };

  advanceIfWeekend();
  const mins = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
  if (mins < startMins) {
    shifted.setUTCHours(9, 30, jitterSec, 0);
  } else if (mins >= endMins) {
    shifted.setUTCDate(shifted.getUTCDate() + 1);
    advanceIfWeekend();
    shifted.setUTCHours(9, 30, jitterSec, 0);
  }

  return new Date(shifted.getTime() - IST_OFFSET_MS);
}

export function computeNextWeekdayRetry(fromDate: Date = new Date()): Date {
  const next = new Date(fromDate.getTime() + 24 * 60 * 60 * 1000);
  const ist = new Date(next.getTime() + IST_OFFSET_MS);
  while (ist.getUTCDay() === 0 || ist.getUTCDay() === 6) {
    ist.setUTCDate(ist.getUTCDate() + 1);
  }
  ist.setUTCHours(9, 30, randomJitterSeconds(90, 240), 0);
  return new Date(ist.getTime() - IST_OFFSET_MS);
}

/**
 * Atomically claims the next `QUEUED_FOR_AI` draft using PostgreSQL `FOR UPDATE SKIP LOCKED`.
 */
export async function claimNextQueuedDraft(): Promise<string | null> {
  const rows = await prisma.$queryRaw<Array<{ id: string }>>`
    WITH next_draft AS (
      SELECT id
      FROM "EmailDraft"
      WHERE status = 'QUEUED_FOR_AI'
      ORDER BY "createdAt" ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    UPDATE "EmailDraft" AS d
    SET status = 'GENERATING', "updatedAt" = NOW()
    FROM next_draft
    WHERE d.id = next_draft.id
    RETURNING d.id;
  `;
  return rows[0]?.id ?? null;
}

/**
 * Atomically claims the next due `OUTBOX_SCHEDULED` draft using PostgreSQL `FOR UPDATE SKIP LOCKED`.
 */
export async function claimNextDueOutboxDraft(now: Date = new Date()): Promise<string | null> {
  const rows = await prisma.$queryRaw<Array<{ id: string }>>`
    WITH next_outbox AS (
      SELECT id
      FROM "EmailDraft"
      WHERE status = 'OUTBOX_SCHEDULED'
        AND ("scheduledSendAt" IS NULL OR "scheduledSendAt" <= ${now})
      ORDER BY "scheduledSendAt" ASC NULLS FIRST, "createdAt" ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    UPDATE "EmailDraft" AS d
    SET status = 'SCHEDULED', "updatedAt" = NOW()
    FROM next_outbox
    WHERE d.id = next_outbox.id
    RETURNING d.id;
  `;
  return rows[0]?.id ?? null;
}

function getFallbackTemplateForStep(followUpStep: number): {
  slug: string;
  subjectTpl: string;
  bodyTpl: string;
} {
  if (followUpStep === 1) {
    return {
      slug: "followup-day-7",
      subjectTpl: "Re: {{user.firstName}} x {{startup.name}} | {{match.topSignal}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\n[ai.connection]\n\nQuick nudge in case this got buried. Happy to share a brief walkthrough of {{user.topProjectName}}.\n\nBest,\n{{user.firstName}}",
    };
  }
  if (followUpStep === 2) {
    return {
      slug: "followup-day-14",
      subjectTpl: "Re: {{user.firstName}} x {{startup.name}} | {{match.topSignal}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\n[ai.connection]\n\nOpen to a 10-minute intro whenever convenient as {{startup.name}} scales.\n\nBest,\n{{user.firstName}}",
    };
  }
  if (followUpStep >= 3) {
    return {
      slug: "followup-day-21",
      subjectTpl: "Re: {{user.firstName}} x {{startup.name}} | {{match.topSignal}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\n[ai.connection]\n\nClosing the loop so I do not crowd your inbox. If {{startup.name}} opens founding engineering bandwidth later this quarter, I would love to stay in touch.\n\nBest,\n{{user.firstName}}",
    };
  }
  return {
    slug: "initial-cold-outreach",
    subjectTpl: "{{user.firstName}} x {{startup.name}} | {{match.topSignal}}",
    bodyTpl:
      "Hi {{founder.firstName}},\n\n[ai.connection]\n\nI am a {{user.degreeMajor}} builder at {{user.school}} shipping {{user.topProjectName}} ({{user.topProjectFact}}). Would love to grab a quick 15-minute chat if you are looking for founding engineering help.\n\nBest,\n{{user.firstName}}",
  };
}

export interface ProcessDraftResult {
  draftId: string;
  status: DraftStatus;
  generationMode: "OLLAMA" | "DETERMINISTIC_FALLBACK";
  modelUsed: string;
  wordCount: number;
  hallucinationPassed: boolean;
  durationMs: number;
}

/**
 * Generates grounded `[ai.connection]` and compiles subject/HTML/text for a queued `EmailDraft`.
 */
export async function processDraftById(
  draftId: string,
  options: { skipOllama?: boolean; enforceQuota?: boolean } = {}
): Promise<ProcessDraftResult> {
  const startedAt = Date.now();
  const draft = await prisma.emailDraft.findUnique({
    where: { id: draftId },
    include: {
      user: { include: { profile: true } },
      founder: true,
      match: { include: { startup: true } },
      template: true,
    },
  });

  if (!draft) {
    throw new Error(`EmailDraft not found: ${draftId}`);
  }

  const startup = draft.match.startup;

  const profile = draft.user.profile;
  const fallbackTpl = getFallbackTemplateForStep(draft.followUpStep);
  const template =
    draft.template ??
    (await prisma.emailTemplate.findUnique({ where: { slug: fallbackTpl.slug } })) ??
    fallbackTpl;

  const matchedSignals = Array.isArray(draft.match.matchedSignalsJson)
    ? (draft.match.matchedSignalsJson as unknown as SharedTieInput[])
    : [];
  const topSharedTies: Array<SharedTieInput | string> =
    matchedSignals.length > 0
      ? matchedSignals.slice(0, 4)
      : draft.match.primaryTie
        ? [draft.match.primaryTie]
        : [];

  const storedFacts =
    (profile?.extractedFactsJson as Partial<ExtractedCandidateFacts> | null) ?? {};
  const projectsFromProfile = Array.isArray(profile?.projectsJson)
    ? (profile!.projectsJson as Array<{ name?: string; title?: string; oneLineFact?: string; summary?: string }>)
    : [];

  const candidateFacts: Partial<ExtractedCandidateFacts> = {
    ...storedFacts,
    fullName: storedFacts.fullName || draft.user.fullName,
    school: storedFacts.school || profile?.collegeRaw || null,
    degreeMajor: storedFacts.degreeMajor || profile?.degreeMajor || null,
    hometown: storedFacts.hometown || profile?.homeCity || null,
    highSchool: storedFacts.highSchool || profile?.highSchool || null,
    nicheTech: storedFacts.nicheTech?.length ? storedFacts.nicheTech : profile?.skills ?? [],
    skills: profile?.skills ?? [],
    clubsAndLeadership:
      storedFacts.clubsAndLeadership?.length
        ? storedFacts.clubsAndLeadership
        : profile?.clubsAndLeadership ?? [],
    projects:
      storedFacts.projects?.length
        ? storedFacts.projects
        : projectsFromProfile.map((p) => ({
            name: p.name || p.title || "Engineering Project",
            oneLineFact: p.oneLineFact || p.summary || "",
          })),
  };

  try {
    const bridgeResult = await synthesizeBridge({
      topSharedTies,
      candidateFacts,
      founder: {
        fullName: draft.founder.fullName,
        firstName: draft.founder.firstName,
        roleTitle: draft.founder.roleTitle,
        bioSummary: draft.founder.bioSummary,
      },
      startup: {
        name: startup.name,
        tagline: startup.tagline,
        description: startup.description,
        sector: startup.sector,
        subSector: startup.subSector,
        city: startup.city,
        techStack: startup.techStack,
        acceleratorBatch: startup.acceleratorBatch,
      },
      followUpStep: draft.followUpStep,
      skipOllama: options.skipOllama,
    });

    const rendered = await renderEmailFromTemplate({
      template,
      user: draft.user,
      facts: candidateFacts,
      founder: draft.founder,
      startup,
      bridge: bridgeResult.aiConnection,
      match: draft.match,
      enforceQuota: options.enforceQuota ?? true,
      followUpStep: draft.followUpStep,
    });

    const nextStatus: DraftStatus = bridgeResult.audit.passed
      ? "READY_FOR_REVIEW"
      : "REJECTED_HALLUCINATION";
    const unsubscribeToken =
      draft.unsubscribeToken || crypto.randomBytes(16).toString("hex");
    const finalSlopScore = Math.max(bridgeResult.audit.slopScore, rendered.slopScore);

    await prisma.$transaction(async (tx) => {
      await tx.emailDraft.update({
        where: { id: draft.id },
        data: {
          templateId:
            "id" in template && typeof template.id === "string"
              ? template.id
              : draft.templateId,
          subject: rendered.subject,
          aiConnectionText: bridgeResult.aiConnection,
          bodyMarkdown: rendered.bodyMarkdown,
          bodyHtml: rendered.bodyHtml,
          modelUsed: bridgeResult.modelUsed,
          generationMode: bridgeResult.generationMode,
          groundingReportJson: bridgeResult.audit as unknown as Prisma.InputJsonValue,
          hallucinationPassed: bridgeResult.audit.passed,
          usedFallback: bridgeResult.usedFallback,
          slopScore: finalSlopScore,
          wordCount: rendered.wordCount,
          status: nextStatus,
          unsubscribeToken,
          errorMessage: bridgeResult.audit.passed ? null : bridgeResult.audit.reason,
        },
      });

      if (
        draft.match.pipelineStage === "DISCOVERED" ||
        draft.match.pipelineStage === "READY_TO_PITCH"
      ) {
        await tx.matchResult.update({
          where: { id: draft.matchId },
          data: { pipelineStage: "DRAFTED" },
        });
      }

      await tx.outreachEvent.create({
        data: {
          userId: draft.userId,
          founderId: draft.founderId,
          draftId: draft.id,
          eventType: bridgeResult.audit.passed ? "DRAFT_GENERATED" : "GROUNDING_AUDIT_FAILED",
          channel: "worker",
          executedAt: new Date(),
          payloadJson: {
            modelUsed: bridgeResult.modelUsed,
            generationMode: bridgeResult.generationMode,
            usedFallback: bridgeResult.usedFallback,
            retried: bridgeResult.retried,
            wordCount: rendered.wordCount,
            slopScore: finalSlopScore,
            durationMs: Date.now() - startedAt,
          },
        },
      });
    });

    if (draft.followUpStep === 0 && options.enforceQuota !== false) {
      await recordUsageQuota(draft.userId, "DRAFT_GENERATE", draft.id);
    }

    return {
      draftId: draft.id,
      status: nextStatus,
      generationMode: bridgeResult.generationMode,
      modelUsed: bridgeResult.modelUsed,
      wordCount: rendered.wordCount,
      hallucinationPassed: bridgeResult.audit.passed,
      durationMs: Date.now() - startedAt,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.emailDraft.update({
      where: { id: draft.id },
      data: {
        status: "FAILED",
        errorMessage: message.slice(0, 500),
      },
    });
    if (err instanceof QuotaExceededError) throw err;
    throw err;
  }
}

/**
 * Claims one `QUEUED_FOR_AI` draft via `FOR UPDATE SKIP LOCKED` and generates it.
 */
export async function processNextQueuedDraft(
  options: { skipOllama?: boolean; enforceQuota?: boolean } = {}
): Promise<{ claimed: boolean; result?: ProcessDraftResult }> {
  const claimedId = await claimNextQueuedDraft();
  if (!claimedId) {
    return { claimed: false };
  }
  const result = await processDraftById(claimedId, options);
  return { claimed: true, result };
}

/**
 * Drains up to `limit` `QUEUED_FOR_AI` drafts via atomic `SKIP LOCKED` claims.
 */
export async function drainQueuedDrafts(
  limit = 50,
  options: { skipOllama?: boolean; enforceQuota?: boolean } = {}
): Promise<ProcessDraftResult[]> {
  const results: ProcessDraftResult[] = [];
  for (let i = 0; i < limit; i++) {
    const next = await processNextQueuedDraft(options);
    if (!next.claimed || !next.result) break;
    results.push(next.result);
  }
  return results;
}

export async function scheduleFollowUpsForMatch(params: {
  userId: string;
  founderId: string;
  draftId: string;
  matchId: string;
  cadencePreset?: string | null;
  baseDate?: Date;
  channel: string;
  threadMessageId?: string | null;
}): Promise<Array<{ step: number; scheduledFor: Date }>> {
  const baseDate = params.baseDate ?? new Date();
  const offsets =
    params.cadencePreset === "FOUNDER_FAST_D4_D11_D21" ? [4, 11, 21] : [7, 14, 21];

  // Cancel any stale unexecuted follow-ups for this founder first
  await prisma.outreachEvent.updateMany({
    where: {
      userId: params.userId,
      founderId: params.founderId,
      eventType: "FOLLOWUP_SCHEDULED",
      executedAt: null,
    },
    data: {
      executedAt: baseDate,
      errorMessage: "SUPERSEDED",
    },
  });

  const createdSlots: Array<{ step: number; scheduledFor: Date }> = [];
  for (let i = 0; i < offsets.length; i++) {
    const step = i + 1;
    const targetDate = new Date(baseDate.getTime() + offsets[i] * 24 * 60 * 60 * 1000);
    const slot = computeNextIstWindowSlot(targetDate);
    createdSlots.push({ step, scheduledFor: slot });

    await prisma.outreachEvent.create({
      data: {
        userId: params.userId,
        founderId: params.founderId,
        draftId: params.draftId,
        eventType: "FOLLOWUP_SCHEDULED",
        channel: params.channel,
        idempotencyKey: `followup-${params.draftId}-step-${step}-${baseDate.getTime()}`,
        scheduledFor: slot,
        payloadJson: {
          step,
          matchId: params.matchId,
          threadMessageId: params.threadMessageId ?? null,
          cadencePreset: params.cadencePreset ?? "STANDARD_D7_D14_D21",
        },
      },
    });
  }

  await prisma.matchResult.update({
    where: { id: params.matchId },
    data: { nextFollowUpAt: createdSlots[0]?.scheduledFor ?? null },
  });

  return createdSlots;
}

export interface DispatchOutboxResult {
  dispatchedCount: number;
  cancelledCount: number;
  failedCount: number;
  dispatchedDraftIds: string[];
  messageIds: string[];
}

/**
 * Polls due `OUTBOX_SCHEDULED` drafts via `FOR UPDATE SKIP LOCKED`, dispatches via
 * `sendEmailSafe`, logs `DISPATCHED`, and schedules Day 7/14/21 follow-ups on initial sends.
 */
export async function dispatchDueOutboxEmails(options: {
  now?: Date;
  limit?: number;
  scheduleFollowUps?: boolean;
  toOverride?: string;
} = {}): Promise<DispatchOutboxResult> {
  const now = options.now ?? new Date();
  const limit = options.limit ?? 25;
  const dispatchedDraftIds: string[] = [];
  const messageIds: string[] = [];
  let cancelledCount = 0;
  let failedCount = 0;

  for (let i = 0; i < limit; i++) {
    const draftId = await claimNextDueOutboxDraft(now);
    if (!draftId) break;

    const draft = await prisma.emailDraft.findUnique({
      where: { id: draftId },
      include: {
        user: { include: { profile: true } },
        founder: true,
        match: { include: { startup: true } },
      },
    });

    if (!draft) continue;

    const targetEmail = (draft.founder.email || "").trim().toLowerCase();
    const suppressed = targetEmail
      ? await prisma.suppressedEmail.findUnique({ where: { email: targetEmail } })
      : null;

    const blockedReason = !targetEmail
      ? "Missing founder email"
      : draft.founder.isOptedOut
        ? "Founder opted out"
        : suppressed
          ? `Suppressed email (${suppressed.reason})`
          : draft.user.bounceCircuitPaused
            ? "Bounce circuit breaker active"
            : draft.followUpStep === 0 && draft.match.isPastChat
              ? "Past chat deduplication active"
              : null;

    if (blockedReason) {
      await prisma.$transaction([
        prisma.emailDraft.update({
          where: { id: draft.id },
          data: { status: "CANCELLED", errorMessage: blockedReason },
        }),
        prisma.outreachEvent.create({
          data: {
            userId: draft.userId,
            founderId: draft.founderId,
            draftId: draft.id,
            eventType: "STAGE_CHANGED",
            channel: "worker",
            executedAt: now,
            errorMessage: blockedReason,
            payloadJson: { reason: blockedReason },
          },
        }),
      ]);
      cancelledCount++;
      continue;
    }

    // Resolve root thread Message-ID for Day 7/14/21 follow-ups
    let rootThreadId = draft.threadMessageId;
    if (draft.followUpStep > 0 && !rootThreadId) {
      const rootDraft = await prisma.emailDraft.findFirst({
        where: {
          matchId: draft.matchId,
          followUpStep: 0,
          smtpMessageId: { not: null },
        },
        orderBy: { createdAt: "asc" },
        select: { smtpMessageId: true, threadMessageId: true },
      });
      rootThreadId = rootDraft?.smtpMessageId || rootDraft?.threadMessageId || null;
    }

    const stage: OutreachSendStage =
      draft.followUpStep === 0
        ? "INITIAL"
        : draft.followUpStep === 1
          ? "FOLLOWUP_D7"
          : draft.followUpStep === 2
            ? "FOLLOWUP_D14"
            : "FOLLOWUP_D21";

    const sendRes = await sendEmailSafe({
      fromName: draft.user.fullName,
      fromEmail: draft.user.senderEmail || draft.user.email,
      toEmail: targetEmail,
      toOverride: options.toOverride,
      subject: draft.subject,
      bodyText: draft.bodyMarkdown,
      bodyHtml: draft.bodyHtml,
      stage,
      followUpStep: draft.followUpStep,
      attachResume: draft.followUpStep === 0 && draft.attachResume,
      resumeFileName: draft.user.profile?.resumeFileName,
      resumeRawText: draft.user.profile?.resumeRawText,
      inReplyTo: draft.followUpStep > 0 ? rootThreadId : null,
      threadMessageId: rootThreadId,
      references: rootThreadId ? [rootThreadId] : [],
      unsubscribeToken: draft.unsubscribeToken,
      safeModeEnabled:
        process.env.SAFE_SEND_MODE !== "false" && draft.user.safeModeEnabled,
    });

    if (sendRes.ok) {
      const nextStage: PipelineStage =
        draft.followUpStep === 0
          ? "SENT"
          : draft.followUpStep === 1
            ? "FOLLOWUP_D7"
            : draft.followUpStep === 2
              ? "FOLLOWUP_D14"
              : "FOLLOWUP_D21";
      const threadIdToSave =
        draft.followUpStep === 0 ? sendRes.messageId : rootThreadId;

      await prisma.$transaction([
        prisma.emailDraft.update({
          where: { id: draft.id },
          data: {
            status: "DISPATCHED",
            sentAt: now,
            smtpMessageId: sendRes.messageId,
            threadMessageId: threadIdToSave,
            isTestSend: sendRes.safeMode,
            errorMessage: null,
          },
        }),
        prisma.matchResult.update({
          where: { id: draft.matchId },
          data: {
            pipelineStage: nextStage,
            lastContactedAt: now,
            followUpStep: draft.followUpStep,
          },
        }),
        prisma.outreachEvent.create({
          data: {
            userId: draft.userId,
            founderId: draft.founderId,
            draftId: draft.id,
            eventType: "DISPATCHED",
            channel: sendRes.channel,
            idempotencyKey: `dispatch-${draft.id}-${now.getTime()}`,
            executedAt: now,
            payloadJson: {
              messageId: sendRes.messageId,
              originalTo: sendRes.originalTo,
              deliveredTo: sendRes.deliveredTo,
              attachedResume: sendRes.attachedResume,
              inReplyTo: sendRes.headers["In-Reply-To"] ?? null,
              references: sendRes.headers["References"] ?? null,
              mailpitPreviewUrl: sendRes.mailpitPreviewUrl ?? null,
            },
          },
        }),
      ]);

      if (draft.followUpStep === 0 && options.scheduleFollowUps !== false) {
        await scheduleFollowUpsForMatch({
          userId: draft.userId,
          founderId: draft.founderId,
          draftId: draft.id,
          matchId: draft.matchId,
          cadencePreset: draft.user.cadencePreset,
          baseDate: now,
          channel: sendRes.channel,
          threadMessageId: sendRes.messageId,
        });
      }

      dispatchedDraftIds.push(draft.id);
      messageIds.push(sendRes.messageId);
    } else if (sendRes.transientFailure) {
      await prisma.emailDraft.update({
        where: { id: draft.id },
        data: {
          status: "OUTBOX_SCHEDULED",
          scheduledSendAt: computeNextWeekdayRetry(now),
          errorMessage: sendRes.error ?? "Transient SMTP failure; retrying next weekday",
        },
      });
      failedCount++;
    } else {
      await prisma.emailDraft.update({
        where: { id: draft.id },
        data: {
          status: "FAILED",
          errorMessage: sendRes.error ?? "SMTP dispatch failed",
        },
      });
      failedCount++;
    }
  }

  return {
    dispatchedCount: dispatchedDraftIds.length,
    cancelledCount,
    failedCount,
    dispatchedDraftIds,
    messageIds,
  };
}

const CONTACTED_STAGES = new Set<PipelineStage>([
  "SENT",
  "TEST_SENT",
  "FOLLOWUP_D7",
  "FOLLOWUP_D14",
  "FOLLOWUP_D21",
]);

/**
 * Generates and optionally dispatches due Day 7 / 14 / 21 threaded follow-ups.
 */
export async function processDueFollowUps(options: {
  now?: Date;
  simulateDays?: number;
  autoDispatch?: boolean;
  userId?: string;
} = {}): Promise<{
  processedCount: number;
  executedCount: number;
  createdDraftIds: string[];
  dispatchedCount: number;
}> {
  const baseNow = options.now ?? new Date();
  const simDays = options.simulateDays ?? 0;
  const effectiveNow = new Date(baseNow.getTime() + simDays * 24 * 60 * 60 * 1000);
  // Allow business-window slack (+48h for evening/Sunday IST rollovers) when simulating days
  const queryCutoff =
    simDays > 0
      ? new Date(effectiveNow.getTime() + 48 * 60 * 60 * 1000)
      : effectiveNow;
  const maxAllowedSimStep = simDays > 0 ? Math.max(1, Math.ceil(simDays / 7)) : Infinity;

  const rawDueEvents = await prisma.outreachEvent.findMany({
    where: {
      ...(options.userId ? { userId: options.userId } : {}),
      eventType: "FOLLOWUP_SCHEDULED",
      executedAt: null,
      scheduledFor: { lte: queryCutoff },
    },
    orderBy: [{ scheduledFor: "asc" }],
    take: 25,
  });

  const dueEvents = rawDueEvents.filter((ev) => {
    const step = ((ev.payloadJson as { step?: number } | null)?.step) ?? 1;
    return step <= maxAllowedSimStep;
  });

  const createdDraftIds: string[] = [];

  for (const ev of dueEvents) {
    const payload = (ev.payloadJson as {
      step?: number;
      matchId?: string;
      threadMessageId?: string | null;
    } | null) ?? {};

    const step = payload.step ?? 1;
    const matchId = payload.matchId;

    if (!matchId || !ev.founderId) {
      await prisma.outreachEvent.update({
        where: { id: ev.id },
        data: { executedAt: effectiveNow, errorMessage: "SKIPPED:MISSING_MATCH" },
      });
      continue;
    }

    const match = await prisma.matchResult.findUnique({
      where: { id: matchId },
      include: { founder: true, startup: true },
    });

    if (!match || !CONTACTED_STAGES.has(match.pipelineStage) || match.founder.isOptedOut) {
      await prisma.outreachEvent.update({
        where: { id: ev.id },
        data: {
          executedAt: effectiveNow,
          errorMessage: `HALTED:STAGE_${match?.pipelineStage ?? "NONE"}`,
        },
      });
      continue;
    }

    const rootDraft = await prisma.emailDraft.findFirst({
      where: { matchId: match.id, followUpStep: 0 },
      orderBy: { createdAt: "asc" },
      select: { smtpMessageId: true, threadMessageId: true, subject: true },
    });
    const threadMessageId =
      payload.threadMessageId || rootDraft?.smtpMessageId || rootDraft?.threadMessageId || null;

    // Replace previous unsent follow-up draft if any
    await prisma.emailDraft.updateMany({
      where: {
        matchId: match.id,
        followUpStep: { gt: 0, lt: step },
        status: { in: ["QUEUED_FOR_AI", "READY_FOR_REVIEW", "PENDING_REVIEW", "OUTBOX_SCHEDULED"] },
      },
      data: { status: "CANCELLED", errorMessage: `Replaced by Step ${step}` },
    });

    const newDraft = await prisma.emailDraft.create({
      data: {
        userId: ev.userId,
        matchId: match.id,
        founderId: match.founderId,
        followUpStep: step,
        subject: rootDraft?.subject ? `Re: ${rootDraft.subject}` : `Re: ${match.startup.name}`,
        attachResume: false,
        status: "GENERATING",
        threadMessageId,
      },
    });

    await processDraftById(newDraft.id, { enforceQuota: false });

    if (options.autoDispatch !== false) {
      await prisma.emailDraft.update({
        where: { id: newDraft.id },
        data: {
          status: "OUTBOX_SCHEDULED",
          scheduledSendAt: effectiveNow,
        },
      });
    }

    await prisma.outreachEvent.update({
      where: { id: ev.id },
      data: { executedAt: effectiveNow },
    });

    await prisma.outreachEvent.create({
      data: {
        userId: ev.userId,
        founderId: ev.founderId,
        draftId: newDraft.id,
        eventType: "FOLLOWUP_EXECUTED",
        channel: "worker",
        executedAt: effectiveNow,
        payloadJson: { step, threadMessageId },
      },
    });

    createdDraftIds.push(newDraft.id);
  }

  let dispatchedCount = 0;
  if (options.autoDispatch !== false && createdDraftIds.length > 0) {
    const res = await dispatchDueOutboxEmails({
      now: effectiveNow,
      scheduleFollowUps: false,
    });
    dispatchedCount = res.dispatchedCount;
  }

  return {
    processedCount: dueEvents.length,
    executedCount: createdDraftIds.length,
    createdDraftIds,
    dispatchedCount,
  };
}

let isWorkerTickRunning = false;

export async function runWorkerTick(): Promise<void> {
  if (isWorkerTickRunning) return;
  isWorkerTickRunning = true;
  try {
    await drainQueuedDrafts(10);
    await dispatchDueOutboxEmails({ limit: 10 });
    await processDueFollowUps({ autoDispatch: true });
  } catch (err) {
    console.error("[worker] tick error:", err instanceof Error ? err.message : String(err));
  } finally {
    isWorkerTickRunning = false;
  }
}

const isDirectEntry = Boolean(
  typeof process !== "undefined" &&
    process.argv[1] &&
    (process.argv[1].endsWith("scheduler.ts") || process.argv[1].endsWith("scheduler.js"))
);

if (isDirectEntry) {
  try {
    process.loadEnvFile?.(".env");
  } catch {
    // ignore missing .env
  }
  console.log("[worker] SignalDesk async SKIP LOCKED worker started (poll=2000ms)...");
  void runWorkerTick();
  const timer = setInterval(() => {
    void runWorkerTick();
  }, 2000);

  const shutdown = async () => {
    clearInterval(timer);
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}
