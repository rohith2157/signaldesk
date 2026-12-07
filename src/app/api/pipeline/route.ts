import { NextResponse } from "next/server";
import type { PipelineStage } from "@prisma/client";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const matches = await prisma.matchResult.findMany({
    where: {
      userId: user.id,
      OR: [
        { pipelineStage: { not: "DISCOVERED" } },
        { drafts: { some: {} } },
        { isPastChat: true },
      ],
    },
    orderBy: [{ updatedAt: "desc" }],
    include: {
      founder: true,
      startup: true,
      drafts: {
        orderBy: [{ createdAt: "desc" }],
        take: 2,
      },
    },
  });

  return NextResponse.json({
    ok: true,
    items: matches,
  });
}

const CONTACTED_SET = new Set<PipelineStage>([
  "SENT",
  "TEST_SENT",
  "FOLLOWUP_D7",
  "FOLLOWUP_D14",
  "FOLLOWUP_D21",
]);

const UpdatePipelineSchema = z.object({
  matchId: z.string().min(1),
  nextStage: z.enum([
    "DISCOVERED",
    "READY_TO_PITCH",
    "DRAFTED",
    "TEST_SENT",
    "SCHEDULED",
    "SENT",
    "FOLLOWUP_D7",
    "FOLLOWUP_D14",
    "FOLLOWUP_D21",
    "REPLIED",
    "MEETING_BOOKED",
    "COMPLETED",
    "OPTED_OUT",
    "ARCHIVED",
    "BOUNCED",
  ]),
  notes: z.string().max(2000).optional(),
});

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = UpdatePipelineSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid pipeline stage update" }, { status: 400 });
    }

    const existing = await prisma.matchResult.findFirst({
      where: { id: parsed.data.matchId, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Match not found" }, { status: 404 });
    }

    const now = new Date();
    const nextStage = parsed.data.nextStage as PipelineStage;

    const updated = await prisma.$transaction(async (tx) => {
      const m = await tx.matchResult.update({
        where: { id: existing.id },
        data: {
          pipelineStage: nextStage,
          ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
          ...(nextStage === "REPLIED" ? { repliedAt: now, nextFollowUpAt: null } : {}),
          ...(nextStage === "MEETING_BOOKED" ? { meetingBookedAt: now, nextFollowUpAt: null } : {}),
          ...(nextStage === "COMPLETED" ? { nextFollowUpAt: null } : {}),
        },
        include: { founder: true, startup: true },
      });

      if (!CONTACTED_SET.has(nextStage)) {
        await tx.outreachEvent.updateMany({
          where: {
            userId: user.id,
            founderId: existing.founderId,
            eventType: "FOLLOWUP_SCHEDULED",
            executedAt: null,
          },
          data: {
            executedAt: now,
            errorMessage: `HALTED_ON_STAGE_${nextStage}`,
          },
        });
      }

      await tx.outreachEvent.create({
        data: {
          userId: user.id,
          founderId: existing.founderId,
          eventType: nextStage === "REPLIED" ? "REPLY_DETECTED" : "STAGE_CHANGED",
          channel: "kanban",
          executedAt: now,
          payloadJson: {
            from: existing.pipelineStage,
            to: nextStage,
          },
        },
      });

      return m;
    });

    return NextResponse.json({ ok: true, match: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Pipeline update failed" },
      { status: 500 }
    );
  }
}
