import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  InboxWorkspaceClient,
  type InboxDraftItem,
} from "@/components/inbox/InboxWorkspaceClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.onboardingCompleted) redirect("/app/profiler");

  const drafts = await prisma.emailDraft.findMany({
    where: {
      userId: user.id,
      status: { not: "CANCELLED" },
    },
    orderBy: [{ createdAt: "desc" }],
    include: {
      founder: true,
      match: {
        include: { startup: true },
      },
    },
  });

  const serialized: InboxDraftItem[] = drafts.map((d) => ({
    id: d.id,
    matchId: d.matchId,
    founderId: d.founderId,
    followUpStep: d.followUpStep,
    subject: d.subject,
    aiConnectionText: d.aiConnectionText,
    bodyMarkdown: d.bodyMarkdown,
    bodyHtml: d.bodyHtml,
    isManuallyEdited: d.isManuallyEdited,
    attachResume: d.attachResume,
    modelUsed: d.modelUsed,
    generationMode: d.generationMode,
    groundingReportJson:
      (d.groundingReportJson as InboxDraftItem["groundingReportJson"]) || {},
    hallucinationPassed: d.hallucinationPassed,
    usedFallback: d.usedFallback,
    slopScore: d.slopScore,
    wordCount: d.wordCount,
    status: d.status,
    scheduledSendAt: d.scheduledSendAt ? d.scheduledSendAt.toISOString() : null,
    sentAt: d.sentAt ? d.sentAt.toISOString() : null,
    smtpMessageId: d.smtpMessageId,
    threadMessageId: d.threadMessageId,
    errorMessage: d.errorMessage,
    founder: {
      id: d.founder.id,
      fullName: d.founder.fullName,
      firstName: d.founder.firstName,
      roleTitle: d.founder.roleTitle,
      city: d.founder.city,
      bioSummary: d.founder.bioSummary,
      email: d.founder.email,
      altEmails: d.founder.altEmails,
      emailStatus: d.founder.emailStatus,
      emailConfidence: d.founder.emailConfidence,
      experienceJson: Array.isArray(d.founder.experienceJson)
        ? (d.founder.experienceJson as Array<{ company: string; role: string; period: string }>)
        : [],
      educationJson: Array.isArray(d.founder.educationJson)
        ? (d.founder.educationJson as Array<{ school: string; degree: string; year: string }>)
        : [],
    },
    match: {
      id: d.match.id,
      rank: d.match.rank,
      totalScore: d.match.totalScore,
      primaryTie: d.match.primaryTie,
      tieCount: d.match.tieCount,
      pipelineStage: d.match.pipelineStage,
      matchedSignalsJson: Array.isArray(d.match.matchedSignalsJson)
        ? (d.match.matchedSignalsJson as InboxDraftItem["match"]["matchedSignalsJson"])
        : [],
      startup: {
        name: d.match.startup.name,
        domain: d.match.startup.domain,
        sector: d.match.startup.sector,
        stage: d.match.startup.stage,
        city: d.match.startup.city,
        acceleratorBatch: d.match.startup.acceleratorBatch,
        tagline: d.match.startup.tagline,
      },
    },
  }));

  return <InboxWorkspaceClient initialDrafts={serialized} userEmail={user.email} />;
}
