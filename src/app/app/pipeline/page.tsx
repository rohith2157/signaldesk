import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { KanbanBoardClient, type PipelineCardItem } from "@/components/pipeline/KanbanBoardClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.onboardingCompleted) redirect("/app/profiler");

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
    },
  });

  const serialized: PipelineCardItem[] = matches.map((m) => ({
    id: m.id,
    rank: m.rank,
    totalScore: m.totalScore,
    primaryTie: m.primaryTie,
    pipelineStage: m.pipelineStage,
    followUpStep: m.followUpStep,
    lastContactedAt: m.lastContactedAt ? m.lastContactedAt.toISOString() : null,
    founder: {
      id: m.founder.id,
      fullName: m.founder.fullName,
      roleTitle: m.founder.roleTitle,
      email: m.founder.email,
    },
    startup: {
      name: m.startup.name,
      sector: m.startup.sector,
      stage: m.startup.stage,
      city: m.startup.city,
    },
  }));

  return <KanbanBoardClient initialItems={serialized} />;
}
