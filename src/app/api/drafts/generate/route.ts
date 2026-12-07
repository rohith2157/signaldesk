import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { drainQueuedDrafts } from "@/worker/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const drafts = await prisma.emailDraft.findMany({
    where: {
      userId: user.id,
      status: { not: "CANCELLED" },
    },
    orderBy: [{ createdAt: "desc" }],
    include: {
      founder: true,
      match: {
        include: {
          startup: true,
        },
      },
      template: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  return NextResponse.json({
    ok: true,
    drafts,
  });
}

const GenerateSchema = z.object({
  matchIds: z.array(z.string().min(1)).min(1).max(100),
  templateId: z.string().optional(),
  followUpStep: z.number().int().min(0).max(3).optional(),
  processSync: z.boolean().optional(),
  useOllama: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = GenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "matchIds array is required" },
        { status: 400 }
      );
    }

    const matches = await prisma.matchResult.findMany({
      where: {
        id: { in: parsed.data.matchIds },
        userId: user.id,
        isPastChat: false,
      },
      include: { founder: true, startup: true },
    });

    if (matches.length === 0) {
      return NextResponse.json({ ok: false, error: "No eligible matches found" }, { status: 404 });
    }

    const followUpStep = parsed.data.followUpStep ?? 0;
    const createdIds: string[] = [];

    for (const match of matches) {
      // Avoid creating duplicate active queued/review draft for the same match & step
      const existing = await prisma.emailDraft.findFirst({
        where: {
          userId: user.id,
          matchId: match.id,
          followUpStep,
          status: { in: ["QUEUED_FOR_AI", "GENERATING", "READY_FOR_REVIEW", "PENDING_REVIEW"] },
        },
      });
      if (existing) {
        createdIds.push(existing.id);
        continue;
      }

      const draft = await prisma.emailDraft.create({
        data: {
          userId: user.id,
          matchId: match.id,
          founderId: match.founderId,
          templateId: parsed.data.templateId ?? null,
          followUpStep,
          subject: `${user.firstName} x ${match.startup.name} — ${match.primaryTie || match.startup.sector}`,
          attachResume: followUpStep === 0,
          status: "QUEUED_FOR_AI",
          modelUsed: "pending",
          generationMode: "PENDING",
        },
      });

      await prisma.outreachEvent.create({
        data: {
          userId: user.id,
          founderId: match.founderId,
          draftId: draft.id,
          eventType: "DRAFT_QUEUED",
          channel: "queue",
          payloadJson: { matchId: match.id, followUpStep },
        },
      });

      createdIds.push(draft.id);
    }

    // Instant Mode (default): claim via FOR UPDATE SKIP LOCKED and generate deterministically
    // in <100ms so /app/inbox opens immediately ready. Users can trigger Ollama AI per-draft
    // inside Inbox or pass useOllama: true to run background neural synthesis.
    if (parsed.data.useOllama) {
      if (parsed.data.processSync) {
        await drainQueuedDrafts(createdIds.length, { skipOllama: false });
      } else {
        void drainQueuedDrafts(createdIds.length, { skipOllama: false }).catch((err) => {
          console.error("[drafts/generate] async ollama drain error:", err);
        });
      }
    } else {
      await drainQueuedDrafts(createdIds.length, { skipOllama: true });
    }

    return NextResponse.json({
      ok: true,
      queuedCount: createdIds.length,
      draftIds: createdIds,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to queue drafts" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const cancelled = await prisma.emailDraft.updateMany({
    where: {
      userId: user.id,
      status: { in: ["QUEUED_FOR_AI", "GENERATING"] },
    },
    data: {
      status: "CANCELLED",
      errorMessage: "Cancelled by user",
    },
  });

  return NextResponse.json({ ok: true, cancelledCount: cancelled.count });
}
