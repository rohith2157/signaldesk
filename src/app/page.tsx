import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { CloudSky } from "@/components/landing/CloudSky";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { InstitutionMarquee } from "@/components/landing/InstitutionMarquee";
import { InteractiveShowcase } from "@/components/landing/InteractiveShowcase";
import { IndiaReachSection } from "@/components/landing/IndiaReachSection";

export default function HomePage() {
  return (
    <div className="relative min-h-screen">
      <CloudSky />
      <LandingNavbar />

      {/* Hero Section */}
      <main>
        <section className="mx-auto max-w-5xl px-4 pt-16 pb-14 text-center sm:px-6 sm:pt-24 sm:pb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#0032ff]/20 bg-white/85 px-3.5 py-1.5 text-[12px] font-semibold text-[#0032ff] shadow-xs backdrop-blur-sm dark:border-[#9db1ff]/25 dark:bg-[#111111]/85 dark:text-[#9db1ff]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>SignalDesk · Zero-Paid-API Startup Intelligence &amp; Grounded Outreach</span>
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl font-serif text-[44px] sm:text-[62px] lg:text-[74px] font-semibold leading-[1.06] tracking-tight text-[#14171c] dark:text-[#f5f5f5]">
            High-Intent Founder Outreach for Indian Startups
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-[16px] sm:text-[18px] leading-relaxed text-[#5f6672] dark:text-[#a8a8a8]">
            Turn your PDF resume into ranked Seed &amp; Series A Indian founders in under a second, verify emails at{" "}
            <span className="font-semibold text-[#14171c] dark:text-white">$0.00 / 1,000</span>, and send strictly grounded{" "}
            <code className="rounded bg-[#e9edff] px-1.5 py-0.5 font-mono text-[13px] text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
              [ai.connection]
            </code>{" "}
            emails in <span className="font-semibold text-[#14171c] dark:text-white">Aptos 12pt</span>.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#0032ff] px-6 py-3 text-[15px] font-semibold text-white shadow-sm hover:bg-[#0028cc] transition-all hover:-translate-y-0.5"
            >
              <span>Launch Demo Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#e6e9ee] bg-white px-5 py-3 text-[15px] font-medium text-[#14171c] hover:border-[#cfd5dd] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#f5f5f5] transition-all hover:-translate-y-0.5"
            >
              <span>Upload Your Resume</span>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] font-medium text-[#5f6672] dark:text-[#a8a8a8]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              50 Real Indian Startups · 64 Founders (YC, Surge, Atoms, HN)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#0032ff] dark:text-[#9db1ff]" />
              FActScore Grounding + Anti-Slop Linter + Async Ollama AI
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              Mailpit Safe-Send Sandbox Default
            </span>
          </div>
        </section>

        <InstitutionMarquee />
        <InteractiveShowcase />
        <IndiaReachSection />
      </main>
    </div>
  );
}
