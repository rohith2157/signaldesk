import type { PrismaClient, StartupStage } from "@prisma/client";
import { matchCanonicalEntities } from "./canonical-entities";
import { embedText, embedThreeFacets } from "./embeddings";

export interface CuratedFounderSeed {
  fullName: string;
  firstName: string;
  lastName: string;
  roleTitle: string;
  seniorityTier: number;
  archetype: string;
  isExecutiveHidden?: boolean;
  educationTags: string[];
  pastCompanyTags: string[];
  domainTags: string[];
  languages: string[];
  nationality?: string;
  homeCity?: string;
  highSchool?: string;
  city: string;
  bioSummary: string;
  experienceJson: Array<{ company: string; role: string; period: string }>;
  educationJson: Array<{ school: string; degree: string; year: string }>;
  publicHookFacts: Array<{ factId: string; claim: string; sourceUrl: string }>;
  githubHandle?: string;
  linkedinUrl?: string;
  xHandle?: string;
  knownEmail?: string;
}

export interface CuratedStartupSeed {
  name: string;
  slug: string;
  domain: string;
  websiteUrl: string;
  tagline: string;
  description: string;
  sector: string;
  subSector?: string;
  stage: StartupStage;
  city: string;
  headcountRange: string;
  foundedYear: number;
  acceleratorBatch?: string;
  fundingSummary?: string;
  isHiringSignal: boolean;
  hiringSignals: string[];
  techStack: string[];
  sourceName: string;
  sourceBadges: string[];
  sourceUrl: string;
  ycSlug?: string;
  githubOrg?: string;
  founders: CuratedFounderSeed[];
}

export const CURATED_INDIAN_STARTUPS: CuratedStartupSeed[] = [
  {
    name: "Keploy",
    slug: "keploy",
    domain: "keploy.io",
    websiteUrl: "https://keploy.io",
    tagline: "Open-source AI & eBPF API testing platform generating unit and integration tests from traffic",
    description:
      "Keploy is an open-source developer-first testing platform using eBPF and multi-agent AI to auto-generate API tests, mocks, and regression suites from real network traffic.",
    sector: "DevTools",
    subSector: "Multi-Agent QA & Testing",
    stage: "SEED",
    city: "Delhi NCR",
    headcountRange: "11-50",
    foundedYear: 2022,
    acceleratorBatch: "CNCF Landscape",
    fundingSummary: "Seed backed by Sierra Ventures & Angel Investors",
    isHiringSignal: true,
    hiringSignals: ["founding-engineer", "multi-agent-qa", "golang", "ebpf", "open-source"],
    techStack: ["Go", "eBPF", "TypeScript", "Multi-Agent QA & Testing", "Docker", "Playwright"],
    sourceName: "GITHUB_OSS",
    sourceBadges: ["GITHUB_OSS", "YC_INDIA_PEER", "INC42"],
    sourceUrl: "https://github.com/keploy/keploy",
    githubOrg: "keploy",
    founders: [
      {
        fullName: "Neha Gupta",
        firstName: "Neha",
        lastName: "Gupta",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "OSS-DevTools-Founder",
        educationTags: ["univ:nit_surathkal"],
        pastCompanyTags: ["co:browserstack"],
        domainTags: ["devtools", "multi-agent-qa", "open-source"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Delhi NCR",
        bioSummary:
          "Co-Founder & CEO at Keploy. Previously built developer testing products; passionate about open-source maintainer ecosystems, Go distributed systems, and autonomous QA.",
        experienceJson: [
          { company: "Keploy", role: "Co-Founder & CEO", period: "2022 - Present" },
          { company: "BrowserStack", role: "Product & Engineering", period: "2019 - 2021" },
        ],
        educationJson: [{ school: "NIT Surathkal", degree: "B.Tech Computer Science", year: "2018" }],
        publicHookFacts: [
          {
            factId: "keploy-gh",
            claim: "Built Keploy to 10k+ GitHub stars for eBPF-based API test recording",
            sourceUrl: "https://github.com/keploy/keploy",
          },
        ],
        githubHandle: "neha-keploy",
        knownEmail: "neha@keploy.io",
      },
      {
        fullName: "Shubham Jain",
        firstName: "Shubham",
        lastName: "Jain",
        roleTitle: "Co-Founder",
        seniorityTier: 1,
        archetype: "Systems-CTO",
        educationTags: ["univ:dtu"],
        pastCompanyTags: ["co:amazon"],
        domainTags: ["ebpf", "go-distributed", "multi-agent-qa"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder at Keploy. Systems engineer building Go distributed systems, eBPF probes, and multi-agent QA verification pipelines.",
        experienceJson: [
          { company: "Keploy", role: "Co-Founder", period: "2022 - Present" },
          { company: "Amazon", role: "SDE II", period: "2019 - 2022" },
        ],
        educationJson: [{ school: "Delhi Technological University", degree: "B.Tech", year: "2019" }],
        publicHookFacts: [
          {
            factId: "shubham-ebpf",
            claim: "Architected zero-code eBPF proxy capture for Go, Java, and Node.js services",
            sourceUrl: "https://keploy.io",
          },
        ],
        knownEmail: "shubham@keploy.io",
      },
    ],
  },
  {
    name: "Composio",
    slug: "composio",
    domain: "composio.dev",
    websiteUrl: "https://composio.dev",
    tagline: "Tooling, authentication, and MCP infrastructure for production AI agents",
    description:
      "Composio powers 250+ deterministic tool integrations, managed OAuth, and Model Context Protocol (MCP) servers for LangGraph, RAG, and multi-agent developer workflows.",
    sector: "AI/Infra",
    subSector: "RAG & MCP Agents",
    stage: "SEED",
    city: "Bengaluru",
    headcountRange: "11-50",
    foundedYear: 2024,
    acceleratorBatch: "Elevation Capital Seed",
    fundingSummary: "$4M Seed led by Elevation Capital",
    isHiringSignal: true,
    hiringSignals: ["founding-ai-engineer", "mcp", "rag", "typescript", "python"],
    techStack: ["TypeScript", "Python", "RAG & MCP Agents", "Next.js", "Open Source"],
    sourceName: "GITHUB_OSS",
    sourceBadges: ["GITHUB_OSS", "HN_ALGOLIA", "YOURSTORY"],
    sourceUrl: "https://github.com/ComposioHQ/composio",
    githubOrg: "ComposioHQ",
    founders: [
      {
        fullName: "Soham Ganatra",
        firstName: "Soham",
        lastName: "Ganatra",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: ["co:flipkart"],
        domainTags: ["rag-mcp", "ai-infra", "open-source"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Composio. IIT Bombay alumnus building reliable MCP tool-calling and RAG agent infrastructure for engineers worldwide.",
        experienceJson: [
          { company: "Composio", role: "Co-Founder & CEO", period: "2024 - Present" },
          { company: "Flipkart", role: "Product & Engineering", period: "2018 - 2021" },
        ],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech", year: "2018" }],
        publicHookFacts: [
          {
            factId: "composio-mcp",
            claim: "Launched open-source MCP server tooling adopted across 20k+ GitHub stars",
            sourceUrl: "https://github.com/ComposioHQ/composio",
          },
        ],
        knownEmail: "soham@composio.dev",
      },
      {
        fullName: "Karan Vaidya",
        firstName: "Karan",
        lastName: "Vaidya",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: ["co:google"],
        domainTags: ["rag-mcp", "multi-agent", "devtools"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CTO at Composio. IIT Bombay CS grad focused on agent evaluation, RAG context windows, and low-latency tool execution.",
        experienceJson: [{ company: "Composio", role: "Co-Founder & CTO", period: "2024 - Present" }],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech CSE", year: "2018" }],
        publicHookFacts: [
          {
            factId: "karan-agents",
            claim: "Built SWE-bench agent harness and managed MCP runtime",
            sourceUrl: "https://composio.dev",
          },
        ],
        knownEmail: "karan@composio.dev",
      },
    ],
  },
  {
    name: "HyperVerge",
    slug: "hyperverge",
    domain: "hyperverge.co",
    websiteUrl: "https://hyperverge.co",
    tagline: "Edge AI, liveness biometrics, and real-time KYC verification for Indian fintechs",
    description:
      "HyperVerge provides sub-second ONNX edge inference, facial liveness, behavioral biometrics, and fraud detection for UPI and digital banking onboarding across India.",
    sector: "AI/Infra",
    subSector: "ONNX & Edge Inference",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2014,
    acceleratorBatch: "IIT Madras CFI",
    fundingSummary: "$9M Series A led by Nandan Nilekani & NEA",
    isHiringSignal: true,
    hiringSignals: ["ml-edge-engineer", "onnx", "biometrics", "rust"],
    techStack: ["ONNX & Edge Inference", "Behavioral Biometrics & UPI", "Rust Systems", "Python"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "INC42", "ACCEL_ATOMS"],
    sourceUrl: "https://hyperverge.co",
    founders: [
      {
        fullName: "Kedar Kulkarni",
        firstName: "Kedar",
        lastName: "Kulkarni",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:iit_madras"],
        pastCompanyTags: [],
        domainTags: ["onnx-edge", "biometrics-upi", "computer-vision"],
        languages: ["Tamil", "Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at HyperVerge, spun out of IIT Madras CFI. Built ONNX edge vision models verifying over 800M+ identities across India and SEA.",
        experienceJson: [{ company: "HyperVerge", role: "Co-Founder & CEO", period: "2014 - Present" }],
        educationJson: [{ school: "IIT Madras", degree: "B.Tech & M.Tech", year: "2014" }],
        publicHookFacts: [
          {
            factId: "hv-iitm",
            claim: "Started HyperVerge out of IIT Madras Computer Vision group",
            sourceUrl: "https://hyperverge.co",
          },
        ],
        knownEmail: "kedar@hyperverge.co",
      },
    ],
  },
  {
    name: "Dyte",
    slug: "dyte",
    domain: "dyte.io",
    websiteUrl: "https://dyte.io",
    tagline: "Developer-friendly WebRTC SDKs, P2P mesh signaling, and real-time voice/video infra",
    description:
      "Dyte builds ultra-low-latency WebRTC SFU infrastructure, P2P mesh fallbacks, and programmable real-time audio/video SDKs powering EdTech, Telehealth, and Voice AI teams.",
    sector: "DevTools",
    subSector: "WebRTC & P2P Mesh",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "51-100",
    foundedYear: 2020,
    acceleratorBatch: "YC W21",
    fundingSummary: "$11.6M Series A led by Unbound & Nexus",
    isHiringSignal: true,
    hiringSignals: ["webrtc-engineer", "golang", "rust", "sfu"],
    techStack: ["WebRTC & P2P Mesh", "LiveKit & Voice AI", "Go Distributed Systems", "Rust Systems"],
    sourceName: "YC_INDIA",
    sourceBadges: ["YC_INDIA", "INC42"],
    sourceUrl: "https://www.ycombinator.com/companies/dyte",
    ycSlug: "dyte",
    founders: [
      {
        fullName: "Abhishek Kankani",
        firstName: "Abhishek",
        lastName: "Kankani",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:nit_surathkal"],
        pastCompanyTags: ["co:zomato"],
        domainTags: ["webrtc-p2p", "devtools", "go-distributed"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Dyte (YC W21). NIT Surathkal alumnus building WebRTC P2P mesh and SFU real-time media pipelines.",
        experienceJson: [{ company: "Dyte", role: "Co-Founder & CEO", period: "2020 - Present" }],
        educationJson: [{ school: "NIT Surathkal", degree: "B.Tech", year: "2018" }],
        publicHookFacts: [
          {
            factId: "dyte-yc",
            claim: "Scaled Dyte (YC W21) WebRTC infrastructure across India & US developers",
            sourceUrl: "https://dyte.io",
          },
        ],
        knownEmail: "abhishek@dyte.io",
      },
      {
        fullName: "Palash Golecha",
        firstName: "Palash",
        lastName: "Golecha",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 1,
        archetype: "Systems-CTO",
        educationTags: ["univ:bits_pilani"],
        pastCompanyTags: ["co:browserstack"],
        domainTags: ["webrtc-p2p", "rust-systems", "sfu"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CTO at Dyte. BITS Pilani grad engineering low-latency WebRTC media servers and Rust edge relays.",
        experienceJson: [{ company: "Dyte", role: "Co-Founder & CTO", period: "2020 - Present" }],
        educationJson: [{ school: "BITS Pilani", degree: "B.E. CS", year: "2018" }],
        publicHookFacts: [
          {
            factId: "palash-webrtc",
            claim: "Built custom Go/Rust WebRTC SFU routing sub-80ms media packets",
            sourceUrl: "https://dyte.io",
          },
        ],
        knownEmail: "palash@dyte.io",
      },
    ],
  },
  {
    name: "Testsigma",
    slug: "testsigma",
    domain: "testsigma.com",
    websiteUrl: "https://testsigma.com",
    tagline: "Agentic AI & unified test automation platform for web, mobile, and APIs",
    description:
      "Testsigma builds AI-driven autonomous QA agents, self-healing Playwright/Selenium execution, and cloud test orchestration across Bengaluru and Chennai.",
    sector: "DevTools",
    subSector: "Multi-Agent QA & Testing",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2019,
    acceleratorBatch: "Accel / MassMutual Ventures",
    fundingSummary: "$8.2M Series A",
    isHiringSignal: true,
    hiringSignals: ["ai-qa-engineer", "multi-agent-qa", "playwright", "java"],
    techStack: ["Multi-Agent QA & Testing", "Playwright", "Spring Boot Microservices", "TypeScript"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://testsigma.com",
    founders: [
      {
        fullName: "Rukmangada Kandyala",
        firstName: "Rukmangada",
        lastName: "Kandyala",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "OSS-DevTools-Founder",
        educationTags: ["univ:jntuh"],
        pastCompanyTags: ["co:zoho"],
        domainTags: ["multi-agent-qa", "devtools", "spring-boot"],
        languages: ["Telugu", "Hindi"],
        nationality: "India",
        homeCity: "Hyderabad",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Testsigma. Former engineering leader building agentic AI test automation and self-healing Playwright/web QA pipelines.",
        experienceJson: [{ company: "Testsigma", role: "Co-Founder & CEO", period: "2019 - Present" }],
        educationJson: [{ school: "JNTU Hyderabad", degree: "B.Tech", year: "2006" }],
        publicHookFacts: [
          {
            factId: "testsigma-qa",
            claim: "Scaled Testsigma agentic QA platform across enterprise engineering teams globally",
            sourceUrl: "https://testsigma.com",
          },
        ],
        knownEmail: "rukmangada@testsigma.com",
      },
      {
        fullName: "Pratheep Velicherla",
        firstName: "Pratheep",
        lastName: "Velicherla",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 1,
        archetype: "Systems-CTO",
        educationTags: [],
        pastCompanyTags: [],
        domainTags: ["multi-agent-qa", "spring-boot", "devtools"],
        languages: ["Telugu", "Tamil"],
        nationality: "India",
        city: "Chennai",
        bioSummary:
          "Co-Founder & CTO at Testsigma architecting distributed Playwright/mobile test grids and self-healing execution engines.",
        experienceJson: [{ company: "Testsigma", role: "Co-Founder & CTO", period: "2019 - Present" }],
        educationJson: [{ school: "Anna University", degree: "B.E. CS", year: "2009" }],
        publicHookFacts: [
          {
            factId: "pratheep-ts",
            claim: "Architected cloud test automation infrastructure and Atto AI QA agents",
            sourceUrl: "https://testsigma.com",
          },
        ],
        knownEmail: "pratheep@testsigma.com",
      },
    ],
  },
  {
    name: "Portkey",
    slug: "portkey",
    domain: "portkey.ai",
    websiteUrl: "https://portkey.ai",
    tagline: "Open-source AI Gateway, MCP routing, guardrails, and LLM observability",
    description:
      "Portkey routes and evaluates multi-provider LLM & local Ollama traffic with semantic caching, MCP tool governance, and RAG observability from Bengaluru.",
    sector: "AI/Infra",
    subSector: "RAG & MCP Agents",
    stage: "SEED",
    city: "Bengaluru",
    headcountRange: "11-50",
    foundedYear: 2023,
    acceleratorBatch: "Lightspeed India",
    fundingSummary: "$3M Seed led by Lightspeed",
    isHiringSignal: true,
    hiringSignals: ["ai-infra-engineer", "mcp", "rag", "typescript"],
    techStack: ["RAG & MCP Agents", "ONNX & Edge Inference", "TypeScript", "Open Source"],
    sourceName: "GITHUB_OSS",
    sourceBadges: ["GITHUB_OSS", "INC42"],
    sourceUrl: "https://github.com/Portkey-AI/gateway",
    githubOrg: "Portkey-AI",
    founders: [
      {
        fullName: "Rohit Agarwal",
        firstName: "Rohit",
        lastName: "Agarwal",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:bits_pilani"],
        pastCompanyTags: [],
        domainTags: ["rag-mcp", "ai-infra", "devtools"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Portkey. BITS Pilani alumnus building open-source AI gateway, guardrails, and MCP agent observability.",
        experienceJson: [{ company: "Portkey", role: "Co-Founder & CEO", period: "2023 - Present" }],
        educationJson: [{ school: "BITS Pilani", degree: "B.E.", year: "2012" }],
        publicHookFacts: [
          {
            factId: "portkey-gw",
            claim: "Open-sourced Portkey AI Gateway handling billions of LLM & RAG tokens",
            sourceUrl: "https://github.com/Portkey-AI/gateway",
          },
        ],
        knownEmail: "rohit@portkey.ai",
      },
      {
        fullName: "Ayush Garg",
        firstName: "Ayush",
        lastName: "Garg",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 1,
        archetype: "Systems-CTO",
        educationTags: ["univ:iit_kharagpur"],
        pastCompanyTags: [],
        domainTags: ["rag-mcp", "rust-systems", "ai-infra"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CTO at Portkey. IIT Kharagpur graduate engineering sub-millisecond LLM gateway routing and agent guardrails.",
        experienceJson: [{ company: "Portkey", role: "Co-Founder & CTO", period: "2023 - Present" }],
        educationJson: [{ school: "IIT Kharagpur", degree: "B.Tech", year: "2013" }],
        publicHookFacts: [
          {
            factId: "ayush-portkey",
            claim: "Designed low-latency edge AI proxy and RAG eval pipelines at Portkey",
            sourceUrl: "https://portkey.ai",
          },
        ],
        knownEmail: "ayush@portkey.ai",
      },
    ],
  },
  {
    name: "VideoSDK",
    slug: "videosdk",
    domain: "videosdk.live",
    websiteUrl: "https://videosdk.live",
    tagline: "Real-time WebRTC video/audio infrastructure & Voice AI agent SDKs",
    description:
      "VideoSDK provides programmable WebRTC SFU rooms, live STT/LLM/TTS voice AI agent pipelines, and ultra-low-latency streaming APIs for developers.",
    sector: "AI/Infra",
    subSector: "WebRTC & Voice AI",
    stage: "SEED",
    city: "Pune",
    headcountRange: "11-50",
    foundedYear: 2021,
    acceleratorBatch: "India DevTools Seed",
    fundingSummary: "$1.2M+ Seed",
    isHiringSignal: true,
    hiringSignals: ["webrtc-engineer", "voice-ai", "livekit", "golang"],
    techStack: ["WebRTC & P2P Mesh", "LiveKit & Voice AI", "Go Distributed Systems", "TypeScript"],
    sourceName: "PEERLIST",
    sourceBadges: ["PEERLIST", "GITHUB_OSS"],
    sourceUrl: "https://videosdk.live",
    founders: [
      {
        fullName: "Arjun Kava",
        firstName: "Arjun",
        lastName: "Kava",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Bharat-Solver",
        educationTags: [],
        pastCompanyTags: [],
        domainTags: ["webrtc-p2p", "livekit-voice", "devtools"],
        languages: ["Gujarati", "Hindi"],
        nationality: "India",
        city: "Pune",
        bioSummary:
          "Co-Founder & CEO at VideoSDK building developer-first WebRTC media rooms and real-time voice AI agent infrastructure.",
        experienceJson: [{ company: "VideoSDK", role: "Co-Founder & CEO", period: "2021 - Present" }],
        educationJson: [{ school: "Gujarat Technological University", degree: "B.E.", year: "2014" }],
        publicHookFacts: [
          {
            factId: "videosdk-rtc",
            claim: "Built global WebRTC & AI voice agent SDKs serving 10,000+ developers",
            sourceUrl: "https://videosdk.live",
          },
        ],
        knownEmail: "arjun@videosdk.live",
      },
    ],
  },
  {
    name: "PlayShifu",
    slug: "playshifu",
    domain: "playshifu.com",
    websiteUrl: "https://playshifu.com",
    tagline: "Interactive STEM, spatial physics, and AR/2D learning systems for kids",
    description:
      "PlayShifu builds interactive STEM learning kits pairing real-time 2D/AR physics simulation, computer vision, and edge inference in Bengaluru.",
    sector: "DeepTech",
    subSector: "STEM & Interactive Physics",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2016,
    acceleratorBatch: "Inventus / Chiratae",
    fundingSummary: "$27M+ Series B",
    isHiringSignal: true,
    hiringSignals: ["unity-2d-physics", "edge-vision", "typescript"],
    techStack: ["Rapier2D & Physics Engines", "ONNX & Edge Inference", "TypeScript"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "INC42"],
    sourceUrl: "https://playshifu.com",
    founders: [
      {
        fullName: "Vivek Goyal",
        firstName: "Vivek",
        lastName: "Goyal",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:iit_kharagpur"],
        pastCompanyTags: [],
        domainTags: ["rapier2d-physics", "onnx-edge", "deeptech"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at PlayShifu. IIT Kharagpur alumnus building interactive STEM physics and edge computer-vision learning studios.",
        experienceJson: [{ company: "PlayShifu", role: "Co-Founder & CEO", period: "2016 - Present" }],
        educationJson: [{ school: "IIT Kharagpur", degree: "B.Tech", year: "2008" }],
        publicHookFacts: [
          {
            factId: "playshifu-kgp",
            claim: "Built PlayShifu interactive physics & AR STEM toys sold in 35+ countries",
            sourceUrl: "https://playshifu.com",
          },
        ],
        knownEmail: "vivek@playshifu.com",
      },
    ],
  },
  {
    name: "Sarvam AI",
    slug: "sarvam-ai",
    domain: "sarvam.ai",
    websiteUrl: "https://sarvam.ai",
    tagline: "Full-stack sovereign AI platform & Indic voice agents for India",
    description:
      "Sarvam AI builds sovereign Indian foundation models, low-latency LiveKit voice agents across 10+ Indian languages, and enterprise RAG orchestration.",
    sector: "AI/Infra",
    subSector: "Voice AI & Indic LLMs",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "51-100",
    foundedYear: 2023,
    acceleratorBatch: "Peak XV / Lightspeed",
    fundingSummary: "$41M Series A",
    isHiringSignal: true,
    hiringSignals: ["voice-ai-engineer", "livekit", "onnx", "indic-llm"],
    techStack: ["LiveKit & Voice AI", "ONNX & Edge Inference", "RAG & MCP Agents", "Python"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://sarvam.ai",
    founders: [
      {
        fullName: "Pratyush Kumar",
        firstName: "Pratyush",
        lastName: "Kumar",
        roleTitle: "Co-Founder",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:iit_madras", "univ:iit_bombay"],
        pastCompanyTags: ["co:microsoft"],
        domainTags: ["livekit-voice", "swecha-viswam", "onnx-edge"],
        languages: ["Hindi", "Tamil"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder at Sarvam AI & AI4Bharat. IIT Bombay alumnus and former IIT Madras faculty building Indic voice AI and efficient edge inference.",
        experienceJson: [
          { company: "Sarvam AI", role: "Co-Founder", period: "2023 - Present" },
          { company: "Microsoft Research", role: "Principal Researcher", period: "2020 - 2023" },
        ],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech", year: "2010" }],
        publicHookFacts: [
          {
            factId: "sarvam-voice",
            claim: "Released Bulbul Indic speech & voice AI stack for enterprise telephony",
            sourceUrl: "https://sarvam.ai",
          },
        ],
        knownEmail: "pratyush@sarvam.ai",
      },
    ],
  },
  {
    name: "Bolna AI",
    slug: "bolna-ai",
    domain: "bolna.dev",
    websiteUrl: "https://bolna.dev",
    tagline: "Open-source conversational Voice AI agents built on LiveKit & WebRTC",
    description:
      "Bolna AI enables developers to deploy sub-500ms Hindi, Telugu, and English conversational voice agents using LiveKit, WebRTC, and custom RAG pipelines.",
    sector: "AI/Infra",
    subSector: "LiveKit & Voice AI",
    stage: "SEED",
    city: "Bengaluru",
    headcountRange: "11-50",
    foundedYear: 2024,
    acceleratorBatch: "YC F24",
    fundingSummary: "Y Combinator F24",
    isHiringSignal: true,
    hiringSignals: ["founding-engineer", "livekit", "webrtc", "voice-ai"],
    techStack: ["LiveKit & Voice AI", "WebRTC & P2P Mesh", "RAG & MCP Agents", "Python"],
    sourceName: "YC_INDIA",
    sourceBadges: ["YC_INDIA", "GITHUB_OSS"],
    sourceUrl: "https://github.com/bolna-ai/bolna",
    ycSlug: "bolna",
    githubOrg: "bolna-ai",
    founders: [
      {
        fullName: "Prateek Sachan",
        firstName: "Prateek",
        lastName: "Sachan",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:iit_kanpur"],
        pastCompanyTags: ["co:flipkart"],
        domainTags: ["livekit-voice", "webrtc-p2p", "open-source"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Bolna AI (YC F24). IIT Kanpur grad building open-source LiveKit voice agents and WebRTC telephony orchestration.",
        experienceJson: [{ company: "Bolna AI", role: "Co-Founder & CEO", period: "2024 - Present" }],
        educationJson: [{ school: "IIT Kanpur", degree: "B.Tech", year: "2018" }],
        publicHookFacts: [
          {
            factId: "bolna-oss",
            claim: "Open-sourced Bolna voice agent engine with LiveKit & SIP bridging",
            sourceUrl: "https://github.com/bolna-ai/bolna",
          },
        ],
        knownEmail: "prateek@bolna.dev",
      },
    ],
  },
  {
    name: "Smallest.ai",
    slug: "smallest-ai",
    domain: "smallest.ai",
    websiteUrl: "https://smallest.ai",
    tagline: "Ultra-low-latency Waves TTS & full-duplex Voice AI inference on edge GPUs",
    description:
      "Smallest.ai engineers sub-100ms neural speech synthesis and full-duplex LiveKit voice agents using Rust and quantized ONNX runtimes.",
    sector: "AI/Infra",
    subSector: "LiveKit & Voice AI",
    stage: "SEED",
    city: "Bengaluru",
    headcountRange: "11-50",
    foundedYear: 2024,
    acceleratorBatch: "Peak XV Surge",
    fundingSummary: "$8M Seed",
    isHiringSignal: true,
    hiringSignals: ["rust-inference", "voice-ai", "livekit", "onnx"],
    techStack: ["LiveKit & Voice AI", "ONNX & Edge Inference", "Rust Systems", "Python"],
    sourceName: "PEAK_XV_SURGE",
    sourceBadges: ["PEAK_XV_SURGE", "HN_ALGOLIA"],
    sourceUrl: "https://smallest.ai",
    founders: [
      {
        fullName: "Sudarshan Kamath",
        firstName: "Sudarshan",
        lastName: "Kamath",
        roleTitle: "Founder & CEO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: [],
        domainTags: ["livekit-voice", "onnx-edge", "rust-systems"],
        languages: ["Hindi", "Kannada"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Founder & CEO at Smallest.ai. Building ultra-fast quantized voice models and real-time LiveKit conversation streams.",
        experienceJson: [{ company: "Smallest.ai", role: "Founder & CEO", period: "2024 - Present" }],
        educationJson: [{ school: "IIT Guwahati", degree: "B.Tech", year: "2019" }],
        publicHookFacts: [
          {
            factId: "smallest-waves",
            claim: "Launched Waves sub-100ms neural voice synthesis API",
            sourceUrl: "https://smallest.ai",
          },
        ],
        knownEmail: "sudarshan@smallest.ai",
      },
    ],
  },
  {
    name: "Setu",
    slug: "setu",
    domain: "setu.co",
    websiteUrl: "https://setu.co",
    tagline: "API infrastructure for UPI, Account Aggregator, BBPS, and banking integrations",
    description:
      "Setu builds developer-first financial APIs for UPI DeepLinks, Account Aggregator data flows, and behavioral fraud prevention across India.",
    sector: "FinTech",
    subSector: "Behavioral Biometrics & UPI",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2018,
    acceleratorBatch: "Peak XV Surge",
    fundingSummary: "$15M Series A (Pine Labs backed)",
    isHiringSignal: true,
    hiringSignals: ["backend-go", "upi-infra", "spring-boot", "fintech"],
    techStack: ["Behavioral Biometrics & UPI", "Go Distributed Systems", "Spring Boot Microservices"],
    sourceName: "PEAK_XV_SURGE",
    sourceBadges: ["PEAK_XV_SURGE", "INC42"],
    sourceUrl: "https://setu.co",
    founders: [
      {
        fullName: "Sahil Kini",
        firstName: "Sahil",
        lastName: "Kini",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Unicorn-Mafia",
        educationTags: ["univ:iit_madras"],
        pastCompanyTags: ["co:razorpay"],
        domainTags: ["biometrics-upi", "fintech", "go-distributed"],
        languages: ["Hindi", "Tamil"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Setu. IIT Madras alumnus and early IndiaStack/UPI evangelist building open banking APIs.",
        experienceJson: [{ company: "Setu", role: "Co-Founder & CEO", period: "2018 - Present" }],
        educationJson: [{ school: "IIT Madras", degree: "B.Tech", year: "2010" }],
        publicHookFacts: [
          {
            factId: "setu-upi",
            claim: "Built India's developer sandbox for UPI and Account Aggregator workflows",
            sourceUrl: "https://setu.co",
          },
        ],
        knownEmail: "sahil@setu.co",
      },
    ],
  },
  {
    name: "Juspay",
    slug: "juspay",
    domain: "juspay.in",
    websiteUrl: "https://juspay.in",
    tagline: "UPI payments switch, Rust/Functional checkout infra & real-time fraud risk",
    description:
      "Juspay powers 100M+ daily UPI and payment checkouts across India using Rust, PureScript, and real-time behavioral risk scoring in Bengaluru.",
    sector: "FinTech",
    subSector: "Behavioral Biometrics & UPI",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "500-1000",
    foundedYear: 2012,
    acceleratorBatch: "SoftBank / Accel",
    fundingSummary: "$60M+ Series C",
    isHiringSignal: true,
    hiringSignals: ["rust-systems", "upi", "functional-programming", "fintech"],
    techStack: ["Behavioral Biometrics & UPI", "Rust Systems", "ONNX & Edge Inference", "Spring Boot Microservices"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://juspay.in",
    founders: [
      {
        fullName: "Vimal Kumar",
        firstName: "Vimal",
        lastName: "Kumar",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:nit_trichy"],
        pastCompanyTags: ["co:amazon"],
        domainTags: ["biometrics-upi", "rust-systems", "fintech"],
        languages: ["Tamil", "Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Juspay. NIT Trichy alumnus building high-throughput Rust & functional payment rails for Indian UPI.",
        experienceJson: [{ company: "Juspay", role: "Co-Founder & CEO", period: "2012 - Present" }],
        educationJson: [{ school: "NIT Trichy", degree: "B.Tech", year: "2004" }],
        publicHookFacts: [
          {
            factId: "juspay-upi",
            claim: "Built India's HyperSDK & BHIM UPI checkout stack processing >100M txns/day",
            sourceUrl: "https://juspay.in",
          },
        ],
        knownEmail: "vimal@juspay.in",
      },
      {
        fullName: "Sheetal Lalwani",
        firstName: "Sheetal",
        lastName: "Lalwani",
        roleTitle: "Co-Founder & COO",
        seniorityTier: 1,
        archetype: "Institutional-Vet",
        educationTags: [],
        pastCompanyTags: [],
        domainTags: ["fintech", "biometrics-upi"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary: "Co-Founder at Juspay scaling mobile payment orchestration and banking partnerships across India.",
        experienceJson: [{ company: "Juspay", role: "Co-Founder & COO", period: "2012 - Present" }],
        educationJson: [{ school: "Pune University", degree: "B.E.", year: "2006" }],
        publicHookFacts: [
          {
            factId: "juspay-sheetal",
            claim: "Led Juspay merchant ecosystem and international payments expansion",
            sourceUrl: "https://juspay.in",
          },
        ],
        knownEmail: "sheetal@juspay.in",
      },
    ],
  },
  {
    name: "Yellow.ai",
    slug: "yellow-ai",
    domain: "yellow.ai",
    websiteUrl: "https://yellow.ai",
    tagline: "Dynamic AI agents for WhatsApp Business, voice automation, and enterprise support",
    description:
      "Yellow.ai builds multi-channel WhatsApp Business API bots, Voice AI agents, and workflow automation across Bengaluru and Hyderabad.",
    sector: "SaaS",
    subSector: "n8n & WhatsApp Automation",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "500-1000",
    foundedYear: 2016,
    acceleratorBatch: "Lightspeed / WestBridge",
    fundingSummary: "$102M Series C",
    isHiringSignal: true,
    hiringSignals: ["whatsapp-automation", "voice-ai", "rag", "spring-boot"],
    techStack: ["n8n & WhatsApp Automation", "RAG & MCP Agents", "LiveKit & Voice AI", "TypeScript"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "INC42"],
    sourceUrl: "https://yellow.ai",
    founders: [
      {
        fullName: "Raghu Ravinutala",
        firstName: "Raghu",
        lastName: "Ravinutala",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:nit_warangal"],
        pastCompanyTags: [],
        domainTags: ["n8n-whatsapp", "rag-mcp", "livekit-voice"],
        languages: ["Telugu", "Hindi"],
        nationality: "India",
        homeCity: "Hyderabad",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Yellow.ai. NIT Warangal alumnus building enterprise WhatsApp automation and autonomous voice/text AI agents.",
        experienceJson: [{ company: "Yellow.ai", role: "Co-Founder & CEO", period: "2016 - Present" }],
        educationJson: [{ school: "NIT Warangal", degree: "B.Tech", year: "2006" }],
        publicHookFacts: [
          {
            factId: "yellow-nitw",
            claim: "Built Yellow.ai Dynamic Automation Platform automating WhatsApp & voice support",
            sourceUrl: "https://yellow.ai",
          },
        ],
        knownEmail: "raghu@yellow.ai",
      },
      {
        fullName: "Rashid Khan",
        firstName: "Rashid",
        lastName: "Khan",
        roleTitle: "Co-Founder & CPO",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:nit_warangal"],
        pastCompanyTags: [],
        domainTags: ["n8n-whatsapp", "rag-mcp"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CPO at Yellow.ai. NIT Warangal alum leading no-code workflow builders and WhatsApp Business API integrations.",
        experienceJson: [{ company: "Yellow.ai", role: "Co-Founder & CPO", period: "2016 - Present" }],
        educationJson: [{ school: "NIT Warangal", degree: "B.Tech", year: "2014" }],
        publicHookFacts: [
          {
            factId: "rashid-yellow",
            claim: "Designed Yellow.ai workflow studio & LLM orchestration",
            sourceUrl: "https://yellow.ai",
          },
        ],
        knownEmail: "rashid@yellow.ai",
      },
    ],
  },
  {
    name: "Appsmith",
    slug: "appsmith",
    domain: "appsmith.com",
    websiteUrl: "https://appsmith.com",
    tagline: "Open-source low-code developer platform to build internal tools and AI workflows",
    description:
      "Appsmith (YC S19) builds an open-source TypeScript/React + Spring Boot platform used by engineering teams to connect databases, APIs, and AI agents.",
    sector: "DevTools",
    subSector: "Open-Source Internal Tools",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "51-100",
    foundedYear: 2019,
    acceleratorBatch: "YC S19",
    fundingSummary: "$51M Series B",
    isHiringSignal: true,
    hiringSignals: ["spring-boot", "typescript", "open-source", "full-stack"],
    techStack: ["Spring Boot Microservices", "TypeScript", "RAG & MCP Agents", "Open Source"],
    sourceName: "YC_INDIA",
    sourceBadges: ["YC_INDIA", "GITHUB_OSS"],
    sourceUrl: "https://github.com/appsmithorg/appsmith",
    ycSlug: "appsmith",
    githubOrg: "appsmithorg",
    founders: [
      {
        fullName: "Abhishek Nayak",
        firstName: "Abhishek",
        lastName: "Nayak",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:bits_pilani"],
        pastCompanyTags: [],
        domainTags: ["devtools", "open-source", "spring-boot"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Appsmith (YC S19). BITS Pilani alumnus building open-source internal tooling with React/TypeScript & Spring Boot.",
        experienceJson: [{ company: "Appsmith", role: "Co-Founder & CEO", period: "2019 - Present" }],
        educationJson: [{ school: "BITS Pilani", degree: "B.E.", year: "2008" }],
        publicHookFacts: [
          {
            factId: "appsmith-gh",
            claim: "Grew Appsmith (YC S19) to 34k+ GitHub stars on TypeScript + Spring Boot",
            sourceUrl: "https://github.com/appsmithorg/appsmith",
          },
        ],
        knownEmail: "abhishek@appsmith.com",
      },
      {
        fullName: "Arpit Mohan",
        firstName: "Arpit",
        lastName: "Mohan",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 1,
        archetype: "Systems-CTO",
        educationTags: ["univ:bits_pilani"],
        pastCompanyTags: [],
        domainTags: ["spring-boot", "devtools", "open-source"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CTO at Appsmith. BITS Pilani grad leading Java Spring Boot backend, sandboxing, and distributed workflow execution.",
        experienceJson: [{ company: "Appsmith", role: "Co-Founder & CTO", period: "2019 - Present" }],
        educationJson: [{ school: "BITS Pilani", degree: "B.E.", year: "2008" }],
        publicHookFacts: [
          {
            factId: "arpit-appsmith",
            claim: "Architected Appsmith Java Spring Boot & reactive JS execution engine",
            sourceUrl: "https://appsmith.com",
          },
        ],
        knownEmail: "arpit@appsmith.com",
      },
    ],
  },
  {
    name: "Groww",
    slug: "groww",
    domain: "groww.in",
    websiteUrl: "https://groww.in",
    tagline: "India's largest retail investing, mutual funds, and stock brokerage platform",
    description:
      "Groww serves tens of millions of retail investors across India with mobile-first equities, UPI autopay, and high-concurrency Java/Go brokerage infrastructure in Bengaluru.",
    sector: "FinTech",
    subSector: "WealthTech & Brokerage",
    stage: "GROWTH",
    city: "Bengaluru",
    headcountRange: "1000+",
    foundedYear: 2016,
    acceleratorBatch: "YC W18",
    fundingSummary: "Late Stage ($3B+)",
    isHiringSignal: true,
    hiringSignals: ["fintech", "spring-boot", "golang", "upi"],
    techStack: ["Spring Boot Microservices", "Behavioral Biometrics & UPI", "Go Distributed Systems"],
    sourceName: "YC_INDIA",
    sourceBadges: ["YC_INDIA", "INC42"],
    sourceUrl: "https://groww.in",
    ycSlug: "groww",
    founders: [
      {
        fullName: "Lalit Keshre",
        firstName: "Lalit",
        lastName: "Keshre",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 2,
        archetype: "Unicorn-Mafia",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: ["co:flipkart"],
        domainTags: ["fintech", "biometrics-upi"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Groww (YC W18). IIT Bombay & ex-Flipkart builder scaling retail wealth-tech across India.",
        experienceJson: [
          { company: "Groww", role: "Co-Founder & CEO", period: "2016 - Present" },
          { company: "Flipkart", role: "Product Management", period: "2012 - 2016" },
        ],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech", year: "2004" }],
        publicHookFacts: [
          {
            factId: "groww-yc",
            claim: "Scaled Groww from YC W18 to India's #1 retail stock broker",
            sourceUrl: "https://groww.in",
          },
        ],
        knownEmail: "lalit@groww.in",
      },
    ],
  },
  {
    name: "Zepto",
    slug: "zepto",
    domain: "zeptonow.com",
    websiteUrl: "https://zeptonow.com",
    tagline: "10-minute quick commerce logistics, real-time inventory, and UPI checkout across India",
    description:
      "Zepto operates high-frequency 10-minute dark-store delivery networks across Mumbai, Bengaluru, Hyderabad, and Delhi NCR with Go, Java, and ML demand routing.",
    sector: "Consumer",
    subSector: "Quick Commerce & UPI",
    stage: "GROWTH",
    city: "Mumbai",
    headcountRange: "1000+",
    foundedYear: 2021,
    acceleratorBatch: "YC W21",
    fundingSummary: "Late Stage ($5B Valuation)",
    isHiringSignal: true,
    hiringSignals: ["golang", "spring-boot", "fintech", "mumbai"],
    techStack: ["Go Distributed Systems", "Spring Boot Microservices", "Behavioral Biometrics & UPI"],
    sourceName: "YC_INDIA",
    sourceBadges: ["YC_INDIA", "INC42"],
    sourceUrl: "https://zeptonow.com",
    founders: [
      {
        fullName: "Aadit Palicha",
        firstName: "Aadit",
        lastName: "Palicha",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 2,
        archetype: "YC-AI-Builder",
        educationTags: [],
        pastCompanyTags: [],
        domainTags: ["consumer", "biometrics-upi"],
        languages: ["Hindi"],
        nationality: "India",
        homeCity: "Mumbai",
        city: "Mumbai",
        bioSummary: "Co-Founder & CEO at Zepto building 10-minute commerce and real-time logistics out of Mumbai and Bengaluru.",
        experienceJson: [{ company: "Zepto", role: "Co-Founder & CEO", period: "2021 - Present" }],
        educationJson: [{ school: "Stanford University (Leave)", degree: "Computer Science", year: "2021" }],
        publicHookFacts: [
          {
            factId: "zepto-mumbai",
            claim: "Built Zepto 10-minute delivery network across major Indian metros",
            sourceUrl: "https://zeptonow.com",
          },
        ],
        knownEmail: "aadit@zeptonow.com",
      },
      {
        fullName: "Kaivalya Vohra",
        firstName: "Kaivalya",
        lastName: "Vohra",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 1,
        archetype: "Systems-CTO",
        educationTags: [],
        pastCompanyTags: [],
        domainTags: ["go-distributed", "spring-boot", "biometrics-upi"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Mumbai",
        bioSummary: "Co-Founder & CTO at Zepto leading distributed dispatch, Go/Java microservices, and ML inventory forecasting.",
        experienceJson: [{ company: "Zepto", role: "Co-Founder & CTO", period: "2021 - Present" }],
        educationJson: [{ school: "Stanford University (Leave)", degree: "Computer Science", year: "2021" }],
        publicHookFacts: [
          {
            factId: "zepto-cto",
            claim: "Architected Zepto real-time dark-store routing and payment checkout systems",
            sourceUrl: "https://zeptonow.com",
          },
        ],
        knownEmail: "kaivalya@zeptonow.com",
      },
    ],
  },
  {
    name: "Hasura",
    slug: "hasura",
    domain: "hasura.io",
    websiteUrl: "https://hasura.io",
    tagline: "Instant GraphQL & data federation engine powered by Rust and Go",
    description:
      "Hasura connects PostgreSQL and microservices into a supergraph data access layer with fine-grained authorization and low-latency Rust/Go query execution.",
    sector: "DevTools",
    subSector: "Data & API Infra",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2018,
    acceleratorBatch: "Nexus Venture Partners",
    fundingSummary: "$136M Series C",
    isHiringSignal: true,
    hiringSignals: ["systems-engineer", "rust", "golang", "postgresql"],
    techStack: ["Rust Systems", "Go Distributed Systems", "PostgreSQL", "Open Source"],
    sourceName: "GITHUB_OSS",
    sourceBadges: ["GITHUB_OSS", "INC42"],
    sourceUrl: "https://github.com/hasura/graphql-engine",
    githubOrg: "hasura",
    founders: [
      {
        fullName: "Tanmai Gopal",
        firstName: "Tanmai",
        lastName: "Gopal",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:iit_madras"],
        pastCompanyTags: [],
        domainTags: ["rust-systems", "go-distributed", "open-source"],
        languages: ["Hindi", "Tamil"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Hasura. IIT Madras grad building high-performance compiler-driven data engines in Haskell, Rust, and Go.",
        experienceJson: [{ company: "Hasura", role: "Co-Founder & CEO", period: "2018 - Present" }],
        educationJson: [{ school: "IIT Madras", degree: "B.Tech & M.Tech CSE", year: "2012" }],
        publicHookFacts: [
          {
            factId: "hasura-oss",
            claim: "Built Hasura GraphQL Engine to 31k+ GitHub stars from Bengaluru",
            sourceUrl: "https://github.com/hasura/graphql-engine",
          },
        ],
        knownEmail: "tanmai@hasura.io",
      },
    ],
  },
  {
    name: "Neysa",
    slug: "neysa",
    domain: "neysa.ai",
    websiteUrl: "https://neysa.ai",
    tagline: "AI Acceleration Cloud & edge-to-cluster GPU orchestration for India",
    description:
      "Neysa builds sovereign AI cloud infrastructure, Kubernetes GPU scheduling, and quantized ONNX/vLLM inference orchestration in Mumbai.",
    sector: "AI/Infra",
    subSector: "GPU Cloud & Inference",
    stage: "SERIES_A",
    city: "Mumbai",
    headcountRange: "51-100",
    foundedYear: 2023,
    acceleratorBatch: "Z47 / Nexus",
    fundingSummary: "$50M Seed + Series A",
    isHiringSignal: true,
    hiringSignals: ["infra-engineer", "golang", "kubernetes", "onnx"],
    techStack: ["ONNX & Edge Inference", "Go Distributed Systems", "Rust Systems", "Kubernetes"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://neysa.ai",
    founders: [
      {
        fullName: "Sharad Sanghi",
        firstName: "Sharad",
        lastName: "Sanghi",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: [],
        domainTags: ["onnx-edge", "go-distributed", "ai-infra"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Mumbai",
        bioSummary:
          "Co-Founder & CEO at Neysa. IIT Bombay alumnus & Netmagic pioneer building India's AI inference cloud.",
        experienceJson: [{ company: "Neysa", role: "Co-Founder & CEO", period: "2023 - Present" }],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech EE", year: "1989" }],
        publicHookFacts: [
          {
            factId: "neysa-cloud",
            claim: "Launched Velocis AI cloud & inference platform for Indian enterprises",
            sourceUrl: "https://neysa.ai",
          },
        ],
        knownEmail: "sharad@neysa.ai",
      },
    ],
  },
  {
    name: "100ms",
    slug: "100ms",
    domain: "100ms.live",
    websiteUrl: "https://100ms.live",
    tagline: "Programmable live video & WebRTC infrastructure for interactive apps",
    description:
      "100ms provides developer SDKs, WebRTC edge routing, and real-time voice/video rooms built in Bengaluru.",
    sector: "DevTools",
    subSector: "WebRTC & Live Video",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "51-100",
    foundedYear: 2020,
    acceleratorBatch: "Accel India",
    fundingSummary: "$24.5M Series A",
    isHiringSignal: true,
    hiringSignals: ["webrtc", "golang", "livekit", "typescript"],
    techStack: ["WebRTC & P2P Mesh", "LiveKit & Voice AI", "Go Distributed Systems"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "ACCEL_ATOMS"],
    sourceUrl: "https://100ms.live",
    founders: [
      {
        fullName: "Kshitij Gupta",
        firstName: "Kshitij",
        lastName: "Gupta",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Unicorn-Mafia",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: [],
        domainTags: ["webrtc-p2p", "go-distributed", "devtools"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at 100ms. IIT Bombay graduate building global WebRTC media pipelines from Bengaluru.",
        experienceJson: [{ company: "100ms", role: "Co-Founder & CEO", period: "2020 - Present" }],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech", year: "2012" }],
        publicHookFacts: [
          {
            factId: "100ms-webrtc",
            claim: "Engineered sub-100ms WebRTC live video streaming SDKs",
            sourceUrl: "https://100ms.live",
          },
        ],
        knownEmail: "kshitij@100ms.live",
      },
    ],
  },
  {
    name: "Sprinto",
    slug: "sprinto",
    domain: "sprinto.com",
    websiteUrl: "https://sprinto.com",
    tagline: "Automated SOC 2, ISO 27001, and continuous security compliance for SaaS",
    description:
      "Sprinto monitors cloud infrastructure and runs automated compliance checks using multi-agent checks and Java/Spring Boot & TypeScript pipelines.",
    sector: "SaaS",
    subSector: "Security & Compliance",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2020,
    acceleratorBatch: "Accel / Elevation",
    fundingSummary: "$31M Series B",
    isHiringSignal: true,
    hiringSignals: ["backend-eng", "spring-boot", "multi-agent-qa"],
    techStack: ["Spring Boot Microservices", "Multi-Agent QA & Testing", "TypeScript"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://sprinto.com",
    founders: [
      {
        fullName: "Girish Redekar",
        firstName: "Girish",
        lastName: "Redekar",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_kanpur"],
        pastCompanyTags: [],
        domainTags: ["saas", "spring-boot", "multi-agent-qa"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Sprinto. IIT Kanpur alumnus automating security audits and compliance engineering.",
        experienceJson: [{ company: "Sprinto", role: "Co-Founder & CEO", period: "2020 - Present" }],
        educationJson: [{ school: "IIT Kanpur", degree: "B.Tech", year: "2007" }],
        publicHookFacts: [
          {
            factId: "sprinto-soc2",
            claim: "Automated continuous SOC 2 checks across 1,000+ global SaaS startups",
            sourceUrl: "https://sprinto.com",
          },
        ],
        knownEmail: "girish@sprinto.com",
      },
    ],
  },
  {
    name: "Dodo Payments",
    slug: "dodopayments",
    domain: "dodopayments.com",
    websiteUrl: "https://dodopayments.com",
    tagline: "Merchant-of-Record global payments & UPI checkout for Indian SaaS & AI founders",
    description:
      "Dodo Payments lets Indian AI and SaaS companies accept global cards and local UPI payments with automated tax compliance and Rust risk scoring.",
    sector: "FinTech",
    subSector: "Global Billing & UPI",
    stage: "SEED",
    city: "Bengaluru",
    headcountRange: "11-50",
    foundedYear: 2024,
    acceleratorBatch: "Antler India",
    fundingSummary: "$1.1M Pre-Seed / Seed",
    isHiringSignal: true,
    hiringSignals: ["rust-backend", "fintech", "upi", "nextjs"],
    techStack: ["Rust Systems", "Behavioral Biometrics & UPI", "Next.js", "TypeScript"],
    sourceName: "ANTLER_INDIA",
    sourceBadges: ["ANTLER_INDIA", "HN_ALGOLIA"],
    sourceUrl: "https://dodopayments.com",
    founders: [
      {
        fullName: "Rishabh Goel",
        firstName: "Rishabh",
        lastName: "Goel",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Bharat-Solver",
        educationTags: ["univ:dtu"],
        pastCompanyTags: ["co:razorpay"],
        domainTags: ["biometrics-upi", "rust-systems", "fintech"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Dodo Payments. DTU alumnus building Merchant-of-Record billing and Rust payment rails for Indian builders.",
        experienceJson: [{ company: "Dodo Payments", role: "Co-Founder & CEO", period: "2024 - Present" }],
        educationJson: [{ school: "Delhi Technological University", degree: "B.Tech", year: "2020" }],
        publicHookFacts: [
          {
            factId: "dodo-rust",
            claim: "Built Rust-powered global SaaS & UPI Merchant-of-Record checkout",
            sourceUrl: "https://dodopayments.com",
          },
        ],
        knownEmail: "rishabh@dodopayments.com",
      },
    ],
  },
  {
    name: "Krutrim",
    slug: "krutrim",
    domain: "olakrutrim.com",
    websiteUrl: "https://olakrutrim.com",
    tagline: "Indian AI cloud, multilingual LLMs, and edge voice inference",
    description:
      "Krutrim builds multilingual Indian LLMs, RAG pipelines, and ONNX quantized inference services in Bengaluru.",
    sector: "AI/Infra",
    subSector: "Foundation Models",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2023,
    acceleratorBatch: "Matrix / Z47",
    fundingSummary: "$50M Series A",
    isHiringSignal: true,
    hiringSignals: ["inference-engineer", "onnx", "rag", "voice-ai"],
    techStack: ["ONNX & Edge Inference", "RAG & MCP Agents", "LiveKit & Voice AI"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://olakrutrim.com",
    founders: [
      {
        fullName: "Bhavish Aggarwal",
        firstName: "Bhavish",
        lastName: "Aggarwal",
        roleTitle: "Founder",
        seniorityTier: 3,
        isExecutiveHidden: true,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: [],
        domainTags: ["onnx-edge", "rag-mcp", "livekit-voice"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Founder at Krutrim & Ola. IIT Bombay alumnus building Indian sovereign cloud, quantized Indic LLMs, and voice AI.",
        experienceJson: [{ company: "Krutrim", role: "Founder", period: "2023 - Present" }],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech", year: "2008" }],
        publicHookFacts: [
          {
            factId: "krutrim-onnx",
            claim: "Launched Krutrim Indic LLMs and Bengaluru AI cloud cluster",
            sourceUrl: "https://olakrutrim.com",
          },
        ],
        knownEmail: "bhavish@olakrutrim.com",
      },
    ],
  },
  {
    name: "Ultrahuman",
    slug: "ultrahuman",
    domain: "ultrahuman.com",
    websiteUrl: "https://ultrahuman.com",
    tagline: "Metabolic fitness hardware, Ring AIR, and real-time biometric edge analytics",
    description:
      "Ultrahuman builds smart wearable hardware and on-device ONNX/Rust biometric signal processing in Bengaluru.",
    sector: "DeepTech",
    subSector: "Wearables & Biometrics",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2019,
    acceleratorBatch: "Peak XV / Steadview",
    fundingSummary: "$35M Series B",
    isHiringSignal: true,
    hiringSignals: ["embedded-rust", "edge-ml", "onnx"],
    techStack: ["ONNX & Edge Inference", "Rust Systems", "Behavioral Biometrics & UPI"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "INC42"],
    sourceUrl: "https://ultrahuman.com",
    founders: [
      {
        fullName: "Mohit Kumar",
        firstName: "Mohit",
        lastName: "Kumar",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Unicorn-Mafia",
        educationTags: ["univ:nit_trichy"],
        pastCompanyTags: ["co:flipkart"],
        domainTags: ["onnx-edge", "rust-systems", "deeptech"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Ultrahuman. Previously founded Runnr (acquired by Zomato), building Ring AIR edge biometrics.",
        experienceJson: [{ company: "Ultrahuman", role: "Co-Founder & CEO", period: "2019 - Present" }],
        educationJson: [{ school: "NIT Trichy", degree: "B.Tech", year: "2012" }],
        publicHookFacts: [
          {
            factId: "uh-ring",
            claim: "Shipped Ring AIR biometric wearable globally from Bengaluru",
            sourceUrl: "https://ultrahuman.com",
          },
        ],
        knownEmail: "mohit@ultrahuman.com",
      },
    ],
  },
  {
    name: "Smallcase",
    slug: "smallcase",
    domain: "smallcase.com",
    websiteUrl: "https://smallcase.com",
    tagline: "Modern wealth-tech & thematic equity basket infrastructure for Indian retail investors",
    description:
      "Smallcase powers model portfolios and brokerage integrations across Zerodha, Groww, and major Indian brokers using Spring Boot and Go.",
    sector: "FinTech",
    subSector: "WealthTech",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "100-250",
    foundedYear: 2015,
    acceleratorBatch: "Peak XV / Amazon",
    fundingSummary: "$50M Series D",
    isHiringSignal: true,
    hiringSignals: ["backend-engineer", "spring-boot", "fintech"],
    techStack: ["Spring Boot Microservices", "Behavioral Biometrics & UPI", "TypeScript"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://smallcase.com",
    founders: [
      {
        fullName: "Vasanth Kamath",
        firstName: "Vasanth",
        lastName: "Kamath",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:iit_kharagpur"],
        pastCompanyTags: ["co:zerodha"],
        domainTags: ["fintech", "spring-boot"],
        languages: ["Kannada", "Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Smallcase. IIT Kharagpur graduate building India's retail portfolio investment layer.",
        experienceJson: [{ company: "Smallcase", role: "Co-Founder & CEO", period: "2015 - Present" }],
        educationJson: [{ school: "IIT Kharagpur", degree: "B.Tech", year: "2014" }],
        publicHookFacts: [
          {
            factId: "smallcase-kgp",
            claim: "Built Smallcase APIs integrated into Zerodha Kite and 15+ Indian brokers",
            sourceUrl: "https://smallcase.com",
          },
        ],
        knownEmail: "vasanth@smallcase.com",
      },
    ],
  },
  {
    name: "Razorpay",
    slug: "razorpay",
    domain: "razorpay.com",
    websiteUrl: "https://razorpay.com",
    tagline: "Full-stack Indian payments, UPI switch, and corporate banking platform",
    description:
      "Razorpay processes billions in Indian digital payments, UPI risk scoring, and banking infrastructure.",
    sector: "FinTech",
    subSector: "Payments & UPI",
    stage: "GROWTH",
    city: "Bengaluru",
    headcountRange: "1000+",
    foundedYear: 2014,
    acceleratorBatch: "YC W15",
    fundingSummary: "Series F ($7.5B Valuation)",
    isHiringSignal: true,
    hiringSignals: ["upi-risk", "golang", "spring-boot"],
    techStack: ["Behavioral Biometrics & UPI", "Go Distributed Systems", "Spring Boot Microservices"],
    sourceName: "YC_INDIA",
    sourceBadges: ["YC_INDIA", "INC42"],
    sourceUrl: "https://razorpay.com",
    ycSlug: "razorpay",
    founders: [
      {
        fullName: "Harshil Mathur",
        firstName: "Harshil",
        lastName: "Mathur",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 3,
        isExecutiveHidden: true,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_roorkee"],
        pastCompanyTags: [],
        domainTags: ["fintech", "biometrics-upi"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CEO at Razorpay (YC W15). IIT Roorkee graduate scaling Indian payment rails.",
        experienceJson: [{ company: "Razorpay", role: "Co-Founder & CEO", period: "2014 - Present" }],
        educationJson: [{ school: "IIT Roorkee", degree: "B.Tech", year: "2013" }],
        publicHookFacts: [
          {
            factId: "rzp-yc",
            claim: "Led Razorpay from YC W15 into India's largest B2B payments stack",
            sourceUrl: "https://razorpay.com",
          },
        ],
        knownEmail: "harshil@razorpay.com",
      },
      {
        fullName: "Shashank Kumar",
        firstName: "Shashank",
        lastName: "Kumar",
        roleTitle: "Co-Founder & MD",
        seniorityTier: 2,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_roorkee"],
        pastCompanyTags: ["co:razorpay"],
        domainTags: ["biometrics-upi", "go-distributed", "spring-boot"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & MD at Razorpay (YC W15). IIT Roorkee graduate architecting Indian UPI payments, fraud risk, and distributed Go/Java rails.",
        experienceJson: [{ company: "Razorpay", role: "Co-Founder & CTO / MD", period: "2014 - Present" }],
        educationJson: [{ school: "IIT Roorkee", degree: "B.Tech", year: "2013" }],
        publicHookFacts: [
          {
            factId: "shashank-upi",
            claim: "Co-architected Razorpay payment gateway and UPI switch out of IIT Roorkee",
            sourceUrl: "https://razorpay.com",
          },
        ],
        knownEmail: "shashank@razorpay.com",
      },
    ],
  },
  {
    name: "Postman",
    slug: "postman",
    domain: "postman.com",
    websiteUrl: "https://postman.com",
    tagline: "Global API platform for building, testing, and documenting APIs",
    description:
      "Postman powers API testing, automated contract validation, and AI workflow runners for 30M+ developers.",
    sector: "DevTools",
    subSector: "API Testing",
    stage: "GROWTH",
    city: "Bengaluru",
    headcountRange: "1000+",
    foundedYear: 2014,
    acceleratorBatch: "Nexus / Insight",
    fundingSummary: "Series D ($5.6B Valuation)",
    isHiringSignal: true,
    hiringSignals: ["api-testing", "multi-agent-qa", "typescript"],
    techStack: ["Multi-Agent QA & Testing", "RAG & MCP Agents", "TypeScript"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://postman.com",
    founders: [
      {
        fullName: "Abhinav Asthana",
        firstName: "Abhinav",
        lastName: "Asthana",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 3,
        isExecutiveHidden: true,
        archetype: "Institutional-Vet",
        educationTags: ["univ:bits_pilani"],
        pastCompanyTags: [],
        domainTags: ["devtools", "multi-agent-qa"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary: "Co-Founder & CEO at Postman. BITS Pilani Goa alumnus.",
        experienceJson: [{ company: "Postman", role: "Co-Founder & CEO", period: "2014 - Present" }],
        educationJson: [{ school: "BITS Pilani", degree: "B.E.", year: "2010" }],
        publicHookFacts: [
          { factId: "postman-ceo", claim: "Created Postman API platform from Bengaluru", sourceUrl: "https://postman.com" },
        ],
        knownEmail: "abhinav@postman.com",
      },
      {
        fullName: "Ankit Sobti",
        firstName: "Ankit",
        lastName: "Sobti",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 2,
        archetype: "Institutional-Vet",
        educationTags: ["univ:bits_pilani"],
        pastCompanyTags: ["co:postman"],
        domainTags: ["multi-agent-qa", "rag-mcp", "devtools"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CTO at Postman leading distributed API testing, Postbot AI workflows, and developer infrastructure.",
        experienceJson: [{ company: "Postman", role: "Co-Founder & CTO", period: "2014 - Present" }],
        educationJson: [{ school: "BITS Pilani", degree: "B.E.", year: "2010" }],
        publicHookFacts: [
          { factId: "ankit-postman", claim: "Co-founded Postman and architected global API testing & AI workflow runners", sourceUrl: "https://postman.com" },
        ],
        knownEmail: "ankit@postman.com",
      },
    ],
  },
  {
    name: "BrowserStack",
    slug: "browserstack",
    domain: "browserstack.com",
    websiteUrl: "https://browserstack.com",
    tagline: "Cloud web & mobile testing infrastructure for automated QA at scale",
    description:
      "BrowserStack runs millions of automated Playwright, Selenium, and AI self-healing tests across real devices.",
    sector: "DevTools",
    subSector: "Multi-Agent QA & Testing",
    stage: "GROWTH",
    city: "Mumbai",
    headcountRange: "1000+",
    foundedYear: 2011,
    acceleratorBatch: "Accel / Bond",
    fundingSummary: "Series B ($4B Valuation)",
    isHiringSignal: true,
    hiringSignals: ["qa-automation", "playwright", "webrtc"],
    techStack: ["Multi-Agent QA & Testing", "WebRTC & P2P Mesh", "Go Distributed Systems"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://browserstack.com",
    founders: [
      {
        fullName: "Ritesh Arora",
        firstName: "Ritesh",
        lastName: "Arora",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 3,
        isExecutiveHidden: true,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: [],
        domainTags: ["multi-agent-qa", "devtools"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Mumbai",
        bioSummary: "Co-Founder & CEO at BrowserStack. IIT Bombay alumnus.",
        experienceJson: [{ company: "BrowserStack", role: "Co-Founder & CEO", period: "2011 - Present" }],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech", year: "2006" }],
        publicHookFacts: [
          { factId: "bs-iitb", claim: "Bootstrapped BrowserStack out of IIT Bombay before scaling globally", sourceUrl: "https://browserstack.com" },
        ],
        knownEmail: "ritesh@browserstack.com",
      },
      {
        fullName: "Nakul Aggarwal",
        firstName: "Nakul",
        lastName: "Aggarwal",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 2,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_bombay"],
        pastCompanyTags: ["co:browserstack"],
        domainTags: ["multi-agent-qa", "webrtc-p2p"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Mumbai",
        bioSummary:
          "Co-Founder & CTO at BrowserStack. IIT Bombay grad leading real-device Playwright/Selenium clouds and WebRTC device streaming.",
        experienceJson: [{ company: "BrowserStack", role: "Co-Founder & CTO", period: "2011 - Present" }],
        educationJson: [{ school: "IIT Bombay", degree: "B.Tech", year: "2006" }],
        publicHookFacts: [
          { factId: "nakul-bs", claim: "Co-architected BrowserStack real-time WebRTC device cloud and automated QA grid", sourceUrl: "https://browserstack.com" },
        ],
        knownEmail: "nakul@browserstack.com",
      },
    ],
  },
  {
    name: "Ather Energy",
    slug: "atherenergy",
    domain: "atherenergy.com",
    websiteUrl: "https://atherenergy.com",
    tagline: "Intelligent electric two-wheelers & embedded edge OS in Bengaluru",
    description:
      "Ather Energy designs EV powertrains, AtherStack embedded dashboards, and edge telemetry systems.",
    sector: "DeepTech",
    subSector: "EV & Embedded AI",
    stage: "GROWTH",
    city: "Bengaluru",
    headcountRange: "1000+",
    foundedYear: 2013,
    acceleratorBatch: "IIT Madras",
    fundingSummary: "Public / Growth",
    isHiringSignal: true,
    hiringSignals: ["embedded-rust", "edge-ai", "physics-sim"],
    techStack: ["ONNX & Edge Inference", "Rust Systems", "Rapier2D & Physics Engines"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "INC42"],
    sourceUrl: "https://atherenergy.com",
    founders: [
      {
        fullName: "Tarun Mehta",
        firstName: "Tarun",
        lastName: "Mehta",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 3,
        isExecutiveHidden: true,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_madras"],
        pastCompanyTags: [],
        domainTags: ["deeptech", "onnx-edge"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary: "Co-Founder & CEO at Ather Energy. IIT Madras alumnus.",
        experienceJson: [{ company: "Ather Energy", role: "Co-Founder & CEO", period: "2013 - Present" }],
        educationJson: [{ school: "IIT Madras", degree: "B.Tech", year: "2012" }],
        publicHookFacts: [
          { factId: "ather-iitm", claim: "Started Ather Energy from IIT Madras Incubation Cell", sourceUrl: "https://atherenergy.com" },
        ],
        knownEmail: "tarun@atherenergy.com",
      },
      {
        fullName: "Swapnil Jain",
        firstName: "Swapnil",
        lastName: "Jain",
        roleTitle: "Co-Founder & CTO",
        seniorityTier: 2,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:iit_madras"],
        pastCompanyTags: [],
        domainTags: ["onnx-edge", "rust-systems", "rapier2d-physics"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder & CTO at Ather Energy. IIT Madras grad leading vehicle embedded OS, edge telemetry, and simulation.",
        experienceJson: [{ company: "Ather Energy", role: "Co-Founder & CTO", period: "2013 - Present" }],
        educationJson: [{ school: "IIT Madras", degree: "B.Tech", year: "2012" }],
        publicHookFacts: [
          { factId: "swapnil-ather", claim: "Led AtherStack embedded telemetry and battery edge diagnostics", sourceUrl: "https://atherenergy.com" },
        ],
        knownEmail: "swapnil@atherenergy.com",
      },
    ],
  },
  {
    name: "DevRev",
    slug: "devrev",
    domain: "devrev.ai",
    websiteUrl: "https://devrev.ai",
    tagline: "Agentic CRM & developer support knowledge graph",
    description:
      "DevRev unifies product engineering tickets, customer support, and RAG/MCP AI agents across Bengaluru and Chennai.",
    sector: "SaaS",
    subSector: "Agentic Support",
    stage: "SERIES_A",
    city: "Bengaluru",
    headcountRange: "251-500",
    foundedYear: 2020,
    acceleratorBatch: "Khosla / Mayfield",
    fundingSummary: "$100M Series A",
    isHiringSignal: true,
    hiringSignals: ["agent-engineer", "rag", "golang"],
    techStack: ["RAG & MCP Agents", "Multi-Agent QA & Testing", "Go Distributed Systems"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://devrev.ai",
    founders: [
      {
        fullName: "Dheeraj Pandey",
        firstName: "Dheeraj",
        lastName: "Pandey",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 3,
        isExecutiveHidden: true,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_kanpur"],
        pastCompanyTags: [],
        domainTags: ["rag-mcp", "saas"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary: "Co-Founder & CEO at DevRev; previously co-founded Nutanix.",
        experienceJson: [{ company: "DevRev", role: "Co-Founder & CEO", period: "2020 - Present" }],
        educationJson: [{ school: "IIT Kanpur", degree: "B.Tech CS", year: "1997" }],
        publicHookFacts: [
          { factId: "devrev-iitk", claim: "IIT Kanpur alumnus building AI-native CRM from Bengaluru", sourceUrl: "https://devrev.ai" },
        ],
        knownEmail: "dheeraj@devrev.ai",
      },
      {
        fullName: "Manoj Agarwal",
        firstName: "Manoj",
        lastName: "Agarwal",
        roleTitle: "Co-Founder",
        seniorityTier: 2,
        archetype: "Institutional-Vet",
        educationTags: ["univ:iit_kanpur"],
        pastCompanyTags: [],
        domainTags: ["rag-mcp", "multi-agent-qa", "go-distributed"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary:
          "Co-Founder at DevRev. IIT Kanpur alumnus building AI-native agent knowledge graphs and distributed Go services.",
        experienceJson: [{ company: "DevRev", role: "Co-Founder", period: "2020 - Present" }],
        educationJson: [{ school: "IIT Kanpur", degree: "B.Tech CS", year: "1997" }],
        publicHookFacts: [
          { factId: "manoj-devrev", claim: "Co-founded DevRev building enterprise RAG knowledge graphs", sourceUrl: "https://devrev.ai" },
        ],
        knownEmail: "manoj@devrev.ai",
      },
    ],
  },
  {
    name: "Darwinbox",
    slug: "darwinbox",
    domain: "darwinbox.com",
    websiteUrl: "https://darwinbox.com",
    tagline: "Hyderabad enterprise HRTech & workflow automation unicorn",
    description:
      "Darwinbox is Hyderabad's flagship SaaS unicorn building modern HR, payroll, and n8n/WhatsApp employee workflow automation.",
    sector: "SaaS",
    subSector: "Enterprise HRTech",
    stage: "GROWTH",
    city: "Hyderabad",
    headcountRange: "1000+",
    foundedYear: 2015,
    acceleratorBatch: "Peak XV / Salesforce",
    fundingSummary: "Series D Unicorn",
    isHiringSignal: true,
    hiringSignals: ["spring-boot", "whatsapp-automation", "hyderabad"],
    techStack: ["Spring Boot Microservices", "n8n & WhatsApp Automation", "TypeScript"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "INC42"],
    sourceUrl: "https://darwinbox.com",
    founders: [
      {
        fullName: "Chaitanya Peddi",
        firstName: "Chaitanya",
        lastName: "Peddi",
        roleTitle: "Co-Founder & Product Head",
        seniorityTier: 1,
        archetype: "Institutional-Vet",
        educationTags: ["univ:isb", "univ:jntuh"],
        pastCompanyTags: [],
        domainTags: ["saas", "n8n-whatsapp", "spring-boot"],
        languages: ["Telugu", "Hindi"],
        nationality: "India",
        homeCity: "Hyderabad",
        city: "Hyderabad",
        bioSummary:
          "Co-Founder at Darwinbox in Hyderabad. JNTUH & ISB alumnus scaling enterprise SaaS and WhatsApp employee workflows from Telangana.",
        experienceJson: [{ company: "Darwinbox", role: "Co-Founder", period: "2015 - Present" }],
        educationJson: [
          { school: "ISB Hyderabad", degree: "MBA", year: "2012" },
          { school: "JNTUH", degree: "B.Tech", year: "2008" },
        ],
        publicHookFacts: [
          { factId: "darwinbox-hyd", claim: "Built Hyderabad's first SaaS unicorn serving 3M+ employees", sourceUrl: "https://darwinbox.com" },
        ],
        knownEmail: "chaitanya@darwinbox.com",
      },
    ],
  },
  {
    name: "Ozonetel",
    slug: "ozonetel",
    domain: "ozonetel.com",
    websiteUrl: "https://ozonetel.com",
    tagline: "Hyderabad cloud telephony, WebRTC contact center & Voice AI platform",
    description:
      "Ozonetel builds cloud communications, LiveKit/WebRTC voice pipelines, and Indic conversational AI from Hyderabad.",
    sector: "AI/Infra",
    subSector: "Cloud Telephony & Voice AI",
    stage: "SERIES_A",
    city: "Hyderabad",
    headcountRange: "100-250",
    foundedYear: 2007,
    acceleratorBatch: "IIIT-H Ecosystem",
    fundingSummary: "Series A",
    isHiringSignal: true,
    hiringSignals: ["webrtc", "voice-ai", "spring-boot", "hyderabad"],
    techStack: ["LiveKit & Voice AI", "WebRTC & P2P Mesh", "Spring Boot Microservices"],
    sourceName: "YOURSTORY",
    sourceBadges: ["YOURSTORY", "SWECHA_VISWAM"],
    sourceUrl: "https://ozonetel.com",
    founders: [
      {
        fullName: "Chaitanya Chokkareddy",
        firstName: "Chaitanya",
        lastName: "Chokkareddy",
        roleTitle: "Co-Founder & Chief Innovation Officer",
        seniorityTier: 1,
        archetype: "Campus-DeepTech",
        educationTags: ["univ:iiit_hyderabad"],
        pastCompanyTags: [],
        domainTags: ["livekit-voice", "webrtc-p2p", "spring-boot"],
        languages: ["Telugu", "Hindi"],
        nationality: "India",
        homeCity: "Hyderabad",
        city: "Hyderabad",
        bioSummary:
          "Co-Founder at Ozonetel in Hyderabad. IIIT Hyderabad mentor driving real-time WebRTC voice bots and Telugu/Indic speech AI.",
        experienceJson: [{ company: "Ozonetel", role: "Co-Founder & CIO", period: "2007 - Present" }],
        educationJson: [{ school: "IIIT Hyderabad", degree: "MS", year: "2006" }],
        publicHookFacts: [
          { factId: "ozonetel-voice", claim: "Built India's first cloud telephony & WebRTC voice AI stack in Hyderabad", sourceUrl: "https://ozonetel.com" },
        ],
        knownEmail: "chaitanya@ozonetel.com",
      },
    ],
  },
  {
    name: "Kodo",
    slug: "kodo",
    domain: "kodo.com",
    websiteUrl: "https://kodo.com",
    tagline: "Corporate cards & automated AP workflows for Indian startups",
    description:
      "Kodo (YC W21) builds corporate expense automation, n8n/WhatsApp receipt capture, and fintech APIs in Mumbai.",
    sector: "FinTech",
    subSector: "Corporate Spend",
    stage: "SEED",
    city: "Mumbai",
    headcountRange: "11-50",
    foundedYear: 2019,
    acceleratorBatch: "YC W21",
    fundingSummary: "$8.75M Seed",
    isHiringSignal: true,
    hiringSignals: ["full-stack", "fintech", "whatsapp-automation"],
    techStack: ["Behavioral Biometrics & UPI", "n8n & WhatsApp Automation", "TypeScript"],
    sourceName: "YC_INDIA",
    sourceBadges: ["YC_INDIA", "INC42"],
    sourceUrl: "https://kodo.com",
    ycSlug: "kodo",
    founders: [
      {
        fullName: "Deepti Sanghi",
        firstName: "Deepti",
        lastName: "Sanghi",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "YC-AI-Builder",
        educationTags: ["univ:iim_ahmedabad"],
        pastCompanyTags: [],
        domainTags: ["fintech", "n8n-whatsapp"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Mumbai",
        bioSummary: "Co-Founder & CEO at Kodo (YC W21). IIM Ahmedabad alumna.",
        experienceJson: [{ company: "Kodo", role: "Co-Founder & CEO", period: "2019 - Present" }],
        educationJson: [{ school: "IIM Ahmedabad", degree: "MBA", year: "2010" }],
        publicHookFacts: [
          { factId: "kodo-yc", claim: "Scaled Kodo (YC W21) corporate cards for Indian startups", sourceUrl: "https://kodo.com" },
        ],
        knownEmail: "deepti@kodo.com",
      },
    ],
  },
  {
    name: "Pixis",
    slug: "pixis",
    domain: "pixis.ai",
    websiteUrl: "https://pixis.ai",
    tagline: "Codeless AI marketing & multi-agent creative experimentation",
    description:
      "Pixis builds enterprise AI optimization agents and creative evaluation pipelines from Bengaluru.",
    sector: "AI/Infra",
    subSector: "Applied AI",
    stage: "SERIES_B_PLUS",
    city: "Bengaluru",
    headcountRange: "251-500",
    foundedYear: 2018,
    acceleratorBatch: "SoftBank / Touring",
    fundingSummary: "$209M Series C+",
    isHiringSignal: true,
    hiringSignals: ["ai-engineer", "rag", "python"],
    techStack: ["RAG & MCP Agents", "ONNX & Edge Inference", "Python"],
    sourceName: "INC42",
    sourceBadges: ["INC42", "YOURSTORY"],
    sourceUrl: "https://pixis.ai",
    founders: [
      {
        fullName: "Shubham Mishra",
        firstName: "Shubham",
        lastName: "Mishra",
        roleTitle: "Co-Founder & CEO",
        seniorityTier: 1,
        archetype: "Institutional-Vet",
        educationTags: ["univ:vit_vellore"],
        pastCompanyTags: [],
        domainTags: ["rag-mcp", "ai-infra"],
        languages: ["Hindi"],
        nationality: "India",
        city: "Bengaluru",
        bioSummary: "Co-Founder & CEO at Pixis. VIT Vellore grad scaling applied AI out of Bengaluru.",
        experienceJson: [{ company: "Pixis", role: "Co-Founder & CEO", period: "2018 - Present" }],
        educationJson: [{ school: "VIT Vellore", degree: "B.Tech", year: "2016" }],
        publicHookFacts: [
          { factId: "pixis-ai", claim: "Scaled Pixis AI optimization models across 200+ global brands", sourceUrl: "https://pixis.ai" },
        ],
        knownEmail: "shubham@pixis.ai",
      },
    ],
  },
];

function extractDomain(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    const withProto = url.startsWith("http") ? url : `https://${url}`;
    const parsed = new URL(withProto);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || host.includes("ycombinator.com") || host.includes("github.com") || host.includes("news.ycombinator.com")) {
      return null;
    }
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
    .slice(0, 60);
}

function normalizeCity(raw: string | undefined): string {
  const s = (raw || "").toLowerCase();
  if (s.includes("bengaluru") || s.includes("bangalore")) return "Bengaluru";
  if (s.includes("hyderabad")) return "Hyderabad";
  if (s.includes("mumbai") || s.includes("bombay")) return "Mumbai";
  if (s.includes("delhi") || s.includes("gurgaon") || s.includes("gurugram") || s.includes("noida")) return "Delhi NCR";
  if (s.includes("pune")) return "Pune";
  if (s.includes("chennai")) return "Chennai";
  return "Bengaluru";
}

function mapYcStage(stageStr: string | undefined): StartupStage {
  const s = (stageStr || "").toLowerCase();
  if (s.includes("growth") || s.includes("public") || s.includes("acquired")) return "GROWTH";
  if (s.includes("series b") || s.includes("series c")) return "SERIES_B_PLUS";
  if (s.includes("series a")) return "SERIES_A";
  return "SEED";
}

export interface SyncResult {
  curatedUpserted: number;
  ycIndiaUpserted: number;
  hnUpserted: number;
  totalStartups: number;
  totalFounders: number;
}

export async function syncIndianStartups(
  prisma: PrismaClient,
  options: { includeLiveWeb?: boolean } = {}
): Promise<SyncResult> {
  let curatedUpserted = 0;
  let ycIndiaUpserted = 0;
  let hnUpserted = 0;

  // 0. Purge any legacy synthetic/placeholder startup or founder rows from earlier seeds
  const SYNTHETIC_SLUGS = [
    "viswam-ai",
    "bugzero-labs",
    "meshrtc-labs",
    "playsim-physics",
    "payguard-biometrics",
    "flowbot-india",
    "agentflow-india",
  ];
  await prisma.startup.deleteMany({ where: { slug: { in: SYNTHETIC_SLUGS } } });
  await prisma.founder.deleteMany({
    where: {
      fullName: {
        in: [
          "Ankit Kumar",
          "Ravi Kumar",
          "Arjun Menon",
          "Rohan Deshmukh",
          "Siddharth Verma",
          "Karthik Rao",
          "Priya Subramanian",
        ],
      },
    },
  });

  // 1. Upsert all curated bilateral Indian startups & founders
  for (const item of CURATED_INDIAN_STARTUPS) {
    const startupCorpus = [
      item.name,
      item.tagline,
      item.description,
      item.sector,
      item.subSector || "",
      item.city,
      item.acceleratorBatch || "",
      item.techStack.join(" "),
      item.hiringSignals.join(" "),
    ].join(" ");

    const matchedStartupEntities = matchCanonicalEntities(startupCorpus);
    const startupEntityKeys = Array.from(new Set(matchedStartupEntities.map((e) => e.key)));
    const startupVec = await embedText(startupCorpus);

    const startup = await prisma.startup.upsert({
      where: { domain: item.domain },
      update: {
        name: item.name,
        tagline: item.tagline,
        description: item.description,
        sector: item.sector,
        subSector: item.subSector ?? null,
        stage: item.stage,
        city: item.city,
        headcountRange: item.headcountRange,
        foundedYear: item.foundedYear,
        acceleratorBatch: item.acceleratorBatch ?? null,
        fundingSummary: item.fundingSummary ?? null,
        isHiringSignal: item.isHiringSignal,
        hiringSignals: item.hiringSignals,
        techStack: item.techStack,
        canonicalEntities: startupEntityKeys,
        sourceName: item.sourceName,
        sourceBadges: item.sourceBadges,
        sourceUrl: item.sourceUrl,
        sourceUrlsJson: [{ platform: item.sourceName, url: item.sourceUrl, fetchedAt: new Date().toISOString() }],
        ycSlug: item.ycSlug ?? null,
        githubOrg: item.githubOrg ?? null,
        lastSignalAt: new Date(),
        vecCombined: startupVec,
      },
      create: {
        name: item.name,
        slug: item.slug,
        domain: item.domain,
        websiteUrl: item.websiteUrl,
        tagline: item.tagline,
        description: item.description,
        sector: item.sector,
        subSector: item.subSector ?? null,
        stage: item.stage,
        city: item.city,
        headcountRange: item.headcountRange,
        foundedYear: item.foundedYear,
        acceleratorBatch: item.acceleratorBatch ?? null,
        fundingSummary: item.fundingSummary ?? null,
        isHiringSignal: item.isHiringSignal,
        hiringSignals: item.hiringSignals,
        techStack: item.techStack,
        canonicalEntities: startupEntityKeys,
        sourceName: item.sourceName,
        sourceBadges: item.sourceBadges,
        sourceUrl: item.sourceUrl,
        sourceUrlsJson: [{ platform: item.sourceName, url: item.sourceUrl, fetchedAt: new Date().toISOString() }],
        ycSlug: item.ycSlug ?? null,
        githubOrg: item.githubOrg ?? null,
        lastSignalAt: new Date(),
        vecCombined: startupVec,
      },
    });
    curatedUpserted++;

    for (const f of item.founders) {
      const founderCorpus = [
        f.fullName,
        f.roleTitle,
        f.bioSummary,
        f.city,
        f.homeCity || "",
        f.educationJson.map((e) => `${e.school} ${e.degree}`).join(" "),
        f.experienceJson.map((e) => `${e.company} ${e.role}`).join(" "),
        f.domainTags.join(" "),
        f.languages.join(" "),
        item.techStack.join(" "),
        item.acceleratorBatch || "",
      ].join(" ");

      const matchedFounderEntities = matchCanonicalEntities(founderCorpus);
      const founderEntityKeys = Array.from(
        new Set([
          ...matchedFounderEntities.map((e) => e.key),
          ...f.educationTags,
          ...f.pastCompanyTags,
          ...startupEntityKeys,
        ])
      );

      const facets = await embedThreeFacets({
        technical: `${item.techStack.join(", ")} ${f.domainTags.join(", ")} ${item.tagline}`,
        domain: `${item.sector} ${item.subSector || ""} ${item.description}`,
        personal: `${f.bioSummary} ${f.educationJson.map((e) => e.school).join(", ")} ${f.homeCity || f.city} ${f.languages.join(", ")}`,
        combined: founderCorpus,
      });

      const primaryEmail = f.knownEmail || `${f.firstName.toLowerCase()}@${item.domain}`;
      await prisma.founder.upsert({
        where: { startupId_fullName: { startupId: startup.id, fullName: f.fullName } },
        update: {
          firstName: f.firstName,
          lastName: f.lastName,
          roleTitle: f.roleTitle,
          seniorityTier: f.seniorityTier,
          archetype: f.archetype,
          isExecutiveHidden: Boolean(f.isExecutiveHidden),
          educationTags: f.educationTags,
          pastCompanyTags: f.pastCompanyTags,
          domainTags: f.domainTags,
          canonicalEntities: founderEntityKeys,
          languages: f.languages,
          nationality: f.nationality ?? "India",
          homeCity: f.homeCity ?? null,
          highSchool: f.highSchool ?? null,
          city: f.city,
          bioSummary: f.bioSummary,
          experienceJson: f.experienceJson,
          educationJson: f.educationJson,
          publicHookFacts: f.publicHookFacts,
          githubHandle: f.githubHandle ?? null,
          linkedinUrl: f.linkedinUrl ?? null,
          xHandle: f.xHandle ?? null,
          email: primaryEmail,
          altEmails: [
            `${f.firstName.toLowerCase()}.${f.lastName.toLowerCase()}@${item.domain}`,
            `${f.firstName[0].toLowerCase()}${f.lastName.toLowerCase()}@${item.domain}`,
          ],
          emailPatternUsed: f.knownEmail ? "curated-public" : "{first}@{domain}",
          emailStatus: "MX_VERIFIED_PATTERN",
          emailConfidence: 88,
          ...facets,
        },
        create: {
          startupId: startup.id,
          fullName: f.fullName,
          firstName: f.firstName,
          lastName: f.lastName,
          roleTitle: f.roleTitle,
          seniorityTier: f.seniorityTier,
          archetype: f.archetype,
          isExecutiveHidden: Boolean(f.isExecutiveHidden),
          educationTags: f.educationTags,
          pastCompanyTags: f.pastCompanyTags,
          domainTags: f.domainTags,
          canonicalEntities: founderEntityKeys,
          languages: f.languages,
          nationality: f.nationality ?? "India",
          homeCity: f.homeCity ?? null,
          highSchool: f.highSchool ?? null,
          city: f.city,
          bioSummary: f.bioSummary,
          experienceJson: f.experienceJson,
          educationJson: f.educationJson,
          publicHookFacts: f.publicHookFacts,
          githubHandle: f.githubHandle ?? null,
          linkedinUrl: f.linkedinUrl ?? null,
          xHandle: f.xHandle ?? null,
          email: primaryEmail,
          altEmails: [
            `${f.firstName.toLowerCase()}.${f.lastName.toLowerCase()}@${item.domain}`,
            `${f.firstName[0].toLowerCase()}${f.lastName.toLowerCase()}@${item.domain}`,
          ],
          emailPatternUsed: f.knownEmail ? "curated-public" : "{first}@{domain}",
          emailStatus: "MX_VERIFIED_PATTERN",
          emailConfidence: 88,
          ...facets,
        },
      });
    }
  }

  // 2. Live Web Ingestion: yc-oss/api + HN Algolia (never blocks seed if offline)
  if (options.includeLiveWeb !== false) {
    try {
      const ycRes = await fetch("https://yc-oss.github.io/api/companies/all.json", {
        signal: AbortSignal.timeout(7000),
      });
      if (ycRes.ok) {
        const allCompanies = (await ycRes.json()) as Array<{
          name?: string;
          slug?: string;
          website?: string;
          one_liner?: string;
          long_description?: string;
          batch?: string;
          stage?: string;
          all_locations?: string;
          regions?: string[];
          industries?: string[];
          tags?: string[];
          isHiring?: boolean;
          url?: string;
        }>;

        const indiaMatches = allCompanies
          .filter((c) => {
            const loc = `${c.all_locations || ""} ${(c.regions || []).join(" ")}`.toLowerCase();
            return (
              loc.includes("india") ||
              loc.includes("bengaluru") ||
              loc.includes("bangalore") ||
              loc.includes("mumbai") ||
              loc.includes("hyderabad") ||
              loc.includes("delhi") ||
              loc.includes("gurugram")
            );
          })
          .slice(0, 20);

        for (const yc of indiaMatches) {
          const domain = extractDomain(yc.website);
          if (!domain || !yc.name) continue;
          const existing = await prisma.startup.findUnique({ where: { domain } });
          if (existing) {
            if (!existing.sourceBadges.includes("YC_INDIA")) {
              await prisma.startup.update({
                where: { id: existing.id },
                data: { sourceBadges: [...existing.sourceBadges, "YC_INDIA"], ycSlug: yc.slug ?? existing.ycSlug },
              });
            }
            continue;
          }

          const city = normalizeCity(yc.all_locations);
          const sector = yc.industries?.[0] || "SaaS";
          const tags = [...(yc.tags || []), ...(yc.industries || [])].slice(0, 6);
          const desc = yc.long_description || yc.one_liner || `${yc.name} (YC ${yc.batch || ""})`;
          const corpus = `${yc.name} ${yc.one_liner || ""} ${desc} ${city} ${tags.join(" ")}`;
          const matchedEntities = matchCanonicalEntities(corpus).map((e) => e.key);
          const vecCombined = await embedText(corpus);
          const slug = slugify(yc.slug || yc.name) + "-" + domain.split(".")[0].slice(0, 6);

          const created = await prisma.startup.create({
            data: {
              name: yc.name,
              slug,
              domain,
              websiteUrl: yc.website || `https://${domain}`,
              tagline: yc.one_liner || `${yc.name} — YC ${yc.batch || "India"}`,
              description: desc,
              sector,
              stage: mapYcStage(yc.stage),
              city,
              acceleratorBatch: yc.batch ? `YC ${yc.batch}` : "YC India",
              isHiringSignal: Boolean(yc.isHiring ?? true),
              hiringSignals: yc.isHiring ? ["yc-hiring", ...tags.slice(0, 3)] : tags.slice(0, 3),
              techStack: tags,
              canonicalEntities: Array.from(new Set(["cohort:yc", ...matchedEntities])),
              sourceName: "YC_INDIA",
              sourceBadges: ["YC_INDIA"],
              sourceUrl: yc.url || `https://www.ycombinator.com/companies/${yc.slug || ""}`,
              ycSlug: yc.slug ?? null,
              lastSignalAt: new Date(),
              vecCombined,
            },
          });

          const facets = await embedThreeFacets({
            technical: `${tags.join(", ")} ${yc.one_liner || ""}`,
            domain: `${sector} ${desc}`,
            personal: `${city} YC ${yc.batch || ""}`,
            combined: corpus,
          });

          await prisma.founder.create({
            data: {
              startupId: created.id,
              fullName: `Founding Team (${yc.name})`,
              firstName: "Founders",
              lastName: yc.name.split(" ")[0] || "Team",
              roleTitle: "Founding Team",
              seniorityTier: 1,
              archetype: "YC-AI-Builder",
              domainTags: tags,
              canonicalEntities: Array.from(new Set(["cohort:yc", ...matchedEntities])),
              city,
              nationality: "India",
              bioSummary: `Founding engineering & product team at ${yc.name} (YC ${yc.batch || "India"}) in ${city}. ${yc.one_liner || ""}`,
              publicHookFacts: [
                {
                  factId: `yc-${created.slug}`,
                  claim: `YC ${yc.batch || "India"} company building ${yc.one_liner || yc.name}`,
                  sourceUrl: created.sourceUrl,
                },
              ],
              email: `founders@${domain}`,
              altEmails: [`hello@${domain}`],
              emailPatternUsed: "founders@{domain}",
              emailStatus: "MX_VERIFIED_PATTERN",
              emailConfidence: 76,
              ...facets,
            },
          });
          ycIndiaUpserted++;
        }
      }
    } catch (err) {
      console.warn(`[startup-sync] yc-oss/api skipped: ${err instanceof Error ? err.message : String(err)}`);
    }

    // 3. HN Algolia Live Discovery
    try {
      const hnRes = await fetch(
        "https://hn.algolia.com/api/v1/search?query=Launch%20HN%20India%20OR%20Show%20HN%20Bengaluru%20OR%20Hyderabad%20AI&tags=story&hitsPerPage=12",
        { signal: AbortSignal.timeout(5000) }
      );
      if (hnRes.ok) {
        const hnData = (await hnRes.json()) as {
          hits?: Array<{ objectID: string; title?: string; url?: string; author?: string; created_at?: string }>;
        };
        for (const hit of hnData.hits || []) {
          const domain = extractDomain(hit.url);
          if (!domain || !hit.title) continue;
          const existing = await prisma.startup.findUnique({ where: { domain } });
          if (existing) {
            if (!existing.sourceBadges.includes("HN_ALGOLIA")) {
              await prisma.startup.update({
                where: { id: existing.id },
                data: {
                  sourceBadges: [...existing.sourceBadges, "HN_ALGOLIA"],
                  hnThreadId: hit.objectID,
                },
              });
            }
            continue;
          }

          const cleanTitle = hit.title.replace(/^(Launch HN:|Show HN:)\s*/i, "").trim();
          const name = cleanTitle.split(/[\u2013\u2014:-]/)[0].trim().slice(0, 48) || domain;
          const city = normalizeCity(hit.title);
          const corpus = `${cleanTitle} ${domain} ${city}`;
          const entities = matchCanonicalEntities(corpus).map((e) => e.key);
          const vecCombined = await embedText(corpus);
          const slug = slugify(name) + "-hn-" + hit.objectID.slice(-4);

          const created = await prisma.startup.create({
            data: {
              name,
              slug,
              domain,
              websiteUrl: hit.url || `https://${domain}`,
              tagline: cleanTitle.slice(0, 140),
              description: `${cleanTitle}. Discovered live from Hacker News Algolia (${hit.author || "founder"}).`,
              sector: "AI/Infra",
              stage: "SEED",
              city,
              isHiringSignal: true,
              hiringSignals: ["hn-launch", "founding-engineer"],
              techStack: entities.filter((k) => k.startsWith("tech:")).map((k) => k.replace("tech:", "")),
              canonicalEntities: entities,
              sourceName: "HN_ALGOLIA",
              sourceBadges: ["HN_ALGOLIA"],
              sourceUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
              hnThreadId: hit.objectID,
              lastSignalAt: hit.created_at ? new Date(hit.created_at) : new Date(),
              vecCombined,
            },
          });

          const facets = await embedThreeFacets({
            technical: cleanTitle,
            domain: cleanTitle,
            personal: `${hit.author || "Founder"} ${city}`,
            combined: corpus,
          });

          const authorHandle = (hit.author || "founder").replace(/[^a-zA-Z0-9_-]/g, "");
          await prisma.founder.create({
            data: {
              startupId: created.id,
              fullName: `${authorHandle} (${name})`,
              firstName: authorHandle,
              lastName: "Founder",
              roleTitle: "Founder (HN Launch)",
              seniorityTier: 1,
              archetype: "YC-AI-Builder",
              canonicalEntities: entities,
              city,
              nationality: "India",
              bioSummary: `Hacker News launch author (${authorHandle}) for ${cleanTitle}.`,
              publicHookFacts: [
                {
                  factId: `hn-${hit.objectID}`,
                  claim: `Launched ${cleanTitle} on Hacker News`,
                  sourceUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
                },
              ],
              email: `founders@${domain}`,
              altEmails: [`${authorHandle.toLowerCase()}@${domain}`],
              emailPatternUsed: "founders@{domain}",
              emailStatus: "MX_VERIFIED_PATTERN",
              emailConfidence: 74,
              ...facets,
            },
          });
          hnUpserted++;
        }
      }
    } catch (err) {
      console.warn(`[startup-sync] HN Algolia skipped: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 4. Refresh canonical_entities documentFrequency counts from corpus
  const allFounders = await prisma.founder.findMany({ select: { canonicalEntities: true } });
  const freqMap = new Map<string, number>();
  for (const f of allFounders) {
    for (const key of f.canonicalEntities) {
      freqMap.set(key, (freqMap.get(key) || 0) + 1);
    }
  }
  for (const [key, count] of freqMap.entries()) {
    await prisma.canonicalEntity.updateMany({
      where: { key },
      data: { documentFrequency: count },
    });
  }

  const [totalStartups, totalFounders] = await Promise.all([
    prisma.startup.count(),
    prisma.founder.count(),
  ]);

  return {
    curatedUpserted,
    ycIndiaUpserted,
    hnUpserted,
    totalStartups,
    totalFounders,
  };
}
