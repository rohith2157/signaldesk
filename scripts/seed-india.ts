try {
  process.loadEnvFile?.(".env");
} catch {
  // .env optional if already in environment
}
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { CANONICAL_SEED, matchCanonicalEntities } from "../src/lib/canonical-entities";
import { embedThreeFacets, getEmbeddingBackend, warmUpEmbeddings } from "../src/lib/embeddings";
import { syncIndianStartups } from "../src/lib/startup-sync";

const prisma = new PrismaClient();

function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("[seed-india] Warming up Xenova/bge-small-en-v1.5 embeddings...");
  const backend = await warmUpEmbeddings();
  console.log(`[seed-india] Embedding backend active: ${backend} (${getEmbeddingBackend()})`);

  // 1. Seed canonical_entities
  console.log(`[seed-india] Seeding ${CANONICAL_SEED.length} canonical entities...`);
  for (const item of CANONICAL_SEED) {
    await prisma.canonicalEntity.upsert({
      where: { key: item.key },
      update: {
        category: item.category,
        canonicalName: item.canonicalName,
        aliases: item.aliases,
        weight: item.weight,
      },
      create: {
        key: item.key,
        category: item.category,
        canonicalName: item.canonicalName,
        aliases: item.aliases,
        weight: item.weight,
        documentFrequency: 1,
      },
    });
  }

  // 2. Sync curated + live Indian startups & founders
  console.log("[seed-india] Syncing curated + live YC India & HN Algolia startups...");
  const syncResult = await syncIndianStartups(prisma, { includeLiveWeb: true });
  console.log("[seed-india] Sync summary:", syncResult);

  // 3. Seed default EmailTemplates (Initial, Warm Alumni, Day 7/14/21, Thank You)
  const templates = [
    {
      slug: "initial-cold-outreach",
      name: "Peer Engineer Cold Intro (Default)",
      category: "INITIAL_COLD_OUTREACH" as const,
      subjectTpl: "{{user.firstName}} x {{startup.name}} — {{match.topSignal}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\n[ai.connection]\n\nI am a {{user.degreeMajor}} builder at {{user.school}} shipping {{user.topProjectName}} ({{user.topProjectFact}}). Would love to send a 2-minute demo or grab a quick 15-minute chat if you are looking for hungry founding engineering help.\n\nBest,\n{{user.firstName}}",
      isDefault: true,
    },
    {
      slug: "warm-alumni-overlap",
      name: "Warm Campus / Community Overlap",
      category: "WARM_ALUMNI_OVERLAP" as const,
      subjectTpl: "Fellow {{match.topSignal}} builder — {{startup.name}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\n[ai.connection]\n\nI recently built {{user.topProjectName}} ({{user.topProjectFact}}) and have been following {{startup.name}}'s work closely. If you have 15 minutes this week, I would value sharing what I built and learning where your team needs extra engineering leverage.\n\nBest,\n{{user.firstName}}",
      isDefault: false,
    },
    {
      slug: "followup-day-7",
      name: "Day 7 Nudge (Same Thread)",
      category: "FOLLOWUP_DAY_7" as const,
      subjectTpl: "Re: {{user.firstName}} x {{startup.name}} — {{match.topSignal}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\nQuick nudge in case this got buried. Happy to share a short Loom/repo walkthrough of {{user.topProjectName}} tailored to {{startup.name}}'s stack.\n\nBest,\n{{user.firstName}}",
      isDefault: true,
    },
    {
      slug: "followup-day-14",
      name: "Day 14 Proof-of-Work Bump",
      category: "FOLLOWUP_DAY_14" as const,
      subjectTpl: "Re: {{user.firstName}} x {{startup.name}} — {{match.topSignal}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\nFollowing up once more — I just wrapped another benchmark on {{user.topProjectName}} and thought it might be relevant as {{startup.name}} scales. Open to a brief 10-minute intro whenever convenient.\n\nBest,\n{{user.firstName}}",
      isDefault: true,
    },
    {
      slug: "followup-day-21",
      name: "Day 21 Final Polite Check-In",
      category: "FOLLOWUP_DAY_21" as const,
      subjectTpl: "Re: {{user.firstName}} x {{startup.name}} — {{match.topSignal}}",
      bodyTpl:
        "Hi {{founder.firstName}},\n\nClosing the loop so I don't crowd your inbox — if {{startup.name}} opens up founding intern or engineering bandwidth later this quarter, I'd love to stay on your radar.\n\nBest,\n{{user.firstName}}",
      isDefault: true,
    },
    {
      slug: "meeting-thank-you",
      name: "Post-Chat Thank You Note",
      category: "MEETING_THANK_YOU" as const,
      subjectTpl: "Thanks for the chat, {{founder.firstName}}!",
      bodyTpl:
        "Hi {{founder.firstName}},\n\nThanks for taking 15 minutes to chat about {{startup.name}} today. Really enjoyed comparing notes on {{match.topSignal}} — attaching my follow-up notes and demo link below.\n\nBest,\n{{user.firstName}}",
      isDefault: true,
    },
  ];

  for (const tpl of templates) {
    await prisma.emailTemplate.upsert({
      where: { slug: tpl.slug },
      update: {
        name: tpl.name,
        category: tpl.category,
        subjectTpl: tpl.subjectTpl,
        bodyTpl: tpl.bodyTpl,
        isDefault: tpl.isDefault,
      },
      create: tpl,
    });
  }

  // 4. Seed Demo Evaluator User + UserProfile
  const demoEmail = "demo@mapped.in";
  const demoResumeText = `Maheshwaram Rohith
B.Tech Computer Science (AI & ML), Anurag University, Hyderabad (2022 - 2026)
Hometown: Hyderabad, Telangana | Languages: Telugu, Hindi, English
Projects:
- Multi-Agent QA & Testing Engine: Autonomous Playwright + LangGraph multi-agent QA pipeline with self-healing DOM selectors and RAG trace verification.
- Edge ONNX Inference & WebRTC P2P Mesh: Browser-side quantized ONNX runtime paired with low-latency WebRTC P2P mesh signaling and Rapier2D physics simulations.
- Indic Voice & Swecha / Viswam.AI Contributor: Built Telugu voice AI workflows using LiveKit and n8n WhatsApp automation.
Achievements: Avinya Hackathon Winner, Smart India Hackathon (SIH) Finalist, LeetCode 1000+ problems solved.`;

  const demoFacts = {
    school: "Anurag University",
    graduationYear: 2026,
    degreeMajor: "B.Tech CSE (AI & ML)",
    hometown: "Hyderabad",
    highSchool: "Narayana Junior College, Hyderabad",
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
    clubsAndLeadership: ["Swecha / Viswam.AI", "Avinya Hackathon"],
    hobbiesAndActivities: ["Hackathons", "Open Source Maintainer", "Chess"],
    targetSectors: ["AI/Infra", "DevTools", "FinTech"],
  };

  const demoEntities = matchCanonicalEntities(demoResumeText).map((e) => e.key);
  const demoFacets = await embedThreeFacets({
    technical: demoFacts.nicheTech.join(", ") + " " + demoFacts.projects.map((p) => p.oneLineFact).join(" "),
    domain: "AI/Infra DevTools FinTech Multi-Agent QA Voice AI Edge AI",
    personal: "Anurag University Hyderabad Telangana Swecha Viswam.AI Avinya Hackathon SIH LeetCode 1000+",
    combined: demoResumeText,
  });

  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      fullName: "Maheshwaram Rohith",
      firstName: "Rohith",
      isDemoAccount: true,
      onboardingCompleted: true,
      safeModeEnabled: true,
      senderEmail: "rohith@mapped.in",
      senderSignature: "Best,\nRohith",
    },
    create: {
      email: demoEmail,
      passwordHash: hashPasswordSync("mapped-demo-2026!"),
      fullName: "Maheshwaram Rohith",
      firstName: "Rohith",
      isDemoAccount: true,
      onboardingCompleted: true,
      safeModeEnabled: true,
      senderEmail: "rohith@mapped.in",
      senderSignature: "Best,\nRohith",
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: demoUser.id },
    update: {
      headline: "Full-Stack & Multi-Agent AI Builder · Anurag University '26",
      collegeCanonical: "univ:anurag_university",
      collegeRaw: "Anurag University, Hyderabad",
      graduationYear: 2026,
      degreeMajor: "B.Tech CSE (AI & ML)",
      highSchool: demoFacts.highSchool,
      homeCity: "Hyderabad",
      currentCity: "Hyderabad",
      nationality: "India",
      languages: ["Telugu", "Hindi"],
      outsideWorkBio: "Swecha / Viswam.AI volunteer, Avinya Hackathon winner, and LeetCode 1000+ solver.",
      resumeFileName: "Maheshwaram_Rohith_Resume.pdf",
      resumeRawText: demoResumeText,
      extractedFactsJson: demoFacts,
      skills: demoFacts.nicheTech,
      projectsJson: demoFacts.projects,
      activities: ["Swecha / Viswam.AI", "Avinya Hackathon", "SIH", "LeetCode 1000+"],
      clubsAndLeadership: demoFacts.clubsAndLeadership,
      hobbiesAndActivities: demoFacts.hobbiesAndActivities,
      achievements: ["Avinya Hackathon", "SIH", "LeetCode 1000+"],
      targetRoles: ["Founding Engineer", "Full-Stack AI Intern"],
      targetSectors: ["AI/Infra", "DevTools", "FinTech"],
      targetStages: ["PRE_SEED", "SEED", "SERIES_A"],
      targetCities: ["Hyderabad", "Bengaluru", "Delhi NCR"],
      canonicalEntities: demoEntities,
      ...demoFacets,
    },
    create: {
      userId: demoUser.id,
      headline: "Full-Stack & Multi-Agent AI Builder · Anurag University '26",
      collegeCanonical: "univ:anurag_university",
      collegeRaw: "Anurag University, Hyderabad",
      graduationYear: 2026,
      degreeMajor: "B.Tech CSE (AI & ML)",
      highSchool: demoFacts.highSchool,
      homeCity: "Hyderabad",
      currentCity: "Hyderabad",
      nationality: "India",
      languages: ["Telugu", "Hindi"],
      outsideWorkBio: "Swecha / Viswam.AI volunteer, Avinya Hackathon winner, and LeetCode 1000+ solver.",
      resumeFileName: "Maheshwaram_Rohith_Resume.pdf",
      resumeRawText: demoResumeText,
      extractedFactsJson: demoFacts,
      skills: demoFacts.nicheTech,
      projectsJson: demoFacts.projects,
      activities: ["Swecha / Viswam.AI", "Avinya Hackathon", "SIH", "LeetCode 1000+"],
      clubsAndLeadership: demoFacts.clubsAndLeadership,
      hobbiesAndActivities: demoFacts.hobbiesAndActivities,
      achievements: ["Avinya Hackathon", "SIH", "LeetCode 1000+"],
      targetRoles: ["Founding Engineer", "Full-Stack AI Intern"],
      targetSectors: ["AI/Infra", "DevTools", "FinTech"],
      targetStages: ["PRE_SEED", "SEED", "SERIES_A"],
      targetCities: ["Hyderabad", "Bengaluru", "Delhi NCR"],
      canonicalEntities: demoEntities,
      ...demoFacets,
    },
  });

  const [entityCount, startupCount, founderCount, templateCount, userCount] = await Promise.all([
    prisma.canonicalEntity.count(),
    prisma.startup.count(),
    prisma.founder.count(),
    prisma.emailTemplate.count(),
    prisma.user.count(),
  ]);

  console.log(
    `[seed-india] COMPLETE — canonical_entities=${entityCount}, startups=${startupCount}, founders=${founderCount}, templates=${templateCount}, users=${userCount}`
  );
}

main()
  .catch((err) => {
    console.error("[seed-india] FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
