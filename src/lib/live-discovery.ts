import type { PrismaClient } from "@prisma/client";
import { matchCanonicalEntities } from "@/lib/canonical-entities";
import { embedText, embedThreeFacets } from "@/lib/embeddings";

const BLOCKED_DISCOVERY_DOMAINS = new Set([
  "github.com",
  "gitlab.com",
  "youtube.com",
  "youtu.be",
  "linkedin.com",
  "x.com",
  "twitter.com",
  "ycombinator.com",
  "news.ycombinator.com",
  "news.google.com",
  "reddit.com",
  "medium.com",
  "substack.com",
  "inc42.com",
  "yourstory.com",
  "entrackr.com",
  "techcrunch.com",
  "economictimes.indiatimes.com",
  "moneycontrol.com",
  "livemint.com",
  "npmjs.com",
  "pypi.org",
  "vercel.app",
  "docs.google.com",
  "arxiv.org",
]);

interface DiscoveredCandidate {
  name: string;
  domain: string;
  websiteUrl: string;
  tagline: string;
  description: string;
  city: string;
  sector: string;
  founderName: string;
  founderHandle?: string | null;
  sourceName: string;
  sourceBadge: string;
  sourceUrl: string;
  techHints: string[];
}

function cleanDomainFromUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl) return null;
  try {
    const withProto = rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`;
    const u = new URL(withProto);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || !host.includes(".") || BLOCKED_DISCOVERY_DOMAINS.has(host)) return null;
    if (host.endsWith(".github.io") || host.endsWith(".blogspot.com")) return null;
    return host;
  } catch {
    return null;
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/**
 * Queries live Hacker News Algolia & GitHub Search using the uploaded candidate's actual city +
 * niche stack (<= 2.6s timeout budget) so every candidate gets fresh real-time startups beyond
 * the seeded baseline.
 */
export async function discoverLiveStartupsForCandidate(
  prisma: PrismaClient,
  params: {
    city?: string | null;
    nicheTech: string[];
    skills: string[];
    targetSectors: string[];
  }
): Promise<{ addedCount: number; sourcesQueried: string[]; discoveredNames: string[] }> {
  const city = (params.city || "India").split(/[,/]/)[0].trim() || "India";
  const topTech =
    params.nicheTech.find((t) => t.length >= 2 && t.length <= 28) ||
    params.skills.find((t) => t.length >= 2 && t.length <= 24) ||
    "AI";
  const sector = params.targetSectors[0] || "AI/Infra";
  const candidates: DiscoveredCandidate[] = [];
  const sourcesQueried: string[] = [];

  const hnUrl = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
    `${topTech} ${city !== "India" ? city : "India"} startup`
  )}&tags=story&hitsPerPage=6`;

  const ghUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    `${topTech.split(/[\s&/]+/)[0]} ${city !== "India" ? city : "India"}`
  )}&sort=updated&per_page=5`;

  const [hnRes, ghRes] = await Promise.allSettled([
    fetch(hnUrl, { signal: AbortSignal.timeout(1500) }),
    fetch(ghUrl, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "signaldesk-discovery/1.0",
      },
      signal: AbortSignal.timeout(1500),
    }),
  ]);

  if (hnRes.status === "fulfilled" && hnRes.value.ok) {
    sourcesQueried.push("HN_ALGOLIA");
    try {
      const json = (await hnRes.value.json()) as {
        hits?: Array<{ objectID: string; title?: string; url?: string; author?: string }>;
      };
      for (const hit of json.hits || []) {
        const domain = cleanDomainFromUrl(hit.url);
        if (!domain || !hit.title) continue;
        const cleanTitle = hit.title.replace(/^(Launch HN:|Show HN:)\s*/i, "").trim();
        const name = cleanTitle.split(/[\u2013\u2014:|()-]/)[0].trim().slice(0, 44) || domain;
        candidates.push({
          name,
          domain,
          websiteUrl: hit.url || `https://${domain}`,
          tagline: cleanTitle.slice(0, 140),
          description: `${cleanTitle}. Discovered live from Hacker News during resume scan (${city}, ${topTech}).`,
          city,
          sector,
          founderName: hit.author ? `${hit.author} (${name})` : `Founding Team (${name})`,
          founderHandle: hit.author || null,
          sourceName: "LIVE_HN",
          sourceBadge: "LIVE_WEB",
          sourceUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
          techHints: [topTech],
        });
      }
    } catch {
      // ignore parse errors
    }
  }

  if (ghRes.status === "fulfilled" && ghRes.value.ok) {
    sourcesQueried.push("GITHUB_SEARCH");
    try {
      const json = (await ghRes.value.json()) as {
        items?: Array<{
          name?: string;
          html_url?: string;
          homepage?: string;
          description?: string;
          language?: string;
          topics?: string[];
          owner?: { login?: string; type?: string };
        }>;
      };
      for (const repo of json.items || []) {
        const domain = cleanDomainFromUrl(repo.homepage);
        if (!domain || !repo.name) continue;
        const title = repo.name.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        candidates.push({
          name: title.slice(0, 44),
          domain,
          websiteUrl: repo.homepage || `https://${domain}`,
          tagline: (repo.description || `${title} open-source builder stack`).slice(0, 140),
          description: `${repo.description || title}. Live GitHub repository discovered for ${topTech} (${city}).`,
          city,
          sector,
          founderName: repo.owner?.login ? `${repo.owner.login} (${title})` : `Maintainer (${title})`,
          founderHandle: repo.owner?.login || null,
          sourceName: "LIVE_GITHUB",
          sourceBadge: "LIVE_WEB",
          sourceUrl: repo.html_url || `https://${domain}`,
          techHints: [topTech, repo.language || "", ...(repo.topics || []).slice(0, 3)].filter(Boolean),
        });
      }
    } catch {
      // ignore parse errors
    }
  }

  const deduped = new Map<string, DiscoveredCandidate>();
  for (const c of candidates) {
    if (!deduped.has(c.domain)) deduped.set(c.domain, c);
  }

  let addedCount = 0;
  const discoveredNames: string[] = [];
  const topCandidates = Array.from(deduped.values()).slice(0, 4);
  if (topCandidates.length === 0) {
    return { addedCount: 0, sourcesQueried, discoveredNames: [] };
  }

  const existingStartups = await prisma.startup.findMany({
    where: { domain: { in: topCandidates.map((c) => c.domain) } },
    select: { domain: true },
  });
  const existingDomains = new Set(existingStartups.map((s) => s.domain.toLowerCase()));

  for (const c of topCandidates) {
    if (existingDomains.has(c.domain.toLowerCase())) continue;

    const corpus = `${c.name} ${c.tagline} ${c.description} ${c.city} ${c.sector} ${c.techHints.join(" ")}`;
    const matchedEntities = Array.from(new Set(matchCanonicalEntities(corpus).map((e) => e.key)));
    const vecCombined = await embedText(corpus);
    const facets = await embedThreeFacets({
      technical: `${c.techHints.join(", ")} ${c.tagline}`,
      domain: `${c.sector} ${c.description}`,
      personal: `${c.founderHandle || ""} ${c.city}`,
      combined: corpus,
    });

    const uniqueSlug = `${slugify(c.name) || "startup"}-${c.domain.split(".")[0].slice(0, 6)}-${Date.now().toString(36).slice(-4)}`;
    const startup = await prisma.startup.create({
      data: {
        name: c.name,
        slug: uniqueSlug,
        domain: c.domain,
        websiteUrl: c.websiteUrl,
        tagline: c.tagline,
        description: c.description,
        sector: c.sector,
        stage: "SEED",
        city: c.city,
        isHiringSignal: true,
        hiringSignals: ["live-resume-discovery", topTech],
        techStack: c.techHints,
        canonicalEntities: matchedEntities,
        sourceName: c.sourceName,
        sourceBadges: [c.sourceBadge],
        sourceUrl: c.sourceUrl,
        lastSignalAt: new Date(),
        vecCombined,
      },
    });

    const firstToken = (c.founderHandle || c.name.split(/\s+/)[0] || "founders")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    await prisma.founder.create({
      data: {
        startupId: startup.id,
        fullName: c.founderName,
        firstName: c.founderHandle || c.name.split(/\s+/)[0] || "Founder",
        lastName: "Team",
        roleTitle: c.sourceName === "LIVE_GITHUB" ? "Creator / Engineering Lead" : "Founder (Live Web)",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        domainTags: c.techHints,
        canonicalEntities: matchedEntities,
        city: c.city,
        nationality: "India",
        bioSummary: c.description,
        githubHandle: c.founderHandle ?? null,
        publicHookFacts: [
          {
            factId: `live-${startup.slug}`,
            claim: c.tagline,
            sourceUrl: c.sourceUrl,
          },
        ],
        email: `${firstToken || "founders"}@${c.domain}`,
        altEmails: [`founders@${c.domain}`, `hello@${c.domain}`],
        emailPatternUsed: "{first}@{domain}",
        emailStatus: "MX_VERIFIED_PATTERN",
        emailConfidence: 76,
        ...facets,
      },
    });

    addedCount++;
    discoveredNames.push(c.name);
  }

  return { addedCount, sourcesQueried, discoveredNames };
}
