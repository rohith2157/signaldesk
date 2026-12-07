import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { buildIcsInvite } from "@/lib/mail/mailer";
import { renderEmailFromTemplate } from "@/lib/ai/draft-generator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const icsId = searchParams.get("icsId");

  if (icsId) {
    const meeting = await prisma.meeting.findFirst({
      where: { id: icsId, userId: user.id },
      include: { founder: { include: { startup: true } } },
    });
    if (!meeting) {
      return NextResponse.json({ ok: false, error: "Meeting not found" }, { status: 404 });
    }
    const ics = buildIcsInvite({
      title: meeting.title,
      startAt: meeting.scheduledAt,
      durationMinutes: 15,
      founderName: meeting.founder.fullName,
      founderEmail: meeting.founder.email,
      userEmail: user.senderEmail || user.email,
      userName: user.fullName,
      startupName: meeting.founder.startup.name,
      meetingLink: meeting.meetingLink,
    });
    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="signaldesk-call-${meeting.id}.ics"`,
      },
    });
  }

  const [meetings, matches] = await Promise.all([
    prisma.meeting.findMany({
      where: { userId: user.id, isArchivedFromUi: false },
      orderBy: [{ scheduledAt: "asc" }],
      include: {
        founder: { include: { startup: true } },
        match: true,
      },
    }),
    prisma.matchResult.findMany({
      where: { userId: user.id, isPastChat: false },
      orderBy: [{ totalScore: "desc" }],
      take: 40,
      include: { founder: true, startup: true },
    }),
  ]);

  const thankYouIds = meetings.map((m) => m.thankYouDraftId).filter(Boolean) as string[];
  const thankYouDrafts =
    thankYouIds.length > 0
      ? await prisma.emailDraft.findMany({ where: { id: { in: thankYouIds } } })
      : [];
  const draftMap = new Map(thankYouDrafts.map((d) => [d.id, d]));

  return NextResponse.json({
    ok: true,
    meetings: meetings.map((m) => ({
      ...m,
      thankYouDraft: m.thankYouDraftId ? draftMap.get(m.thankYouDraftId) ?? null : null,
    })),
    eligibleMatches: matches,
  });
}

const CreateMeetingSchema = z.object({
  matchId: z.string().min(1),
  title: z.string().min(2).max(160).optional(),
  scheduledAt: z.string().min(4),
  meetingLink: z.string().max(400).optional(),
  notes: z.string().max(4000).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateMeetingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Valid matchId and scheduledAt are required" }, { status: 400 });
    }

    const match = await prisma.matchResult.findFirst({
      where: { id: parsed.data.matchId, userId: user.id },
      include: { founder: true, startup: true },
    });
    if (!match) {
      return NextResponse.json({ ok: false, error: "Match not found" }, { status: 404 });
    }

    const scheduledAt = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ ok: false, error: "Invalid meeting date/time" }, { status: 400 });
    }

    const tpl =
      (await prisma.emailTemplate.findUnique({ where: { slug: "meeting-thank-you" } })) ?? {
        subjectTpl: "Thanks for the chat, {{founder.firstName}}!",
        bodyTpl:
          "Hi {{founder.firstName}},\n\nThanks for taking 15 minutes to chat about {{startup.name}} today. Really enjoyed comparing notes on {{match.topSignal}}.\n\nBest,\n{{user.firstName}}",
      };

    const rendered = await renderEmailFromTemplate({
      template: tpl,
      user,
      founder: match.founder,
      startup: match.startup,
      bridge: `Enjoyed learning more about ${match.startup.name}.`,
      match,
      enforceQuota: false,
      followUpStep: 0,
    });

    const title =
      parsed.data.title?.trim() || `15-Min Intro Chat: ${match.founder.fullName} (${match.startup.name})`;

    const thankYouDraft = await prisma.emailDraft.create({
      data: {
        userId: user.id,
        matchId: match.id,
        founderId: match.founderId,
        followUpStep: 0,
        subject: rendered.subject,
        bodyMarkdown: rendered.bodyMarkdown,
        bodyHtml: rendered.bodyHtml,
        modelUsed: "deterministic-template",
        generationMode: "DETERMINISTIC_FALLBACK",
        hallucinationPassed: true,
        wordCount: rendered.wordCount,
        attachResume: false,
        status: "READY_FOR_REVIEW",
      },
    });

    const meeting = await prisma.meeting.create({
      data: {
        userId: user.id,
        matchId: match.id,
        founderId: match.founderId,
        title,
        scheduledAt,
        meetingLink: parsed.data.meetingLink?.trim() || "https://meet.google.com/new",
        notes: parsed.data.notes?.trim() || "",
        thankYouDraftId: thankYouDraft.id,
        status: "BOOKED",
      },
      include: {
        founder: { include: { startup: true } },
        match: true,
      },
    });

    await prisma.$transaction([
      prisma.matchResult.update({
        where: { id: match.id },
        data: { pipelineStage: "MEETING_BOOKED", meetingBookedAt: scheduledAt, nextFollowUpAt: null },
      }),
      prisma.outreachEvent.create({
        data: {
          userId: user.id,
          founderId: match.founderId,
          draftId: thankYouDraft.id,
          eventType: "MEETING_LOGGED",
          channel: "meetings",
          executedAt: new Date(),
          payloadJson: { meetingId: meeting.id, scheduledAt: scheduledAt.toISOString() },
        },
      }),
    ]);

    return NextResponse.json(
      {
        ok: true,
        meeting: { ...meeting, thankYouDraft },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to create meeting" },
      { status: 500 }
    );
  }
}

const PatchMeetingSchema = z.object({
  id: z.string().min(1),
  notes: z.string().max(4000).optional(),
  meetingLink: z.string().max(400).optional(),
  isArchivedFromUi: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = PatchMeetingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid meeting update" }, { status: 400 });
    }

    const existing = await prisma.meeting.findFirst({
      where: { id: parsed.data.id, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Meeting not found" }, { status: 404 });
    }

    const updated = await prisma.meeting.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
        ...(parsed.data.meetingLink !== undefined ? { meetingLink: parsed.data.meetingLink } : {}),
        ...(parsed.data.isArchivedFromUi !== undefined
          ? { isArchivedFromUi: parsed.data.isArchivedFromUi }
          : {}),
      },
    });

    // Preserves notes & Pipeline history; removes only unsent thank-you draft if archived
    if (parsed.data.isArchivedFromUi && existing.thankYouDraftId) {
      await prisma.emailDraft.updateMany({
        where: {
          id: existing.thankYouDraftId,
          status: { in: ["QUEUED_FOR_AI", "READY_FOR_REVIEW", "PENDING_REVIEW"] },
        },
        data: { status: "CANCELLED" },
      });
    }

    return NextResponse.json({ ok: true, meeting: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update meeting" },
      { status: 500 }
    );
  }
}
