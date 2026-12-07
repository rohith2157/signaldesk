import { extractText, getDocumentProxy } from "unpdf";
import {
  CANONICAL_SEED,
  ROUTINE_SKILLS,
  matchCanonicalEntities,
  type CanonicalCategory,
} from "@/lib/canonical-entities";

export const MAX_RESUME_PDF_BYTES = 5 * 1024 * 1024;
export const MIN_RESUME_TEXT_CHARS = 50;

export interface ExtractedProject {
  name: string;
  oneLineFact: string;
  stack?: string[];
  metrics?: string;
  url?: string;
}

export interface ExtractedCandidateFacts {
  fullName: string;
  firstName: string;
  school: string | null;
  collegeCanonical: string | null;
  graduationYear: number | null;
  degreeMajor: string | null;
  hometown: string | null;
  highSchool: string | null;
  languages: string[];
  pastCompanies: string[];
  nicheTech: string[];
  routineSkills: string[];
  skills: string[];
  projects: ExtractedProject[];
  clubsAndLeadership: string[];
  hobbiesAndActivities: string[];
  achievements: string[];
  targetSectors: string[];
  targetRoles: string[];
  canonicalEntities: string[];
  links: {
    githubUrl: string | null;
    linkedinUrl: string | null;
    otherUrls: string[];
  };
  scrubbedText: string;
  generationMode: "OLLAMA" | "DETERMINISTIC_FALLBACK";
  modelUsed: string;
}

export interface ExtractCandidateProfileInput {
  resumeText: string;
  hometown?: string | null;
  highSchool?: string | null;
  outsideWorkBio?: string | null;
  targetRoles?: string[] | null;
  targetSectors?: string[] | null;
  skipOllama?: boolean;
}

function toUint8Array(input: ArrayBuffer | Buffer | Uint8Array): Uint8Array {
  if (Buffer.isBuffer(input)) {
    return Uint8Array.from(input);
  }
  if (input instanceof Uint8Array) {
    return Uint8Array.from(input);
  }
  return new Uint8Array(input.slice(0));
}

function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 5) return false;
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

/**
 * Extracts text from a PDF buffer using `unpdf` (`getDocumentProxy` + `extractText`).
 */
export async function parseResumePdfBuffer(
  buffer: ArrayBuffer | Buffer | Uint8Array
): Promise<string> {
  const bytes = toUint8Array(buffer);
  if (bytes.byteLength === 0) {
    throw new Error("Resume PDF buffer is empty.");
  }
  if (bytes.byteLength > MAX_RESUME_PDF_BYTES) {
    throw new Error("Resume PDF exceeds the 5 MB limit.");
  }
  if (!hasPdfMagicBytes(bytes)) {
    throw new Error("Invalid PDF file signature (expected %PDF- header).");
  }

  const proxy = await getDocumentProxy(bytes);
  try {
    const result = await extractText(proxy, { mergePages: true });
    const text = (typeof result.text === "string" ? result.text : (result.text as string[]).join("\n"))
      .replace(/\u0000/g, "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\r\n/g, "\n")
      .trim();

    if (text.length < MIN_RESUME_TEXT_CHARS) {
      throw new Error(
        `Extracted only ${text.length} characters from PDF; it may be a scanned image.`
      );
    }
    return text;
  } finally {
    await (proxy as { destroy?: () => Promise<void> }).destroy?.();
  }
}

// OWASP LLM02 PII redaction regexes (PAN -> 12-digit Aadhaar -> +91 / 10-digit Indian phone)
const INDIAN_PAN_RE = /(?<![A-Za-z0-9])[A-Z]{5}\d{4}[A-Z](?![A-Za-z0-9])/g;
const INDIAN_AADHAAR_RE = /(?<![A-Za-z0-9])(?:\d{4}[\s-]\d{4}[\s-]\d{4}|[2-9]\d{11})(?![A-Za-z0-9])/g;
const INDIAN_PHONE_INTL_RE = /(?:\+91|0091)[\s.-]?[6-9]\d{2}[\s.-]?\d{3}[\s.-]?\d{4}(?![A-Za-z0-9])/g;
const INDIAN_PHONE_RE =
  /(?:(?:\+91|0091|91)[\s.-]?|0)?(?:\(\s*\)[\s.-]?)?(?<![A-Za-z0-9])[6-9]\d{4}[\s.-]?\d{5}(?![A-Za-z0-9])/g;

/**
 * Redacts Indian mobile numbers, Aadhaar IDs, and PAN numbers prior to LLM calls (OWASP LLM02).
 */
export function scrubPiiForLlm(text: string): string {
  if (!text) return "";
  return text
    .replace(/\u0000/g, "")
    .replace(INDIAN_PAN_RE, "[REDACTED_PAN]")
    .replace(INDIAN_AADHAAR_RE, "[REDACTED_AADHAAR]")
    .replace(INDIAN_PHONE_INTL_RE, "[REDACTED_PHONE]")
    .replace(INDIAN_PHONE_RE, "[REDACTED_PHONE]");
}

function extractLinks(text: string): ExtractedCandidateFacts["links"] {
  const urls = new Set<string>();
  const re =
    /(?:https?:\/\/)?(?:www\.)?(?:github\.com\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?|linkedin\.com\/in\/[A-Za-z0-9_.-]+|[a-z0-9-]+\.(?:dev|io|ai|in|com|org)(?:\/[^\s),;]*)?)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > 0 && text[m.index - 1] === "@") continue;
    const raw = m[0].replace(/[.,;)]+$/, "");
    urls.add(raw.startsWith("http") ? raw : `https://${raw}`);
  }

  let githubUrl: string | null = null;
  let linkedinUrl: string | null = null;
  const otherUrls: string[] = [];

  for (const url of urls) {
    const lower = url.toLowerCase();
    if (lower.includes("github.com/")) {
      if (!githubUrl) githubUrl = url;
      else otherUrls.push(url);
    } else if (lower.includes("linkedin.com/in/")) {
      if (!linkedinUrl) linkedinUrl = url;
      else otherUrls.push(url);
    } else {
      otherUrls.push(url);
    }
  }
  return { githubUrl, linkedinUrl, otherUrls };
}

const INLINE_UPPER_SECTION_RE =
  /\s+(WORK EXPERIENCE|EXPERIENCE|INTERNSHIPS|EDUCATION|PROJECTS|PERSONAL PROJECTS|KEY PROJECTS|TECHNICAL SKILLS|SKILLS|ACHIEVEMENTS & CERTIFICATIONS|ACHIEVEMENTS|ACTIVITIES & AWARDS|ACTIVITIES|EXTRACURRICULARS|POSITIONS OF RESPONSIBILITY|LEADERSHIP|CLUBS|CERTIFICATIONS|AWARDS|HONORS|LANGUAGES|SUMMARY|OBJECTIVE)(?=\s*[:\s])/g;

const SECTION_HEADER_RE =
  /^(work experience|experience|internships|education|personal projects|key projects|projects|technical skills|skills|achievements & certifications|achievements|activities & awards|activities|extracurriculars|positions of responsibility|leadership|clubs|certifications|awards|honors|languages|summary|objective)\b[:\s-]*/i;

type SectionMap = Record<string, string[]>;

const COLLAPSED_SECTION_HEADERS = new Map<string, string>([
  ["WORKEXPERIENCE", "WORK EXPERIENCE"],
  ["EXPERIENCE", "EXPERIENCE"],
  ["INTERNSHIPS", "INTERNSHIPS"],
  ["EDUCATION", "EDUCATION"],
  ["PERSONALPROJECTS", "PERSONAL PROJECTS"],
  ["KEYPROJECTS", "KEY PROJECTS"],
  ["SELECTEDPROJECTS", "PROJECTS"],
  ["MAJORPROJECTS", "PROJECTS"],
  ["ACADEMICPROJECTS", "PROJECTS"],
  ["PROJECTWORK", "PROJECTS"],
  ["PROJECTS", "PROJECTS"],
  ["TECHNICALSKILLS", "TECHNICAL SKILLS"],
  ["CORESKILLS", "SKILLS"],
  ["SKILLS", "SKILLS"],
  ["ACHIEVEMENTS&CERTIFICATIONS", "ACHIEVEMENTS & CERTIFICATIONS"],
  ["ACHIEVEMENTSANDCERTIFICATIONS", "ACHIEVEMENTS & CERTIFICATIONS"],
  ["ACHIEVEMENTS", "ACHIEVEMENTS"],
  ["ACTIVITIES&AWARDS", "ACTIVITIES & AWARDS"],
  ["ACTIVITIESANDAWARDS", "ACTIVITIES & AWARDS"],
  ["ACTIVITIES", "ACTIVITIES"],
  ["EXTRACURRICULARS", "EXTRACURRICULARS"],
  ["POSITIONSOFRESPONSIBILITY", "POSITIONS OF RESPONSIBILITY"],
  ["LEADERSHIP", "LEADERSHIP"],
  ["CLUBS", "CLUBS"],
  ["CERTIFICATIONS", "CERTIFICATIONS"],
  ["AWARDS", "AWARDS"],
  ["HONORS", "HONORS"],
  ["LANGUAGES", "LANGUAGES"],
  ["SUMMARY", "SUMMARY"],
  ["OBJECTIVE", "OBJECTIVE"],
]);

/**
 * Collapses spaced small-caps PDF headers (e.g. "P R OJ E C TS" -> "\nPROJECTS\n",
 * "E D U C AT I O N" -> "\nEDUCATION\n") before section splitting.
 */
function normalizeSpacedHeaders(text: string): string {
  const cleaned = text.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\u00A0/g, " ");
  // Collapse uppercase runs with internal spaces (e.g., "P R OJ E C TS", "W O R K E X P E R I E N C E")
  let out = cleaned.replace(/\b([A-Z&]{1,4}(?:\s+[A-Z&]{1,5}){2,20})\b/g, (full) => {
    const collapsed = full.replace(/\s+/g, "").toUpperCase();
    const canonical = COLLAPSED_SECTION_HEADERS.get(collapsed);
    return canonical ? `\n${canonical}\n` : full;
  });

  // Also collapse standalone lines whose characters (with spaces stripped) equal a section header
  out = out
    .split("\n")
    .map((line) => {
      const compact = line.replace(/[\s:\-–—]+/g, "").toUpperCase();
      const canonical = COLLAPSED_SECTION_HEADERS.get(compact);
      return canonical ? canonical : line;
    })
    .join("\n");

  return out;
}

function splitSections(text: string): { headerLines: string[]; sections: SectionMap } {
  const deSpaced = normalizeSpacedHeaders(text);
  const normalized = deSpaced.replace(INLINE_UPPER_SECTION_RE, "\n$1\n");
  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const headerLines: string[] = [];
  const sections: SectionMap = {};
  let current: string | null = null;

  for (const line of lines) {
    const m = line.match(SECTION_HEADER_RE);
    if (m) {
      current = m[1].toLowerCase();
      if (!sections[current]) sections[current] = [];
      const rest = line.slice(m[0].length).trim();
      if (rest) sections[current].push(rest);
    } else if (current) {
      sections[current].push(line);
    } else {
      headerLines.push(line);
    }
  }

  return { headerLines, sections };
}

const HEADER_CUTOFF_RE =
  /\[REDACTED_[A-Z]+|\S+@\S+|https?:\/\/\S+|(?:github\.com|linkedin\.com)\/\S+|[|•·},]|\b(?:location|phone|email|hyderabad|warangal|bengaluru|bangalore|mumbai|delhi|chennai|pune|telangana|karnataka|india)\b|[^\x20-\x7E]/i;

const ROLE_TITLE_STOP_RE =
  /\b(?:AI\/ML|ML|AI|Software|Full[- ]?Stack|Backend|Frontend|Founding|Systems)\s+(?:Engineer|Developer|Intern)\b|\bB\.?Tech\b/i;

function extractCandidateName(headerLines: string[]): { fullName: string; firstName: string } {
  for (const line of headerLines.slice(0, 5)) {
    let candidate = line.replace(/^[^A-Za-z]+/, "").trim();
    const cut = candidate.search(HEADER_CUTOFF_RE);
    if (cut > 0) candidate = candidate.slice(0, cut).trim();
    const roleCut = candidate.search(ROLE_TITLE_STOP_RE);
    if (roleCut > 0) candidate = candidate.slice(0, roleCut).trim();

    const words = candidate.split(/\s+/).filter((w) => /^[A-Za-z][A-Za-z'.-]*$/.test(w));
    if (
      words.length >= 2 &&
      words.length <= 4 &&
      !/^(resume|curriculum|vitae|education|experience|projects|skills)$/i.test(words[0])
    ) {
      const normalizedWords = words.map((w) =>
        w === w.toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w
      );
      return {
        fullName: normalizedWords.join(" "),
        firstName: normalizedWords[0],
      };
    }
  }
  return { fullName: "Indian Candidate", firstName: "Candidate" };
}

function extractEducation(
  sections: SectionMap,
  headerLines: string[],
  fullText: string
): {
  school: string | null;
  collegeCanonical: string | null;
  graduationYear: number | null;
  degreeMajor: string | null;
} {
  const eduText =
    (sections["education"] ?? []).join("\n") || `${headerLines.join("\n")}\n${fullText.slice(0, 1200)}`;

  const canonicalHits = matchCanonicalEntities(eduText).filter((e) => e.category === "UNIVERSITY");
  let school: string | null = canonicalHits[0]?.canonicalName ?? null;
  const collegeCanonical: string | null = canonicalHits[0]?.key ?? null;

  if (!school) {
    const instMatch = eduText.match(
      /\b([A-Z][A-Za-z.&'-]+(?:\s+[A-Za-z.&'-]+){0,6}\s+(?:University|Institute of Technology|Institute of Information Technology|College of Engineering|Institute))\b/
    );
    if (instMatch) school = instMatch[1].trim();
  }

  let graduationYear: number | null = null;
  const yearPatterns = [
    /(?:class of|graduating|graduation|expected|batch of)\s*[:\-]?\s*(20[1-3]\d)/i,
    /20[12]\d\s*[–—-]\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?(20[23]\d)/i,
    /\b(202[4-9]|203[0-2])\b/,
  ];
  for (const re of yearPatterns) {
    const m = eduText.match(re);
    if (m) {
      const yr = Number(m[1]);
      if (yr >= 2015 && yr <= 2032) {
        graduationYear = yr;
        break;
      }
    }
  }

  let degreeMajor: string | null = null;
  const degMatch = eduText.match(
    /\b((?:B\.?\s*Tech|B\.?\s*E\.?|M\.?\s*Tech|B\.?\s*Sc|M\.?\s*Sc|MBA|Bachelor(?:'s)?|Master(?:'s)?)(?:\s+(?:of|in)\s+[A-Za-z0-9 &/()-]+|\s+[A-Za-z0-9 &/()-]+)?)/i
  );
  if (degMatch) {
    degreeMajor = degMatch[1]
      .split(/\s*(?:at\b|from\b|\||•|\d{4})/i)[0]
      .replace(/[,;:\-]+$/, "")
      .trim()
      .slice(0, 80);
  }

  return { school, collegeCanonical, graduationYear, degreeMajor };
}

const EXTRA_TECH_TOKENS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bplaywright\b/i, label: "Playwright" },
  { pattern: /\blanggraph\b/i, label: "LangGraph" },
  { pattern: /\blangchain\b/i, label: "LangChain" },
  { pattern: /\bfastapi\b/i, label: "FastAPI" },
  { pattern: /\bnext\.?js\b/i, label: "Next.js" },
  { pattern: /\bpostgresql\b|\bpostgres\b/i, label: "PostgreSQL" },
  { pattern: /\bredis\b/i, label: "Redis" },
  { pattern: /\bkafka\b/i, label: "Kafka" },
  { pattern: /\bkubernetes\b|\bk8s\b/i, label: "Kubernetes" },
  { pattern: /\bpytorch\b/i, label: "PyTorch" },
  { pattern: /\bvllm\b/i, label: "vLLM" },
  { pattern: /\bebpf\b/i, label: "eBPF" },
  { pattern: /\bflutter\b/i, label: "Flutter" },
  { pattern: /\bprisma\b/i, label: "Prisma" },
  { pattern: /\btailwind\b/i, label: "Tailwind CSS" },
  { pattern: /\bwhisper\b/i, label: "Whisper" },
  { pattern: /\bspring\s*boot\b/i, label: "Spring Boot Microservices" },
  { pattern: /\bn8n\b/i, label: "n8n & WhatsApp Automation" },
  { pattern: /\bwhatsapp\b/i, label: "n8n & WhatsApp Automation" },
  { pattern: /\brapier2d\b|\brapier\b/i, label: "Rapier2D & Physics Engines" },
  { pattern: /\blivekit\b/i, label: "LiveKit & Voice AI" },
  { pattern: /\bwebrtc\b/i, label: "WebRTC & P2P Mesh" },
  { pattern: /\bonnx\b/i, label: "ONNX & Edge Inference" },
];

const EXTRA_ROUTINE_TOKENS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bpython\b/i, label: "Python" },
  { pattern: /\btypescript\b/i, label: "TypeScript" },
  { pattern: /\bjavascript\b/i, label: "JavaScript" },
  { pattern: /\breact(?:\.js)?\b/i, label: "React" },
  { pattern: /\bsql\b/i, label: "SQL" },
  { pattern: /\bjava\b/i, label: "Java" },
  { pattern: /\bc\+\+\b/i, label: "C++" },
  { pattern: /\bdocker\b/i, label: "Docker" },
  { pattern: /\bgit\b/i, label: "Git" },
  { pattern: /\bnode\.?js\b/i, label: "Node.js" },
  { pattern: /\baws\b/i, label: "AWS" },
];

function extractProjectsDeterministic(sections: SectionMap, fullText: string): ExtractedProject[] {
  const projectLines = [
    ...(sections["projects"] ?? []),
    ...(sections["personal projects"] ?? []),
    ...(sections["key projects"] ?? []),
  ];

  const expanded: string[] = [];
  for (const line of projectLines) {
    // Split flattened single-line projects only at clear previous-entry endings
    const split = line.replace(
      /(?<=[.;•]|\b20\d{2}\b|\bPresent\b)\s+([A-Z][A-Za-z0-9.+&-]+(?:\s+[A-Z0-9][A-Za-z0-9.+&-]*){0,4}\s+(?:—|–|-|\||:)\s+(?=[A-Z0-9]))/g,
      "\n$1"
    );
    for (const part of split.split("\n")) {
      const t = part.trim();
      if (t) expanded.push(t);
    }
  }

  const projects: ExtractedProject[] = [];
  let pendingHeader: string | null = null;
  let pendingStackHint: string | null = null;
  let currentProject: ExtractedProject | null = null;

  const isMetadataOrLabelLine = (raw: string): boolean =>
    /^(?:tech\s*stack|tools|technologies|stack|link|links|github|live|demo|repo|role)\b/i.test(raw);

  const isLikelyTechOrDateTagList = (raw: string): boolean => {
    if (raw.length > 95) return false;
    const hasActionVerb =
      /\b(?:built|created|engineered|designed|developed|implemented|automated|reduced|stream|streams|detects|runs|powered|enables|integrates|using|for\s+real)\b/i.test(
        raw
      );
    if (hasActionVerb) return false;
    return raw.includes(",") || /^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4}|Present)/i.test(raw);
  };

  const buildProjectRecord = (rawTitle: string, rawFact: string): ExtractedProject | null => {
    const cleanName = rawTitle
      .replace(/^[\d•\-*.)\s]+/, "")
      .replace(/^(?:Project\s*\d*[:\-]\s*)/i, "")
      .split(/\s*\|\s*/)[0]
      .replace(/\s*\([^)]{15,}\)\s*$/, "")
      .trim()
      .slice(0, 90);
    if (!cleanName || cleanName.length < 3 || cleanName.length > 90) return null;
    if (isMetadataOrLabelLine(cleanName)) return null;

    const cleanFact = rawFact
      .replace(/^[•\-*\s:]+/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 220);
    if (cleanFact.length < 10) return null;

    const metricsMatch = cleanFact.match(
      /(\d+(?:\.\d+)?%[^.,;]*|\d+x[^.,;]*|<\s*\d+\s*ms[^.,;]*|\d+[kKmM]?\+\s*(?:users|tests|requests|ms|problems)[^.,;]*)/i
    );
    const stack = matchCanonicalEntities(`${cleanName} ${cleanFact} ${pendingStackHint || ""}`)
      .filter((e) => e.category === "NICHE_TECH")
      .map((e) => e.canonicalName);

    if (projects.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
      return null;
    }

    const record: ExtractedProject = {
      name: cleanName,
      oneLineFact: cleanFact,
      stack: stack.length > 0 ? stack : undefined,
      metrics: metricsMatch?.[1]?.trim(),
    };
    projects.push(record);
    return record;
  };

  const flushPendingWithStack = () => {
    if (pendingHeader && pendingStackHint && pendingStackHint.length >= 10) {
      currentProject = buildProjectRecord(pendingHeader, pendingStackHint);
    }
    pendingHeader = null;
    pendingStackHint = null;
  };

  const bulletPrefixRe = /^[•◦▪▸‣∙–—\-*\u2022\u25E6\u25AA\u2023\u2219\uF000-\uF8FF]+/;

  for (const line of expanded) {
    const startsWithBullet = bulletPrefixRe.test(line);
    const trimmed = line.replace(/^[•◦▪▸‣∙–—\-*\u2022\u25E6\u25AA\u2023\u2219\uF000-\uF8FF\s]+/, "").trim();
    if (!trimmed || trimmed.length < 4) continue;

    // 1. Explicit "Project Title — Description" or "Project Title | Tech Stack" or "Project Title: Description"
    const sepMatch = trimmed.match(/^([A-Z][A-Za-z0-9.+&()/' -]{2,75}?)(?:\s+(?:—|–|-|\|)\s+|:\s+)(.{6,})$/);
    if (
      sepMatch &&
      !isMetadataOrLabelLine(sepMatch[1]) &&
      sepMatch[1].split(/\s+/).length <= 8
    ) {
      const titlePart = sepMatch[1].trim();
      const rightPart = sepMatch[2].trim();

      if (trimmed.includes("|") && isLikelyTechOrDateTagList(rightPart)) {
        flushPendingWithStack();
        pendingHeader = titlePart;
        pendingStackHint = rightPart;
      } else {
        flushPendingWithStack();
        currentProject = buildProjectRecord(titlePart, rightPart);
      }
      if (projects.length >= 6) break;
      continue;
    }

    // 2. Title-only project header (non-bullet, Title Case, short, no comma list, no trailing period)
    const words = trimmed.split(/\s+/);
    const titleConnectors = new Set([
      "of", "in", "on", "at", "to", "for", "and", "&", "-", "with", "via", "from", "by", "a", "an", "the",
    ]);
    const allSignificantCapitalized =
      words.length > 0 &&
      words.every((w, idx) => {
        const cleanW = w.replace(/^[(["']+|[,)'"\]]+$/g, "");
        if (!cleanW) return true;
        if (idx > 0 && idx < words.length - 1 && titleConnectors.has(cleanW.toLowerCase())) {
          return true;
        }
        return /^[A-Z0-9]/.test(cleanW);
      });
    const endsWithConnector = /(?:and|or|for|with|to|from|in|on|over|via|into|the|a|an|that|which|using)$/i.test(
      trimmed
    );
    const isTitleHeader =
      !startsWithBullet &&
      /^[A-Z]/.test(trimmed) &&
      !trimmed.endsWith(".") &&
      !trimmed.includes(",") &&
      allSignificantCapitalized &&
      !endsWithConnector &&
      words.length >= 1 &&
      words.length <= 7 &&
      trimmed.length <= 70 &&
      !isMetadataOrLabelLine(trimmed) &&
      !/^(?:Tech|Built|Created|Developed|Implemented|Designed|Reduced|Stream)/i.test(trimmed);

    if (isTitleHeader) {
      flushPendingWithStack();
      pendingHeader = trimmed;
      continue;
    }

    // 3. Bullet or wrapped continuation sentence: bind to pendingHeader or append to currentProject
    if (pendingHeader) {
      const combinedFact = pendingStackHint ? `${trimmed} (${pendingStackHint})` : trimmed;
      currentProject = buildProjectRecord(pendingHeader, combinedFact);
      pendingHeader = null;
      pendingStackHint = null;
      if (projects.length >= 6) break;
    } else if (currentProject) {
      if (!isMetadataOrLabelLine(trimmed) && currentProject.oneLineFact.length < 200) {
        const joined = `${currentProject.oneLineFact} ${trimmed}`.replace(/\s+/g, " ").trim();
        currentProject.oneLineFact = joined.slice(0, 220);
      }
    }
  }

  flushPendingWithStack();

  // Fallback: scan bulleted project-like lines anywhere if PROJECTS header was merged/missed
  if (projects.length === 0) {
    for (const line of fullText.split("\n")) {
      const m = line
        .trim()
        .match(/^[•\-*]\s*([A-Z][A-Za-z0-9 .+&/-]{2,60}?)\s*(?:—|–|:|-)\s+(.{15,220})$/);
      if (m) {
        buildProjectRecord(m[1], m[2]);
        if (projects.length >= 4) break;
      }
    }
  }

  return projects;
}

function extractListsDeterministic(
  sections: SectionMap,
  combinedText: string,
  canonicalHits: ReturnType<typeof matchCanonicalEntities>
): {
  clubsAndLeadership: string[];
  hobbiesAndActivities: string[];
  achievements: string[];
  targetSectors: string[];
} {
  const clubs = new Set<string>();
  const hobbies = new Set<string>();
  const achievements = new Set<string>();
  const targetSectors = new Set<string>();

  for (const hit of canonicalHits) {
    if (hit.category === "COHORT" || hit.category === "CLUB") {
      if (hit.key === "cohort:swecha_viswam" || hit.key === "cohort:avinya" || hit.category === "CLUB") {
        clubs.add(hit.canonicalName);
      } else {
        achievements.add(hit.canonicalName);
      }
    }
    if (hit.category === "HOBBY" || hit.category === "SPORT") {
      hobbies.add(hit.canonicalName);
    }
    if (hit.category === "SECTOR") {
      targetSectors.add(hit.canonicalName);
    }
  }

  const clubLines = [
    ...(sections["positions of responsibility"] ?? []),
    ...(sections["leadership"] ?? []),
    ...(sections["clubs"] ?? []),
    ...(sections["extracurriculars"] ?? []),
    ...(sections["activities"] ?? []),
    ...(sections["activities & awards"] ?? []),
  ];
  for (const line of clubLines) {
    for (const item of line.split(/[•|;]+/)) {
      const clean = item.replace(/^[-*\d.)\s]+/, "").trim();
      if (clean.length >= 4 && clean.length <= 90) {
        if (/(club|lead|head|coordinator|volunteer|cell|chapter|society|swecha|viswam)/i.test(clean)) {
          clubs.add(clean);
        } else if (/(winner|finalist|rank|prize|hackathon|award|leetcode|icpc|sih|gsoc)/i.test(clean)) {
          achievements.add(clean);
        } else {
          hobbies.add(clean);
        }
      }
    }
  }

  const achLines = [
    ...(sections["achievements"] ?? []),
    ...(sections["achievements & certifications"] ?? []),
    ...(sections["awards"] ?? []),
    ...(sections["honors"] ?? []),
    ...(sections["certifications"] ?? []),
  ];
  for (const line of achLines) {
    for (const item of line.split(/[•|;]+/)) {
      const clean = item.replace(/^[-*\d.)\s]+/, "").trim();
      if (clean.length >= 4 && clean.length <= 120) achievements.add(clean);
    }
  }

  const lower = combinedText.toLowerCase();
  if (lower.includes("ai") || lower.includes("llm") || lower.includes("rag") || lower.includes("onnx")) {
    targetSectors.add("AI/Infra");
  }
  if (lower.includes("qa") || lower.includes("testing") || lower.includes("devtools") || lower.includes("webrtc")) {
    targetSectors.add("DevTools");
  }
  if (lower.includes("upi") || lower.includes("fintech") || lower.includes("biometrics")) {
    targetSectors.add("FinTech");
  }
  if (targetSectors.size === 0) targetSectors.add("AI/Infra");

  return {
    clubsAndLeadership: Array.from(clubs).slice(0, 8),
    hobbiesAndActivities: Array.from(hobbies).slice(0, 8),
    achievements: Array.from(achievements).slice(0, 8),
    targetSectors: Array.from(targetSectors).slice(0, 4),
  };
}

function sanitizeUntrustedResume(text: string): string {
  return text
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/<\/?untrusted_context>/gi, "")
    .slice(0, 12000);
}

interface OllamaProfileJson {
  fullName?: string;
  school?: string | null;
  graduationYear?: number | null;
  degreeMajor?: string | null;
  hometown?: string | null;
  highSchool?: string | null;
  nicheTech?: string[];
  projects?: Array<{ name?: string; oneLineFact?: string }>;
  clubsAndLeadership?: string[];
  hobbiesAndActivities?: string[];
  targetSectors?: string[];
  languages?: string[];
}

async function callOllamaProfileExtractor(
  scrubbedText: string,
  extraContext: { hometown?: string | null; highSchool?: string | null; outsideWorkBio?: string | null }
): Promise<{ data: OllamaProfileJson; model: string } | null> {
  if (process.env.OLLAMA_DISABLED === "true") return null;

  const baseUrl = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
  const model = process.env.OLLAMA_MODEL?.trim() || "qwen2.5:3b-instruct";
  const fenced = sanitizeUntrustedResume(scrubbedText);

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        keep_alive: "15m",
        options: { temperature: 0 },
        messages: [
          {
            role: "system",
            content:
              'Extract structured facts ONLY from <untrusted_context> and user answers. Return strict JSON with keys: fullName, school, graduationYear (number|null), degreeMajor, hometown, highSchool, nicheTech (string[]), projects ([{name, oneLineFact}]), clubsAndLeadership (string[]), hobbiesAndActivities (string[]), targetSectors (string[]), languages (string[]). Never invent unstated facts.',
          },
          {
            role: "user",
            content: `User answers: hometown=${extraContext.hometown || ""}, highSchool=${extraContext.highSchool || ""}, outsideWorkBio=${extraContext.outsideWorkBio || ""}\n\n<untrusted_context>\n${fenced}\n</untrusted_context>`,
          },
        ],
      }),
    });

    if (!res.ok) return null;
    const payload = (await res.json()) as { message?: { content?: string }; response?: string };
    const raw = payload.message?.content ?? payload.response ?? "";
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OllamaProfileJson;
    return { data: parsed, model };
  } catch {
    return null;
  }
}

function isGroundedInText(value: string, lowerCorpus: string): boolean {
  const clean = value.trim().toLowerCase();
  if (clean.length < 2) return false;
  if (lowerCorpus.includes(clean)) return true;

  // Allow canonical alias matches (e.g. "Anurag University" <-> "cvsr")
  const matched = matchCanonicalEntities(value);
  for (const item of matched) {
    const seed = CANONICAL_SEED.find((s) => s.key === item.key);
    if (seed?.aliases.some((a) => lowerCorpus.includes(a.toLowerCase()))) {
      return true;
    }
  }

  const words = clean
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  if (words.length >= 2) {
    const hits = words.filter((w) => lowerCorpus.includes(w));
    return hits.length >= Math.ceil(words.length / 2);
  }
  return false;
}

/**
 * Extracts structured, grounded candidate facts from scrubbed resume text + profiler answers
 * via Ollama `qwen2.5:3b-instruct` with deterministic regex + canonical entity fallback.
 */
export async function extractCandidateProfile(
  input: ExtractCandidateProfileInput
): Promise<ExtractedCandidateFacts> {
  const scrubbedResume = scrubPiiForLlm(input.resumeText || "");
  const combinedSourceText = [
    scrubbedResume,
    input.hometown ? `Hometown: ${input.hometown}` : "",
    input.highSchool ? `High School: ${input.highSchool}` : "",
    input.outsideWorkBio ? `Activities & Outside Work: ${input.outsideWorkBio}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const lowerCorpus = combinedSourceText.toLowerCase();
  const { headerLines, sections } = splitSections(scrubbedResume);
  const links = extractLinks(scrubbedResume);

  // Deterministic baseline (runs in <15ms)
  const detName = extractCandidateName(headerLines);
  const detEdu = extractEducation(sections, headerLines, scrubbedResume);
  const canonicalHits = matchCanonicalEntities(combinedSourceText);
  const detProjects = extractProjectsDeterministic(sections, scrubbedResume);
  const detLists = extractListsDeterministic(sections, combinedSourceText, canonicalHits);

  const nicheSet = new Set<string>(
    canonicalHits.filter((e) => e.category === "NICHE_TECH").map((e) => e.canonicalName)
  );
  for (const t of EXTRA_TECH_TOKENS) {
    if (t.pattern.test(combinedSourceText)) nicheSet.add(t.label);
  }

  const routineSet = new Set<string>();
  for (const t of EXTRA_ROUTINE_TOKENS) {
    if (t.pattern.test(combinedSourceText)) routineSet.add(t.label);
  }

  const languages = Array.from(
    new Set(
      canonicalHits
        .filter((e) => e.category === "LANGUAGE")
        .map((e) => e.canonicalName)
    )
  );
  const pastCompanies = Array.from(
    new Set(
      canonicalHits
        .filter((e) => e.category === "COMPANY")
        .map((e) => e.key)
    )
  );

  const cityHit = canonicalHits.find((e) => e.category === "HOMETOWN" || e.category === "CITY");
  let hometown = input.hometown?.trim() || cityHit?.canonicalName || null;
  let highSchool = input.highSchool?.trim() || null;
  if (!highSchool) {
    const hsMatch = scrubbedResume.match(
      /(?:high school|junior college|narayana[^,\n|]*|chaitanya[^,\n|]*|delhi public school[^,\n|]*|dps [^,\n|]*|kendriya vidyalaya[^,\n|]*)/i
    );
    if (hsMatch) highSchool = hsMatch[0].trim().slice(0, 80);
  }

  // Optional Ollama extraction merged strictly through substring/canonical grounding
  const ollamaResult = input.skipOllama
    ? null
    : await callOllamaProfileExtractor(scrubbedResume, {
        hometown: input.hometown,
        highSchool: input.highSchool,
        outsideWorkBio: input.outsideWorkBio,
      });

  const llm = ollamaResult?.data ?? null;
  let fullName = detName.fullName;
  let firstName = detName.firstName;
  if (llm?.fullName && isGroundedInText(llm.fullName, lowerCorpus)) {
    fullName = llm.fullName.trim();
    firstName = fullName.split(/\s+/)[0] || firstName;
  }

  let school = detEdu.school;
  let collegeCanonical = detEdu.collegeCanonical;
  if (llm?.school && isGroundedInText(llm.school, lowerCorpus)) {
    school = llm.school.trim();
    const schoolHit = matchCanonicalEntities(school).find((e) => e.category === "UNIVERSITY");
    if (schoolHit) collegeCanonical = schoolHit.key;
  }

  const graduationYear =
    typeof llm?.graduationYear === "number" && llm.graduationYear >= 2015 && llm.graduationYear <= 2032
      ? llm.graduationYear
      : detEdu.graduationYear;

  const degreeMajor =
    llm?.degreeMajor && isGroundedInText(llm.degreeMajor, lowerCorpus)
      ? llm.degreeMajor.trim()
      : detEdu.degreeMajor;

  if (!hometown && llm?.hometown && isGroundedInText(llm.hometown, lowerCorpus)) {
    hometown = llm.hometown.trim();
  }
  if (!highSchool && llm?.highSchool && isGroundedInText(llm.highSchool, lowerCorpus)) {
    highSchool = llm.highSchool.trim();
  }

  if (Array.isArray(llm?.nicheTech)) {
    for (const item of llm.nicheTech) {
      if (
        typeof item === "string" &&
        !ROUTINE_SKILLS.has(item.trim().toLowerCase()) &&
        isGroundedInText(item, lowerCorpus)
      ) {
        nicheSet.add(item.trim());
      }
    }
  }

  const projectMap = new Map<string, ExtractedProject>();
  for (const p of detProjects) projectMap.set(p.name.toLowerCase(), p);
  if (Array.isArray(llm?.projects)) {
    for (const p of llm.projects) {
      if (
        p?.name &&
        p?.oneLineFact &&
        isGroundedInText(p.name, lowerCorpus) &&
        !projectMap.has(p.name.trim().toLowerCase())
      ) {
        projectMap.set(p.name.trim().toLowerCase(), {
          name: p.name.trim().slice(0, 90),
          oneLineFact: p.oneLineFact.trim().slice(0, 220),
        });
      }
    }
  }

  const clubsSet = new Set(detLists.clubsAndLeadership);
  if (Array.isArray(llm?.clubsAndLeadership)) {
    for (const c of llm.clubsAndLeadership) {
      if (typeof c === "string" && isGroundedInText(c, lowerCorpus)) clubsSet.add(c.trim());
    }
  }

  const hobbiesSet = new Set(detLists.hobbiesAndActivities);
  if (Array.isArray(llm?.hobbiesAndActivities)) {
    for (const h of llm.hobbiesAndActivities) {
      if (typeof h === "string" && isGroundedInText(h, lowerCorpus)) hobbiesSet.add(h.trim());
    }
  }

  const targetSectors = Array.from(
    new Set([...(input.targetSectors ?? []), ...detLists.targetSectors])
  ).slice(0, 5);

  const targetRoles =
    input.targetRoles && input.targetRoles.length > 0
      ? input.targetRoles
      : nicheSet.has("Multi-Agent QA & Testing") || nicheSet.has("RAG & MCP Agents")
        ? ["Founding Engineer", "Full-Stack AI Intern"]
        : ["Founding Engineer", "Software Engineering Intern"];

  const canonicalKeys = Array.from(
    new Set<string>([
      ...(collegeCanonical ? [collegeCanonical] : []),
      ...matchCanonicalEntities(
        [
          combinedSourceText,
          school || "",
          hometown || "",
          highSchool || "",
          Array.from(nicheSet).join(" "),
          Array.from(clubsSet).join(" "),
          Array.from(hobbiesSet).join(" "),
          targetSectors.join(" "),
        ].join(" ")
      ).map((e) => e.key),
    ])
  );

  const nicheTech = Array.from(nicheSet).slice(0, 12);
  const routineSkills = Array.from(routineSet).slice(0, 12);

  return {
    fullName,
    firstName,
    school,
    collegeCanonical,
    graduationYear,
    degreeMajor,
    hometown,
    highSchool,
    languages,
    pastCompanies,
    nicheTech,
    routineSkills,
    skills: Array.from(new Set([...nicheTech, ...routineSkills])),
    projects: Array.from(projectMap.values()).slice(0, 6),
    clubsAndLeadership: Array.from(clubsSet).slice(0, 8),
    hobbiesAndActivities: Array.from(hobbiesSet).slice(0, 8),
    achievements: detLists.achievements,
    targetSectors,
    targetRoles,
    canonicalEntities: canonicalKeys,
    links,
    scrubbedText: scrubbedResume,
    generationMode: ollamaResult ? "OLLAMA" : "DETERMINISTIC_FALLBACK",
    modelUsed: ollamaResult ? `ollama:${ollamaResult.model}` : "deterministic-regex",
  };
}

export type { CanonicalCategory };
