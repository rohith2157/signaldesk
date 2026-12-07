"use client";

import { FileText, Send, ShieldCheck, Sparkles } from "lucide-react";
import { CardDeal, type DealCard } from "@/components/ui/card-deal";

const ITEMS = [
  {
    step: "01",
    title: "Parse",
    line: "Extract 3-facet semantic vectors and clean academic metadata from any PDF resume in under a second.",
    Icon: FileText,
  },
  {
    step: "02",
    title: "Rank",
    line: "Score 64 Seed & Series A founders using IDF rarity overlap and mutual ecosystem signals.",
    Icon: Sparkles,
  },
  {
    step: "03",
    title: "Verify",
    line: "Validate founder domains with pattern synthesis and live DNS MX checks at $0.00 per 1,000 leads.",
    Icon: ShieldCheck,
  },
  {
    step: "04",
    title: "Send",
    line: "Craft strictly grounded [ai.connection] notes and verify delivery safely in Cloud Safe-Send.",
    Icon: Send,
  },
] as const;

const CARDS: DealCard[] = ITEMS.map(({ step, title, line, Icon }) => ({
  label: `${step} ${title}: ${line}`,
  content: (
    <div className="flex h-full w-full flex-col justify-between bg-[var(--deal-bg,#ffffff)] p-6 sm:p-8 text-[var(--deal-ink,#0a0a0b)]">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-sans text-[28px] sm:text-[38px] lg:text-[44px] font-semibold leading-none tracking-[-0.035em]">
          {title}
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full border border-current/15 bg-current/[0.05] px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.12em] opacity-80">
          <Icon className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
          <span>{step}</span>
        </span>
      </div>

      <p className="max-w-[84%] text-[13.5px] sm:text-[15.5px] leading-[1.42] font-medium text-[var(--deal-mute,#52525b)] line-clamp-2">
        {line}
      </p>
    </div>
  ),
}));

export function CardDealSection() {
  return (
    <CardDeal
      cards={CARDS}
      tint="#0032ff"
      tintInk="#ffffff"
      curl={75}
      length={1.65}
      aspect={0.62}
      radius={24}
    >
      {/* Midnight cobalt bloom rising from #040a26 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#040a26]"
      >
        <div
          className="absolute inset-0"
          style={{
            opacity: "calc(0.12 + var(--form) * 0.88)",
            backgroundImage: [
              "radial-gradient(ellipse 85% 60% at 50% 82%, rgba(0, 50, 255, 0.56) 0%, rgba(0, 50, 255, 0.2) 44%, transparent 76%)",
              "radial-gradient(ellipse 55% 40% at 50% 24%, rgba(39, 72, 255, 0.22) 0%, transparent 72%)",
            ].join(", "),
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-b from-transparent to-[#f3f5f8] sm:h-56 dark:from-transparent dark:to-[#050505]" />
      </div>

      {/* Centered overlay headline rising and blurring away smoothly on scroll */}
      <div
        className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center will-change-transform"
        style={{
          opacity: "clamp(0, 1 - (var(--p, 0) - 0.01) * 10, 1)",
          transform: "translate3d(0, calc(clamp(0, var(--p, 0) - 0.01, 0.12) * -42svh), 0)",
        }}
      >
        <h2 className="max-w-3xl font-serif text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] text-white sm:text-[54px] lg:text-[64px]">
          Four Signals, Done Right.
        </h2>
        <p className="mt-3 font-mono text-[12px] font-medium tracking-[0.18em] text-[#9db1ff] uppercase sm:text-[13px]">
          Scroll to Deal Them.
        </p>
      </div>
    </CardDeal>
  );
}
