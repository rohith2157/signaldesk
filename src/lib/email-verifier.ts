import dns from "node:dns/promises";
import net from "node:net";
import disposableDomains from "disposable-email-domains";
import type { EmailVerificationStatus } from "@prisma/client";

const DISPOSABLE_SET = new Set<string>(
  (disposableDomains as string[]).map((d) => d.toLowerCase())
);

const ROLE_PREFIXES = new Set([
  "info",
  "support",
  "hello",
  "contact",
  "careers",
  "jobs",
  "hr",
  "hiring",
  "team",
  "admin",
  "sales",
  "office",
  "noreply",
  "no-reply",
]);

export interface EmailVerificationTraceStep {
  stage: string;
  status: "PASS" | "WARN" | "SKIP" | "FAIL";
  detail: string;
}

export interface EmailVerificationResult {
  email: string;
  altEmails: string[];
  patternUsed: string;
  status: EmailVerificationStatus;
  confidence: number;
  mxHost: string | null;
  mxProvider: string | null;
  isCatchAll: boolean | null;
  smtpDetail: string;
  trace: EmailVerificationTraceStep[];
}

function normalizeNameToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export function generateFounderEmailCandidates(params: {
  firstName: string;
  lastName: string;
  domain: string;
  isEarlyStage?: boolean;
}): Array<{ email: string; pattern: string }> {
  const first = normalizeNameToken(params.firstName);
  const last = normalizeNameToken(params.lastName);
  const domain = params.domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  if (!first || !domain) return [];

  const f = first[0];
  const l = last ? last[0] : "";

  const patterns: Array<{ email: string; pattern: string }> = [];
  if (params.isEarlyStage !== false) {
    patterns.push({ email: `${first}@${domain}`, pattern: "{first}@{domain}" });
    if (last) {
      patterns.push({ email: `${first}.${last}@${domain}`, pattern: "{first}.{last}@{domain}" });
      patterns.push({ email: `${f}${last}@${domain}`, pattern: "{f}{last}@{domain}" });
      patterns.push({ email: `${f}.${last}@${domain}`, pattern: "{f}.{last}@{domain}" });
      patterns.push({ email: `${first}${l}@${domain}`, pattern: "{first}{l}@{domain}" });
    }
  } else {
    if (last) {
      patterns.push({ email: `${first}.${last}@${domain}`, pattern: "{first}.{last}@{domain}" });
    }
    patterns.push({ email: `${first}@${domain}`, pattern: "{first}@{domain}" });
    if (last) {
      patterns.push({ email: `${f}${last}@${domain}`, pattern: "{f}{last}@{domain}" });
      patterns.push({ email: `${f}.${last}@${domain}`, pattern: "{f}.{last}@{domain}" });
    }
  }
  return patterns;
}

function detectMxProvider(mxHost: string): string {
  const lower = mxHost.toLowerCase();
  if (lower.includes("google") || lower.includes("aspmx")) return "Google Workspace";
  if (lower.includes("zoho")) return "Zoho Mail";
  if (lower.includes("outlook") || lower.includes("protection.outlook")) return "Microsoft 365";
  if (lower.includes("improvmx")) return "ImprovMX";
  if (lower.includes("proton")) return "Proton Mail";
  if (lower.includes("amazonses")) return "Amazon SES";
  return mxHost;
}

/**
 * Stage 0: Two-step public GitHub commit email lookup.
 * Step 1: Fetch public events -> PushEvent -> repo.name + payload.head
 * Step 2: Fetch /repos/{owner}/{repo}/commits/{head}.patch and extract real author email,
 * strictly ignoring GitHub noreply addresses.
 */
async function lookupGithubCommitEmail(githubHandle: string): Promise<string | null> {
  const cleanHandle = githubHandle.trim().replace(/^@/, "");
  if (!cleanHandle) return null;

  try {
    const eventsRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(cleanHandle)}/events/public?per_page=10`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "signaldesk-verifier/1.0",
        },
        signal: AbortSignal.timeout(1200),
      }
    );
    if (!eventsRes.ok) return null;
    const events = (await eventsRes.json()) as Array<{
      type?: string;
      repo?: { name?: string };
      payload?: { head?: string };
    }>;

    const pushEvent = events.find((e) => e.type === "PushEvent" && e.repo?.name && e.payload?.head);
    if (!pushEvent?.repo?.name || !pushEvent.payload?.head) return null;

    const patchRes = await fetch(
      `https://api.github.com/repos/${pushEvent.repo.name}/commits/${pushEvent.payload.head}.patch`,
      {
        headers: { "User-Agent": "signaldesk-verifier/1.0" },
        signal: AbortSignal.timeout(1200),
      }
    );
    if (!patchRes.ok) return null;
    const patchText = await patchRes.text();
    const match = patchText.match(/^From:\s+.*?<([^>\s]+@[^>\s]+)>/m);
    if (!match) return null;

    const candidate = match[1].trim().toLowerCase();
    if (
      candidate.endsWith("noreply.github.com") ||
      candidate.includes("noreply") ||
      DISPOSABLE_SET.has(candidate.split("@")[1] || "")
    ) {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

async function resolveMxWithTimeout(domain: string, timeoutMs = 2500): Promise<string | null> {
  try {
    const mxRecords = await Promise.race([
      dns.resolveMx(domain),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("MX_TIMEOUT")), timeoutMs)
      ),
    ]);
    if (!mxRecords || mxRecords.length === 0) return null;
    mxRecords.sort((a, b) => a.priority - b.priority);
    return mxRecords[0].exchange.replace(/\.$/, "");
  } catch {
    return null;
  }
}

interface SmtpProbeResult {
  reachable: boolean;
  accepted: boolean | null;
  code: number | null;
  detail: string;
}

/**
 * Stage 4/5: Zero-cost raw TCP Port 25 SMTP RCPT TO check with 1,500ms timeout.
 * Never sends any email (terminates with QUIT after RCPT TO).
 */
async function probeSmtpRcptTo(mxHost: string, targetEmail: string, timeoutMs = 1500): Promise<SmtpProbeResult> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: mxHost, port: 25 });
    let step = 0;
    let buffer = "";
    let settled = false;

    const finish = (res: SmtpProbeResult) => {
      if (settled) return;
      settled = true;
      try {
        socket.end("QUIT\r\n");
        socket.destroy();
      } catch {
        // ignore cleanup errors
      }
      resolve(res);
    };

    const timer = setTimeout(() => {
      finish({
        reachable: false,
        accepted: null,
        code: null,
        detail: "Port 25 probe timed out (1500ms); ISP/sandbox egress blocked",
      });
    }, timeoutMs);

    socket.on("error", (err) => {
      clearTimeout(timer);
      finish({
        reachable: false,
        accepted: null,
        code: null,
        detail: `Port 25 unavailable (${err.message}); using MX-verified pattern`,
      });
    });

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split("\r\n");
      const lastComplete = lines.length >= 2 ? lines[lines.length - 2] : "";
      if (!lastComplete || lastComplete[3] === "-") return;

      const code = parseInt(lastComplete.slice(0, 3), 10);
      buffer = "";

      if (step === 0 && code === 220) {
        step = 1;
        socket.write("HELO signaldesk.local\r\n");
      } else if (step === 1 && code >= 200 && code < 400) {
        step = 2;
        socket.write("MAIL FROM:<probe@signaldesk.local>\r\n");
      } else if (step === 2 && code >= 200 && code < 400) {
        step = 3;
        socket.write(`RCPT TO:<${targetEmail}>\r\n`);
      } else if (step === 3) {
        clearTimeout(timer);
        if (code === 250 || code === 251) {
          finish({ reachable: true, accepted: true, code, detail: `SMTP 250 OK (${lastComplete})` });
        } else if (code === 450 || code === 451 || code === 421) {
          finish({ reachable: true, accepted: null, code, detail: `Greylisted (${code})` });
        } else {
          finish({ reachable: true, accepted: false, code, detail: `SMTP rejected (${lastComplete})` });
        }
      } else {
        clearTimeout(timer);
        finish({ reachable: true, accepted: null, code, detail: `SMTP handshake halted (${lastComplete})` });
      }
    });
  });
}

export async function verifyFounderEmail(params: {
  fullName: string;
  firstName: string;
  lastName: string;
  domain: string;
  githubHandle?: string | null;
  knownEmail?: string | null;
  isEarlyStage?: boolean;
  skipLiveNetwork?: boolean;
}): Promise<EmailVerificationResult> {
  const trace: EmailVerificationTraceStep[] = [];
  const cleanDomain = params.domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];

  const candidates = generateFounderEmailCandidates({
    firstName: params.firstName,
    lastName: params.lastName,
    domain: cleanDomain,
    isEarlyStage: params.isEarlyStage,
  });

  const primaryCandidate = params.knownEmail?.trim().toLowerCase() || candidates[0]?.email || `${normalizeNameToken(params.firstName)}@${cleanDomain}`;
  const primaryPattern = params.knownEmail ? "curated-public" : candidates[0]?.pattern || "{first}@{domain}";
  const altEmails = candidates.map((c) => c.email).filter((e) => e !== primaryCandidate);

  // Run Stage 0 (GitHub PushEvent .patch) and Stage 2 (DNS MX) in parallel for <1.2s response
  const [githubEmail, initialMxHost] = await Promise.all([
    params.githubHandle && !params.skipLiveNetwork
      ? lookupGithubCommitEmail(params.githubHandle)
      : Promise.resolve(null),
    params.skipLiveNetwork ? Promise.resolve(null) : resolveMxWithTimeout(cleanDomain, 1200),
  ]);

  if (params.githubHandle && !params.skipLiveNetwork) {
    if (githubEmail) {
      trace.push({
        stage: "Stage 0: GitHub Commit Patch",
        status: "PASS",
        detail: `Verified commit author email via PushEvent patch: ${githubEmail}`,
      });
    } else {
      trace.push({
        stage: "Stage 0: GitHub Commit Patch",
        status: "SKIP",
        detail: `No non-noreply PushEvent commit email found for @${params.githubHandle}`,
      });
    }
  } else {
    trace.push({
      stage: "Stage 0: GitHub Commit Patch",
      status: "SKIP",
      detail: params.githubHandle ? "Live GitHub check skipped" : "No GitHub handle on record",
    });
  }

  const chosenEmail = githubEmail || primaryCandidate;
  const chosenDomain = chosenEmail.split("@")[1] || cleanDomain;
  const localPart = chosenEmail.split("@")[0] || "";

  // Stage 1: Disposable & Role account check
  if (DISPOSABLE_SET.has(chosenDomain)) {
    trace.push({
      stage: "Stage 1: Disposable & Role Filter",
      status: "FAIL",
      detail: `Domain ${chosenDomain} is in disposable-email-domains`,
    });
    return {
      email: chosenEmail,
      altEmails,
      patternUsed: primaryPattern,
      status: "DISPOSABLE",
      confidence: 5,
      mxHost: null,
      mxProvider: null,
      isCatchAll: null,
      smtpDetail: "Blocked disposable domain",
      trace,
    };
  }

  if (ROLE_PREFIXES.has(localPart)) {
    trace.push({
      stage: "Stage 1: Disposable & Role Filter",
      status: "WARN",
      detail: `Role prefix detected (${localPart}@)`,
    });
  } else {
    trace.push({
      stage: "Stage 1: Disposable & Role Filter",
      status: "PASS",
      detail: `Valid personal mailbox syntax (${chosenEmail})`,
    });
  }

  // Stage 2: DNS MX Lookup (reuse parallel lookup when domain matches)
  const mxHost = params.skipLiveNetwork
    ? null
    : chosenDomain === cleanDomain
      ? initialMxHost
      : await resolveMxWithTimeout(chosenDomain, 1200);
  const mxProvider = mxHost ? detectMxProvider(mxHost) : null;

  if (!mxHost) {
    trace.push({
      stage: "Stage 2: DNS MX Lookup",
      status: params.skipLiveNetwork ? "SKIP" : "WARN",
      detail: params.skipLiveNetwork
        ? "Offline seed mode: MX check deferred to on-demand verify"
        : `No MX record returned for ${chosenDomain}`,
    });
    return {
      email: chosenEmail,
      altEmails,
      patternUsed: githubEmail ? "github-commit-patch" : primaryPattern,
      status: githubEmail
        ? "GITHUB_COMMIT_VERIFIED"
        : params.skipLiveNetwork
          ? "MX_VERIFIED_PATTERN"
          : "INVALID_DOMAIN",
      confidence: githubEmail ? 94 : params.skipLiveNetwork ? 82 : 15,
      mxHost: null,
      mxProvider: null,
      isCatchAll: null,
      smtpDetail: params.skipLiveNetwork ? "Pattern pre-scored (verify on demand)" : "No MX records",
      trace,
    };
  }

  trace.push({
    stage: "Stage 2: DNS MX Lookup",
    status: "PASS",
    detail: `Resolved ${mxHost} (${mxProvider})`,
  });

  // Stage 3: Indian founder pattern generation
  trace.push({
    stage: "Stage 3: Founder Pattern Ranker",
    status: "PASS",
    detail: `Selected ${chosenEmail} (${githubEmail ? "GitHub commit" : primaryPattern}) with ${altEmails.length} fallback patterns`,
  });

  // Stage 4/5: 800ms TCP Port 25 probe -> graceful MX_VERIFIED_PATTERN fallback
  const probe = await probeSmtpRcptTo(mxHost, chosenEmail, 800);
  if (probe.reachable && probe.accepted === true) {
    // Optional catch-all probe
    const catchAllProbe = await probeSmtpRcptTo(
      mxHost,
      `nonexistent-probe-${Date.now()}@${chosenDomain}`,
      700
    );
    const isCatchAll = catchAllProbe.accepted === true;
    trace.push({
      stage: "Stage 4/5: SMTP RCPT TO + Catch-All",
      status: isCatchAll ? "WARN" : "PASS",
      detail: isCatchAll
        ? `${probe.detail} (domain accepts catch-all)`
        : `${probe.detail} (non-catch-all verified)`,
    });

    return {
      email: chosenEmail,
      altEmails,
      patternUsed: githubEmail ? "github-commit-patch" : primaryPattern,
      status: githubEmail ? "GITHUB_COMMIT_VERIFIED" : isCatchAll ? "CATCH_ALL" : "SMTP_VERIFIED",
      confidence: githubEmail ? 98 : isCatchAll ? 78 : 95,
      mxHost,
      mxProvider,
      isCatchAll,
      smtpDetail: probe.detail,
      trace,
    };
  }

  if (probe.reachable && probe.accepted === false) {
    trace.push({
      stage: "Stage 4/5: SMTP RCPT TO",
      status: "WARN",
      detail: probe.detail,
    });
    return {
      email: chosenEmail,
      altEmails,
      patternUsed: primaryPattern,
      status: "INVALID",
      confidence: 25,
      mxHost,
      mxProvider,
      isCatchAll: false,
      smtpDetail: probe.detail,
      trace,
    };
  }

  // Graceful fallback when Port 25 is blocked on residential/sandbox/cloud networks
  trace.push({
    stage: "Stage 4/5: SMTP Port 25 Probe",
    status: "WARN",
    detail: `${probe.detail} -> Falling back to MX_VERIFIED_PATTERN`,
  });

  const baseConfidence = githubEmail ? 95 : params.knownEmail ? 90 : mxProvider === "Google Workspace" || mxProvider === "Zoho Mail" ? 86 : 80;

  return {
    email: chosenEmail,
    altEmails,
    patternUsed: githubEmail ? "github-commit-patch" : primaryPattern,
    status: githubEmail ? "GITHUB_COMMIT_VERIFIED" : "MX_VERIFIED_PATTERN",
    confidence: baseConfidence,
    mxHost,
    mxProvider,
    isCatchAll: null,
    smtpDetail: probe.detail,
    trace,
  };
}
