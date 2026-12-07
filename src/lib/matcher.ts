import { Prisma, type StartupStage } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  CATEGORY_WEIGHTS,
  ROUTINE_SKILLS,
  getCanonicalSeedItem,
  matchCanonicalEntities,
} from "@/lib/canonical-entities";
import { dotCosine, embedThreeFacets } from "@/lib/embeddings";

export interface MatchedSignalItem {
  key: string;
  category: string;
  token: string;
  weight: number;
  idf: number;
  rarityScore: number;
  userEvidence: string;
  founderEvidence: string;
}

export interface MatchTopItem {
  matchId: string;
  rank: number;
  founderId: string;
  founderName: string;
  roleTitle: string;
  seniorityTier: number;
  startupId: string;
  startupName: string;
  stage: StartupStage;
  city: string;
  email: string | null;
  emailConfidence: number;
  totalScore: number;
  rarityOverlapScore: number;
  semanticScore: number;
  hiringIntentScore: number;
  stagePropensityScore: number;
  primaryTie: string | null;
  tieCount: number;
  matchedSignals: MatchedSignalItem[];
  explanationSummary: string;
}

export interface ComputeMatchesResult {
  count: number;
  durationMs: number;
  skippedPastChats: number;
  top5: MatchTopItem[];
}

const STAGE_PROPENSITY: Record<StartupStage, number> = {
  PRE_SEED: 1.0,
  SEED: 1.0,
  SERIES_A: 0.85,
  BOOTSTRAPPED: 0.8,
  SERIES_B_PLUS: 0.5,
  GROWTH: 0.25,
};

function normalizeMatchText(raw: string | null | undefined): string {
  return (raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeLexical(raw: string): Set<string> {
  const out = new Set<string>();
  for (const tok of normalizeMatchText(raw).split(" ")) {
    if (tok.length >= 2 && !ROUTINE_SKILLS.has(tok)) {
      out.add(tok);
    }
  }
  return out;
}

function jaccardBm25Proxy(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let hits = 0;
  for (const tok of a) {
    if (b.has(tok)) hits++;
  }
  return hits / Math.sqrt(a.size * b.size);
}

function isPastChatMatch(
  founder: { id: string; fullName: string },
  startupName: string,
  pastChats: Array<{
    matchedFounderId: string | null;
    rawName: string;
    rawFirm: string | null;
  }>
): boolean {
  const normFounder = normalizeMatchText(founder.fullName);
  const normStartup = normalizeMatchText(startupName);

  for (const entry of pastChats) {
    if (entry.matchedFounderId && entry.matchedFounderId === founder.id) {
      return true;
    }
    const normEntryName = normalizeMatchText(entry.rawName);
    if (!normEntryName) continue;

    const nameMatches =
      normEntryName === normFounder ||
      (normEntryName.length >= 5 && normFounder.includes(normEntryName)) ||
      (normFounder.length >= 5 && normEntryName.includes(normFounder));

    if (!nameMatches) continue;

    if (!entry.rawFirm || !entry.rawFirm.trim()) {
      return true;
    }
    const normFirm = normalizeMatchText(entry.rawFirm);
    if (normStartup.includes(normFirm) || normFirm.includes(normStartup)) {
      return true;
    }
  }
  return false;
}

function isRoutineCanonicalKey(key: string, canonicalName: string): boolean {
  const bareKey = key.replace(/^[a-z]+:/, "").replace(/_/g, " ").toLowerCase();
  const bareName = canonicalName.toLowerCase();
  return ROUTINE_SKILLS.has(bareKey) || ROUTINE_SKILLS.has(bareName);
}

/**
 * Computes bilateral rarity-weighted IDF affinity + 3-facet dotCosine + hiringIntent
 * matches for a candidate across all active founders, excluding PastChatEntry names,
 * and persists ranked `MatchResult` rows in PostgreSQL.
 */
export async function computeMatchesForUser(userId: string): Promise<ComputeMatchesResult> {
  const startedAt = Date.now();

  const [user, founders, canonicalRows, pastChats, existingMatches] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    }),
    prisma.founder.findMany({
      where: { isOptedOut: false },
      include: { startup: true },
    }),
    prisma.canonicalEntity.findMany(),
    prisma.pastChatEntry.findMany({
      where: { userId },
      select: { id: true, matchedFounderId: true, rawName: true, rawFirm: true },
    }),
    prisma.matchResult.findMany({
      where: { userId },
      select: {
        id: true,
        founderId: true,
        isPastChat: true,
        pipelineStage: true,
        followUpStep: true,
        notes: true,
      },
    }),
  ]);

  if (!user || !user.profile) {
    throw new Error(`UserProfile not found for userId=${userId}`);
  }

  const profile = user.profile;

  // Ensure 3-facet 384-d embeddings exist on UserProfile
  let vecTechnical = profile.vecTechnical;
  let vecDomain = profile.vecDomain;
  let vecPersonal = profile.vecPersonal;
  let vecCombined = profile.vecCombined;

  if (
    vecCombined.length !== 384 ||
    vecTechnical.length !== 384 ||
    vecDomain.length !== 384 ||
    vecPersonal.length !== 384
  ) {
    const projectFacts = Array.isArray(profile.projectsJson)
      ? (profile.projectsJson as Array<{ name?: string; title?: string; oneLineFact?: string; summary?: string }>)
          .map((p) => `${p.name || p.title || ""} ${p.oneLineFact || p.summary || ""}`)
          .join(" ")
      : "";

    const facets = await embedThreeFacets({
      technical: `${profile.skills.join(", ")} ${projectFacts}`.trim() || profile.resumeRawText,
      domain: `${profile.targetSectors.join(", ")} ${profile.targetRoles.join(", ")} ${profile.headline || ""}`.trim(),
      personal: `${profile.collegeRaw || ""} ${profile.homeCity || ""} ${profile.highSchool || ""} ${profile.outsideWorkBio || ""} ${profile.clubsAndLeadership.join(", ")} ${profile.hobbiesAndActivities.join(", ")} ${profile.languages.join(", ")}`.trim(),
      combined: profile.resumeRawText || `${user.fullName} ${profile.headline || ""}`,
    });

    vecCombined = facets.vecCombined;
    vecTechnical = facets.vecTechnical;
    vecDomain = facets.vecDomain;
    vecPersonal = facets.vecPersonal;

    await prisma.userProfile.update({
      where: { id: profile.id },
      data: facets,
    });
  }

  // Build candidate canonical entity set from stored keys + deterministic text extraction
  const userProfileCorpus = [
    profile.collegeRaw || "",
    profile.collegeCanonical || "",
    profile.highSchool || "",
    profile.homeCity || "",
    profile.currentCity || "",
    profile.outsideWorkBio || "",
    profile.skills.join(" "),
    profile.pastCompanies.join(" "),
    profile.activities.join(" "),
    profile.clubsAndLeadership.join(" "),
    profile.hobbiesAndActivities.join(" "),
    profile.achievements.join(" "),
    profile.languages.join(" "),
    profile.targetSectors.join(" "),
    profile.resumeRawText,
  ].join(" ");

  const extractedUserEntities = matchCanonicalEntities(userProfileCorpus);
  const userEntitySet = new Set<string>([
    ...profile.canonicalEntities,
    ...(profile.collegeCanonical ? [profile.collegeCanonical] : []),
    ...profile.pastCompanies,
    ...extractedUserEntities.map((e) => e.key),
  ]);

  const userLexical = tokenizeLexical(userProfileCorpus);

  // Build canonical dictionary lookup + corpus documentFrequency fallback
  const canonByKey = new Map(canonicalRows.map((c) => [c.key, c]));
  const observedDf = new Map<string, number>();
  for (const f of founders) {
    const fKeys = new Set([
      ...f.canonicalEntities,
      ...f.educationTags,
      ...f.pastCompanyTags,
      ...f.startup.canonicalEntities,
    ]);
    for (const k of fKeys) {
      observedDf.set(k, (observedDf.get(k) || 0) + 1);
    }
  }

  const totalFoundersN = Math.max(founders.length, 1);
  const existingByFounder = new Map(existingMatches.map((m) => [m.founderId, m]));

  const pastChatFounderIdsToMark: string[] = [];
  let skippedPastChats = 0;

  interface ScoredCandidate {
    founder: (typeof founders)[number];
    totalScore: number;
    rrfScore: number;
    semanticScore: number;
    bm25Score: number;
    rarityOverlapScore: number;
    hiringIntentScore: number;
    stagePropensityScore: number;
    matchedSignals: MatchedSignalItem[];
    primaryTie: string | null;
    tieCount: number;
    explanationSummary: string;
    rankDense: number;
    rankBm25: number;
    rankRare: number;
  }

  const rawScored: ScoredCandidate[] = [];

  for (const founder of founders) {
    const existing = existingByFounder.get(founder.id);
    const inPastChats =
      existing?.isPastChat ||
      isPastChatMatch(founder, founder.startup.name, pastChats);

    if (inPastChats) {
      skippedPastChats++;
      if (existing && !existing.isPastChat) {
        pastChatFounderIdsToMark.push(existing.id);
      }
      continue;
    }

    // 1. Bilateral Rarity-Weighted IDF Affinity
    const founderKeys = new Set<string>([
      ...founder.canonicalEntities,
      ...founder.educationTags,
      ...founder.pastCompanyTags,
      ...founder.startup.canonicalEntities,
    ]);
    // Also detect language tags if stored as plain strings like "Telugu"
    for (const lang of founder.languages) {
      const langKey = `lang:${lang.trim().toLowerCase()}`;
      if (canonByKey.has(langKey) || getCanonicalSeedItem(langKey)) {
        founderKeys.add(langKey);
      }
    }
    for (const lang of profile.languages) {
      const langKey = `lang:${lang.trim().toLowerCase()}`;
      if (canonByKey.has(langKey) || getCanonicalSeedItem(langKey)) {
        userEntitySet.add(langKey);
      }
    }

    const signals: MatchedSignalItem[] = [];
    let rawAffinity = 0;

    for (const key of founderKeys) {
      if (!userEntitySet.has(key)) continue;
      const dbCanon = canonByKey.get(key);
      const seedCanon = getCanonicalSeedItem(key);
      const category = dbCanon?.category ?? seedCanon?.category ?? "SECTOR";
      const canonicalName =
        dbCanon?.canonicalName ??
        seedCanon?.canonicalName ??
        key.replace(/^[a-z]+:/, "").replace(/_/g, " ");

      if (isRoutineCanonicalKey(key, canonicalName)) continue;

      const weight = dbCanon?.weight ?? seedCanon?.weight ?? CATEGORY_WEIGHTS[category] ?? 1.5;
      const df = Math.max(1, dbCanon?.documentFrequency ?? observedDf.get(key) ?? 1);
      const idf = Math.log(1 + totalFoundersN / (1 + df));
      const rarityScore = Number((weight * idf).toFixed(4));
      rawAffinity += rarityScore;

      signals.push({
        key,
        category,
        token: canonicalName,
        weight,
        idf: Number(idf.toFixed(4)),
        rarityScore,
        userEvidence:
          category === "UNIVERSITY"
            ? profile.collegeRaw || canonicalName
            : category === "HOMETOWN" || category === "CITY"
              ? profile.homeCity || profile.currentCity || canonicalName
              : canonicalName,
        founderEvidence:
          category === "UNIVERSITY"
            ? `${founder.fullName} (${canonicalName})`
            : `${founder.startup.name} · ${canonicalName}`,
      });
    }

    // Direct high-school string match bonus if not already in canonical entities
    if (
      profile.highSchool &&
      founder.highSchool &&
      normalizeMatchText(profile.highSchool) === normalizeMatchText(founder.highSchool) &&
      !signals.some((s) => s.category === "HIGH_SCHOOL")
    ) {
      const idf = Math.log(1 + totalFoundersN / 2);
      const rarityScore = Number((CATEGORY_WEIGHTS.HIGH_SCHOOL * idf).toFixed(4));
      rawAffinity += rarityScore;
      signals.push({
        key: `hs:${normalizeMatchText(profile.highSchool)}`,
        category: "HIGH_SCHOOL",
        token: profile.highSchool,
        weight: CATEGORY_WEIGHTS.HIGH_SCHOOL,
        idf: Number(idf.toFixed(4)),
        rarityScore,
        userEvidence: profile.highSchool,
        founderEvidence: founder.highSchool,
      });
    }

    signals.sort((a, b) => b.rarityScore - a.rarityScore);
    const rarityOverlapScore = rawAffinity > 0 ? Math.min(1, 1 - Math.exp(-rawAffinity / 14)) : 0;

    // 2. 3-Facet dotCosine Semantic Similarity (0.5*technical + 0.3*domain + 0.2*personal)
    const fTech = founder.vecTechnical.length === 384 ? founder.vecTechnical : founder.vecCombined;
    const fDom =
      founder.vecDomain.length === 384
        ? founder.vecDomain
        : founder.startup.vecCombined.length === 384
          ? founder.startup.vecCombined
          : founder.vecCombined;
    const fPers = founder.vecPersonal.length === 384 ? founder.vecPersonal : founder.vecCombined;

    const simTech = dotCosine(vecTechnical, fTech);
    const simDomain = dotCosine(vecDomain, fDom);
    const simPersonal = dotCosine(vecPersonal, fPers);
    const semanticScore = Math.min(1, Math.max(0, 0.5 * simTech + 0.3 * simDomain + 0.2 * simPersonal));

    // 3. Lexical BM25-proxy score
    const founderCorpus = [
      founder.fullName,
      founder.roleTitle,
      founder.bioSummary,
      founder.city || "",
      founder.homeCity || "",
      founder.startup.name,
      founder.startup.tagline,
      founder.startup.sector,
      founder.startup.subSector || "",
      founder.startup.techStack.join(" "),
      founder.startup.hiringSignals.join(" "),
    ].join(" ");
    const bm25Score = Math.min(1, jaccardBm25Proxy(userLexical, tokenizeLexical(founderCorpus)) * 2.2);

    // 4. Hiring Intent + Stage Propensity
    let hiringIntentScore = 0;
    if (founder.startup.isHiringSignal) hiringIntentScore += 0.45;
    if (founder.seniorityTier === 1) hiringIntentScore += 0.35;
    else if (founder.seniorityTier === 2) hiringIntentScore += 0.15;
    if (founder.emailConfidence >= 90) hiringIntentScore += 0.2;
    else if (founder.emailConfidence >= 75) hiringIntentScore += 0.1;
    hiringIntentScore = Math.min(1, hiringIntentScore);

    const stagePropensityScore = STAGE_PROPENSITY[founder.startup.stage] ?? 0.6;

    // Composite bilateral score
    const totalScore = Number(
      (
        0.4 * rarityOverlapScore +
        0.35 * semanticScore +
        0.15 * hiringIntentScore +
        0.1 * stagePropensityScore
      ).toFixed(4)
    );

    const primaryTie = signals[0]?.token ?? null;
    const tieCount = signals.length;
    const explanationParts = [
      primaryTie ? `Strongest tie: ${primaryTie}` : `Semantic sector fit (${founder.startup.sector})`,
      tieCount > 1 ? `+${tieCount - 1} more shared ties` : null,
      founder.startup.isHiringSignal ? "Actively hiring" : null,
      founder.seniorityTier === 1 ? "Decision-maker" : null,
    ].filter(Boolean);

    rawScored.push({
      founder,
      totalScore,
      rrfScore: 0,
      semanticScore: Number(semanticScore.toFixed(4)),
      bm25Score: Number(bm25Score.toFixed(4)),
      rarityOverlapScore: Number(rarityOverlapScore.toFixed(4)),
      hiringIntentScore: Number(hiringIntentScore.toFixed(4)),
      stagePropensityScore: Number(stagePropensityScore.toFixed(4)),
      matchedSignals: signals.slice(0, 10),
      primaryTie,
      tieCount,
      explanationSummary: explanationParts.join(" · "),
      rankDense: 1,
      rankBm25: 1,
      rankRare: 1,
    });
  }

  // Assign component ranks for RRF(k=60)
  const byDense = [...rawScored].sort((a, b) => b.semanticScore - a.semanticScore);
  byDense.forEach((item, idx) => {
    item.rankDense = idx + 1;
  });
  const byBm25 = [...rawScored].sort((a, b) => b.bm25Score - a.bm25Score);
  byBm25.forEach((item, idx) => {
    item.rankBm25 = idx + 1;
  });
  const byRare = [...rawScored].sort((a, b) => b.rarityOverlapScore - a.rarityOverlapScore);
  byRare.forEach((item, idx) => {
    item.rankRare = idx + 1;
  });

  for (const item of rawScored) {
    const rawRrf =
      0.4 / (60 + item.rankDense) +
      0.35 / (60 + item.rankRare) +
      0.25 / (60 + item.rankBm25);
    item.rrfScore = Number((rawRrf * 61).toFixed(4));
  }

  // Final deterministic ranking by totalScore descending
  rawScored.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.rarityOverlapScore !== a.rarityOverlapScore) return b.rarityOverlapScore - a.rarityOverlapScore;
    return b.semanticScore - a.semanticScore;
  });

  // Upsert MatchResult rows in a single atomic transaction
  const toCreate: Prisma.MatchResultCreateManyInput[] = [];
  const toUpdate: Array<{
    id: string;
    rank: number;
    startupId: string;
    totalScore: number;
    rrfScore: number;
    semanticScore: number;
    bm25Score: number;
    rarityOverlapScore: number;
    hiringIntentScore: number;
    stagePropensityScore: number;
    matchedSignalsJson: string;
    primaryTie: string | null;
    tieCount: number;
    explanationSummary: string;
  }> = [];

  rawScored.forEach((item, idx) => {
    const rank = idx + 1;
    const existing = existingByFounder.get(item.founder.id);
    if (!existing) {
      toCreate.push({
        userId,
        founderId: item.founder.id,
        startupId: item.founder.startupId,
        rank,
        totalScore: item.totalScore,
        rrfScore: item.rrfScore,
        semanticScore: item.semanticScore,
        bm25Score: item.bm25Score,
        rarityOverlapScore: item.rarityOverlapScore,
        hiringIntentScore: item.hiringIntentScore,
        stagePropensityScore: item.stagePropensityScore,
        matchedSignalsJson: item.matchedSignals as unknown as Prisma.InputJsonValue,
        primaryTie: item.primaryTie,
        tieCount: item.tieCount,
        explanationSummary: item.explanationSummary,
        isPastChat: false,
        pipelineStage: "DISCOVERED",
        followUpStep: 0,
      });
    } else {
      toUpdate.push({
        id: existing.id,
        rank,
        startupId: item.founder.startupId,
        totalScore: item.totalScore,
        rrfScore: item.rrfScore,
        semanticScore: item.semanticScore,
        bm25Score: item.bm25Score,
        rarityOverlapScore: item.rarityOverlapScore,
        hiringIntentScore: item.hiringIntentScore,
        stagePropensityScore: item.stagePropensityScore,
        matchedSignalsJson: JSON.stringify(item.matchedSignals),
        primaryTie: item.primaryTie,
        tieCount: item.tieCount,
        explanationSummary: item.explanationSummary,
      });
    }
  });

  await prisma.$transaction(async (tx) => {
    if (pastChatFounderIdsToMark.length > 0) {
      await tx.matchResult.updateMany({
        where: { id: { in: pastChatFounderIdsToMark } },
        data: { isPastChat: true, pipelineStage: "COMPLETED", rank: 0 },
      });
    }

    if (toCreate.length > 0) {
      await tx.matchResult.createMany({
        data: toCreate,
        skipDuplicates: true,
      });
    }

    if (toUpdate.length > 0) {
      const nowTs = new Date();
      const valuesSql = Prisma.join(
        toUpdate.map(
          (u) =>
            Prisma.sql`(${u.id}, ${u.rank}::integer, ${u.startupId}, ${u.totalScore}::double precision, ${u.rrfScore}::double precision, ${u.semanticScore}::double precision, ${u.bm25Score}::double precision, ${u.rarityOverlapScore}::double precision, ${u.hiringIntentScore}::double precision, ${u.stagePropensityScore}::double precision, ${u.matchedSignalsJson}::jsonb, ${u.primaryTie}, ${u.tieCount}::integer, ${u.explanationSummary}, ${nowTs}::timestamp)`
        )
      );

      await tx.$executeRaw`
        UPDATE "MatchResult" AS m
        SET
          "rank" = v."rank",
          "startupId" = v."startupId",
          "totalScore" = v."totalScore",
          "rrfScore" = v."rrfScore",
          "semanticScore" = v."semanticScore",
          "bm25Score" = v."bm25Score",
          "rarityOverlapScore" = v."rarityOverlapScore",
          "hiringIntentScore" = v."hiringIntentScore",
          "stagePropensityScore" = v."stagePropensityScore",
          "matchedSignalsJson" = v."matchedSignalsJson",
          "primaryTie" = v."primaryTie",
          "tieCount" = v."tieCount",
          "explanationSummary" = v."explanationSummary",
          "updatedAt" = v."updatedAt"
        FROM (VALUES ${valuesSql}) AS v(
          "id", "rank", "startupId", "totalScore", "rrfScore", "semanticScore",
          "bm25Score", "rarityOverlapScore", "hiringIntentScore", "stagePropensityScore",
          "matchedSignalsJson", "primaryTie", "tieCount", "explanationSummary", "updatedAt"
        )
        WHERE m."id" = v."id"
      `;
    }
  });

  const top5Slice = rawScored.slice(0, 5);
  const persistedTop5 =
    top5Slice.length > 0
      ? await prisma.matchResult.findMany({
          where: {
            userId,
            founderId: { in: top5Slice.map((t) => t.founder.id) },
          },
          select: { id: true, founderId: true },
        })
      : [];

  const matchIdByFounder = new Map(persistedTop5.map((m) => [m.founderId, m.id]));
  const durationMs = Date.now() - startedAt;

  await prisma.outreachEvent.create({
    data: {
      userId,
      eventType: "MATCH_COMPUTED",
      channel: "system",
      executedAt: new Date(),
      payloadJson: {
        count: rawScored.length,
        skippedPastChats,
        durationMs,
      },
    },
  });

  const top5: MatchTopItem[] = top5Slice.map((item, idx) => ({
    matchId: matchIdByFounder.get(item.founder.id) ?? "",
    rank: idx + 1,
    founderId: item.founder.id,
    founderName: item.founder.fullName,
    roleTitle: item.founder.roleTitle,
    seniorityTier: item.founder.seniorityTier,
    startupId: item.founder.startupId,
    startupName: item.founder.startup.name,
    stage: item.founder.startup.stage,
    city: item.founder.startup.city,
    email: item.founder.email,
    emailConfidence: item.founder.emailConfidence,
    totalScore: item.totalScore,
    rarityOverlapScore: item.rarityOverlapScore,
    semanticScore: item.semanticScore,
    hiringIntentScore: item.hiringIntentScore,
    stagePropensityScore: item.stagePropensityScore,
    primaryTie: item.primaryTie,
    tieCount: item.tieCount,
    matchedSignals: item.matchedSignals,
    explanationSummary: item.explanationSummary,
  }));

  return {
    count: rawScored.length,
    durationMs,
    skippedPastChats,
    top5,
  };
}
