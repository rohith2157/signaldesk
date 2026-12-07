import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const [matches, drafts, events, meetings] = await Promise.all([
      prisma.matchResult.findMany({
        where: { userId: user.id },
        include: { startup: { select: { stage: true, sector: true } } },
      }),
      prisma.emailDraft.findMany({
        where: { userId: user.id, status: { not: "CANCELLED" } },
      }),
      prisma.outreachEvent.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
      prisma.meeting.count({ where: { userId: user.id, isArchivedFromUi: false } }),
    ]);

    const leadsCount = matches.length;
    const draftedCount = new Set(drafts.map((d) => d.matchId)).size;
    const sentCount = matches.filter((m) =>
      ["SENT", "TEST_SENT", "FOLLOWUP_D7", "FOLLOWUP_D14", "FOLLOWUP_D21", "REPLIED", "MEETING_BOOKED", "COMPLETED"].includes(
        m.pipelineStage
      )
    ).length;
    const repliedCount = matches.filter((m) =>
      ["REPLIED", "MEETING_BOOKED", "COMPLETED"].includes(m.pipelineStage)
    ).length;
    const meetingsCount = Math.max(
      meetings,
      matches.filter((m) => m.pipelineStage === "MEETING_BOOKED").length
    );

    // Build 12-week (84-day) daily outreach heatmap from OutreachEvent
    const dayCounts = new Map<string, number>();
    for (const ev of events) {
      const dayKey = ev.createdAt.toISOString().slice(0, 10);
      dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + 1);
    }

    const heatmap: Array<{ date: string; count: number }> = [];
    const today = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = d.toISOString().slice(0, 10);
      heatmap.push({ date: dateStr, count: dayCounts.get(dateStr) || 0 });
    }

    // Top winning connection tags
    const tagCounts = new Map<string, { tag: string; matches: number; sentOrReplied: number }>();
    for (const m of matches) {
      if (!m.primaryTie) continue;
      const entry = tagCounts.get(m.primaryTie) ?? { tag: m.primaryTie, matches: 0, sentOrReplied: 0 };
      entry.matches++;
      if (["SENT", "REPLIED", "MEETING_BOOKED", "COMPLETED"].includes(m.pipelineStage)) {
        entry.sentOrReplied++;
      }
      tagCounts.set(m.primaryTie, entry);
    }
    const topWinningTags = Array.from(tagCounts.values())
      .sort((a, b) => b.sentOrReplied - a.sentOrReplied || b.matches - a.matches)
      .slice(0, 8);

    // Stage breakdown
    const stageCounts = new Map<string, number>();
    for (const m of matches) {
      const s = m.startup.stage;
      stageCounts.set(s, (stageCounts.get(s) || 0) + 1);
    }

    const replyRatePct = sentCount > 0 ? Number(((repliedCount / sentCount) * 100).toFixed(1)) : 0;

    return NextResponse.json({
      ok: true,
      funnel: [
        { label: "Leads", count: leadsCount },
        { label: "Drafted", count: draftedCount },
        { label: "Sent", count: sentCount },
        { label: "Replied", count: repliedCount },
        { label: "Meetings", count: meetingsCount },
      ],
      kpis: {
        leadsCount,
        draftedCount,
        sentCount,
        repliedCount,
        meetingsCount,
        replyRatePct,
        costUsd: 0.0,
      },
      heatmap,
      topWinningTags,
      stageBreakdown: Array.from(stageCounts.entries()).map(([stage, count]) => ({ stage, count })),
      recentEvents: events.slice(0, 15),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to compute analytics" },
      { status: 500 }
    );
  }
}
