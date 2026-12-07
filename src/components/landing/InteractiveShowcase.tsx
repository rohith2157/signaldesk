"use client";

import { useState } from "react";
import { CheckCircle2, FileText, Mail, ShieldCheck, Sparkles, Users } from "lucide-react";

const SAMPLE_PROFILES = {
  rohith: {
    name: "Maheshwaram Rohith",
    school: "Anurag University, Hyderabad",
    major: "B.Tech CSE (AI & ML) · '26",
    hometown: "Hyderabad, Telangana",
    languages: "Telugu, Hindi",
    nicheTech: ["Multi-Agent QA & Testing", "WebRTC & P2P Mesh", "ONNX & Edge Inference", "LiveKit & Voice AI"],
    clubs: ["Swecha / Viswam.AI", "Avinya Hackathon", "SIH", "LeetCode 1000+"],
    topFounder: {
      rank: 1,
      name: "Rukmangada Kandyala",
      role: "Co-Founder & CEO",
      startup: "Testsigma",
      stage: "Series A",
      city: "Bengaluru",
      tie: "Multi-Agent QA & Testing",
      extraTies: 7,
      confidence: 85,
      subject: "Rohith x Testsigma | Multi-Agent QA & Testing",
      bridge:
        "Noticed Testsigma builds AI-powered test automation using Multi-Agent QA & Testing, which aligns closely with my Playwright + LangGraph work from Hyderabad.",
    },
  },
  dheeraj: {
    name: "Kandoji Dheeraj",
    school: "Anurag University, Hyderabad",
    major: "B.Tech CSE · '26",
    hometown: "Warangal / Hyderabad",
    languages: "Telugu, Hindi",
    nicheTech: ["Spring Boot Microservices", "RAG & MCP Agents", "Behavioral Biometrics & UPI", "n8n & WhatsApp Automation"],
    clubs: ["SIH Finalist", "Hackathons", "Open Source"],
    topFounder: {
      rank: 1,
      name: "Sahil Kini",
      role: "Co-Founder & CEO",
      startup: "Setu (Pine Labs)",
      stage: "Series A",
      city: "Bengaluru",
      tie: "Behavioral Biometrics & UPI",
      extraTies: 2,
      confidence: 92,
      subject: "UPI & Biometrics Connection | Spring Boot Builder -> Setu",
      bridge:
        "Your work scaling UPI and Account Aggregator rails at Setu aligns closely with the Spring Boot microservices and behavioral biometrics fraud module I shipped recently.",
    },
  },
} as const;

export function InteractiveShowcase() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sample, setSample] = useState<"rohith" | "dheeraj">("rohith");
  const active = SAMPLE_PROFILES[sample];

  return (
    <section id="how" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9edff] px-3 py-1 text-[12px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
            <Sparkles className="h-3.5 w-3.5" />
            3-Step End-to-End Recruiting Engine
          </span>
            <h2 className="mt-3 font-serif text-[34px] sm:text-[42px] font-semibold leading-tight tracking-tight text-[#14171c] dark:text-[#f5f5f5]">
            From PDF resume to grounded founder inbox in seconds.
          </h2>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-[11px] border border-[#e6e9ee] bg-white p-1 dark:border-[#2a2a2a] dark:bg-[#111111]">
          <button
            type="button"
            onClick={() => setSample("rohith")}
            className={`rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
              sample === "rohith"
                ? "bg-[#0032ff] text-white"
                : "text-[#5f6672] hover:text-[#14171c] dark:text-[#a8a8a8] dark:hover:text-white"
            }`}
          >
            Sample: Rohith
          </button>
          <button
            type="button"
            onClick={() => setSample("dheeraj")}
            className={`rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
              sample === "dheeraj"
                ? "bg-[#0032ff] text-white"
                : "text-[#5f6672] hover:text-[#14171c] dark:text-[#a8a8a8] dark:hover:text-white"
            }`}
          >
            Sample: Dheeraj
          </button>
        </div>
      </div>

      {/* Step Selector Pills */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 mb-6">
        {[
          {
            id: 1 as const,
            icon: FileText,
            title: "1. Add your background",
            desc: "Upload PDF (<5MB) -> unpdf + PII scrub + canonical Indian entity extraction.",
          },
          {
            id: 2 as const,
            icon: Users,
            title: "2. Rank reachable founders",
            desc: "Hybrid RRF + IDF rarity + 3-facet BGE-small 384-d cosine across 50+ startups.",
          },
          {
            id: 3 as const,
            icon: Mail,
            title: "3. Grounded review & Safe-Send",
            desc: "Aptos 12pt composer, FActScore entity audit, Anti-Slop linter & Mailpit :8025.",
          },
        ].map((item) => {
          const Icon = item.icon;
          const activeStep = step === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={`text-left rounded-[14px] border p-4 transition-all cursor-pointer ${
                activeStep
                  ? "border-[#0032ff] bg-[#e9edff]/65 shadow-sm dark:border-[#9db1ff] dark:bg-[#172452]/70"
                  : "border-[#e6e9ee] bg-white hover:border-[#cfd5dd] dark:border-[#2a2a2a] dark:bg-[#111111]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-[8px] ${
                    activeStep
                      ? "bg-[#0032ff] text-white"
                      : "bg-[#eef1f5] text-[#5f6672] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-[14px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
                  {item.title}
                </span>
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-[#5f6672] dark:text-[#a8a8a8]">
                {item.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Interactive Showcase Card */}
      <div className="ns-glass rounded-[20px] p-5 sm:p-7">
        {step === 1 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
              <div className="flex items-center justify-between text-[12px] font-semibold text-[#5f6672] dark:text-[#a8a8a8] mb-2">
                <span>Step 1 of 3 — Profiler Setup</span>
                <span className="font-mono text-[#0032ff] dark:text-[#9db1ff]">100% parsed</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#eef1f5] dark:bg-[#1b1f2a] mb-5">
                <div className="h-full w-full rounded-full bg-[#0032ff]" />
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="rounded-[10px] border border-dashed border-[#0032ff]/40 bg-[#e9edff]/45 p-3.5 dark:bg-[#172452]/50">
                  <div className="font-semibold text-[#14171c] dark:text-white">{active.name}_Resume.pdf</div>
                  <div className="mt-0.5 text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                    Parsed locally via unpdf + OWASP PII scrubber
                  </div>
                </div>
                <div className="rounded-[10px] border border-[#e6e9ee] p-3 dark:border-[#2a2a2a]">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#5f6672]">Hometown &amp; Languages</div>
                  <div className="mt-1 font-medium text-[#14171c] dark:text-[#f5f5f5]">
                    {active.hometown} · {active.languages}
                  </div>
                </div>
                <div className="rounded-[10px] border border-[#e6e9ee] p-3 dark:border-[#2a2a2a]">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#5f6672]">Outside School or Work</div>
                  <div className="mt-1 font-medium text-[#14171c] dark:text-[#f5f5f5]">
                    {active.clubs.join(", ")}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
              <div className="flex items-center justify-between border-b border-[#e6e9ee] pb-3 dark:border-[#2a2a2a]">
                <h3 className="text-[15px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
                  What SignalDesk read
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Canonicalized &amp; Routine Skills Filtered
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6672]">From your resume</p>
                  <div className="mt-2 space-y-2">
                    <div className="rounded-[8px] bg-[#f3f5f8] px-3 py-2 dark:bg-[#1b1f2a]">
                      <span className="text-[11px] text-[#5f6672]">School:</span>{" "}
                      <span className="font-semibold text-[#14171c] dark:text-white">{active.school}</span>
                    </div>
                    <div className="rounded-[8px] bg-[#f3f5f8] px-3 py-2 dark:bg-[#1b1f2a]">
                      <span className="text-[11px] text-[#5f6672]">Major:</span>{" "}
                      <span className="font-semibold text-[#14171c] dark:text-white">{active.major}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6672]">Rare Niche Stack (Non-Routine)</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {active.nicheTech.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md bg-[#e9edff] px-2.5 py-1 text-[11.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="rounded-[14px] border border-[#e6e9ee] bg-white overflow-hidden dark:border-[#2a2a2a] dark:bg-[#111111]">
            <div className="flex items-center justify-between border-b border-[#e6e9ee] bg-[#eef1f5]/70 px-4 py-3 text-[12px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]">
              <div className="font-semibold text-[#14171c] dark:text-white">
                People · Ranked for {active.name}
              </div>
              <div className="font-mono text-[#0032ff] dark:text-[#9db1ff]">
                @tanstack/react-virtual 60 FPS
              </div>
            </div>
            <div className="divide-y divide-[#e6e9ee] dark:divide-[#2a2a2a] text-[13px]">
              {[
                active.topFounder,
                {
                  rank: 2,
                  name: "Neha Gupta",
                  role: "Co-Founder & CEO",
                  startup: "Keploy",
                  stage: "Seed",
                  city: "Delhi NCR",
                  tie: "Multi-Agent QA & Testing",
                  extraTies: 2,
                  confidence: 92,
                },
                {
                  rank: 3,
                  name: "Soham Ganatra",
                  role: "Co-Founder & CEO",
                  startup: "Composio",
                  stage: "Seed",
                  city: "Bengaluru",
                  tie: "RAG & MCP Agents",
                  extraTies: 1,
                  confidence: 95,
                },
              ].map((row, idx) => (
                <div
                  key={row.name}
                  className={`grid grid-cols-12 items-center gap-2 px-4 py-3 ${
                    idx === 0
                      ? "bg-[#e9edff]/75 border-l-[3px] border-l-[#0032ff] dark:bg-[#172452]/70"
                      : ""
                  }`}
                >
                  <div className="col-span-1 font-mono font-semibold tnum text-[#5f6672]">#{row.rank}</div>
                  <div className="col-span-3 font-semibold text-[#14171c] dark:text-white">{row.name}</div>
                  <div className="col-span-2 text-[#5f6672] dark:text-[#a8a8a8] truncate">{row.role}</div>
                  <div className="col-span-2 font-medium text-[#14171c] dark:text-[#f5f5f5]">
                    {row.startup}{" "}
                    <span className="ml-1 rounded bg-[#eef1f5] px-1.5 py-0.5 text-[10px] font-semibold text-[#5f6672] dark:bg-[#1b1f2a]">
                      {row.stage}
                    </span>
                  </div>
                  <div className="col-span-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                      • {row.tie}
                    </span>
                    <span className="rounded-full border border-[#e6e9ee] px-1.5 py-0.5 text-[10px] font-mono text-[#5f6672] dark:border-[#2a2a2a]">
                      +{row.extraTies}
                    </span>
                  </div>
                  <div className="col-span-1 text-right font-mono text-[11px] font-semibold text-[#059669] dark:text-[#34d399]">
                    {row.confidence}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e9ee] pb-3 dark:border-[#2a2a2a]">
                <div className="text-[12.5px] font-semibold text-[#14171c] dark:text-white">
                  Subject: {active.topFounder.subject}
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    FActScore 100% Grounded
                  </span>
                  <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                    Anti-Slop: 0/100
                  </span>
                </div>
              </div>

              <div className="ns-email-typography mt-4 space-y-3 text-[#14171c] dark:text-[#f5f5f5]">
                <p>Hi {active.topFounder.name.split(" ")[0]},</p>
                <p>
                  <span className="ai-connection-highlight">{active.topFounder.bridge}</span>
                </p>
                <p>
                  Would love to send a 2-minute demo or grab a quick 15-minute chat if you are open to hungry founding engineering help.
                </p>
                <p>
                  Best,
                  <br />
                  {active.name.split(" ")[0]}
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111] space-y-3 text-[13px]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6672]">
                Grounded Proof Rail
              </div>
              <div className="font-semibold text-[15px] text-[#14171c] dark:text-white">
                {active.topFounder.name}
              </div>
              <div className="text-[#5f6672] dark:text-[#a8a8a8]">
                {active.topFounder.role} · {active.topFounder.startup}
              </div>
              <div className="rounded-[10px] bg-[#f3f5f8] p-3 text-[12px] dark:bg-[#1b1f2a]">
                <div className="font-semibold text-[#0032ff] dark:text-[#9db1ff]">Verified Tie: {active.topFounder.tie}</div>
                <p className="mt-1 text-[#5f6672] dark:text-[#a8a8a8]">
                  Every proper noun &amp; entity in the highlighted sentence maps directly to PostgreSQL evidence. Zero LLM fabrication.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
