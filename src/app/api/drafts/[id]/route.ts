import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { SLOP_REGEX, auditConnectionSentence } from "@/lib/ai/draft-generator";
import { processDraftById } from "@/worker/scheduler";

export const runtime = "nodejs";

const PatchDraftSchema = z.object({
  subject: z.string().min(2).max(220).optional(),
  bodyMarkdown: z.string().min(5).max(8000).optional(),
  bodyHtml: z.string().max(16000).optional(),
  aiConnectionText: z.string().max(1000).optional(),
  attachResume: z.boolean().optional(),
  enhanceWithOllama: z.boolean().optional(),
});

function htmlToMarkdownFallback(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.emailDraft.findFirst({
      where: { id, userId: user.id },
      include: {
        founder: true,
        match: { include: { startup: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Draft not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = PatchDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid draft payload" }, { status: 400 });
    }

    if (parsed.data.enhanceWithOllama) {
      const enhanced = await processDraftById(existing.id, {
        skipOllama: false,
        enforceQuota: false,
      });
      const hydrated = await prisma.emailDraft.findUnique({
        where: { id: existing.id },
        include: {
          founder: true,
          match: { include: { startup: true } },
        },
      });
      return NextResponse.json({
        ok: true,
        draft: hydrated,
        enhanced,
      });
    }

    const nextSubject = parsed.data.subject ?? existing.subject;
    const nextHtml = parsed.data.bodyHtml ?? existing.bodyHtml;
    const nextMarkdown =
      parsed.data.bodyMarkdown ??
      (parsed.data.bodyHtml ? htmlToMarkdownFallback(parsed.data.bodyHtml) : existing.bodyMarkdown);
    const nextBridge = parsed.data.aiConnectionText ?? existing.aiConnectionText;
    const wordCount = nextMarkdown.trim().split(/\s+/).filter(Boolean).length;

    const corpus = [
      user.profile?.resumeRawText || "",
      user.profile?.collegeRaw || "",
      user.profile?.homeCity || "",
      existing.founder.fullName,
      existing.founder.bioSummary,
      existing.match.startup.name,
      existing.match.startup.tagline,
      existing.match.startup.description,
      existing.match.startup.techStack.join(" "),
    ].join(" ");

    const bridgeAudit = nextBridge
      ? auditConnectionSentence(nextBridge, corpus)
      : { passed: true, slopScore: 0 };

    const slopScore = SLOP_REGEX.test(`${nextSubject}\n${nextMarkdown}`)
      ? Math.max(0.35, bridgeAudit.slopScore)
      : bridgeAudit.slopScore;

    const updated = await prisma.emailDraft.update({
      where: { id: existing.id },
      data: {
        subject: nextSubject,
        bodyMarkdown: nextMarkdown,
        bodyHtml: nextHtml,
        aiConnectionText: nextBridge,
        attachResume: parsed.data.attachResume ?? existing.attachResume,
        isManuallyEdited: true,
        wordCount,
        slopScore,
        hallucinationPassed: bridgeAudit.passed,
      },
    });

    return NextResponse.json({
      ok: true,
      draft: updated,
      audit: bridgeAudit,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to save draft" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  await prisma.emailDraft.updateMany({
    where: { id, userId: user.id },
    data: { status: "CANCELLED" },
  });
  return NextResponse.json({ ok: true });
}
