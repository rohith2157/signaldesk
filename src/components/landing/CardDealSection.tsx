"use client";

import { FileText, Send, ShieldCheck, Sparkles } from "lucide-react";
import { CardDeal, type DealCard } from "@/components/ui/card-deal";

const ITEMS = [
  {
    step: "01",
    title: "Parse",
    line: "Turn any PDF resume into 3-facet BGE vectors with OWASP PII scrubbing.",
    Icon: FileText,
  },
  {
    step: "02",
    title: "Rank",
    line: "Score 64 Seed & Series A founders via IDF rarity overlap and RRF.",
    Icon: Sparkles,
  },
  {
    step: "03",
    title: "Verify",
    line: "Run pattern + DNS MX checks at $0.00 per 1,000 leads.",
    Icon: ShieldCheck,
  },
  {
    step: "04",
    title: "Send",
    line: "Draft strictly grounded [ai.connection] outreach tested in Cloud Safe-Send.",
    Icon: Send,
  },
] as const;

const CARDS: DealCard[] = ITEMS.map(({ step, title, line, Icon }) => ({
  label: `${step} ${title} — ${line}`,
  content: (
    <div className="relative flex h-full w-full flex-col justify-between bg-[var(--deal-bg,#fff)] p-[7.5cqw] text-[var(--deal-ink,#0a0a0b)] [container-type:size]">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-[1.6cqw] rounded-full border border-current/15 bg-current/[0.06] px-[2.6cqw] py-[1cqw] font-mono text-[2.8cqw] font-medium tracking-[0.14em] uppercase">
          <Icon
            className="h-[3.1cqw] w-[3.1cqw] opacity-80"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{step}</span>
        </span>
      </div>

      <div className="flex flex-col gap-[2.2cqw]">
        <h3 className="font-serif text-[8cqw] font-semibold leading-none tracking-[-0.03em]">
          {title}
        </h3>
        <p className="max-w-[94%] text-[3.8cqw] leading-[1.35] text-[var(--deal-mute,#52525b)]">
          {line}
        </p>
      </div>
    </div>
  ),
}));

export function CardDealSection() {
  return (
    <CardDeal
      cards={CARDS}
      tint="#0032ff"
      tintInk="#ffffff"
      curl={95}
      length={3.0}
    >
      {/* Midnight cobalt bloom rising from #040a26 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#040a26]"
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: [
              "radial-gradient(ellipse 85% 60% at 50% 82%, rgba(0, 50, 255, 0.54) 0%, rgba(0, 50, 255, 0.18) 44%, transparent 76%)",
              "radial-gradient(ellipse 55% 40% at 50% 24%, rgba(39, 72, 255, 0.22) 0%, transparent 72%)",
            ].join(", "),
          }}
        />
        {/* Bottom fade smoothly transitioning into the light/dark page below */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-b from-transparent to-[#f3f5f8] sm:h-56 dark:from-transparent dark:to-[#050505]" />
      </div>

      {/* Centered overlay headline that lifts & fades smoothly as --p increases */}
      <div
        className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center will-change-transform"
        style={{
          opacity: "calc(1 - min(1, max(0, var(--p, 0) * 3.2)))",
          transform:
            "translate3d(0, calc(var(--p, 0) * -96px), 0) scale(calc(1 - var(--p, 0) * 0.08))",
        }}
      >
        <h2 className="max-w-3xl font-serif text-[36px] font-semibold leading-[1.06] tracking-[-0.03em] text-white sm:text-[54px] lg:text-[64px]">
          Four Signals, Done Right.
        </h2>
        <p className="mt-3 font-mono text-[12px] font-medium tracking-[0.18em] text-[#9db1ff] uppercase sm:text-[13px]">
          Scroll to Deal Them.
        </p>
      </div>
    </CardDeal>
  );
}

export default CardDealSection;
