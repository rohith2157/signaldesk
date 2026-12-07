"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, Database, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";

const HUBS = [
  { name: "Bengaluru", count: "22+ Startups", x: 175, y: 268 },
  { name: "Hyderabad", count: "12+ Startups", x: 198, y: 214 },
  { name: "Delhi NCR", count: "10+ Startups", x: 185, y: 98 },
  { name: "Mumbai", count: "8+ Startups", x: 128, y: 196 },
  { name: "Chennai", count: "6+ Startups", x: 224, y: 274 },
  { name: "Pune", count: "4+ Startups", x: 146, y: 214 },
];

const FAQS = [
  {
    q: "How does SignalDesk verify founder emails at $0.00 / 1,000 founders?",
    a: "Our 5-stage waterfall checks public GitHub PushEvent commit patches (filtering noreply), removes disposable domains, resolves DNS MX records in parallel, ranks Indian Seed/Series A patterns (first@domain), and runs a sub-second TCP Port 25 RCPT TO probe with honest fallback to MX_VERIFIED_PATTERN.",
  },
  {
    q: "How do you prevent LLM hallucinations in cold emails?",
    a: "SignalDesk uses a deterministic template scaffold plus a single bounded [ai.connection] sentence. Every output runs through a FActScore proper-noun whitelist against the candidate's parsed resume and founder database record, plus an Anti-Slop linter banning exclamation marks, em-dashes, and AI clichés.",
  },
  {
    q: "Will clicking Send email real Indian startup founders during demo?",
    a: "No! Safe-Send mode is ON by default. Every Send now, Email me a copy, and scheduled follow-up routes to local Mailpit (127.0.0.1:1025 SMTP / :8025 Web UI) with original recipient audit headers and full Aptos 12pt + PDF attachment inspection.",
  },
  {
    q: "Why prioritize Seed & Series A startups over late-stage unicorns?",
    a: "Seed and Series A founders read their own inbox with zero ATS gatekeeping. Growth/Decacorn C-suite executives are collapsed behind a 'Hide Senior Execs' toggle by default so candidates focus on founders who actually reply.",
  },
];

export function IndiaReachSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Zero-Paid-API Open-Source Stack */}
      <section id="stack" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0032ff] dark:text-[#9db1ff]">
            $0.00 / 1,000 Founders Architecture
          </span>
          <h2 className="mt-2 font-serif text-[32px] sm:text-[38px] font-semibold leading-tight text-[#14171c] dark:text-[#f5f5f5]">
            Built strictly on open-source local tooling. Zero paid API keys.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Database,
              title: "PG 18.1 + pg_trgm",
              detail: "Native trigram GIN indexes, citext domain dedup, & FOR UPDATE SKIP LOCKED worker queue.",
            },
            {
              icon: Sparkles,
              title: "BGE-Small + Ollama",
              detail: "Local ONNX 384-d 3-facet embeddings & qwen2.5:3b-instruct with <20ms deterministic fallback.",
            },
            {
              icon: ShieldCheck,
              title: "FActScore + Anti-Slop",
              detail: "OWASP LLM02 PII scrubbing, proper-noun grounding audit, and zero-cliché regex enforcement.",
            },
            {
              icon: Mail,
              title: "Mailpit Safe-Send",
              detail: "Zero-risk local SMTP sandbox (:1025/:8025) with Day 7/14/21 RFC 2822 reply threading.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#e9edff] text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-3.5 text-[15px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#5f6672] dark:text-[#a8a8a8]">
                  {card.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* India Startup Reach Hubs */}
      <section id="reach" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-[20px] border border-[#e6e9ee] bg-white p-6 sm:p-10 dark:border-[#2a2a2a] dark:bg-[#111111]">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9edff] px-3 py-1 text-[11.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
              YC India · Peak XV Surge · Accel Atoms · Antler · HN
            </span>
            <h2 className="font-serif text-[32px] sm:text-[40px] font-semibold leading-tight text-[#14171c] dark:text-[#f5f5f5]">
              Reachable builders across every Indian startup hub.
            </h2>
            <p className="text-[14.5px] leading-relaxed text-[#5f6672] dark:text-[#a8a8a8]">
              Curated bilingual &amp; regional entity matching pairs your alma mater, hometown, hackathons, and open-source stack with early-stage Indian founders actively hiring.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              {HUBS.map((h) => (
                <div
                  key={h.name}
                  className="rounded-[10px] border border-[#e6e9ee] bg-[#f3f5f8] px-3 py-2 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                >
                  <div className="text-[13px] font-semibold text-[#14171c] dark:text-white">{h.name}</div>
                  <div className="text-[11px] font-mono text-[#0032ff] dark:text-[#9db1ff]">{h.count}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="relative w-full max-w-[380px] rounded-[16px] border border-[#e6e9ee] bg-[#f3f5f8] p-4 dark:border-[#2a2a2a] dark:bg-[#050505]">
              <svg viewBox="0 0 360 360" className="w-full h-auto" aria-label="Indian Startup Hubs Network">
                <defs>
                  <radialGradient id="indiaGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#0032ff" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#0032ff" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="180" cy="180" r="145" fill="url(#indiaGlow)" />
                {/* Abstract India Hub Arcs */}
                <path
                  d="M185 98 Q145 145 128 196 M185 98 Q210 155 198 214 M198 214 Q182 242 175 268 M128 196 Q150 238 175 268 M198 214 Q218 242 224 274 M146 214 Q165 245 175 268"
                  stroke="#0032ff"
                  strokeOpacity="0.45"
                  strokeWidth="1.8"
                  strokeDasharray="4 4"
                  fill="none"
                />
                {HUBS.map((hub) => (
                  <g key={hub.name}>
                    <circle cx={hub.x} cy={hub.y} r="10" fill="#0032ff" fillOpacity="0.16" />
                    <circle cx={hub.x} cy={hub.y} r="4.5" fill="#0032ff" />
                    <text
                      x={hub.x + 10}
                      y={hub.y + 4}
                      fontSize="11"
                      fontWeight="600"
                      fill="currentColor"
                      className="text-[#14171c] dark:text-[#f5f5f5]"
                    >
                      {hub.name}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="text-center font-serif text-[32px] font-semibold text-[#14171c] dark:text-[#f5f5f5] mb-8">
          Frequently asked questions
        </h2>
        <div className="space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-[12px] border border-[#e6e9ee] bg-white dark:border-[#2a2a2a] dark:bg-[#111111]"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-[14.5px] font-semibold text-[#14171c] dark:text-[#f5f5f5] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#5f6672] transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#e6e9ee] px-5 py-3.5 text-[13.5px] leading-relaxed text-[#5f6672] dark:border-[#2a2a2a] dark:text-[#a8a8a8]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Night Closing Band (#0b1330 matching mpped.com) */}
      <footer
        className="mt-8 text-white"
        style={{
          background: "linear-gradient(180deg, #1b2d63 0%, #0b1638 45%, #050a1d 100%)",
        }}
      >
        <div className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6">
          <h2 className="font-serif text-[36px] sm:text-[48px] font-semibold leading-tight">
            Upload your resume and see your founder map.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#cbd5e1]">
            Zero paid APIs. Local PostgreSQL 18 + BGE-small + Mailpit Safe-Send ready out of the box.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#0032ff] px-6 py-3 text-[14px] font-semibold text-white hover:bg-[#0028cc] transition-colors"
            >
              <span>Open Demo Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-[10px] border border-white/25 bg-white/10 px-5 py-3 text-[14px] font-medium text-white hover:bg-white/15 transition-colors"
            >
              <Lock className="h-4 w-4" />
              <span>Create Account</span>
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-[12px] text-[#94a3b8]">
            <span>SignalDesk · High-Intent Indian Startup Discovery &amp; Grounded Outreach</span>
            <div className="flex items-center gap-5">
              <Link href="/login" className="hover:text-white">
                Login
              </Link>
              <Link href="/register" className="hover:text-white">
                Register
              </Link>
              <Link href="/app/profiler" className="hover:text-white">
                Profiler
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
