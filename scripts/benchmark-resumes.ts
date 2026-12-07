import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import prisma from "@/lib/prisma";
import {
  extractCandidateProfile,
  parseResumePdfBuffer,
  scrubPiiForLlm,
  type ExtractedCandidateFacts,
} from "@/lib/ai/extract-profile";
import {
  auditConnectionSentence,
  renderEmailFromTemplate,
  synthesizeBridge,
} from "@/lib/ai/draft-generator";
import {
  embedThreeFacets,
  getEmbeddingBackend,
  warmUpEmbeddings,
} from "@/lib/embeddings";
import { computeMatchesForUser, type MatchTopItem } from "@/lib/matcher";
import { sendEmailSafe } from "@/lib/mail/mailer";
import {
  dispatchDueOutboxEmails,
  processDueFollowUps,
  processNextQueuedDraft,
} from "@/worker/scheduler";

const RESUME_SPECS = [
  {
    id: "rohith" as const,
    label: "Maheshwaram Rohith",
    email: "bench-rohith@mapped.in",
    pdfPath: "C:\\Users\\Rohith\\Downloads\\resume\\Maheshwaram_Rohith_Resume.pdf",
    hometown: "Hyderabad, Telangana",
    highSchool: "Narayana Junior College, Hyderabad",
    outsideWorkBio:
      "Swecha / Viswam.AI open-source contributor, Avinya Hackathon winner, Smart India Hackathon (SIH) finalist, LeetCode 1000+ problems, Telugu & Hindi.",
    targetRoles: ["Founding Engineer", "Full-Stack AI Intern"],
    targetSectors: ["AI/Infra", "DevTools", "FinTech"],
  },
  {
    id: "dheeraj" as const,
    label: "Kandoji Dheeraj",
    email: "bench-dheeraj@mapped.in",
    pdfPath: "C:\\Users\\Rohith\\Downloads\\resume\\Kandoji_Dheeraj_Resume.pdf",
    hometown: "Hyderabad, India",
    highSchool: "",
    outsideWorkBio:
      "Winner at Avinya 2K26 (Phycraft Rapier2D physics), VisionOva 2.0 FinTech 1st Place, Antigravity MCP Bridge open-source maintainer, PrepConnect LiveKit voice AI, LeetCode 1000+ (1600+ rating).",
    targetRoles: ["Founding Engineer", "AI & Full-Stack Intern"],
    targetSectors: ["AI/Infra", "DevTools", "FinTech"],
  },
];

interface ResumeRun1Result {
  id: string;
  label: string;
  pdfBytes: number;
  pdfSha256: string;
  parsedChars: number;
  parseMs: number;
  extractMs: number;
  embedFacetMs: number;
  embeddingBackend: string;
  rankingMs: number;
  matchCount: number;
  facts: {
    fullName: string;
    school: string | null;
    collegeCanonical: string | null;
    graduationYear: number | null;
    degreeMajor: string | null;
    hometown: string | null;
    highSchool: string | null;
    nicheTech: string[];
    routineSkills: string[];
    projects: Array<{ name: string; oneLineFact: string }>;
    clubsAndLeadership: string[];
    hobbiesAndActivities: string[];
    achievements: string[];
    canonicalEntities: string[];
    generationMode: string;
  };
  top5: Array<{
    rank: number;
    matchId: string;
    founderId: string;
    founderName: string;
    roleTitle: string;
    startupName: string;
    stage: string;
    city: string;
    email: string | null;
    emailConfidence: number;
    totalScore: number;
    rarityOverlapScore: number;
    semanticScore: number;
    hiringIntentScore: number;
    primaryTie: string | null;
    tieCount: number;
    sharedTieTokens: string[];
  }>;
  draftBenchmarks: Array<{
    founderName: string;
    startupName: string;
    draftMs: number;
    generationMode: string;
    modelUsed: string;
    wordCount: number;
    hallucinationPassed: boolean;
    slopScore: number;
    subject: string;
    aiConnection: string;
  }>;
  draftAvgMs: number;
  factScorePassRatePct: number;
  antiSlopPassRatePct: number;
}

async function upsertBenchmarkUser(
  spec: (typeof RESUME_SPECS)[number],
  facts: ExtractedCandidateFacts,
  facets: {
    vecCombined: number[];
    vecTechnical: number[];
    vecDomain: number[];
    vecPersonal: number[];
  },
  resumeHash: string
): Promise<string> {
  const existing = await prisma.user.findUnique({ where: { email: spec.email } });
  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName: facts.fullName || spec.label,
          firstName: facts.firstName || spec.label.split(" ")[0],
          isDemoAccount: false,
          onboardingCompleted: true,
          safeModeEnabled: true,
        },
      })
    : await prisma.user.create({
        data: {
          email: spec.email,
          fullName: facts.fullName || spec.label,
          firstName: facts.firstName || spec.label.split(" ")[0],
          isDemoAccount: false,
          onboardingCompleted: true,
          safeModeEnabled: true,
          senderSignature: `Best,\n${facts.firstName || spec.label.split(" ")[0]}`,
        },
      });

  const profileData = {
    headline: `${spec.targetRoles[0]} · ${facts.school || "Anurag University"}`,
    collegeCanonical: facts.collegeCanonical,
    collegeRaw: facts.school,
    graduationYear: facts.graduationYear,
    degreeMajor: facts.degreeMajor,
    highSchool: facts.highSchool || spec.highSchool,
    homeCity: facts.hometown || spec.hometown,
    currentCity: "Hyderabad",
    nationality: "India",
    languages: facts.languages,
    outsideWorkBio: spec.outsideWorkBio,
    resumeFileName: path.basename(spec.pdfPath),
    resumeFileHash: resumeHash,
    resumeRawText: facts.scrubbedText,
    extractedFactsJson: facts as unknown as object,
    skills: facts.skills,
    pastCompanies: facts.pastCompanies,
    projectsJson: facts.projects as unknown as object,
    activities: [...facts.clubsAndLeadership, ...facts.hobbiesAndActivities],
    clubsAndLeadership: facts.clubsAndLeadership,
    hobbiesAndActivities: facts.hobbiesAndActivities,
    achievements: facts.achievements,
    targetRoles: spec.targetRoles,
    targetSectors: facts.targetSectors.length ? facts.targetSectors : spec.targetSectors,
    targetStages: ["PRE_SEED", "SEED", "SERIES_A"] as never,
    targetCities: ["Hyderabad", "Bengaluru", "Delhi NCR"],
    canonicalEntities: facts.canonicalEntities,
    ...facets,
  };

  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: profileData,
    create: { userId: user.id, ...profileData },
  });

  return user.id;
}

async function cleanupBenchmarkUsers(userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  await prisma.emailDraft.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.outreachEvent.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.usageLedger.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.matchResult.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
}

async function runBenchmark() {
  const prevOllamaDisabled = process.env.OLLAMA_DISABLED;
  const createdUserIds: string[] = [];

  try {
    // Verify real PDFs exist before starting
    for (const spec of RESUME_SPECS) {
      if (!fs.existsSync(spec.pdfPath)) {
        throw new Error(`Real resume PDF not found: ${spec.pdfPath}`);
      }
    }

    // Measure cold ONNX warmup of Xenova/bge-small-en-v1.5
    const tCold0 = performance.now();
    const warmupBackend = await warmUpEmbeddings();
    const bgeColdWarmupMs = Number((performance.now() - tCold0).toFixed(2));

    // =========================================================================
    // RUN 1: Cold Deterministic Baseline (OLLAMA_DISABLED=true)
    // =========================================================================
    process.env.OLLAMA_DISABLED = "true";
    const run1Results: ResumeRun1Result[] = [];
    const contextByUser: Array<{
      spec: (typeof RESUME_SPECS)[number];
      userId: string;
      resumeText: string;
      facts: ExtractedCandidateFacts;
      top5: MatchTopItem[];
    }> = [];

    for (let i = 0; i < RESUME_SPECS.length; i++) {
      const spec = RESUME_SPECS[i];
      const pdfBuf = fs.readFileSync(spec.pdfPath);
      const pdfSha256 = crypto.createHash("sha256").update(pdfBuf).digest("hex");

      const tParse0 = performance.now();
      const resumeText = await parseResumePdfBuffer(pdfBuf);
      const parseMs = Number((performance.now() - tParse0).toFixed(2));

      const tExtract0 = performance.now();
      const facts = await extractCandidateProfile({
        resumeText,
        hometown: spec.hometown,
        highSchool: spec.highSchool,
        outsideWorkBio: spec.outsideWorkBio,
        targetRoles: spec.targetRoles,
        targetSectors: spec.targetSectors,
        skipOllama: true,
      });
      const extractMs = Number((performance.now() - tExtract0).toFixed(2));

      const projectFactsText = facts.projects.map((p) => `${p.name}: ${p.oneLineFact}`).join(" ");
      const tEmbed0 = performance.now();
      const facets = await embedThreeFacets({
        technical: `${facts.nicheTech.join(", ")} ${projectFactsText}`.trim() || facts.scrubbedText,
        domain: `${facts.targetSectors.join(", ")} ${facts.targetRoles.join(", ")} ${facts.degreeMajor || ""}`.trim(),
        personal: `${facts.school || ""} ${facts.hometown || ""} ${facts.highSchool || ""} ${spec.outsideWorkBio} ${facts.clubsAndLeadership.join(", ")} ${facts.hobbiesAndActivities.join(", ")} ${facts.languages.join(", ")}`.trim(),
        combined: `${facts.scrubbedText}\n${spec.outsideWorkBio}`,
      });
      const embedFacetMs = Number((performance.now() - tEmbed0).toFixed(2));

      const userId = await upsertBenchmarkUser(spec, facts, facets, pdfSha256);
      createdUserIds.push(userId);

      const tRank0 = performance.now();
      const matchRes = await computeMatchesForUser(userId);
      const rankingMs = Number((performance.now() - tRank0).toFixed(2));

      const template =
        (await prisma.emailTemplate.findUnique({ where: { slug: "initial-cold-outreach" } })) ?? {
          subjectTpl: "{{user.firstName}} x {{startup.name}} — {{match.topSignal}}",
          bodyTpl:
            "Hi {{founder.firstName}},\n\n[ai.connection]\n\nI am a {{user.degreeMajor}} builder at {{user.school}} shipping {{user.topProjectName}}. Open to a quick 15-minute chat?\n\nBest,\n{{user.firstName}}",
        };

      const userRow = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
        include: { profile: true },
      });

      const draftBenchmarks: ResumeRun1Result["draftBenchmarks"] = [];
      for (const m of matchRes.top5) {
        const founderRow = await prisma.founder.findUniqueOrThrow({ where: { id: m.founderId } });
        const startupRow = await prisma.startup.findUniqueOrThrow({ where: { id: m.startupId } });
        const matchRow = await prisma.matchResult.findUniqueOrThrow({ where: { id: m.matchId } });

        const tDraft0 = performance.now();
        const bridge = await synthesizeBridge({
          topSharedTies: m.matchedSignals,
          candidateFacts: facts,
          founder: founderRow,
          startup: startupRow,
          skipOllama: true,
        });
        const rendered = await renderEmailFromTemplate({
          template,
          user: userRow,
          facts,
          founder: founderRow,
          startup: startupRow,
          bridge: bridge.aiConnection,
          match: matchRow,
          enforceQuota: false,
        });
        const draftMs = Number((performance.now() - tDraft0).toFixed(2));

        draftBenchmarks.push({
          founderName: m.founderName,
          startupName: m.startupName,
          draftMs,
          generationMode: bridge.generationMode,
          modelUsed: bridge.modelUsed,
          wordCount: rendered.wordCount,
          hallucinationPassed: bridge.audit.passed,
          slopScore: Math.max(bridge.audit.slopScore, rendered.slopScore),
          subject: rendered.subject,
          aiConnection: bridge.aiConnection,
        });
      }

      const avgDraftMs = Number(
        (
          draftBenchmarks.reduce((acc, d) => acc + d.draftMs, 0) /
          Math.max(1, draftBenchmarks.length)
        ).toFixed(2)
      );
      const factPassPct = Number(
        (
          (draftBenchmarks.filter((d) => d.hallucinationPassed).length /
            Math.max(1, draftBenchmarks.length)) *
          100
        ).toFixed(1)
      );
      const slopPassPct = Number(
        (
          (draftBenchmarks.filter((d) => d.slopScore === 0).length /
            Math.max(1, draftBenchmarks.length)) *
          100
        ).toFixed(1)
      );

      run1Results.push({
        id: spec.id,
        label: spec.label,
        pdfBytes: pdfBuf.byteLength,
        pdfSha256,
        parsedChars: resumeText.length,
        parseMs,
        extractMs,
        embedFacetMs,
        embeddingBackend: getEmbeddingBackend(),
        rankingMs,
        matchCount: matchRes.count,
        facts: {
          fullName: facts.fullName,
          school: facts.school,
          collegeCanonical: facts.collegeCanonical,
          graduationYear: facts.graduationYear,
          degreeMajor: facts.degreeMajor,
          hometown: facts.hometown,
          highSchool: facts.highSchool,
          nicheTech: facts.nicheTech,
          routineSkills: facts.routineSkills,
          projects: facts.projects,
          clubsAndLeadership: facts.clubsAndLeadership,
          hobbiesAndActivities: facts.hobbiesAndActivities,
          achievements: facts.achievements,
          canonicalEntities: facts.canonicalEntities,
          generationMode: facts.generationMode,
        },
        top5: matchRes.top5.map((m) => ({
          rank: m.rank,
          matchId: m.matchId,
          founderId: m.founderId,
          founderName: m.founderName,
          roleTitle: m.roleTitle,
          startupName: m.startupName,
          stage: m.stage,
          city: m.city,
          email: m.email,
          emailConfidence: m.emailConfidence,
          totalScore: Number(m.totalScore.toFixed(4)),
          rarityOverlapScore: Number(m.rarityOverlapScore.toFixed(4)),
          semanticScore: Number(m.semanticScore.toFixed(4)),
          hiringIntentScore: Number(m.hiringIntentScore.toFixed(4)),
          primaryTie: m.primaryTie,
          tieCount: m.tieCount,
          sharedTieTokens: m.matchedSignals.map((s) => s.token),
        })),
        draftBenchmarks,
        draftAvgMs: avgDraftMs,
        factScorePassRatePct: factPassPct,
        antiSlopPassRatePct: slopPassPct,
      });

      contextByUser.push({ spec, userId, resumeText, facts, top5: matchRes.top5 });
    }

    // Measure warm single-call embed latency explicitly
    const tWarm0 = performance.now();
    await embedThreeFacets({
      technical: "Multi-Agent QA, ONNX, WebRTC, Spring Boot Microservices",
      domain: "AI/Infra, DevTools, FinTech",
      personal: "Anurag University, Hyderabad, Swecha, SIH",
    });
    const bgeWarmEmbedMs = Number((performance.now() - tWarm0).toFixed(2));

    // =========================================================================
    // RUN 2: Live Ollama Attempt (`qwen2.5:3b-instruct`, OLLAMA_DISABLED=false)
    // =========================================================================
    process.env.OLLAMA_DISABLED = "false";
    const ollamaBase = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
    const ollamaTargetModel = process.env.OLLAMA_MODEL || "qwen2.5:3b-instruct";
    let ollamaReachable = false;
    let ollamaAvailableModels: string[] = [];
    let ollamaProbeStatus = 0;

    try {
      const tagsRes = await fetch(`${ollamaBase}/api/tags`, {
        signal: AbortSignal.timeout(2500),
      });
      ollamaProbeStatus = tagsRes.status;
      if (tagsRes.ok) {
        ollamaReachable = true;
        const json = (await tagsRes.json()) as { models?: Array<{ name: string }> };
        ollamaAvailableModels = (json.models || []).map((m) => m.name);
      }
    } catch {
      ollamaReachable = false;
    }

    const hasTargetModel = ollamaAvailableModels.some((m) => m.startsWith(ollamaTargetModel));

    // Stranger Resume Reputation Test (Unrelated Mumbai FinTech / Payments IIT Bombay profile)
    let strangerTop5: Array<{ rank: number; founderName: string; startupName: string; city: string; sector: string; totalScore: number; primaryTie: string | null }> = [];
    const strangerEmail = "bench-stranger-fintech@mapped.in";
    const strangerText = `Aarav Mehta
IIT Bombay, B.Tech Computer Science (2022 - 2026)
Mumbai, Maharashtra | Languages: Hindi, Marathi
Experience: Payments & UPI Backend Intern at PhonePe — built Go distributed settlement services, Spring Boot risk scoring microservices, and UPI behavioral biometrics checks.
Projects: High-throughput UPI switch simulator in Rust and Go, WealthTech portfolio APIs.`;
    const strangerFacts = await extractCandidateProfile({
      resumeText: strangerText,
      hometown: "Mumbai",
      highSchool: "Pace Junior Science College, Mumbai",
      outsideWorkBio: "FinTech, WealthTech, UPI Payments, Mumbai startup ecosystem, IIT Bombay E-Cell.",
      targetRoles: ["Backend Engineer", "FinTech Intern"],
      targetSectors: ["FinTech", "Consumer"],
      skipOllama: true,
    });
    const strangerFacets = await embedThreeFacets({
      technical: "Go Distributed Systems Spring Boot Microservices Behavioral Biometrics UPI Rust FinTech",
      domain: "FinTech Payments WealthTech Mumbai Corporate Spend",
      personal: "IIT Bombay Mumbai Hindi FinTech E-Cell",
      combined: strangerText,
    });
    const strangerUserId = await upsertBenchmarkUser(
      {
        id: "rohith" as const,
        label: "Aarav Mehta",
        email: strangerEmail,
        pdfPath: "",
        hometown: "Mumbai",
        highSchool: "Pace Junior Science College, Mumbai",
        outsideWorkBio: "FinTech, WealthTech, UPI Payments, Mumbai",
        targetRoles: ["Backend Engineer", "FinTech Intern"],
        targetSectors: ["FinTech", "Consumer"],
      },
      strangerFacts,
      strangerFacets,
      "stranger-fintech-mumbai"
    );
    createdUserIds.push(strangerUserId);
    const strangerMatchRes = await computeMatchesForUser(strangerUserId);
    const strangerStartups = await prisma.startup.findMany({
      where: { id: { in: strangerMatchRes.top5.map((m) => m.startupId) } },
      select: { id: true, sector: true },
    });
    const sectorById = new Map(strangerStartups.map((s) => [s.id, s.sector]));
    strangerTop5 = strangerMatchRes.top5.map((m) => ({
      rank: m.rank,
      founderName: m.founderName,
      startupName: m.startupName,
      city: m.city,
      sector: sectorById.get(m.startupId) || "FinTech",
      totalScore: Number(m.totalScore.toFixed(4)),
      primaryTie: m.primaryTie,
    }));

    const run2Results = [];
    for (const ctx of contextByUser) {
      const tExt0 = performance.now();
      const liveFacts = await extractCandidateProfile({
        resumeText: ctx.resumeText,
        hometown: ctx.spec.hometown,
        highSchool: ctx.spec.highSchool,
        outsideWorkBio: ctx.spec.outsideWorkBio,
        targetRoles: ctx.spec.targetRoles,
        targetSectors: ctx.spec.targetSectors,
        skipOllama: false,
      });
      const extractMs = Number((performance.now() - tExt0).toFixed(2));

      const template =
        (await prisma.emailTemplate.findUnique({ where: { slug: "initial-cold-outreach" } })) ?? {
          subjectTpl: "{{user.firstName}} x {{startup.name}} — {{match.topSignal}}",
          bodyTpl:
            "Hi {{founder.firstName}},\n\n[ai.connection]\n\nI am a {{user.degreeMajor}} builder at {{user.school}} shipping {{user.topProjectName}}.\n\nBest,\n{{user.firstName}}",
        };
      const userRow = await prisma.user.findUniqueOrThrow({ where: { id: ctx.userId } });

      const drafts = [];
      for (const m of ctx.top5) {
        const founderRow = await prisma.founder.findUniqueOrThrow({ where: { id: m.founderId } });
        const startupRow = await prisma.startup.findUniqueOrThrow({ where: { id: m.startupId } });
        const matchRow = await prisma.matchResult.findUniqueOrThrow({ where: { id: m.matchId } });

        const tDraft0 = performance.now();
        const bridge = await synthesizeBridge({
          topSharedTies: m.matchedSignals,
          candidateFacts: liveFacts,
          founder: founderRow,
          startup: startupRow,
          skipOllama: false,
        });
        const rendered = await renderEmailFromTemplate({
          template,
          user: userRow,
          facts: liveFacts,
          founder: founderRow,
          startup: startupRow,
          bridge: bridge.aiConnection,
          match: matchRow,
          enforceQuota: false,
        });
        const draftMs = Number((performance.now() - tDraft0).toFixed(2));

        drafts.push({
          founderName: m.founderName,
          startupName: m.startupName,
          draftMs,
          generationMode: bridge.generationMode,
          modelUsed: bridge.modelUsed,
          usedFallback: bridge.usedFallback,
          retried: bridge.retried,
          hallucinationPassed: bridge.audit.passed,
          slopScore: Math.max(bridge.audit.slopScore, rendered.slopScore),
          subject: rendered.subject,
          aiConnection: bridge.aiConnection,
        });
      }

      run2Results.push({
        id: ctx.spec.id,
        label: ctx.spec.label,
        extractMs,
        extractGenerationMode: liveFacts.generationMode,
        extractModelUsed: liveFacts.modelUsed,
        drafts,
        avgDraftMs: Number(
          (drafts.reduce((a, d) => a + d.draftMs, 0) / Math.max(1, drafts.length)).toFixed(2)
        ),
        ollamaSuccessCount: drafts.filter((d) => d.generationMode === "OLLAMA").length,
        fallbackCount: drafts.filter((d) => d.usedFallback).length,
        retryCount: drafts.filter((d) => d.retried).length,
        factPassRatePct: Number(
          (
            (drafts.filter((d) => d.hallucinationPassed).length / Math.max(1, drafts.length)) *
            100
          ).toFixed(1)
        ),
        antiSlopPassRatePct: Number(
          (
            (drafts.filter((d) => d.slopScore === 0).length / Math.max(1, drafts.length)) *
            100
          ).toFixed(1)
        ),
      });
    }

    // Negative Adversarial Guardrail Audit (verify FActScore & Anti-Slop reject fake entities & clichés)
    const sampleCorpus =
      "Maheshwaram Rohith | Anurag University | Hyderabad | Multi-Agent QA & Testing | Keploy | Bingqiang Wang";
    const adversarialChecks = [
      {
        name: "Hallucinated University & Fake Metric",
        sentence:
          "As a fellow Stanford University builder, I saw Keploy cut latency by 94% on Kubernetes clusters.",
        audit: auditConnectionSentence(
          "As a fellow Stanford University builder, I saw Keploy cut latency by 94% on Kubernetes clusters.",
          sampleCorpus
        ),
      },
      {
        name: "Banned Slop & Exclamation / Em-Dash",
        sentence:
          "I hope this email finds you well! Let us delve into synergy — Keploy and Anurag University align.",
        audit: auditConnectionSentence(
          "I hope this email finds you well! Let us delve into synergy — Keploy and Anurag University align.",
          sampleCorpus
        ),
      },
      {
        name: "PII Redaction Check (OWASP LLM02)",
        scrubbed: scrubPiiForLlm(
          "Contact +91 9876543210, PAN ABCDE1234F, Aadhaar 2345 6789 0123 at Hyderabad."
        ),
      },
    ];

    // =========================================================================
    // RUN 3: Scale & Concurrency Stress Test (20 concurrent drafts + 1,050+ query)
    // =========================================================================
    const queuedDraftIds: string[] = [];
    for (const ctx of contextByUser) {
      const matches = await prisma.matchResult.findMany({
        where: { userId: ctx.userId, isPastChat: false },
        orderBy: { totalScore: "desc" },
        take: 10,
      });
      for (const m of matches) {
        const d = await prisma.emailDraft.create({
          data: {
            userId: ctx.userId,
            matchId: m.id,
            founderId: m.founderId,
            followUpStep: 0,
            subject: `${ctx.spec.label.split(" ")[0]} x Match — ${m.primaryTie || "Engineering"}`,
            status: "QUEUED_FOR_AI",
            modelUsed: "pending",
            generationMode: "PENDING",
          },
        });
        queuedDraftIds.push(d.id);
      }
    }

    const queuedIdSet = new Set(queuedDraftIds);
    const workerClaims: Record<string, string[]> = {
      "worker-1": [],
      "worker-2": [],
      "worker-3": [],
      "worker-4": [],
    };
    const allClaimedIds: string[] = [];

    const tBatch0 = performance.now();
    await Promise.all(
      Object.keys(workerClaims).map(async (workerName) => {
        while (true) {
          const next = await processNextQueuedDraft({
            skipOllama: true,
            enforceQuota: false,
          });
          if (!next.claimed || !next.result) break;
          workerClaims[workerName].push(next.result.draftId);
          allClaimedIds.push(next.result.draftId);
        }
      })
    );
    const batch20Ms = Number((performance.now() - tBatch0).toFixed(2));
    const uniqueClaimed = new Set(allClaimedIds);
    const duplicateClaimCount = allClaimedIds.length - uniqueClaimed.size;
    const batchDraftRows = await prisma.emailDraft.findMany({
      where: { id: { in: queuedDraftIds } },
      select: { id: true, status: true, hallucinationPassed: true, slopScore: true },
    });

    // Virtualized 1,050+ match query latency test on an isolated temporary dataset
    const scaleUser = await prisma.user.create({
      data: {
        email: "bench-scale-1050@mapped.in",
        fullName: "Scale Test User",
        firstName: "Scale",
        onboardingCompleted: true,
      },
    });
    createdUserIds.push(scaleUser.id);

    const tempStartupIds: string[] = [];
    let query1050ColdMs = 0;
    let query1050WarmMs = 0;
    let queried1050Count = 0;

    try {
      const startupsPayload = Array.from({ length: 1050 }, (_, idx) => ({
        name: `Bench Scale Startup ${idx + 1}`,
        slug: `bench-scale-startup-${idx + 1}-${Date.now()}`,
        domain: `bench-scale-${idx + 1}-${Date.now()}.in`,
        websiteUrl: `https://bench-scale-${idx + 1}.in`,
        tagline: `Synthetic Indian startup ${idx + 1} for 1,050+ scale query test`,
        description: `Scale benchmark record ${idx + 1} testing virtualized PostgreSQL query speed.`,
        sector: idx % 2 === 0 ? "AI/Infra" : "FinTech",
        stage: (idx % 3 === 0 ? "SEED" : "SERIES_A") as "SEED" | "SERIES_A",
        city: idx % 2 === 0 ? "Bengaluru" : "Hyderabad",
        sourceName: "BENCHMARK_SCALE",
        sourceUrl: "https://mapped.in/benchmark",
      }));

      await prisma.startup.createMany({ data: startupsPayload });
      const createdStartups = await prisma.startup.findMany({
        where: { sourceName: "BENCHMARK_SCALE" },
        select: { id: true, name: true },
      });
      for (const s of createdStartups) tempStartupIds.push(s.id);

      await prisma.founder.createMany({
        data: createdStartups.map((s, idx) => ({
          startupId: s.id,
          fullName: `Scale Founder ${idx + 1}`,
          firstName: "Scale",
          lastName: `Founder${idx + 1}`,
          roleTitle: "Co-Founder & CTO",
          seniorityTier: 1,
          bioSummary: "Synthetic scale test founder",
          email: `founder${idx + 1}@scale.in`,
          emailConfidence: 90,
        })),
      });

      const createdFounders = await prisma.founder.findMany({
        where: { startupId: { in: tempStartupIds } },
        select: { id: true, startupId: true },
      });

      await prisma.matchResult.createMany({
        data: createdFounders.map((f, idx) => ({
          userId: scaleUser.id,
          founderId: f.id,
          startupId: f.startupId,
          rank: idx + 1,
          totalScore: Number((0.99 - idx * 0.0005).toFixed(5)),
          semanticScore: 0.78,
          rarityOverlapScore: 0.65,
          hiringIntentScore: 0.85,
          stagePropensityScore: 1.0,
          primaryTie: idx % 2 === 0 ? "Anurag University" : "Multi-Agent QA",
          tieCount: 2,
          explanationSummary: "Synthetic scale test match",
        })),
      });

      const tQ1 = performance.now();
      const qRows1 = await prisma.matchResult.findMany({
        where: {
          userId: scaleUser.id,
          isPastChat: false,
          founder: { isOptedOut: false },
        },
        orderBy: [{ totalScore: "desc" }, { rarityOverlapScore: "desc" }],
        include: { founder: true, startup: true },
      });
      query1050ColdMs = Number((performance.now() - tQ1).toFixed(2));
      queried1050Count = qRows1.length;

      const tQ2 = performance.now();
      await prisma.matchResult.findMany({
        where: {
          userId: scaleUser.id,
          isPastChat: false,
          founder: { isOptedOut: false },
        },
        orderBy: [{ totalScore: "desc" }, { rarityOverlapScore: "desc" }],
        include: { founder: true, startup: true },
      });
      query1050WarmMs = Number((performance.now() - tQ2).toFixed(2));
    } finally {
      if (tempStartupIds.length > 0) {
        await prisma.matchResult.deleteMany({ where: { startupId: { in: tempStartupIds } } });
        await prisma.founder.deleteMany({ where: { startupId: { in: tempStartupIds } } });
        await prisma.startup.deleteMany({ where: { id: { in: tempStartupIds } } });
      }
    }

    // =========================================================================
    // RUN 4 (Pipeline API/Mailpit Verification Part): Initial + Day-7 Threading
    // =========================================================================
    // Clear Mailpit inbox before verification sends so our counts/inspection are exact
    await fetch("http://127.0.0.1:8025/api/v1/messages", { method: "DELETE" }).catch(() => {});

    const mailpitProofs = [];
    for (const ctx of contextByUser) {
      const topMatch = ctx.top5[0];
      const topDraft = await prisma.emailDraft.findFirstOrThrow({
        where: { userId: ctx.userId, matchId: topMatch.matchId, followUpStep: 0 },
        orderBy: { createdAt: "desc" },
      });

      // Schedule for immediate outbox dispatch via worker
      await prisma.emailDraft.update({
        where: { id: topDraft.id },
        data: {
          status: "OUTBOX_SCHEDULED",
          scheduledSendAt: new Date(Date.now() - 1000),
          attachResume: true,
        },
      });

      const dispatchRes = await dispatchDueOutboxEmails({
        now: new Date(),
        limit: 5,
        scheduleFollowUps: true,
      });

      // Simulate +7 days to trigger Day-7 follow-up email on the same RFC 2822 thread
      const followUpRes = await processDueFollowUps({
        userId: ctx.userId,
        simulateDays: 7,
        autoDispatch: true,
      });

      const rootAfter = await prisma.emailDraft.findUniqueOrThrow({ where: { id: topDraft.id } });
      const d7Draft = await prisma.emailDraft.findFirst({
        where: { matchId: topMatch.matchId, followUpStep: 1 },
        orderBy: { createdAt: "desc" },
      });

      mailpitProofs.push({
        candidate: ctx.spec.label,
        founderName: topMatch.founderName,
        startupName: topMatch.startupName,
        founderEmail: topMatch.email,
        initialDispatched: dispatchRes.dispatchedCount,
        initialMessageId: rootAfter.smtpMessageId,
        followUpStep1Status: d7Draft?.status ?? null,
        followUpStep1MessageId: d7Draft?.smtpMessageId ?? null,
        followUpStep1ThreadId: d7Draft?.threadMessageId ?? null,
        followUpExecuted: followUpRes.executedCount,
      });
    }

    // Also test a real PDF attachment send via sendEmailSafe using Rohith's actual PDF buffer
    const rohithPdfBuf = fs.readFileSync(RESUME_SPECS[0].pdfPath);
    const directSendCheck = await sendEmailSafe({
      fromName: "Maheshwaram Rohith",
      fromEmail: "rohith@anurag.edu.in",
      toEmail: "founder-audit@keploy.io",
      subject: "Rohith x Keploy — Multi-Agent QA & Testing (Real PDF Verification)",
      bodyText:
        "Hi Bingqiang,\n\nAs a fellow Multi-Agent QA & Testing builder, seeing Keploy ship Automated API & E2E Test Generation stood out.\n\nBest,\nRohith",
      bodyHtml:
        '<div style="font-family:Aptos,Calibri,sans-serif;font-size:12pt;"><p>Hi Bingqiang,</p><p><span data-ai-connection="true" class="ai-connection-highlight" style="background:#e9edff;">As a fellow Multi-Agent QA &amp; Testing builder, seeing Keploy ship Automated API &amp; E2E Test Generation stood out.</span></p><p>Best,<br/>Rohith</p></div>',
      stage: "INITIAL",
      followUpStep: 0,
      attachResume: true,
      resumeFileName: "Maheshwaram_Rohith_Resume.pdf",
      resumeBuffer: rohithPdfBuf,
      safeModeEnabled: true,
    });

    // Query Mailpit HTTP API to verify headers, Aptos HTML, PDF attachments, and threading
    const mpListRes = await fetch("http://127.0.0.1:8025/api/v1/messages?limit=20");
    const mpListJson = (await mpListRes.json()) as {
      total: number;
      messages: Array<{
        ID: string;
        Subject: string;
        From: { Address: string; Name: string };
        To: Array<{ Address: string; Name: string }>;
        Attachments: number;
        Size: number;
      }>;
    };

    const mailpitInspected = [];
    for (const msg of mpListJson.messages || []) {
      const detailRes = await fetch(`http://127.0.0.1:8025/api/v1/message/${msg.ID}`);
      const detail = (await detailRes.json()) as {
        ID: string;
        Subject: string;
        MessageID: string;
        HTML: string;
        Text: string;
        Attachments: Array<{ FileName: string; ContentType: string; Size: number }>;
      };
      const hdrRes = await fetch(`http://127.0.0.1:8025/api/v1/message/${msg.ID}/headers`);
      const headers = (await hdrRes.json()) as Record<string, string[]>;

      mailpitInspected.push({
        id: detail.ID,
        subject: detail.Subject,
        messageId: detail.MessageID,
        xMappedOriginalTo: headers["X-Mapped-Original-To"] ?? [],
        xMappedSafeMode: headers["X-Mapped-Safe-Mode"] ?? [],
        inReplyTo: headers["In-Reply-To"] ?? [],
        references: headers["References"] ?? [],
        hasAptos12pt: /font-family:\s*Aptos/i.test(detail.HTML || "") && /12pt/i.test(detail.HTML || ""),
        highlightSpanStripped: !/data-ai-connection|ai-connection-highlight/i.test(detail.HTML || ""),
        attachments: (detail.Attachments || []).map((a) => ({
          fileName: a.FileName,
          contentType: a.ContentType,
          sizeBytes: a.Size,
        })),
      });
    }

    const report = {
      executedAt: new Date().toISOString(),
      environment: {
        nodeVersion: process.version,
        bgeColdWarmupMs,
        bgeWarmEmbedMs,
        embeddingBackend: warmupBackend,
        ollamaBase,
        ollamaTargetModel,
        ollamaReachable,
        ollamaProbeStatus,
        ollamaAvailableModels,
        hasTargetModel,
      },
      run1: run1Results,
      strangerResumeTest: {
        profile: "Aarav Mehta (IIT Bombay · Mumbai · UPI / FinTech / Go & Rust)",
        top5: strangerTop5,
      },
      run2: {
        ollamaModelConfigured: ollamaTargetModel,
        ollamaReachable,
        hasTargetModel,
        results: run2Results,
        adversarialChecks,
      },
      run3: {
        enqueuedCount: queuedDraftIds.length,
        claimedCount: allClaimedIds.length,
        uniqueClaimedCount: uniqueClaimed.size,
        duplicateClaimCount,
        matchedQueuedSubset: allClaimedIds.filter((id) => queuedIdSet.has(id)).length,
        readyForReviewCount: batchDraftRows.filter((d) => d.status === "READY_FOR_REVIEW").length,
        failedCount: batchDraftRows.filter((d) => d.status === "FAILED").length,
        hallucinationPassCount: batchDraftRows.filter((d) => d.hallucinationPassed).length,
        workerClaimsCount: Object.fromEntries(
          Object.entries(workerClaims).map(([k, v]) => [k, v.length])
        ),
        batch20Ms,
        throughputDraftsPerSec: Number(((queuedDraftIds.length / Math.max(1, batch20Ms)) * 1000).toFixed(2)),
        scaleQuery1050Rows: {
          queriedCount: queried1050Count,
          coldMs: query1050ColdMs,
          warmMs: query1050WarmMs,
        },
      },
      run4ApiMailpit: {
        mailpitProofs,
        directRealPdfSend: {
          ok: directSendCheck.ok,
          messageId: directSendCheck.messageId,
          attachedResume: directSendCheck.attachedResume,
          highlightStripped: !/data-ai-connection/i.test(directSendCheck.sanitizedHtml),
        },
        mailpitTotalMessages: mpListJson.total,
        mailpitInspected,
      },
    };

    console.log(JSON.stringify(report, null, 2));
  } finally {
    process.env.OLLAMA_DISABLED = prevOllamaDisabled;
    await cleanupBenchmarkUsers(createdUserIds);
    await prisma.$disconnect();
  }
}

runBenchmark().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
