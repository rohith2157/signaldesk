"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { MatchedSignalDisplay } from "./ScoreBreakdownPopover";

export interface PeopleMatchRow {
  id: string;
  rank: number;
  totalScore: number;
  rrfScore: number;
  semanticScore: number;
  bm25Score: number;
  rarityOverlapScore: number;
  hiringIntentScore: number;
  stagePropensityScore: number;
  primaryTie: string | null;
  tieCount: number;
  matchedSignals: MatchedSignalDisplay[];
  explanationSummary: string;
  pipelineStage: string;
  lastContactedAt: string | null;
  founder: {
    id: string;
    fullName: string;
    firstName: string;
    lastName: string;
    roleTitle: string;
    seniorityTier: number;
    archetype: string | null;
    isExecutiveHidden: boolean;
    city: string | null;
    homeCity: string | null;
    highSchool: string | null;
    languages: string[];
    bioSummary: string;
    experienceJson: Array<{ company: string; role: string; period: string }>;
    educationJson: Array<{ school: string; degree: string; year: string }>;
    publicHookFacts: Array<{ factId: string; claim: string; sourceUrl: string }>;
    linkedinUrl: string | null;
    githubHandle: string | null;
    xHandle: string | null;
    email: string | null;
    altEmails: string[];
    emailPatternUsed: string | null;
    emailStatus: string;
    emailConfidence: number;
    mxHost: string | null;
    isCatchAll: boolean | null;
    smtpCheckDetail: string | null;
  };
  startup: {
    id: string;
    name: string;
    slug: string;
    domain: string;
    websiteUrl: string;
    tagline: string;
    description: string;
    sector: string;
    subSector: string | null;
    stage: string;
    city: string;
    headcountRange: string | null;
    acceleratorBatch: string | null;
    fundingSummary: string | null;
    isHiringSignal: boolean;
    hiringSignals: string[];
    techStack: string[];
    sourceBadges: string[];
    sourceUrl: string;
  };
}

interface TraceStep {
  stage: string;
  status: "PASS" | "WARN" | "SKIP" | "FAIL";
  detail: string;
}

export function FounderProfileDrawer({
  row,
  onClose,
  onVerified,
  onQueueDraft,
}: {
  row: PeopleMatchRow | null;
  onClose: () => void;
  onVerified: (founderId: string, updated: { email: string; emailStatus: string; emailConfidence: number; mxHost: string | null }) => void;
  onQueueDraft: (matchId: string) => void;
}) {
  const [verifying, setVerifying] = useState(false);
  const [trace, setTrace] = useState<TraceStep[] | null>(null);

  useEffect(() => {
    setTrace(null);
    setVerifying(false);
  }, [row?.founder.id]);

  useEffect(() => {
    if (!row) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [row, onClose]);

  if (!row) return null;

  const { founder, startup } = row;
  const experience = Array.isArray(founder.experienceJson) ? founder.experienceJson : [];
  const education = Array.isArray(founder.educationJson) ? founder.educationJson : [];
  const hooks = Array.isArray(founder.publicHookFacts) ? founder.publicHookFacts : [];
  const signals = Array.isArray(row.matchedSignals) ? row.matchedSignals : [];

  const handleRunVerify = async () => {
    setVerifying(true);
    try {
      const res = await fetch("/api/email-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founderId: founder.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        result?: {
          email: string;
          status: string;
          confidence: number;
          mxHost: string | null;
          trace: TraceStep[];
        };
      };
      if (data.ok && data.result) {
        setTrace(data.result.trace);
        onVerified(founder.id, {
          email: data.result.email,
          emailStatus: data.result.status,
          emailConfidence: data.result.confidence,
          mxHost: data.result.mxHost,
        });
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#14171c]/35 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="h-full w-full max-w-lg overflow-y-auto border-l border-[#e6e9ee] bg-white p-6 shadow-2xl dark:border-[#2a2a2a] dark:bg-[#111111]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#e6e9ee] pb-4 dark:border-[#2a2a2a]">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                Rank #{row.rank} · {(row.totalScore * 100).toFixed(0)}% Fit
              </span>
              {founder.archetype && (
                <span className="rounded-full border border-[#e6e9ee] px-2 py-0.5 text-[11px] font-medium text-[#5f6672] dark:border-[#2a2a2a] dark:text-[#a8a8a8]">
                  {founder.archetype}
                </span>
              )}
            </div>
            <h2 className="mt-2 font-serif text-[26px] font-semibold text-[#14171c] dark:text-white">
              {founder.fullName}
            </h2>
            <p className="text-[13.5px] font-medium text-[#5f6672] dark:text-[#a8a8a8]">
              {founder.roleTitle} at{" "}
              <a
                href={startup.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#0032ff] hover:underline dark:text-[#9db1ff]"
              >
                {startup.name}
              </a>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {founder.city || startup.city}
              </span>
              <span>·</span>
              <span>{startup.stage}</span>
              <span>·</span>
              <span>{startup.sector}</span>
              {startup.acceleratorBatch && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-[#14171c] dark:text-white">{startup.acceleratorBatch}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] border border-[#e6e9ee] p-1.5 text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Highlighted Shared Ties */}
        <div className="mt-5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#0032ff] dark:text-[#9db1ff]">
            <Sparkles className="h-3.5 w-3.5" />
            Exact Highlighted Shared Ties ({signals.length})
          </div>
          {signals.length === 0 ? (
            <p className="mt-2 text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
              Matched via 3-facet BGE-small semantic similarity &amp; {startup.sector} domain alignment.
            </p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {signals.map((sig) => (
                <div
                  key={sig.key}
                  className="rounded-[10px] border border-[#0032ff]/25 bg-[#e9edff]/55 p-3 text-[12.5px] dark:border-[#9db1ff]/25 dark:bg-[#172452]/55"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0032ff] dark:text-[#9db1ff]">
                      • {sig.token}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                      {sig.category} · IDF {sig.idf.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] text-[#14171c] dark:text-[#e2e8f0]">
                    <span className="text-[#5f6672] dark:text-[#a8a8a8]">You:</span> {sig.userEvidence} ·{" "}
                    <span className="text-[#5f6672] dark:text-[#a8a8a8]">Founder:</span> {sig.founderEvidence}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Email & 5-Stage Waterfall Verification */}
        <div className="mt-5 rounded-[12px] border border-[#e6e9ee] bg-[#f3f5f8] p-4 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8]">
                Founder Email ($0.00 / 1k Waterfall)
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#0032ff] dark:text-[#9db1ff]" />
                <span className="font-mono text-[13px] font-semibold text-[#14171c] dark:text-white">
                  {founder.email || `founders@${startup.domain}`}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2 py-0.5 font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
                  <ShieldCheck className="h-3 w-3" />
                  {founder.emailStatus} · {founder.emailConfidence}%
                </span>
                {founder.mxHost && (
                  <span className="font-mono text-[#5f6672] dark:text-[#a8a8a8]">MX: {founder.mxHost}</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleRunVerify}
              disabled={verifying}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e6e9ee] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#14171c] hover:border-[#0032ff] disabled:opacity-60 dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white cursor-pointer"
            >
              {verifying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>Live Verify</span>
            </button>
          </div>

          {trace && (
            <div className="mt-3 space-y-1.5 border-t border-[#e6e9ee] pt-3 dark:border-[#2a2a2a]">
              {trace.map((step) => (
                <div key={step.stage} className="text-[11.5px] flex items-start gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold shrink-0 ${
                      step.status === "PASS"
                        ? "bg-[#ecfdf5] text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                        : step.status === "WARN"
                          ? "bg-[#fff5df] text-[#a8720d] dark:bg-[#362a15] dark:text-[#f1bc62]"
                          : "bg-[#eef1f5] text-[#5f6672] dark:bg-[#111111] dark:text-[#a8a8a8]"
                    }`}
                  >
                    {step.status}
                  </span>
                  <div>
                    <span className="font-semibold text-[#14171c] dark:text-white">{step.stage}: </span>
                    <span className="text-[#5f6672] dark:text-[#a8a8a8]">{step.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bio & Startup Context */}
        <div className="mt-5 space-y-2">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8]">
            Bio &amp; Startup Signal
          </h3>
          <p className="text-[13.5px] leading-relaxed text-[#14171c] dark:text-[#e2e8f0]">
            {founder.bioSummary}
          </p>
          <p className="text-[12.5px] text-[#5f6672] dark:text-[#a8a8a8]">{startup.tagline}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {startup.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-md bg-[#eef1f5] px-2 py-0.5 text-[11px] font-medium text-[#14171c] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* Experience Timeline */}
        {experience.length > 0 && (
          <div className="mt-5">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8] mb-2.5">
              <Briefcase className="h-3.5 w-3.5" />
              Experience Timeline
            </div>
            <div className="space-y-3 border-l-2 border-[#e6e9ee] pl-4 ml-1.5 dark:border-[#2a2a2a]">
              {experience.map((exp, idx) => (
                <div key={`${exp.company}-${idx}`} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#0032ff] ring-4 ring-white dark:ring-[#111111]" />
                  <div className="text-[13.5px] font-semibold text-[#14171c] dark:text-white">{exp.role}</div>
                  <div className="text-[12.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                    {exp.company} · <span className="font-mono text-[11.5px]">{exp.period}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {education.length > 0 && (
          <div className="mt-5">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8] mb-2">
              <GraduationCap className="h-3.5 w-3.5" />
              Education
            </div>
            <div className="space-y-2">
              {education.map((edu, idx) => (
                <div
                  key={`${edu.school}-${idx}`}
                  className="rounded-[10px] border border-[#e6e9ee] p-3 text-[13px] dark:border-[#2a2a2a]"
                >
                  <div className="font-semibold text-[#14171c] dark:text-white">{edu.school}</div>
                  <div className="text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                    {edu.degree} {edu.year ? `· ${edu.year}` : ""}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Public Hook Facts */}
        {hooks.length > 0 && (
          <div className="mt-5">
            <div className="text-[12px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8] mb-2">
              Grounded Public Hook Facts
            </div>
            <ul className="space-y-2">
              {hooks.map((h) => (
                <li
                  key={h.factId}
                  className="flex items-start gap-2 rounded-[10px] border border-[#e6e9ee] p-2.5 text-[12.5px] dark:border-[#2a2a2a]"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="text-[#14171c] dark:text-[#f5f5f5]">{h.claim}</span>
                    {h.sourceUrl && (
                      <a
                        href={h.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-1.5 inline-flex items-center gap-0.5 text-[11px] font-medium text-[#0032ff] hover:underline dark:text-[#9db1ff]"
                      >
                        source <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-[#e6e9ee] dark:border-[#2a2a2a] flex gap-2.5">
          <button
            type="button"
            onClick={() => onQueueDraft(row.id)}
            className="flex-1 rounded-[10px] bg-[#0032ff] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#0028cc] transition-colors cursor-pointer"
          >
            Generate Grounded Draft →
          </button>
        </div>
      </aside>
    </div>
  );
}
