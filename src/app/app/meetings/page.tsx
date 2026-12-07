import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  MeetingsClient,
  type EligibleMatchOption,
  type MeetingItem,
} from "@/components/meetings/MeetingsClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function MeetingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.onboardingCompleted) redirect("/app/profiler");

  const [meetings, matches] = await Promise.all([
    prisma.meeting.findMany({
      where: { userId: user.id, isArchivedFromUi: false },
      orderBy: { scheduledAt: "asc" },
      include: {
        founder: { include: { startup: true } },
      },
    }),
    prisma.matchResult.findMany({
      where: { userId: user.id, isPastChat: false },
      orderBy: { totalScore: "desc" },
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

  const serializedMeetings: MeetingItem[] = meetings.map((m) => {
    const d = m.thankYouDraftId ? draftMap.get(m.thankYouDraftId) ?? null : null;
    return {
      id: m.id,
      title: m.title,
      scheduledAt: m.scheduledAt.toISOString(),
      meetingLink: m.meetingLink,
      notes: m.notes,
      thankYouDraftId: m.thankYouDraftId,
      founder: {
        id: m.founder.id,
        fullName: m.founder.fullName,
        roleTitle: m.founder.roleTitle,
        email: m.founder.email,
        startup: {
          name: m.founder.startup.name,
          stage: m.founder.startup.stage,
          city: m.founder.startup.city,
        },
      },
      thankYouDraft: d
        ? {
            id: d.id,
            subject: d.subject,
            bodyMarkdown: d.bodyMarkdown,
            status: d.status,
          }
        : null,
    };
  });

  const eligibleMatches: EligibleMatchOption[] = matches.map((m) => ({
    id: m.id,
    founder: { fullName: m.founder.fullName, roleTitle: m.founder.roleTitle },
    startup: { name: m.startup.name },
  }));

  return (
    <MeetingsClient
      initialMeetings={serializedMeetings}
      eligibleMatches={eligibleMatches}
    />
  );
}
