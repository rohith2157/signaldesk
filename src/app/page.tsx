import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { CloudSky } from "@/components/landing/CloudSky";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { InstitutionMarquee } from "@/components/landing/InstitutionMarquee";
import { InteractiveShowcase } from "@/components/landing/InteractiveShowcase";
import { IndiaReachSection } from "@/components/landing/IndiaReachSection";
import { CardDealSection } from "@/components/landing/CardDealSection";
import { SpinRingStatsSection } from "@/components/landing/SpinRingStatsSection";
import { BlurHighlight } from "@/components/ui/BlurHighlight";

export default function HomePage() {
  return (
    <div className="relative min-h-screen">
      <CloudSky />
      <LandingNavbar />

      {/* Open Full-Bleed Matrix Trail Hero */}
      <main>
        <section className="relative mx-auto max-w-5xl px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28 sm:pb-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e4e4e7] bg-white/95 px-3.5 py-1.5 text-[12px] font-medium text-[#09090b] shadow-xs backdrop-blur-xs transition-colors duration-200 ease-out dark:border-[#2a2a2a] dark:bg-[#111111]/95 dark:text-[#f5f5f5]">
            <Sparkles className="h-3.5 w-3.5 text-[#0032ff] dark:text-[#9db1ff]" strokeWidth={2} />
            <span>SignalDesk · Grounded Startup Outreach</span>
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl font-serif text-[44px] sm:text-[62px] lg:text-[72px] font-semibold leading-[1.04] tracking-[-0.035em] text-[#09090b] dark:text-[#ffffff]">
            High-Intent Founder Outreach for Indian Startups
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-[16px] sm:text-[17.5px] leading-[1.7] text-[#52525b] dark:text-[#a8a8a8]">
            Turn your PDF resume into ranked Seed &amp; Series A founder matches in under a second, verify emails free, and draft strictly factual{" "}
            <code className="rounded-md bg-[#eef2ff] px-1.5 py-0.5 font-mono text-[12.5px] font-medium text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
              [ai.connection]
            </code>{" "}
            emails.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#0032ff] px-6 py-3 text-[14px] font-semibold text-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#0028cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032ff] focus-visible:ring-offset-2"
            >
              <span>Launch Demo Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full border border-[#e4e4e7] bg-white px-6 py-3 text-[14px] font-medium text-[#09090b] shadow-2xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#d4d4d8] hover:bg-[#fafafa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032ff] focus-visible:ring-offset-2 dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#f5f5f5] dark:hover:bg-[#18181b]"
            >
              <span>Upload Your Resume</span>
            </Link>
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] font-medium text-[#52525b] dark:text-[#a8a8a8]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" strokeWidth={2} />
              50 Real Indian Startups · 64 Founders
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0032ff] dark:text-[#9db1ff]" strokeWidth={2} />
              FActScore Grounding + Anti-Slop Linter
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" strokeWidth={2} />
              Cloud Safe-Send Sandbox Default
            </span>
          </div>
        </section>

        <InstitutionMarquee />

        {/* Concept Narrative (Blur Highlight Reveal) */}
        <section className="border-b border-[#e4e4e7]/80 bg-white py-14 sm:py-16 dark:border-[#2a2a2a] dark:bg-[#09090b]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#52525b] dark:text-[#a8a8a8] mb-4">
              Built for high-trust Indian cold outreach
            </p>
            <BlurHighlight
              className="font-serif text-[22px] sm:text-[27px] leading-[1.58] tracking-[-0.015em] text-[#09090b] dark:text-[#f5f5f5]"
              segments={[
                { text: "Cold emails fail when they sound templated. SignalDesk parses your PDF into " },
                { text: "3-Facet Semantic Vectors", highlight: true },
                { text: ", ranks Indian startups via " },
                { text: "IDF Rarity Weighting", highlight: true },
                { text: ", pulls fresh founders with " },
                { text: "Live Startup Discovery", highlight: true },
                { text: ", and drafts notes anchored by " },
                { text: "FActScore Grounding", highlight: true },
                { text: "—tested safely inside our " },
                { text: "Cloud Safe-Send", highlight: true },
                { text: " sandbox." },
              ]}
            />
          </div>
        </section>

        <SpinRingStatsSection />
        <CardDealSection />
        <InteractiveShowcase />
        <IndiaReachSection />
      </main>
    </div>
  );
}
