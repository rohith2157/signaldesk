import { NextResponse } from "next/server";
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
  const entries = await prisma.pastChatEntry.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ ok: true, entries });
}

const PastChatsSchema = z.object({
  rawInput: z.string().min(2),
});

function norm(s: string | null | undefined): string {
  return (s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = PastChatsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Please paste at least one name or CSV row." }, { status: 400 });
    }

    const lines = parsed.data.rawInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !/^name\s*,/i.test(l));

    const founders = await prisma.founder.findMany({
      include: { startup: true },
    });

    let matchedCount = 0;
    let unscheduledCount = 0;
    const savedEntries = [];

    for (const line of lines) {
      const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const rawName = cols[0] || "";
      const rawFirm = cols[1] || null;
      const linkedinUrl = cols[2] || null;
      if (!rawName) continue;

      const normName = norm(rawName);
      const normFirm = norm(rawFirm);

      const matched = founders.find((f) => {
        if (linkedinUrl && f.linkedinUrl && f.linkedinUrl.toLowerCase() === linkedinUrl.toLowerCase()) {
          return true;
        }
        const fNorm = norm(f.fullName);
        const nameOk = fNorm === normName || (normName.length >= 4 && fNorm.includes(normName));
        if (!nameOk) return false;
        if (!normFirm) return true;
        const sNorm = norm(f.startup.name);
        return sNorm.includes(normFirm) || normFirm.includes(sNorm);
      });

      const entry = await prisma.pastChatEntry.create({
        data: {
          userId: user.id,
          rawName,
          rawFirm,
          linkedinUrl,
          matchedFounderId: matched?.id ?? null,
          resolvedAt: matched ? new Date() : null,
        },
      });
      savedEntries.push(entry);

      if (matched) {
        matchedCount++;
        await prisma.matchResult.upsert({
          where: { userId_founderId: { userId: user.id, founderId: matched.id } },
          update: { isPastChat: true, pipelineStage: "COMPLETED", nextFollowUpAt: null },
          create: {
            userId: user.id,
            founderId: matched.id,
            startupId: matched.startupId,
            rank: 0,
            totalScore: 0,
            semanticScore: 0,
            rarityOverlapScore: 0,
            hiringIntentScore: 0,
            matchedSignalsJson: [],
            explanationSummary: "Imported via Add past chats",
            isPastChat: true,
            pipelineStage: "COMPLETED",
          },
        });

        const pulled = await prisma.emailDraft.updateMany({
          where: {
            userId: user.id,
            founderId: matched.id,
            status: { in: ["OUTBOX_SCHEDULED", "SCHEDULED", "QUEUED_FOR_AI"] },
          },
          data: {
            status: "CANCELLED",
            errorMessage: "Unscheduled by Add past chats deduplication",
          },
        });
        unscheduledCount += pulled.count;
      }
    }

    return NextResponse.json({
      ok: true,
      imported: savedEntries.length,
      matchedCount,
      unscheduledCount,
      entries: savedEntries,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to import past chats" },
      { status: 500 }
    );
  }
}
