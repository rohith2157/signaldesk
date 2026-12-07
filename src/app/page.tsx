import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CloudSky } from "@/components/landing/CloudSky";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { InstitutionMarquee } from "@/components/landing/InstitutionMarquee";
import { InteractiveShowcase } from "@/components/landing/InteractiveShowcase";
import { IndiaReachSection } from "@/components/landing/IndiaReachSection";
import { CardDealSection } from "@/components/landing/CardDealSection";
import { SpinRingStatsSection } from "@/components/landing/SpinRingStatsSection";
import { BlurHighlight } from "@/components/ui/BlurHighlight";
import { LandingQuickCommand } from "@/components/landing/LandingQuickCommand";

export default function HomePage() {
  return (
    <div id="top" className="relative min-h-screen bg-white text-[#171717] dark:bg-[#050505] dark:text-[#f5f5f5]">
      <CloudSky />
      <LandingNavbar />

      {/* designs.here Cobalt-to-Dithered-White Full-Bleed Hero */}
      <main className="relative z-10">
        <section className="relative mx-auto flex min-h-[600px] sm:min-h-[660px] max-w-5xl flex-col items-center justify-center px-4 pt-20 pb-40 sm:pb-48 text-center sm:px-6">
          <h1 className="mx-auto max-w-3xl text-[42px] sm:text-[56px] lg:text-[62px] font-medium leading-[1.02] tracking-[-0.045em] text-white">
            The outreach engine your founder search runs on.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-[13.5px] sm:text-[15px] font-medium leading-[1.54] tracking-[-0.01em] text-white/90">
            Turn any PDF resume into ranked Seed &amp; Series A Indian founders in under a second. Verify emails at{" "}
            <span className="font-semibold text-white">$0.00 / 1,000</span> and draft strictly factual{" "}
            <code className="rounded bg-white/18 px-1.5 py-0.5 font-mono text-[12px] text-white">
              [ai.connection]
            </code>{" "}
            notes in one look.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-[9px] bg-[#171717] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2563FF]"
            >
              <span>Launch Demo Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-[9px] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#171717] shadow-sm transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:bg-[#F7F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2563FF]"
            >
              <span>Upload Your Resume</span>
            </Link>
          </div>

          <p className="mt-5 text-[12px] font-medium text-white/85">
            50 Real Indian Startups &middot; 64 Founders &middot; Cloud Safe-Send Sandbox Default
          </p>
        </section>

        <InstitutionMarquee />

        {/* Concept Narrative (Blur Highlight Reveal) */}
        <section className="border-b border-[#171717]/10 bg-white py-14 sm:py-16 dark:border-[#2a2a2a] dark:bg-[#09090b]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5C5C5C] dark:text-[#a8a8a8] mb-4">
              Built for high-trust Indian cold outreach
            </p>
            <BlurHighlight
              className="text-[22px] sm:text-[26px] font-medium leading-[1.48] tracking-[-0.025em] text-[#171717] dark:text-[#f5f5f5]"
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

        <div id="numbers">
          <SpinRingStatsSection />
        </div>
        <div id="workflow-deck">
          <CardDealSection />
        </div>
        <InteractiveShowcase />
        <IndiaReachSection />
      </main>

      <LandingQuickCommand />
    </div>
  );
}
