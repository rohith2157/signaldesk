import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { renderEmailFromTemplate } from "@/lib/ai/draft-generator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const [templates, topMatch] = await Promise.all([
    prisma.emailTemplate.findMany({
      where: { OR: [{ userId: null }, { userId: user.id }] },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    }),
    prisma.matchResult.findFirst({
      where: { userId: user.id, isPastChat: false },
      orderBy: { totalScore: "desc" },
      include: { founder: true, startup: true },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    templates,
    previewMatch: topMatch,
    signature: user.senderSignature || `Best,\n${user.firstName}`,
  });
}

const SaveTemplateSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(120),
  subjectTpl: z.string().min(2).max(240),
  bodyTpl: z.string().min(10).max(6000),
  senderSignature: z.string().max(600).optional(),
  applyToUneditedDrafts: z.boolean().optional(),
  previewOnly: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = SaveTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid template" }, { status: 400 });
    }

    if (parsed.data.previewOnly) {
      const topMatch = await prisma.matchResult.findFirst({
        where: { userId: user.id, isPastChat: false },
        orderBy: { totalScore: "desc" },
        include: { founder: true, startup: true },
      });

      if (!topMatch) {
        return NextResponse.json({
          ok: true,
          preview: {
            subject: parsed.data.subjectTpl,
            bodyMarkdown: parsed.data.bodyTpl,
            bodyHtml: `<div style="font-family:Aptos,Calibri,sans-serif;font-size:12pt;">${parsed.data.bodyTpl}</div>`,
            wordCount: parsed.data.bodyTpl.split(/\s+/).filter(Boolean).length,
          },
        });
      }

      const rendered = await renderEmailFromTemplate({
        template: { subjectTpl: parsed.data.subjectTpl, bodyTpl: parsed.data.bodyTpl },
        user: {
          ...user,
          senderSignature: parsed.data.senderSignature ?? user.senderSignature,
        },
        founder: topMatch.founder,
        startup: topMatch.startup,
        bridge:
          topMatch.primaryTie
            ? `Sharing ${topMatch.primaryTie} roots while following ${topMatch.startup.name} stood out given my recent engineering work.`
            : `Following ${topMatch.startup.name} closely given my engineering projects.`,
        match: topMatch,
        enforceQuota: false,
      });

      return NextResponse.json({
        ok: true,
        preview: rendered,
        founderName: topMatch.founder.fullName,
        startupName: topMatch.startup.name,
      });
    }

    if (parsed.data.senderSignature !== undefined) {
      await prisma.user.update({
        where: { id: user.id },
        data: { senderSignature: parsed.data.senderSignature },
      });
    }

    let template;
    if (parsed.data.id) {
      const existing = await prisma.emailTemplate.findUnique({ where: { id: parsed.data.id } });
      if (existing && existing.userId === user.id) {
        template = await prisma.emailTemplate.update({
          where: { id: existing.id },
          data: {
            name: parsed.data.name,
            subjectTpl: parsed.data.subjectTpl,
            bodyTpl: parsed.data.bodyTpl,
          },
        });
      }
    }

    if (!template) {
      const slug = `custom-${user.id.slice(-6)}-${Date.now()}`;
      template = await prisma.emailTemplate.create({
        data: {
          userId: user.id,
          slug,
          name: parsed.data.name,
          category: "INITIAL_COLD_OUTREACH",
          subjectTpl: parsed.data.subjectTpl,
          bodyTpl: parsed.data.bodyTpl,
          isDefault: false,
        },
      });
    }

    let updatedDraftsCount = 0;
    if (parsed.data.applyToUneditedDrafts) {
      const unedited = await prisma.emailDraft.findMany({
        where: {
          userId: user.id,
          isManuallyEdited: false,
          followUpStep: 0,
          status: { in: ["READY_FOR_REVIEW", "PENDING_REVIEW"] },
        },
        include: {
          founder: true,
          match: { include: { startup: true } },
        },
      });

      for (const d of unedited) {
        const rendered = await renderEmailFromTemplate({
          template,
          user: {
            ...user,
            senderSignature: parsed.data.senderSignature ?? user.senderSignature,
          },
          founder: d.founder,
          startup: d.match.startup,
          bridge: d.aiConnectionText || `Following ${d.match.startup.name}'s work closely.`,
          match: d.match,
          enforceQuota: false,
        });

        await prisma.emailDraft.update({
          where: { id: d.id },
          data: {
            templateId: template.id,
            subject: rendered.subject,
            bodyMarkdown: rendered.bodyMarkdown,
            bodyHtml: rendered.bodyHtml,
            wordCount: rendered.wordCount,
            slopScore: rendered.slopScore,
          },
        });
        updatedDraftsCount++;
      }
    }

    return NextResponse.json({
      ok: true,
      template,
      updatedDraftsCount,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to save template" },
      { status: 500 }
    );
  }
}
