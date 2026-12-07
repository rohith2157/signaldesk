import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { Prisma, User, UserProfile } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CANONICAL_SEED, matchCanonicalEntities } from "@/lib/canonical-entities";
import { embedThreeFacets } from "@/lib/embeddings";

export const SESSION_COOKIE_NAME = "mapped_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionUserWithProfile = User & {
  profile: Omit<UserProfile, "vecCombined" | "vecTechnical" | "vecDomain" | "vecPersonal"> | null;
};

interface SessionTokenPayload {
  userId: string;
  email: string;
  exp: number;
}

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || "mapped-india-dev-secret";
}

/**
 * Hashes a plaintext password using scrypt with a 16-byte random salt.
 */
export function hashPassword(pw: string): string {
  if (!pw || pw.length < 1) {
    throw new Error("Password cannot be empty");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Verifies a plaintext password against a stored `salt:hash` string in constant time.
 */
export function verifyPassword(pw: string, hash: string | null | undefined): boolean {
  if (!pw || !hash) return false;
  const parts = hash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length % 2 !== 0) return false;

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    const actualBuf = crypto.scryptSync(pw, salt, expectedBuf.length);
    if (actualBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

function signPayloadB64(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

/**
 * Generates an HMAC-SHA256 signed session token string (`payloadB64.signature`).
 */
export function createSessionToken(user: { id: string; email: string }): string {
  const payload: SessionTokenPayload = {
    userId: user.id,
    email: user.email.toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayloadB64(payloadB64);
  return `${payloadB64}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 signed session token string and checks expiration.
 */
export function verifySessionToken(token: string | null | undefined): SessionTokenPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayloadB64(payloadB64);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as Partial<SessionTokenPayload>;
    if (!parsed.userId || !parsed.email || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      userId: parsed.userId,
      email: parsed.email,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export interface SessionCookieSpec {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    sameSite: "lax";
    path: string;
    secure: boolean;
    maxAge: number;
  };
}

/**
 * Builds and (when running inside a Next.js Server Action / Route Handler) sets
 * the signed HTTP-only `mapped_session` cookie.
 */
export async function createSessionCookie(
  userOrId: { id: string; email?: string } | string
): Promise<SessionCookieSpec> {
  const userObj =
    typeof userOrId === "string"
      ? await prisma.user.findUnique({
          where: { id: userOrId },
          select: { id: true, email: true },
        })
      : userOrId;

  if (!userObj) {
    throw new Error("Cannot create session cookie for unknown user");
  }

  const email = userObj.email ?? "demo@mapped.in";
  const value = createSessionToken({ id: userObj.id, email });
  const options: SessionCookieSpec["options"] = {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  };

  try {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, value, options);
  } catch {
    // Outside a Next.js request lifecycle (e.g. CLI scripts/tests); caller can use returned spec.
  }

  return { name: SESSION_COOKIE_NAME, value, options };
}

/**
 * Clears the HTTP-only session cookie.
 */
export async function clearSessionCookie(): Promise<SessionCookieSpec> {
  const options: SessionCookieSpec["options"] = {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  };

  try {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, "", options);
  } catch {
    // Safe outside Next.js request context
  }

  return { name: SESSION_COOKIE_NAME, value: "", options };
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const part of pairs) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

const SESSION_PROFILE_OMIT = {
  vecCombined: true,
  vecTechnical: true,
  vecDomain: true,
  vecPersonal: true,
} as const;

/**
 * Reads the signed HTTP-only cookie (from an explicit Request or Next.js `cookies()`)
 * and returns the hydrated `User` + light `UserProfile` (without large 1,536-float
 * embedding vectors), or `null` if unauthenticated.
 */
export async function getSessionUser(req?: Request): Promise<SessionUserWithProfile | null> {
  let token: string | null = null;

  if (req) {
    token = parseCookieHeader(req.headers.get("cookie"), SESSION_COOKIE_NAME);
  } else {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
    } catch {
      return null;
    }
  }

  const verified = verifySessionToken(token);
  if (!verified) return null;

  return prisma.user.findUnique({
    where: { id: verified.userId },
    include: {
      profile: {
        omit: SESSION_PROFILE_OMIT,
      },
    },
  });
}

function scrubLegacyDemoText(s: string): string {
  return s
    .replace(/Maheshwaram_Rohith_Resume\.pdf/gi, "Arjun_Mehta_Demo_Resume.pdf")
    .replace(/Maheshwaram Rohith/gi, "Arjun Mehta")
    .replace(/rohith@mapped\.in/gi, "demo@signaldesk.in")
    .replace(/Anurag University,?\s*Hyderabad/gi, "IIIT Hyderabad")
    .replace(/Anurag University/gi, "IIIT Hyderabad")
    .replace(/Narayana Junior College(?:,\s*Hyderabad)?/gi, "National Public School, Bengaluru")
    .replace(/Swecha \/ Viswam\.AI/gi, "Open Source Guild")
    .replace(/Avinya Hackathon/gi, "SIH Hackathon")
    .replace(/\bRohith\b/g, "Arjun")
    .replace(/BugZero/gi, "TestAgent")
    .replace(/Zero-script QA/gi, "AutoQA")
    .replace(/Veritas/gi, "DocVerify");
}

function scrubLegacyJsonValue(val: unknown): unknown {
  if (typeof val === "string") return scrubLegacyDemoText(val);
  if (Array.isArray(val)) return val.map(scrubLegacyJsonValue);
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) out[k] = scrubLegacyJsonValue(v);
    return out;
  }
  return val;
}

const DEMO_FACTS = {
  school: "IIIT Hyderabad",
  graduationYear: 2025,
  degreeMajor: "B.Tech CSE",
  hometown: "Bengaluru",
  highSchool: "National Public School, Bengaluru",
  nicheTech: [
    "Multi-Agent QA & Testing",
    "WebRTC & P2P Mesh",
    "ONNX & Edge Inference",
    "RAG & MCP Agents",
    "LiveKit & Voice AI",
    "Rapier2D & Physics Engines",
  ],
  projects: [
    {
      name: "Multi-Agent QA Engine",
      oneLineFact: "autonomous Playwright & LangGraph test runner with self-healing selectors",
    },
    {
      name: "WebRTC P2P Mesh + Edge ONNX",
      oneLineFact: "peer-to-peer WebRTC mesh with quantized ONNX edge inference & Rapier2D",
    },
  ],
  clubsAndLeadership: ["Open Source Guild", "Robotics & AI Club"],
  hobbiesAndActivities: ["Hackathons", "Open Source Maintainer", "Chess"],
  targetSectors: ["AI/Infra", "DevTools", "FinTech"],
};

/**
 * Returns the seeded sandbox Demo Evaluator account (`demo@mapped.in`), creating
 * and hydrating its `UserProfile` + 3-facet embeddings if not yet present.
 */
export async function getOrCreateDemoUser(): Promise<SessionUserWithProfile> {
  const demoEmail = "demo@mapped.in";
  const existing = await prisma.user.findUnique({
    where: { email: demoEmail },
    include: { profile: { omit: SESSION_PROFILE_OMIT } },
  });

  if (existing?.profile) {
    const profileJsonBlob = JSON.stringify({
      facts: existing.profile.extractedFactsJson,
      projects: existing.profile.projectsJson,
    });
    const demoEvents = await prisma.outreachEvent.findMany({
      where: { userId: existing.id },
      select: { id: true, payloadJson: true },
    });
    const dirtyEvents = demoEvents.filter((ev) =>
      /rohith|anurag|swecha|bugzero|veritas|zero-script|maheshwaram/i.test(
        JSON.stringify(ev.payloadJson)
      )
    );
    const hasLegacyPersonal =
      /rohith/i.test(existing.fullName) ||
      /rohith/i.test(existing.senderEmail || "") ||
      /anurag|swecha/i.test(existing.profile.collegeRaw || "") ||
      /anurag|swecha|bugzero|veritas|zero-script|rohith/i.test(existing.profile.outsideWorkBio || "") ||
      /anurag|swecha|bugzero|veritas|zero-script|rohith/i.test(profileJsonBlob) ||
      dirtyEvents.length > 0;

    if (!hasLegacyPersonal) {
      return existing;
    }

    await prisma.user.update({
      where: { id: existing.id },
      data: {
        fullName: "Arjun Mehta",
        firstName: "Arjun",
        senderEmail: "demo@signaldesk.in",
        senderSignature: "Best,\nArjun",
      },
    });
    await prisma.userProfile.update({
      where: { userId: existing.id },
      data: {
        headline: "Full-Stack & Multi-Agent AI Builder · IIIT Hyderabad '25",
        collegeCanonical: "univ:iiit_hyderabad",
        collegeRaw: "IIIT Hyderabad",
        graduationYear: 2025,
        degreeMajor: "B.Tech CSE",
        highSchool: "National Public School, Bengaluru",
        homeCity: "Bengaluru",
        currentCity: "Bengaluru",
        languages: ["Hindi", "English"],
        outsideWorkBio:
          "Open-source AI builder, Smart India Hackathon finalist, and systems engineer.",
        resumeFileName: "Arjun_Mehta_Demo_Resume.pdf",
        resumeRawText: scrubLegacyDemoText(existing.profile.resumeRawText || ""),
        extractedFactsJson: DEMO_FACTS as unknown as Prisma.InputJsonValue,
        skills: DEMO_FACTS.nicheTech,
        projectsJson: DEMO_FACTS.projects as unknown as Prisma.InputJsonValue,
        activities: ["Open Source Guild", "Robotics & AI Club", "SIH Finalist", "Chess"],
        clubsAndLeadership: DEMO_FACTS.clubsAndLeadership,
        hobbiesAndActivities: DEMO_FACTS.hobbiesAndActivities,
        achievements: ["SIH Finalist", "Open Source Maintainer"],
      },
    });
    const legacyDrafts = await prisma.emailDraft.findMany({ where: { userId: existing.id } });
    for (const d of legacyDrafts) {
      await prisma.emailDraft.update({
        where: { id: d.id },
        data: {
          subject: scrubLegacyDemoText(d.subject),
          bodyMarkdown: scrubLegacyDemoText(d.bodyMarkdown),
          bodyHtml: scrubLegacyDemoText(d.bodyHtml),
          aiConnectionText: scrubLegacyDemoText(d.aiConnectionText),
        },
      });
    }
    for (const ev of dirtyEvents) {
      await prisma.outreachEvent.update({
        where: { id: ev.id },
        data: {
          payloadJson: scrubLegacyJsonValue(ev.payloadJson) as Prisma.InputJsonValue,
        },
      });
    }
    const refreshed = await prisma.user.findUnique({
      where: { email: demoEmail },
      include: { profile: { omit: SESSION_PROFILE_OMIT } },
    });
    if (refreshed?.profile) return refreshed;
  }

  const demoResumeText = `Arjun Mehta
B.Tech Computer Science and Engineering, IIIT Hyderabad (2021 - 2025)
Location: Bengaluru, Karnataka | Languages: Hindi, English
Projects:
- Multi-Agent QA & Testing Engine: Autonomous Playwright + LangGraph multi-agent QA pipeline with self-healing DOM selectors and RAG trace verification.
- Edge ONNX Inference & WebRTC P2P Mesh: Browser-side quantized ONNX runtime paired with low-latency WebRTC P2P mesh signaling and Rapier2D physics simulations.
- Voice AI & Conversational Workflows: Shipped real-time voice AI agents using LiveKit and n8n WhatsApp automation.
Achievements: Smart India Hackathon (SIH) Finalist, Open Source Contributor.`;

  const demoFacts = DEMO_FACTS;

  const canonicalKeys = matchCanonicalEntities(demoResumeText).map((e) => e.key);
  if (canonicalKeys.length === 0) {
    canonicalKeys.push(
      ...CANONICAL_SEED.filter((c) => c.key === "univ:iiit_hyderabad").map((c) => c.key)
    );
  }

  const facets = await embedThreeFacets({
    technical:
      demoFacts.nicheTech.join(", ") +
      " " +
      demoFacts.projects.map((p) => p.oneLineFact).join(" "),
    domain: "AI/Infra DevTools FinTech Multi-Agent QA Voice AI Edge AI",
    personal: "IIIT Hyderabad Bengaluru Karnataka Open Source Guild SIH Chess",
    combined: demoResumeText,
  });

  const user =
    existing ??
    (await prisma.user.create({
      data: {
        email: demoEmail,
        passwordHash: hashPassword("mapped-demo-2026!"),
        fullName: "Arjun Mehta",
        firstName: "Arjun",
        isDemoAccount: true,
        onboardingCompleted: true,
        safeModeEnabled: true,
        senderEmail: "demo@signaldesk.in",
        senderSignature: "Best,\nArjun",
      },
    }));

  const profile = await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      headline: "Full-Stack & Multi-Agent AI Builder · IIIT Hyderabad '25",
      collegeCanonical: "univ:iiit_hyderabad",
      collegeRaw: "IIIT Hyderabad",
      graduationYear: 2025,
      degreeMajor: "B.Tech CSE",
      highSchool: demoFacts.highSchool,
      homeCity: "Bengaluru",
      currentCity: "Bengaluru",
      nationality: "India",
      languages: ["Hindi", "English"],
      outsideWorkBio:
        "Open-source AI builder, Smart India Hackathon finalist, and systems engineer.",
      resumeFileName: "Arjun_Mehta_Demo_Resume.pdf",
      resumeRawText: demoResumeText,
      extractedFactsJson: demoFacts as unknown as Prisma.InputJsonValue,
      skills: demoFacts.nicheTech,
      projectsJson: demoFacts.projects as unknown as Prisma.InputJsonValue,
      activities: ["Open Source Guild", "Robotics & AI Club", "SIH Finalist", "Chess"],
      clubsAndLeadership: demoFacts.clubsAndLeadership,
      hobbiesAndActivities: demoFacts.hobbiesAndActivities,
      achievements: ["SIH Finalist", "Open Source Maintainer"],
      targetRoles: ["Founding Engineer", "Full-Stack AI Intern"],
      targetSectors: demoFacts.targetSectors,
      targetStages: ["PRE_SEED", "SEED", "SERIES_A"],
      targetCities: ["Hyderabad", "Bengaluru", "Delhi NCR"],
      canonicalEntities: canonicalKeys,
      ...facets,
    },
  });

  return { ...user, profile };
}
