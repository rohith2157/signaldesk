import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { computeMatchesForUser } from "@/lib/matcher";
import { PeopleDirectoryClient } from "@/components/people/PeopleDirectoryClient";
import type { PeopleMatchRow } from "@/components/people/FounderProfileDrawer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.onboardingCompleted) redirect("/app/profiler");

  const count = await prisma.matchResult.count({ where: { userId: user.id } });
  if (count === 0 && user.profile) {
    await computeMatchesForUser(user.id);
  }

  const rawMatches = await prisma.matchResult.findMany({
    where: {
      userId: user.id,
      isPastChat: false,
      founder: { isOptedOut: false },
    },
    orderBy: [{ totalScore: "desc" }, { rarityOverlapScore: "desc" }],
    include: {
      founder: true,
      startup: true,
    },
  });

  const serialized: PeopleMatchRow[] = rawMatches.map((m, idx) => ({
    id: m.id,
    rank: m.rank || idx + 1,
    totalScore: m.totalScore,
    rrfScore: m.rrfScore,
    semanticScore: m.semanticScore,
    bm25Score: m.bm25Score,
    rarityOverlapScore: m.rarityOverlapScore,
    hiringIntentScore: m.hiringIntentScore,
    stagePropensityScore: m.stagePropensityScore,
    primaryTie: m.primaryTie,
    tieCount: m.tieCount,
    matchedSignals: Array.isArray(m.matchedSignalsJson)
      ? (m.matchedSignalsJson as unknown as PeopleMatchRow["matchedSignals"])
      : [],
    explanationSummary: m.explanationSummary,
    pipelineStage: m.pipelineStage,
    lastContactedAt: m.lastContactedAt ? m.lastContactedAt.toISOString() : null,
    founder: {
      id: m.founder.id,
      fullName: m.founder.fullName,
      firstName: m.founder.firstName,
      lastName: m.founder.lastName,
      roleTitle: m.founder.roleTitle,
      seniorityTier: m.founder.seniorityTier,
      archetype: m.founder.archetype,
      isExecutiveHidden: m.founder.isExecutiveHidden,
      city: m.founder.city,
      homeCity: m.founder.homeCity,
      highSchool: m.founder.highSchool,
      languages: m.founder.languages,
      bioSummary: m.founder.bioSummary,
      experienceJson: Array.isArray(m.founder.experienceJson)
        ? (m.founder.experienceJson as Array<{ company: string; role: string; period: string }>)
        : [],
      educationJson: Array.isArray(m.founder.educationJson)
        ? (m.founder.educationJson as Array<{ school: string; degree: string; year: string }>)
        : [],
      publicHookFacts: Array.isArray(m.founder.publicHookFacts)
        ? (m.founder.publicHookFacts as Array<{ factId: string; claim: string; sourceUrl: string }>)
        : [],
      linkedinUrl: m.founder.linkedinUrl,
      githubHandle: m.founder.githubHandle,
      xHandle: m.founder.xHandle,
      email: m.founder.email,
      altEmails: m.founder.altEmails,
      emailPatternUsed: m.founder.emailPatternUsed,
      emailStatus: m.founder.emailStatus,
      emailConfidence: m.founder.emailConfidence,
      mxHost: m.founder.mxHost,
      isCatchAll: m.founder.isCatchAll,
      smtpCheckDetail: m.founder.smtpCheckDetail,
    },
    startup: {
      id: m.startup.id,
      name: m.startup.name,
      slug: m.startup.slug,
      domain: m.startup.domain,
      websiteUrl: m.startup.websiteUrl,
      tagline: m.startup.tagline,
      description: m.startup.description,
      sector: m.startup.sector,
      subSector: m.startup.subSector,
      stage: m.startup.stage,
      city: m.startup.city,
      headcountRange: m.startup.headcountRange,
      acceleratorBatch: m.startup.acceleratorBatch,
      fundingSummary: m.startup.fundingSummary,
      isHiringSignal: m.startup.isHiringSignal,
      hiringSignals: m.startup.hiringSignals,
      techStack: m.startup.techStack,
      sourceBadges: m.startup.sourceBadges,
      sourceUrl: m.startup.sourceUrl,
    },
  }));

  return (
    <PeopleDirectoryClient
      initialMatches={serialized}
      userSummary={{
        fullName: user.fullName,
        school: user.profile?.collegeRaw ?? null,
      }}
    />
  );
}
