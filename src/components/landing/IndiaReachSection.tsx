"use client";

import { useState } from "react";
import { EnvelopeFooter } from "@/components/ui/envelope-footer";

const STACK_LAYERS = [
  {
    index: "01",
    layer: "Storage & Concurrency",
    title: "PostgreSQL 18.1 + pg_trgm",
    metric: "662.56 ms",
    metricLabel: "20 concurrent jobs · 0 duplicates",
    summary:
      "Trigram GIN canonical indexing, unaccent/citext domain deduplication, and SKIP LOCKED worker claiming replace paid vector databases and job brokers.",
    trace: "schema.prisma · canonical_entities · FOR UPDATE SKIP LOCKED",
  },
  {
    index: "02",
    layer: "Dense Retrieval & Drafting",
    title: "BGE-Small ONNX + Ollama qwen2.5",
    metric: "137.04 ms",
    metricLabel: "3-facet 384-d local embed",
    summary:
      "Separates technical, domain, and personal vectors locally in Node.js while pairing qwen2.5:3b-instruct with a deterministic <20ms synthesis path.",
    trace: "embeddings.ts · matcher.ts · draft-generator.ts",
  },
  {
    index: "03",
    layer: "Grounded Verification",
    title: "FActScore Lite + Anti-Slop",
    metric: "100% pass",
    metricLabel: "OWASP LLM02 PII scrub",
    summary:
      "Masks phone, PAN, and Aadhaar numbers before inference, audits every noun against parsed resume facts, and blocks clichés, exclamation marks, and em-dashes.",
    trace: "extract-profile.ts · strict [ai.connection] whitelist",
  },
  {
    index: "04",
    layer: "Outbox & Threading",
    title: "Cloud & Mailpit Safe-Send",
    metric: "$0.00 / 1K",
    metricLabel: "RFC 2822 Day 7/14/21",
    summary:
      "Isolates every test email and resume PDF inside Mailpit (:1025/:8025) locally or the Postgres Cloud Sandbox with automatic In-Reply-To follow-up threads.",
    trace: "mailer.ts · mailpit/route.ts · Safe-Send default ON",
  },
];

const HUBS = [
  { name: "Bengaluru", count: "22+ Startups", focus: "AI DevTools, SaaS & Infra", x: 175, y: 268 },
  { name: "Hyderabad", count: "12+ Startups", focus: "DeepTech, Cloud & Enterprise", x: 198, y: 214 },
  { name: "Delhi NCR", count: "10+ Startups", focus: "Consumer, Commerce & Logistics", x: 185, y: 98 },
  { name: "Mumbai", count: "8+ Startups", focus: "FinTech, UPI & Capital", x: 128, y: 196 },
  { name: "Chennai", count: "6+ Startups", focus: "Global B2B SaaS & FinTech", x: 224, y: 274 },
  { name: "Pune", count: "4+ Startups", focus: "DevSecOps & Automation", x: 146, y: 214 },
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
    a: "No. Safe-Send mode is ON by default. Every Send now, Email me a copy, and scheduled follow-up routes to local Mailpit (127.0.0.1:1025 SMTP / :8025 Web UI) or the Cloud Safe-Send DB queue with original recipient audit headers and full Aptos 12pt + PDF attachment inspection.",
  },
  {
    q: "Why prioritize Seed & Series A startups over late-stage unicorns?",
    a: "Seed and Series A founders read their own inbox with zero ATS gatekeeping. Growth/Decacorn C-suite executives are collapsed behind a 'Hide Senior Execs' toggle by default so candidates focus on founders who actually reply.",
  },
];

export function IndiaReachSection() {
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [activeHub, setActiveHub] = useState<string>("Bengaluru");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Zero-Paid-API Open-Source Stack — Asymmetric Hairline Architectural Ledger */}
      <section
        id="stack"
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Manifesto + Unit-Cost Ledger */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563FF] dark:text-[#9db1ff]">
              $0.00 / 1,000 Founders &middot; Architecture
            </p>
            <h2 className="mt-3 text-[34px] sm:text-[42px] font-medium leading-[1.06] tracking-[-0.04em] text-balance text-[#171717] dark:text-[#f5f5f5]">
              Built strictly on local tooling. Zero paid API keys.
            </h2>
            <p className="mt-4 max-w-[44ch] text-[14.5px] leading-[1.6] text-[#525866] dark:text-[#a8a8a8]">
              Every subsystem — vector embeddings, trigram entity resolution, founder MX discovery, and Safe-Send threading — runs on permissive open-source primitives inside one Postgres instance.
            </p>

            {/* Clean Light Unit-Economics Comparison */}
            <div className="mt-8 border-t border-[#171717]/10 pt-5 dark:border-[#2a2a2a]">
              <div className="flex items-baseline justify-between py-2">
                <span className="text-[13px] font-medium text-[#525866] dark:text-[#a8a8a8]">
                  Commercial enrichment + LLM APIs
                </span>
                <span className="font-mono text-[13px] tabular-nums text-[#8b93a1] line-through">
                  $185.00 / 1K leads
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#171717]/8 py-2.5 dark:border-[#2a2a2a]">
                <span className="text-[13.5px] font-semibold text-[#171717] dark:text-white">
                  SignalDesk local OSS runtime
                </span>
                <span className="font-mono text-[15px] font-semibold tabular-nums text-[#2563FF] dark:text-[#9db1ff]">
                  $0.00 / 1K leads
                </span>
              </div>
              <p className="mt-2 font-mono text-[11px] text-[#787774] dark:text-[#888888]">
                MIT &middot; Apache-2.0 &middot; CC0-1.0 · Verified on Indian Startup Corpus
              </p>
            </div>
          </div>

          {/* Right Asymmetric Hairline Architecture Rows */}
          <div className="lg:col-span-7 border-t border-[#171717]/12 divide-y divide-[#171717]/12 dark:border-[#2a2a2a] dark:divide-[#2a2a2a]">
            {STACK_LAYERS.map((item, idx) => {
              const isActive = idx === activeLayerIdx;
              return (
                <button
                  key={item.index}
                  type="button"
                  onClick={() => setActiveLayerIdx(idx)}
                  onMouseEnter={() => setActiveLayerIdx(idx)}
                  className={[
                    "group relative w-full text-left py-6 pl-5 pr-4 transition-colors duration-200 cursor-pointer",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563FF]",
                    isActive
                      ? "bg-[#f7f7f6] dark:bg-[#111216]"
                      : "bg-transparent hover:bg-[#fafaf9] dark:hover:bg-[#0d0e11]",
                  ].join(" ")}
                >
                  {/* Tactile Cobalt Active Hairline */}
                  <span
                    aria-hidden="true"
                    className={[
                      "absolute left-0 top-5 bottom-5 w-[2.5px] rounded-full transition-opacity duration-200",
                      isActive ? "bg-[#2563FF] opacity-100" : "bg-[#2563FF]/30 opacity-0 group-hover:opacity-100",
                    ].join(" ")}
                  />

                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[12px] font-medium tabular-nums text-[#2563FF] dark:text-[#9db1ff]">
                        {item.index}
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#787774] dark:text-[#9ca3af]">
                        {item.layer}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-[14px] font-semibold tabular-nums text-[#171717] dark:text-white">
                        {item.metric}
                      </span>
                      <span className="ml-2 hidden sm:inline font-mono text-[11px] text-[#787774] dark:text-[#8e95a2]">
                        {item.metricLabel}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-2 text-[19px] sm:text-[21px] font-medium tracking-[-0.025em] text-[#171717] dark:text-[#f5f5f5]">
                    {item.title}
                  </h3>

                  <p className="mt-1.5 max-w-[60ch] text-[13.5px] leading-[1.6] text-[#525866] dark:text-[#a8a8a8]">
                    {item.summary}
                  </p>

                  {isActive && (
                    <div className="mt-3 font-mono text-[11.5px] text-[#2563FF] dark:text-[#9db1ff]">
                      {item.trace}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* India Startup Reach Hubs */}
      <section id="reach" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-[16px] border border-[#171717]/10 bg-white p-6 sm:p-10 dark:border-[#2a2a2a] dark:bg-[#111111]">
          <div className="lg:col-span-6 space-y-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563FF] dark:text-[#9db1ff]">
              YC India &middot; Peak XV Surge &middot; Accel Atoms &middot; Antler &middot; HN
            </p>
            <h2 className="text-[32px] sm:text-[40px] font-medium leading-[1.06] tracking-[-0.04em] text-balance text-[#171717] dark:text-[#f5f5f5]">
              Reachable builders across every Indian startup hub.
            </h2>
            <p className="max-w-[54ch] text-[14.5px] leading-[1.6] text-[#525866] dark:text-[#a8a8a8]">
              Curated bilingual &amp; regional entity matching pairs your alma mater, hometown, hackathons, and open-source stack with early-stage Indian founders actively hiring.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              {HUBS.map((h) => {
                const selected = h.name === activeHub;
                return (
                  <button
                    key={h.name}
                    type="button"
                    onClick={() => setActiveHub(h.name)}
                    className={[
                      "rounded-[10px] border px-3 py-2 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-[#2563FF] bg-[#eff4ff] dark:border-[#4c7dff] dark:bg-[#172452]"
                        : "border-[#171717]/10 bg-[#f7f7f6] hover:border-[#2563FF]/40 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]",
                    ].join(" ")}
                  >
                    <div className="text-[13px] font-semibold text-[#171717] dark:text-white">{h.name}</div>
                    <div className="text-[11px] font-mono tabular-nums text-[#2563FF] dark:text-[#9db1ff]">{h.count}</div>
                  </button>
                );
              })}
            </div>
            <p className="text-[12px] font-mono text-[#525866] dark:text-[#a8a8a8]">
              Active hub spotlight:{" "}
              <span className="font-semibold text-[#171717] dark:text-white">{activeHub}</span> —{" "}
              {HUBS.find((h) => h.name === activeHub)?.focus}
            </p>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="relative w-full max-w-[380px] rounded-[14px] border border-[#171717]/10 bg-[#f7f7f6] p-4 dark:border-[#2a2a2a] dark:bg-[#050505]">
              <svg viewBox="0 0 360 360" className="w-full h-auto" aria-label="Indian Startup Hubs Network">
                <defs>
                  <radialGradient id="indiaGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#2563FF" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#2563FF" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="180" cy="180" r="145" fill="url(#indiaGlow)" />
                <path
                  d="M185 98 Q145 145 128 196 M185 98 Q210 155 198 214 M198 214 Q182 242 175 268 M128 196 Q150 238 175 268 M198 214 Q218 242 224 274 M146 214 Q165 245 175 268"
                  stroke="#2563FF"
                  strokeOpacity="0.45"
                  strokeWidth="1.8"
                  strokeDasharray="4 4"
                  fill="none"
                />
                {HUBS.map((hub) => {
                  const isSel = hub.name === activeHub;
                  return (
                    <g
                      key={hub.name}
                      onClick={() => setActiveHub(hub.name)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={hub.x}
                        cy={hub.y}
                        r={isSel ? 15 : 10}
                        fill="#2563FF"
                        fillOpacity={isSel ? 0.24 : 0.14}
                      />
                      <circle cx={hub.x} cy={hub.y} r={isSel ? 6 : 4.5} fill="#2563FF" />
                      <text
                        x={hub.x + 11}
                        y={hub.y + 4}
                        fontSize={isSel ? "12" : "11"}
                        fontWeight={isSel ? "700" : "600"}
                        fill="currentColor"
                        className="text-[#171717] dark:text-[#f5f5f5]"
                      >
                        {hub.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ — Side-by-Side Hairline Accordion */}
      <section id="faq" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563FF] dark:text-[#9db1ff]">
              FAQ
            </p>
            <h2 className="mt-2.5 text-[30px] sm:text-[36px] font-medium leading-[1.08] tracking-[-0.04em] text-[#171717] dark:text-[#f5f5f5]">
              Frequently asked questions
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#525866] dark:text-[#a8a8a8]">
              How zero-cost founder verification, factual guardrails, and Safe-Send isolation work under the hood.
            </p>
          </div>

          <div className="lg:col-span-8 border-t border-[#171717]/12 divide-y divide-[#171717]/12 dark:border-[#2a2a2a] dark:divide-[#2a2a2a]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-4.5 text-left text-[15px] font-medium tracking-[-0.015em] text-[#171717] dark:text-[#f5f5f5] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="font-mono text-[18px] leading-none text-[#525866] dark:text-[#9ca3af]"
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="pb-5 pr-8 text-[13.5px] leading-[1.65] text-[#525866] dark:text-[#a8a8a8]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <EnvelopeFooter />
    </>
  );
}
