import type { EntityCategory } from "@prisma/client";

export type CanonicalCategory = EntityCategory;

export interface CanonicalEntitySeedItem {
  key: string;
  category: CanonicalCategory;
  canonicalName: string;
  aliases: string[];
  weight: number;
}

export interface MatchedCanonicalEntity {
  key: string;
  category: CanonicalCategory;
  canonicalName: string;
  weight: number;
  matchedAlias: string;
}

export const CATEGORY_WEIGHTS: Record<CanonicalCategory, number> = {
  HIGH_SCHOOL: 3.5,
  HOMETOWN: 3.5,
  NICHE_TECH: 3.2,
  SPORT: 3.0,
  HOBBY: 3.0,
  LANGUAGE: 3.0,
  COHORT: 2.5,
  CLUB: 2.2,
  COMPANY: 2.0,
  NATIONALITY: 2.0,
  CITY: 1.8,
  UNIVERSITY: 1.5,
  SECTOR: 1.4,
};

/**
 * High-frequency generic skills that must NOT be surfaced as unique
 * "[ai.connection]" icebreakers or inflate rarity overlap scores.
 */
export const ROUTINE_SKILLS = new Set<string>([
  "python",
  "javascript",
  "typescript",
  "react",
  "html",
  "css",
  "sql",
  "git",
  "github",
  "java",
  "c",
  "c++",
  "node.js",
  "nodejs",
  "excel",
  "docker",
  "linux",
  "aws",
  "rest api",
  "json",
]);

export const CANONICAL_SEED: CanonicalEntitySeedItem[] = [
  // =========================================================================
  // INDIAN UNIVERSITIES
  // =========================================================================
  {
    key: "univ:anurag_university",
    category: "UNIVERSITY",
    canonicalName: "Anurag University",
    aliases: [
      "anurag university",
      "anurag univ",
      "anurag group of institutions",
      "cvsr",
      "anurag university hyderabad",
    ],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iiit_hyderabad",
    category: "UNIVERSITY",
    canonicalName: "IIIT Hyderabad",
    aliases: ["iiit hyderabad", "iiit-h", "iiith", "international institute of information technology hyderabad"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iit_bombay",
    category: "UNIVERSITY",
    canonicalName: "IIT Bombay",
    aliases: ["iit bombay", "iitb", "iit-b", "indian institute of technology bombay", "iit powai"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iit_delhi",
    category: "UNIVERSITY",
    canonicalName: "IIT Delhi",
    aliases: ["iit delhi", "iitd", "iit-d", "indian institute of technology delhi"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iit_madras",
    category: "UNIVERSITY",
    canonicalName: "IIT Madras",
    aliases: ["iit madras", "iitm", "iit-m", "indian institute of technology madras"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iit_roorkee",
    category: "UNIVERSITY",
    canonicalName: "IIT Roorkee",
    aliases: ["iit roorkee", "iitr", "iit-r", "indian institute of technology roorkee"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iit_kanpur",
    category: "UNIVERSITY",
    canonicalName: "IIT Kanpur",
    aliases: ["iit kanpur", "iitk", "iit-k", "indian institute of technology kanpur"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iit_kharagpur",
    category: "UNIVERSITY",
    canonicalName: "IIT Kharagpur",
    aliases: ["iit kharagpur", "iitkgp", "iit-kgp", "indian institute of technology kharagpur"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:bits_pilani",
    category: "UNIVERSITY",
    canonicalName: "BITS Pilani",
    aliases: [
      "bits pilani",
      "bits-pilani",
      "bits goa",
      "bits hyderabad",
      "birla institute of technology and science",
    ],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:nit_trichy",
    category: "UNIVERSITY",
    canonicalName: "NIT Trichy",
    aliases: ["nit trichy", "nitt", "nit tiruchirappalli", "national institute of technology tiruchirappalli"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:nit_surathkal",
    category: "UNIVERSITY",
    canonicalName: "NIT Surathkal",
    aliases: ["nit surathkal", "nitk", "nit karnataka", "national institute of technology karnataka"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:nit_warangal",
    category: "UNIVERSITY",
    canonicalName: "NIT Warangal",
    aliases: ["nit warangal", "nitw", "national institute of technology warangal"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:jntuh",
    category: "UNIVERSITY",
    canonicalName: "JNTUH",
    aliases: ["jntuh", "jntu hyderabad", "jawaharlal nehru technological university hyderabad"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iiit_bangalore",
    category: "UNIVERSITY",
    canonicalName: "IIIT Bangalore",
    aliases: ["iiit bangalore", "iiit-b", "iiitb"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:dtu",
    category: "UNIVERSITY",
    canonicalName: "Delhi Technological University",
    aliases: ["delhi technological university", "dtu", "dce"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:vit_vellore",
    category: "UNIVERSITY",
    canonicalName: "VIT Vellore",
    aliases: ["vit vellore", "vellore institute of technology"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iim_ahmedabad",
    category: "UNIVERSITY",
    canonicalName: "IIM Ahmedabad",
    aliases: ["iim ahmedabad", "iima", "iim-a"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:iim_bangalore",
    category: "UNIVERSITY",
    canonicalName: "IIM Bangalore",
    aliases: ["iim bangalore", "iimb", "iim-b"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },
  {
    key: "univ:isb",
    category: "UNIVERSITY",
    canonicalName: "ISB Hyderabad",
    aliases: ["isb", "isb hyderabad", "indian school of business"],
    weight: CATEGORY_WEIGHTS.UNIVERSITY,
  },

  // =========================================================================
  // INDIAN CITIES & HOMETOWNS
  // =========================================================================
  {
    key: "city:hyderabad",
    category: "CITY",
    canonicalName: "Hyderabad",
    aliases: ["hyderabad", "hyd", "secunderabad", "gachibowli", "madhapur", "hitech city", "ghatkesar", "telangana"],
    weight: CATEGORY_WEIGHTS.CITY,
  },
  {
    key: "city:bengaluru",
    category: "CITY",
    canonicalName: "Bengaluru",
    aliases: ["bengaluru", "bangalore", "blr", "koramangala", "indiranagar", "hsr layout", "whitefield"],
    weight: CATEGORY_WEIGHTS.CITY,
  },
  {
    key: "city:mumbai",
    category: "CITY",
    canonicalName: "Mumbai",
    aliases: ["mumbai", "bombay", "powai", "bandra", "lower parel", "thane", "navi mumbai"],
    weight: CATEGORY_WEIGHTS.CITY,
  },
  {
    key: "city:delhi_ncr",
    category: "CITY",
    canonicalName: "Delhi NCR",
    aliases: ["delhi ncr", "new delhi", "delhi", "gurugram", "gurgaon", "noida", "faridabad"],
    weight: CATEGORY_WEIGHTS.CITY,
  },
  {
    key: "city:pune",
    category: "CITY",
    canonicalName: "Pune",
    aliases: ["pune", "baner", "hinjewadi", "kothrud"],
    weight: CATEGORY_WEIGHTS.CITY,
  },
  {
    key: "city:chennai",
    category: "CITY",
    canonicalName: "Chennai",
    aliases: ["chennai", "madras", "guindy", "adyar"],
    weight: CATEGORY_WEIGHTS.CITY,
  },
  {
    key: "hometown:hyderabad",
    category: "HOMETOWN",
    canonicalName: "Hyderabad Hometown",
    aliases: ["hyderabad", "secunderabad", "uppal", "lb nagar", "kukatpally", "miyapur"],
    weight: CATEGORY_WEIGHTS.HOMETOWN,
  },
  {
    key: "hometown:warangal",
    category: "HOMETOWN",
    canonicalName: "Warangal",
    aliases: ["warangal", "hanamkonda", "kazipet"],
    weight: CATEGORY_WEIGHTS.HOMETOWN,
  },
  {
    key: "hometown:jaipur",
    category: "HOMETOWN",
    canonicalName: "Jaipur",
    aliases: ["jaipur", "pink city"],
    weight: CATEGORY_WEIGHTS.HOMETOWN,
  },
  {
    key: "hometown:visakhapatnam",
    category: "HOMETOWN",
    canonicalName: "Visakhapatnam",
    aliases: ["visakhapatnam", "vizag"],
    weight: CATEGORY_WEIGHTS.HOMETOWN,
  },

  // =========================================================================
  // UNICORN MAFIAS & PAST COMPANIES
  // =========================================================================
  {
    key: "co:flipkart",
    category: "COMPANY",
    canonicalName: "Flipkart",
    aliases: ["flipkart", "flipkart mafia", "ekart"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:razorpay",
    category: "COMPANY",
    canonicalName: "Razorpay",
    aliases: ["razorpay", "razorpayx"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:zomato",
    category: "COMPANY",
    canonicalName: "Zomato",
    aliases: ["zomato", "blinkit", "eternal"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:swiggy",
    category: "COMPANY",
    canonicalName: "Swiggy",
    aliases: ["swiggy", "bundl", "instamart"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:cred",
    category: "COMPANY",
    canonicalName: "CRED",
    aliases: ["cred", "dreamplug"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:zerodha",
    category: "COMPANY",
    canonicalName: "Zerodha",
    aliases: ["zerodha", "rainmatter", "kite"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:postman",
    category: "COMPANY",
    canonicalName: "Postman",
    aliases: ["postman"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:browserstack",
    category: "COMPANY",
    canonicalName: "BrowserStack",
    aliases: ["browserstack"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:freshworks",
    category: "COMPANY",
    canonicalName: "Freshworks",
    aliases: ["freshworks", "freshdesk"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:phonepe",
    category: "COMPANY",
    canonicalName: "PhonePe",
    aliases: ["phonepe"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:zoho",
    category: "COMPANY",
    canonicalName: "Zoho",
    aliases: ["zoho", "zoho corp"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:hasura",
    category: "COMPANY",
    canonicalName: "Hasura",
    aliases: ["hasura"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:microsoft",
    category: "COMPANY",
    canonicalName: "Microsoft",
    aliases: ["microsoft", "microsoft india", "msft"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:google",
    category: "COMPANY",
    canonicalName: "Google",
    aliases: ["google", "google india", "deepmind"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },
  {
    key: "co:amazon",
    category: "COMPANY",
    canonicalName: "Amazon",
    aliases: ["amazon", "amazon india", "aws"],
    weight: CATEGORY_WEIGHTS.COMPANY,
  },

  // =========================================================================
  // NICHE ENGINEERING & AI SPECIALTIES
  // =========================================================================
  {
    key: "tech:multi_agent_qa",
    category: "NICHE_TECH",
    canonicalName: "Multi-Agent QA & Testing",
    aliases: [
      "multi-agent qa",
      "multi agent qa",
      "qa automation",
      "ai testing",
      "autonomous qa",
      "self-healing tests",
      "api testing",
      "e2e testing",
      "playwright",
      "keploy",
      "test generation",
      "ebpf testing",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:webrtc_p2p",
    category: "NICHE_TECH",
    canonicalName: "WebRTC & P2P Mesh",
    aliases: [
      "webrtc",
      "p2p mesh",
      "p2p",
      "peer-to-peer",
      "peerjs",
      "mediasoup",
      "sfu",
      "turn server",
      "stun",
      "real-time video",
      "dyte",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:onnx_edge",
    category: "NICHE_TECH",
    canonicalName: "ONNX & Edge Inference",
    aliases: [
      "onnx",
      "onnxruntime",
      "onnxruntime-node",
      "edge inference",
      "edge ai",
      "webgpu",
      "transformers.js",
      "bge-small",
      "quantization",
      "local inference",
      "wasm ai",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:rag_mcp",
    category: "NICHE_TECH",
    canonicalName: "RAG & MCP Agents",
    aliases: [
      "rag",
      "mcp",
      "model context protocol",
      "mcp server",
      "agentic",
      "ai agents",
      "multi-agent",
      "langgraph",
      "tool calling",
      "hybrid retrieval",
      "composio",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:livekit_voice",
    category: "NICHE_TECH",
    canonicalName: "LiveKit & Voice AI",
    aliases: [
      "livekit",
      "voice ai",
      "voice agent",
      "voice agents",
      "indic voice",
      "speech-to-text",
      "conversational ai",
      "sip telephony",
      "realtime audio",
      "bolna",
      "sarvam",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:rapier2d_physics",
    category: "NICHE_TECH",
    canonicalName: "Rapier2D & Physics Engines",
    aliases: [
      "rapier2d",
      "rapier",
      "physics engine",
      "wasm physics",
      "collision detection",
      "three.js",
      "webgl",
      "2d simulation",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:go_distributed",
    category: "NICHE_TECH",
    canonicalName: "Go Distributed Systems",
    aliases: [
      "golang",
      "go distributed",
      "distributed systems",
      "grpc",
      "kubernetes",
      "etcd",
      "raft",
      "ebpf",
      "high throughput",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:rust_systems",
    category: "NICHE_TECH",
    canonicalName: "Rust Systems",
    aliases: [
      "rust",
      "tokio",
      "cargo",
      "systems programming",
      "webassembly",
      "zero-copy",
      "high-performance rust",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:n8n_whatsapp",
    category: "NICHE_TECH",
    canonicalName: "n8n & WhatsApp Automation",
    aliases: [
      "n8n",
      "whatsapp automation",
      "whatsapp business api",
      "workflow automation",
      "whatsapp bot",
      "webhook orchestration",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:spring_boot",
    category: "NICHE_TECH",
    canonicalName: "Spring Boot Microservices",
    aliases: [
      "spring boot",
      "spring cloud",
      "java microservices",
      "microservices",
      "kafka",
      "hibernate",
      "jpa",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },
  {
    key: "tech:biometrics_upi",
    category: "NICHE_TECH",
    canonicalName: "Behavioral Biometrics & UPI",
    aliases: [
      "behavioral biometrics",
      "keystroke dynamics",
      "biometrics",
      "upi",
      "npci",
      "account aggregator",
      "fraud detection",
      "kyc",
      "setu",
      "hyperverge",
    ],
    weight: CATEGORY_WEIGHTS.NICHE_TECH,
  },

  // =========================================================================
  // COHORTS & COMMUNITIES
  // =========================================================================
  {
    key: "cohort:yc",
    category: "COHORT",
    canonicalName: "YC",
    aliases: ["y combinator", "yc w", "yc s", "yc f", "yc india", "yc"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:peak_xv_surge",
    category: "COHORT",
    canonicalName: "Peak XV Surge",
    aliases: ["peak xv surge", "sequoia surge", "surge", "peak xv"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:accel_atoms",
    category: "COHORT",
    canonicalName: "Accel Atoms",
    aliases: ["accel atoms", "atoms", "accel india"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:antler_india",
    category: "COHORT",
    canonicalName: "Antler India",
    aliases: ["antler india", "antler"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:swecha_viswam",
    category: "COHORT",
    canonicalName: "Swecha / Viswam.AI",
    aliases: ["swecha", "viswam.ai", "viswam", "swecha telangana", "indic llm", "telugu llm"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:sih",
    category: "COHORT",
    canonicalName: "SIH",
    aliases: ["smart india hackathon", "sih", "sih winner", "sih finalist"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:gsoc",
    category: "COHORT",
    canonicalName: "GSoC",
    aliases: ["google summer of code", "gsoc"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:avinya",
    category: "COHORT",
    canonicalName: "Avinya Hackathon",
    aliases: ["avinya", "avinya hackathon"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },
  {
    key: "cohort:leetcode_1000",
    category: "COHORT",
    canonicalName: "LeetCode 1000+",
    aliases: ["leetcode 1000", "1000+ problems", "leetcode", "icpc", "codeforces"],
    weight: CATEGORY_WEIGHTS.COHORT,
  },

  // =========================================================================
  // HOBBIES, CLUBS, SPORTS & LANGUAGES
  // =========================================================================
  {
    key: "hobby:open_source",
    category: "HOBBY",
    canonicalName: "Open Source Maintainer",
    aliases: ["open source", "oss maintainer", "oss contributor", "hacktoberfest", "fosss"],
    weight: CATEGORY_WEIGHTS.HOBBY,
  },
  {
    key: "hobby:hackathons",
    category: "HOBBY",
    canonicalName: "Hackathons",
    aliases: ["hackathon", "hackathons", "24-hour hackathon", "ethindia"],
    weight: CATEGORY_WEIGHTS.HOBBY,
  },
  {
    key: "hobby:chess",
    category: "HOBBY",
    canonicalName: "Chess",
    aliases: ["chess", "lichess", "fide", "chess.com"],
    weight: CATEGORY_WEIGHTS.HOBBY,
  },
  {
    key: "sport:badminton",
    category: "SPORT",
    canonicalName: "Badminton",
    aliases: ["badminton"],
    weight: CATEGORY_WEIGHTS.SPORT,
  },
  {
    key: "sport:cricket",
    category: "SPORT",
    canonicalName: "Cricket",
    aliases: ["cricket"],
    weight: CATEGORY_WEIGHTS.SPORT,
  },
  {
    key: "sport:running",
    category: "SPORT",
    canonicalName: "Running & Marathons",
    aliases: ["marathon", "half marathon", "running", "10k run", "hyderabad marathon"],
    weight: CATEGORY_WEIGHTS.SPORT,
  },
  {
    key: "lang:telugu",
    category: "LANGUAGE",
    canonicalName: "Telugu",
    aliases: ["telugu"],
    weight: CATEGORY_WEIGHTS.LANGUAGE,
  },
  {
    key: "lang:hindi",
    category: "LANGUAGE",
    canonicalName: "Hindi",
    aliases: ["hindi"],
    weight: CATEGORY_WEIGHTS.LANGUAGE,
  },
  {
    key: "lang:tamil",
    category: "LANGUAGE",
    canonicalName: "Tamil",
    aliases: ["tamil"],
    weight: CATEGORY_WEIGHTS.LANGUAGE,
  },
  {
    key: "lang:kannada",
    category: "LANGUAGE",
    canonicalName: "Kannada",
    aliases: ["kannada"],
    weight: CATEGORY_WEIGHTS.LANGUAGE,
  },

  // =========================================================================
  // SECTORS & NATIONALITY
  // =========================================================================
  {
    key: "sector:devtools",
    category: "SECTOR",
    canonicalName: "DevTools & QA",
    aliases: ["devtools", "developer tools", "api infrastructure", "testing infrastructure"],
    weight: CATEGORY_WEIGHTS.SECTOR,
  },
  {
    key: "sector:ai_infra",
    category: "SECTOR",
    canonicalName: "AI & Agent Infra",
    aliases: ["ai infra", "ai/infra", "foundation models", "voice ai", "agent infrastructure"],
    weight: CATEGORY_WEIGHTS.SECTOR,
  },
  {
    key: "sector:fintech",
    category: "SECTOR",
    canonicalName: "FinTech & UPI",
    aliases: ["fintech", "payments", "upi", "lending", "wealth tech", "neobank"],
    weight: CATEGORY_WEIGHTS.SECTOR,
  },
  {
    key: "sector:saas",
    category: "SECTOR",
    canonicalName: "B2B SaaS",
    aliases: ["b2b saas", "saas", "enterprise software", "compliance automation"],
    weight: CATEGORY_WEIGHTS.SECTOR,
  },
  {
    key: "sector:deeptech",
    category: "SECTOR",
    canonicalName: "DeepTech & Hardware",
    aliases: ["deeptech", "ev", "wearables", "robotics", "gpu cloud"],
    weight: CATEGORY_WEIGHTS.SECTOR,
  },
  {
    key: "nat:india",
    category: "NATIONALITY",
    canonicalName: "India",
    aliases: ["indian", "india", "bharat"],
    weight: CATEGORY_WEIGHTS.NATIONALITY,
  },
];

const SEED_BY_KEY = new Map(CANONICAL_SEED.map((item) => [item.key, item]));

export function getCanonicalSeedItem(key: string): CanonicalEntitySeedItem | undefined {
  return SEED_BY_KEY.get(key);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsAlias(normalizedText: string, alias: string): boolean {
  const normAlias = alias.trim().toLowerCase();
  if (!normAlias) return false;
  if (normAlias.length <= 3) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(normAlias)}(?:$|[^a-z0-9])`, "i");
    return re.test(normalizedText);
  }
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(normAlias)}(?:$|[^a-z0-9])`, "i");
  return re.test(normalizedText);
}

/**
 * Matches freeform text (resume, bio, startup description, questionnaire answers)
 * against the canonical Indian startup entity dictionary.
 */
export function matchCanonicalEntities(rawText: string): MatchedCanonicalEntity[] {
  if (!rawText || !rawText.trim()) return [];
  const normalized = rawText
    .toLowerCase()
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ");

  const matched: MatchedCanonicalEntity[] = [];
  const seenKeys = new Set<string>();

  for (const item of CANONICAL_SEED) {
    if (seenKeys.has(item.key)) continue;
    for (const alias of item.aliases) {
      if (containsAlias(normalized, alias)) {
        seenKeys.add(item.key);
        matched.push({
          key: item.key,
          category: item.category,
          canonicalName: item.canonicalName,
          weight: item.weight,
          matchedAlias: alias,
        });
        break;
      }
    }
  }

  return matched.sort((a, b) => b.weight - a.weight);
}
