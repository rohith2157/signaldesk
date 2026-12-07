import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { computeMatchesForUser } from "@/lib/matcher";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const existingCount = await prisma.matchResult.count({ where: { userId: user.id } });
    if (existingCount === 0 && user.profile) {
      await computeMatchesForUser(user.id);
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const city = (searchParams.get("city") || "").trim();
    const sector = (searchParams.get("sector") || "").trim();
    const stage = (searchParams.get("stage") || "").trim();
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";
    const hideExecs = searchParams.get("hideExecs") !== "false";

    const matches = await prisma.matchResult.findMany({
      where: {
        userId: user.id,
        isPastChat: false,
        founder: {
          isOptedOut: false,
          ...(hideExecs ? { isExecutiveHidden: false, seniorityTier: { lt: 3 } } : {}),
          ...(verifiedOnly ? { emailConfidence: { gte: 85 } } : {}),
          startup: {
            ...(city && city !== "ALL" ? { city } : {}),
            ...(sector && sector !== "ALL" ? { sector } : {}),
            ...(stage && stage !== "ALL" ? { stage: stage as never } : {}),
          },
        },
      },
      orderBy: [{ totalScore: "desc" }, { rarityOverlapScore: "desc" }],
      include: {
        founder: true,
        startup: true,
      },
    });

    const filtered = search
      ? matches.filter((m) => {
          const hay = [
            m.founder.fullName,
            m.founder.roleTitle,
            m.founder.bioSummary,
            m.startup.name,
            m.startup.sector,
            m.startup.city,
            m.primaryTie || "",
            m.startup.techStack.join(" "),
          ]
            .join(" ")
            .toLowerCase();
          return hay.includes(search);
        })
      : matches;

    return NextResponse.json({
      ok: true,
      total: filtered.length,
      matches: filtered.map((m, idx) => ({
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
        matchedSignals: m.matchedSignalsJson,
        explanationSummary: m.explanationSummary,
        pipelineStage: m.pipelineStage,
        followUpStep: m.followUpStep,
        lastContactedAt: m.lastContactedAt,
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
          experienceJson: m.founder.experienceJson,
          educationJson: m.founder.educationJson,
          publicHookFacts: m.founder.publicHookFacts,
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
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to load matches" },
      { status: 500 }
    );
  }
}
