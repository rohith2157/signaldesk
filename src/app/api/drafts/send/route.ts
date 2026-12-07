import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { PipelineStage } from "@prisma/client";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { sendEmailSafe, type OutreachSendStage } from "@/lib/mail/mailer";
import {
  computeNextIstWindowSlot,
  processDraftById,
  processDueFollowUps,
  scheduleFollowUpsForMatch,
} from "@/worker/scheduler";

export const runtime = "nodejs";

const SendActionSchema = z.object({
  draftId: z.string().min(1),
  action: z.enum([
    "send_now",
    "email_me_a_copy",
    "schedule_send",
    "mark_bounced",
    "generate_followup",
    "cancel_schedule",
    "simulate_followups",
  ]),
  testRecipientEmail: z.string().email().optional(),
  correctedEmail: z.string().email().optional(),
  followUpStep: z.number().int().min(1).max(3).optional(),
  useOllama: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = SendActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Invalid send request" },
        { status: 400 }
      );
    }

    const { draftId, action } = parsed.data;

    if (action === "simulate_followups") {
      const sim = await processDueFollowUps({
        userId: user.id,
        simulateDays: 7,
        autoDispatch: true,
      });
      return NextResponse.json({ ok: true, simulation: sim });
    }

    const draft = await prisma.emailDraft.findFirst({
      where: { id: draftId, userId: user.id },
      include: {
        founder: true,
        match: { include: { startup: true } },
      },
    });
    if (!draft) {
      return NextResponse.json({ ok: false, error: "Draft not found" }, { status: 404 });
    }

    const effectiveSafeMode = process.env.SAFE_SEND_MODE !== "false" && user.safeModeEnabled;
    const fromEmail = user.senderEmail || user.email;
    const targetEmail = (draft.founder.email || `founders@${draft.match.startup.domain}`).trim().toLowerCase();
    const unsubToken = draft.unsubscribeToken || crypto.randomBytes(16).toString("hex");

    if (action === "email_me_a_copy") {
      const copyTo = (parsed.data.testRecipientEmail || user.senderEmail || user.email).trim();
      const sendRes = await sendEmailSafe({
        fromName: user.fullName,
        fromEmail,
        toEmail: targetEmail,
        toOverride: copyTo,
        subject: `[COPY] ${draft.subject}`,
        bodyText: draft.bodyMarkdown,
        bodyHtml: draft.bodyHtml,
        stage: draft.followUpStep === 0 ? "INITIAL" : "FOLLOWUP",
        followUpStep: draft.followUpStep,
        attachResume: draft.followUpStep === 0 && draft.attachResume,
        resumeFileName: user.profile?.resumeFileName,
        resumeRawText: user.profile?.resumeRawText,
        unsubscribeToken: unsubToken,
        safeModeEnabled: effectiveSafeMode,
      });

      await prisma.outreachEvent.create({
        data: {
          userId: user.id,
          founderId: draft.founderId,
          draftId: draft.id,
          eventType: "TEST_MAILPIT_SENT",
          channel: sendRes.channel,
          executedAt: new Date(),
          payloadJson: {
            copyTo,
            originalTo: targetEmail,
            fromName: user.fullName,
            fromEmail,
            subject: `[COPY] ${draft.subject}`,
            snippet: draft.bodyMarkdown.slice(0, 180),
            bodyText: draft.bodyMarkdown,
            bodyHtml: sendRes.sanitizedHtml,
            attachedResume: sendRes.attachedResume,
            messageId: sendRes.messageId,
            mailpitPreviewUrl: sendRes.mailpitPreviewUrl ?? "http://127.0.0.1:8025",
          },
        },
      });

      return NextResponse.json({
        ok: sendRes.ok,
        action,
        channel: sendRes.channel,
        messageId: sendRes.messageId,
        deliveredTo: sendRes.deliveredTo,
        mailpitPreviewUrl: sendRes.mailpitPreviewUrl || "http://127.0.0.1:8025",
        error: sendRes.error,
      });
    }

    if (action === "schedule_send") {
      const slot = computeNextIstWindowSlot();
      const updated = await prisma.$transaction(async (tx) => {
        const d = await tx.emailDraft.update({
          where: { id: draft.id },
          data: {
            status: "OUTBOX_SCHEDULED",
            scheduledSendAt: slot,
            unsubscribeToken: unsubToken,
          },
        });
        await tx.matchResult.update({
          where: { id: draft.matchId },
          data: { pipelineStage: "SCHEDULED" },
        });
        await tx.outreachEvent.create({
          data: {
            userId: user.id,
            founderId: draft.founderId,
            draftId: draft.id,
            eventType: "OUTBOX_SCHEDULED",
            channel: effectiveSafeMode ? "mailpit" : "smtp-live",
            scheduledFor: slot,
            payloadJson: { scheduledSendAt: slot.toISOString() },
          },
        });
        return d;
      });

      return NextResponse.json({
        ok: true,
        action,
        draft: updated,
        scheduledSendAt: slot.toISOString(),
      });
    }

    if (action === "cancel_schedule") {
      const updated = await prisma.$transaction(async (tx) => {
        const d = await tx.emailDraft.update({
          where: { id: draft.id },
          data: { status: "READY_FOR_REVIEW", scheduledSendAt: null },
        });
        await tx.matchResult.update({
          where: { id: draft.matchId },
          data: { pipelineStage: "DRAFTED" },
        });
        return d;
      });
      return NextResponse.json({ ok: true, action, draft: updated });
    }

    if (action === "mark_bounced") {
      const altCandidates = draft.founder.altEmails.filter((e) => e.toLowerCase() !== targetEmail);
      const nextEmail = parsed.data.correctedEmail?.trim().toLowerCase() || altCandidates[0] || null;

      await prisma.$transaction(async (tx) => {
        if (targetEmail) {
          await tx.suppressedEmail.upsert({
            where: { email: targetEmail },
            update: { reason: "SMTP_BOUNCE" },
            create: { email: targetEmail, reason: "SMTP_BOUNCE", sourceUserId: user.id },
          });
        }
        await tx.emailDraft.update({
          where: { id: draft.id },
          data: {
            status: nextEmail ? "READY_FOR_REVIEW" : "BOUNCED",
            errorMessage: nextEmail
              ? `Bounced ${targetEmail}; switched to alt email ${nextEmail}`
              : `Bounced ${targetEmail}`,
          },
        });
        await tx.founder.update({
          where: { id: draft.founderId },
          data: {
            email: nextEmail ?? draft.founder.email,
            altEmails: altCandidates.filter((e) => e !== nextEmail),
            emailStatus: nextEmail ? "MX_VERIFIED_PATTERN" : "INVALID",
            emailConfidence: nextEmail ? 72 : 10,
          },
        });
        await tx.matchResult.update({
          where: { id: draft.matchId },
          data: { pipelineStage: nextEmail ? "DRAFTED" : "BOUNCED" },
        });
        await tx.outreachEvent.create({
          data: {
            userId: user.id,
            founderId: draft.founderId,
            draftId: draft.id,
            eventType: "SMTP_BOUNCED",
            channel: "bounce-guard",
            executedAt: new Date(),
            payloadJson: { bouncedEmail: targetEmail, nextEmail },
          },
        });
      });

      return NextResponse.json({
        ok: true,
        action,
        bouncedEmail: targetEmail,
        nextEmail,
      });
    }

    if (action === "generate_followup") {
      const nextStep = parsed.data.followUpStep ?? Math.min(3, Math.max(1, draft.followUpStep + 1));
      const rootDraft = await prisma.emailDraft.findFirst({
        where: { matchId: draft.matchId, followUpStep: 0 },
        orderBy: { createdAt: "asc" },
        select: { smtpMessageId: true, threadMessageId: true, subject: true },
      });
      const rootThreadId =
        rootDraft?.smtpMessageId || rootDraft?.threadMessageId || draft.smtpMessageId || draft.threadMessageId;

      const created = await prisma.emailDraft.create({
        data: {
          userId: user.id,
          matchId: draft.matchId,
          founderId: draft.founderId,
          followUpStep: nextStep,
          subject: rootDraft?.subject ? `Re: ${rootDraft.subject}` : `Re: ${draft.subject}`,
          attachResume: false,
          status: "QUEUED_FOR_AI",
          threadMessageId: rootThreadId,
        },
      });

      await processDraftById(created.id, {
        skipOllama: !parsed.data.useOllama,
        enforceQuota: false,
      });
      const hydrated = await prisma.emailDraft.findUnique({
        where: { id: created.id },
        include: {
          founder: true,
          match: { include: { startup: true } },
        },
      });

      return NextResponse.json({
        ok: true,
        action,
        draft: hydrated,
        inReplyTo: rootThreadId,
      });
    }

    // Default: action === "send_now"
    const suppressed = await prisma.suppressedEmail.findUnique({ where: { email: targetEmail } });
    if (suppressed) {
      return NextResponse.json(
        { ok: false, error: `Recipient ${targetEmail} is suppressed (${suppressed.reason}).` },
        { status: 400 }
      );
    }

    let rootThreadId = draft.threadMessageId;
    if (draft.followUpStep > 0 && !rootThreadId) {
      const rootDraft = await prisma.emailDraft.findFirst({
        where: { matchId: draft.matchId, followUpStep: 0, smtpMessageId: { not: null } },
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
      fromName: user.fullName,
      fromEmail,
      toEmail: targetEmail,
      subject: draft.subject,
      bodyText: draft.bodyMarkdown,
      bodyHtml: draft.bodyHtml,
      stage,
      followUpStep: draft.followUpStep,
      attachResume: draft.followUpStep === 0 && draft.attachResume,
      resumeFileName: user.profile?.resumeFileName,
      resumeRawText: user.profile?.resumeRawText,
      inReplyTo: draft.followUpStep > 0 ? rootThreadId : null,
      threadMessageId: rootThreadId,
      references: rootThreadId ? [rootThreadId] : [],
      unsubscribeToken: unsubToken,
      safeModeEnabled: effectiveSafeMode,
    });

    if (!sendRes.ok) {
      return NextResponse.json(
        { ok: false, error: sendRes.error || "SMTP send failed" },
        { status: 502 }
      );
    }

    const now = new Date();
    const nextStage: PipelineStage =
      draft.followUpStep === 0
        ? "SENT"
        : draft.followUpStep === 1
          ? "FOLLOWUP_D7"
          : draft.followUpStep === 2
            ? "FOLLOWUP_D14"
            : "FOLLOWUP_D21";

    const threadToSave = draft.followUpStep === 0 ? sendRes.messageId : rootThreadId;

    await prisma.$transaction([
      prisma.emailDraft.update({
        where: { id: draft.id },
        data: {
          status: "DISPATCHED",
          sentAt: now,
          smtpMessageId: sendRes.messageId,
          threadMessageId: threadToSave,
          unsubscribeToken: unsubToken,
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
          userId: user.id,
          founderId: draft.founderId,
          draftId: draft.id,
          eventType: "DISPATCHED",
          channel: sendRes.channel,
          idempotencyKey: `sendnow-${draft.id}-${now.getTime()}`,
          executedAt: now,
          payloadJson: {
            messageId: sendRes.messageId,
            fromName: user.fullName,
            fromEmail,
            originalTo: sendRes.originalTo,
            deliveredTo: sendRes.deliveredTo,
            subject: draft.subject,
            snippet: draft.bodyMarkdown.slice(0, 180),
            bodyText: draft.bodyMarkdown,
            bodyHtml: sendRes.sanitizedHtml,
            attachedResume: sendRes.attachedResume,
            inReplyTo: sendRes.headers["In-Reply-To"] ?? null,
            mailpitPreviewUrl: sendRes.mailpitPreviewUrl ?? "http://127.0.0.1:8025",
          },
        },
      }),
    ]);

    let scheduledFollowUps: Array<{ step: number; scheduledFor: Date }> = [];
    if (draft.followUpStep === 0) {
      scheduledFollowUps = await scheduleFollowUpsForMatch({
        userId: user.id,
        founderId: draft.founderId,
        draftId: draft.id,
        matchId: draft.matchId,
        cadencePreset: user.cadencePreset,
        baseDate: now,
        channel: sendRes.channel,
        threadMessageId: sendRes.messageId,
      });
    }

    return NextResponse.json({
      ok: true,
      action,
      channel: sendRes.channel,
      messageId: sendRes.messageId,
      originalTo: sendRes.originalTo,
      attachedResume: sendRes.attachedResume,
      mailpitPreviewUrl: sendRes.mailpitPreviewUrl || "http://127.0.0.1:8025",
      pipelineStage: nextStage,
      scheduledFollowUps,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Send action failed" },
      { status: 500 }
    );
  }
}
