import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { extractCandidateProfile, parseResumePdfBuffer } from "@/lib/ai/extract-profile";
import { embedThreeFacets } from "@/lib/embeddings";
import { computeMatchesForUser } from "@/lib/matcher";
import { discoverLiveStartupsForCandidate } from "@/lib/live-discovery";

export const runtime = "nodejs";

type SampleKey = "fullstack_ai" | "backend_systems";

const SAMPLE_RESUMES: Record<
  SampleKey,
  {
    fileName: string;
    defaultHometown: string;
    defaultHighSchool: string;
    defaultOutsideBio: string;
    fallbackText: string;
  }
> = {
  fullstack_ai: {
    fileName: "FullStack_AI_Sample.pdf",
    defaultHometown: "Bengaluru, Karnataka",
    defaultHighSchool: "National Public School, Bengaluru",
    defaultOutsideBio:
      "Open-source LLM contributor, Smart India Hackathon (SIH) finalist, competitive programmer, distance running.",
    fallbackText: `Arjun Mehta
B.Tech Computer Science and Engineering, IIIT Hyderabad (2021 - 2025)
Location: Bengaluru, Karnataka | Languages: Hindi, English
PROJECTS
- Multi-Agent QA & Testing Engine: Built an autonomous Playwright + LangGraph multi-agent QA pipeline with self-healing DOM selectors and RAG trace verification.
- Edge ONNX Inference & WebRTC P2P Mesh: Engineered browser-side quantized ONNX runtime paired with low-latency WebRTC P2P mesh signaling and Rapier2D physics simulations.
- Indic Voice & Conversational Workflows: Shipped real-time voice AI agents using LiveKit and n8n WhatsApp automation for startups.
ACHIEVEMENTS & ACTIVITIES
- Smart India Hackathon (SIH) Finalist, Open Source Contributor, Robotics & AI Club.`,
  },
  backend_systems: {
    fileName: "Backend_Systems_Sample.pdf",
    defaultHometown: "Pune, Maharashtra",
    defaultHighSchool: "Delhi Public School, Pune",
    defaultOutsideBio:
      "Smart India Hackathon (SIH) finalist, Spring Boot microservices & UPI behavioral biometrics builder, open-source RAG & MCP agent workflows.",
    fallbackText: `Diya Nair
B.Tech Computer Science and Engineering, IIT Madras (2021 - 2025)
Location: Pune, Maharashtra | Languages: Malayalam, Hindi, English
PROJECTS
- Behavioral Biometrics & UPI Fraud Shield: Built keystroke dynamics & transaction anomaly scoring on Spring Boot Microservices and PostgreSQL for UPI payments.
- RAG & MCP Enterprise Agent Orchestrator: Built MCP tool-calling server and hybrid RAG pipeline with n8n & WhatsApp Automation triggers.
- Real-Time Distributed Telemetry Service: Engineered Go Distributed Systems & Kafka telemetry pipeline for high-throughput microservices.
ACHIEVEMENTS & ACTIVITIES
- Smart India Hackathon (SIH) Finalist, Open Source Maintainer, Hackathons.`,
  },
};

function normalizeSampleId(raw: string): SampleKey | null {
  const s = raw.trim().toLowerCase();
  if (s === "fullstack_ai" || s === "rohith") return "fullstack_ai";
  if (s === "backend_systems" || s === "dheeraj") return "backend_systems";
  return null;
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";
    let resumeText = "";
    let resumeFileName = "resume.pdf";
    let resumeFileHash = "";
    let hometown = "";
    let highSchool = "";
    let outsideWorkBio = "";
    let targetRoles: string[] = [];
    let targetSectors: string[] = [];
    let sampleId: SampleKey | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const rawSample = String(formData.get("sampleResumeId") || "");
      hometown = String(formData.get("hometown") || "").trim();
      highSchool = String(formData.get("highSchool") || "").trim();
      outsideWorkBio = String(formData.get("outsideWorkBio") || "").trim();
      const rolesRaw = String(formData.get("targetRoles") || "").trim();
      const sectorsRaw = String(formData.get("targetSectors") || "").trim();
      if (rolesRaw) targetRoles = rolesRaw.split(",").map((s) => s.trim()).filter(Boolean);
      if (sectorsRaw) targetSectors = sectorsRaw.split(",").map((s) => s.trim()).filter(Boolean);

      sampleId = normalizeSampleId(rawSample);

      if (file instanceof File && file.size > 0) {
        resumeFileName = file.name || "resume.pdf";
        const buf = await file.arrayBuffer();
        resumeFileHash = crypto.createHash("sha256").update(Buffer.from(buf)).digest("hex");
        resumeText = await parseResumePdfBuffer(buf);
      }
    } else {
      const body = (await req.json()) as {
        sampleResumeId?: string;
        resumeText?: string;
        hometown?: string;
        highSchool?: string;
        outsideWorkBio?: string;
        targetRoles?: string[];
        targetSectors?: string[];
      };
      sampleId = normalizeSampleId(body.sampleResumeId || "");
      if (body.resumeText) resumeText = body.resumeText;
      hometown = (body.hometown || "").trim();
      highSchool = (body.highSchool || "").trim();
      outsideWorkBio = (body.outsideWorkBio || "").trim();
      targetRoles = body.targetRoles || [];
      targetSectors = body.targetSectors || [];
    }

    if (!resumeText && sampleId) {
      const spec = SAMPLE_RESUMES[sampleId];
      resumeFileName = spec.fileName;
      if (!hometown) hometown = spec.defaultHometown;
      if (!highSchool) highSchool = spec.defaultHighSchool;
      if (!outsideWorkBio) outsideWorkBio = spec.defaultOutsideBio;

      resumeText = spec.fallbackText;
      resumeFileHash = crypto.createHash("sha256").update(resumeText).digest("hex");
    }

    if (!resumeText || resumeText.trim().length < 50) {
      return NextResponse.json(
        { ok: false, error: "Please upload a readable PDF resume (< 5MB) or choose a sample resume." },
        { status: 400 }
      );
    }

    const facts = await extractCandidateProfile({
      resumeText,
      hometown: hometown || null,
      highSchool: highSchool || null,
      outsideWorkBio: outsideWorkBio || null,
      targetRoles,
      targetSectors,
      skipOllama: true,
    });

    const projectFactsText = facts.projects.map((p) => `${p.name}: ${p.oneLineFact}`).join(" ");
    const facets = await embedThreeFacets({
      technical: `${facts.nicheTech.join(", ")} ${projectFactsText}`.trim() || facts.scrubbedText,
      domain: `${facts.targetSectors.join(", ")} ${facts.targetRoles.join(", ")} ${facts.degreeMajor || ""}`.trim(),
      personal: `${facts.school || ""} ${facts.hometown || ""} ${facts.highSchool || ""} ${outsideWorkBio} ${facts.clubsAndLeadership.join(", ")} ${facts.hobbiesAndActivities.join(", ")} ${facts.languages.join(", ")}`.trim(),
      combined: `${facts.scrubbedText}\n${outsideWorkBio}`,
    });

    const headline = `${facts.targetRoles[0] || "Builder"} · ${facts.school || "India"}${
      facts.graduationYear ? ` '${String(facts.graduationYear).slice(-2)}` : ""
    }`;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        fullName: facts.fullName || user.fullName,
        firstName: facts.firstName || user.firstName,
        onboardingCompleted: true,
        senderSignature: user.senderSignature || `Best,\n${facts.firstName || user.firstName}`,
      },
    });

    const profile = await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {
        headline,
        collegeCanonical: facts.collegeCanonical,
        collegeRaw: facts.school,
        graduationYear: facts.graduationYear,
        degreeMajor: facts.degreeMajor,
        highSchool: facts.highSchool,
        homeCity: facts.hometown,
        currentCity: facts.hometown || "Hyderabad",
        nationality: "India",
        languages: facts.languages,
        outsideWorkBio: outsideWorkBio || null,
        resumeFileName,
        resumeFileHash,
        resumeRawText: facts.scrubbedText,
        extractedFactsJson: facts as unknown as Prisma.InputJsonValue,
        skills: facts.skills,
        pastCompanies: facts.pastCompanies,
        projectsJson: facts.projects as unknown as Prisma.InputJsonValue,
        activities: [...facts.clubsAndLeadership, ...facts.hobbiesAndActivities],
        clubsAndLeadership: facts.clubsAndLeadership,
        hobbiesAndActivities: facts.hobbiesAndActivities,
        achievements: facts.achievements,
        targetRoles: facts.targetRoles,
        targetSectors: facts.targetSectors,
        targetStages: ["PRE_SEED", "SEED", "SERIES_A"],
        targetCities: ["Hyderabad", "Bengaluru", "Delhi NCR"],
        canonicalEntities: facts.canonicalEntities,
        ...facets,
      },
      create: {
        userId: user.id,
        headline,
        collegeCanonical: facts.collegeCanonical,
        collegeRaw: facts.school,
        graduationYear: facts.graduationYear,
        degreeMajor: facts.degreeMajor,
        highSchool: facts.highSchool,
        homeCity: facts.hometown,
        currentCity: facts.hometown || "Hyderabad",
        nationality: "India",
        languages: facts.languages,
        outsideWorkBio: outsideWorkBio || null,
        resumeFileName,
        resumeFileHash,
        resumeRawText: facts.scrubbedText,
        extractedFactsJson: facts as unknown as Prisma.InputJsonValue,
        skills: facts.skills,
        pastCompanies: facts.pastCompanies,
        projectsJson: facts.projects as unknown as Prisma.InputJsonValue,
        activities: [...facts.clubsAndLeadership, ...facts.hobbiesAndActivities],
        clubsAndLeadership: facts.clubsAndLeadership,
        hobbiesAndActivities: facts.hobbiesAndActivities,
        achievements: facts.achievements,
        targetRoles: facts.targetRoles,
        targetSectors: facts.targetSectors,
        targetStages: ["PRE_SEED", "SEED", "SERIES_A"],
        targetCities: ["Hyderabad", "Bengaluru", "Delhi NCR"],
        canonicalEntities: facts.canonicalEntities,
        ...facets,
      },
    });

    await prisma.outreachEvent.create({
      data: {
        userId: user.id,
        eventType: "PROFILE_PARSED",
        channel: facts.generationMode,
        payloadJson: {
          resumeFileName,
          school: facts.school,
          nicheTech: facts.nicheTech,
          projectCount: facts.projects.length,
        },
        executedAt: new Date(),
      },
    });

    let liveDiscovery: { addedCount: number; sourcesQueried: string[]; discoveredNames: string[] } = {
      addedCount: 0,
      sourcesQueried: [],
      discoveredNames: [],
    };
    try {
      liveDiscovery = await discoverLiveStartupsForCandidate(prisma, {
        city: facts.hometown,
        nicheTech: facts.nicheTech,
        skills: facts.skills,
        targetSectors: facts.targetSectors,
      });
    } catch {
      // Never block resume onboarding if external APIs are unavailable
    }

    const matchSummary = await computeMatchesForUser(user.id);

    return NextResponse.json({
      ok: true,
      profile,
      facts,
      liveDiscovery,
      matchSummary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Resume parsing failed";
    const status = msg.includes("5 MB") ? 413 : msg.includes("PDF") || msg.includes("scanned") ? 400 : 500;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
