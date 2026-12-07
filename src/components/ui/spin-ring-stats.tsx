"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";

export interface SpinStatCard {
  id: string;
  eyebrow: string;
  value: string;
  unit?: string;
  footer: string;
  gradient: string;
  icon: ReactNode;
  accentPath?: string;
}

export interface SpinRingStatsProps {
  eyebrow: string;
  heading: string;
  subcopy: string;
  cards: SpinStatCard[];
}

const DEFAULT_ACCENT_PATHS = [
  "M4 44 C 48 42, 74 14, 118 22 C 158 29, 182 10, 216 8",
  "M4 38 C 44 18, 86 48, 130 24 C 166 6, 192 24, 216 12",
  "M4 30 C 56 30, 82 28, 122 28 C 162 28, 184 14, 216 14",
  "M4 46 C 52 38, 92 34, 132 18 C 168 6, 194 12, 216 6",
  "M4 40 C 46 38, 90 12, 138 14 C 176 16, 196 10, 216 8",
];

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  const raw = (index - activeIndex + total) % total;
  return raw > Math.floor(total / 2) ? raw - total : raw;
}

export function SpinRingStats({
  eyebrow,
  heading,
  subcopy,
  cards,
}: SpinRingStatsProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const headingId = useId();
  const total = cards.length;

  if (total === 0) return null;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  };

  return (
    <section
      aria-labelledby={headingId}
      className="w-full overflow-x-clip bg-[#F2F2F0] dark:bg-[#0c0d10]"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        {/* Header Grid */}
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0033FF] dark:text-[#9db1ff]">
              {eyebrow}
            </p>
            <h2
              id={headingId}
              className="mt-3 text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#141416] dark:text-white sm:text-[42px] lg:text-[46px]"
            >
              {heading}
            </h2>
          </div>

          <div className="lg:col-span-5">
            <p className="text-[15px] leading-relaxed text-[#52525b] dark:text-[#a8a8a8] sm:text-[16px]">
              {subcopy}
            </p>
          </div>
        </div>

        {/* Interactive 3D Fanned Carousel ("Spin Ring") */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={heading}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="mt-12 rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F2F2F0] dark:focus-visible:ring-offset-[#0c0d10] sm:mt-14"
        >
          <div
            className="relative mx-auto flex h-[360px] w-full items-center justify-center overflow-hidden perspective-[1200px] [--ring-step:112px] sm:h-[400px] md:[--ring-step:146px] lg:[--ring-step:174px]"
            style={{ transformStyle: "preserve-3d" }}
          >
            {cards.map((card, index) => {
              const offset = getCircularOffset(index, activeIndex, total);
              const absOffset = Math.abs(offset);
              const isActive = offset === 0;
              const isVisibleInArc = absOffset <= 2;

              let transform = "translate3d(0px, 36px, -90px) scale(0.65) rotateY(0deg)";
              if (offset === 0) {
                transform = "translate3d(0px, 0px, 40px) scale(1.04) rotateY(0deg)";
              } else if (absOffset === 1) {
                transform = `translate3d(calc(${offset} * var(--ring-step)), 10px, 0px) scale(0.9) rotateY(${offset * -14}deg)`;
              } else if (absOffset === 2) {
                transform = `translate3d(calc(${offset} * var(--ring-step) * 1.84), 24px, -40px) scale(0.78) rotateY(${offset * -12}deg)`;
              }

              const zIndex = isActive ? 30 : absOffset === 1 ? 20 : absOffset === 2 ? 10 : 0;
              const path =
                card.accentPath ??
                DEFAULT_ACCENT_PATHS[index % DEFAULT_ACCENT_PATHS.length];

              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-pressed={isActive}
                  aria-label={`${card.eyebrow}: ${card.value}${card.unit ?? ""} — ${card.footer}`}
                  tabIndex={isVisibleInArc ? 0 : -1}
                  style={{
                    background: card.gradient,
                    transform,
                    zIndex,
                  }}
                  className={[
                    "group absolute flex h-[320px] w-[248px] flex-col justify-between overflow-hidden rounded-[20px] p-6 text-left text-white select-none",
                    "transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                    "ring-1 ring-inset ring-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF]",
                    "sm:h-[344px] sm:w-[238px] md:w-[252px]",
                    isActive
                      ? "cursor-default opacity-100 shadow-[0_28px_60px_-18px_rgba(20,20,22,0.45),0_4px_16px_rgba(0,0,0,0.18)]"
                      : isVisibleInArc
                        ? "cursor-pointer opacity-95 shadow-[0_18px_38px_-16px_rgba(20,20,22,0.32)] hover:opacity-100 max-sm:pointer-events-none max-sm:opacity-0"
                        : "pointer-events-none opacity-0",
                  ].join(" ")}
                >
                  {/* Tactile sheen & subtle bottom vignette for crisp white typography */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(255,255,255,0.22)_0%,transparent_55%),linear-gradient(180deg,rgba(0,0,0,0.06)_0%,transparent_42%,rgba(0,0,0,0.22)_100%)]"
                  />

                  {/* Top Row: Eyebrow + 12px Linear Lucide Icon */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/90 drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]">
                      {card.eyebrow}
                    </span>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-inset ring-white/25 backdrop-blur-xs">
                      {card.icon}
                    </span>
                  </div>

                  {/* Center: Tabular Stat Value + Thin SVG Curve Graphic */}
                  <div className="relative z-10 my-auto pt-4">
                    <div className="flex items-baseline gap-1 font-sans tabular-nums [font-feature-settings:'tnum']">
                      <span className="text-[52px] font-semibold leading-none tracking-[-0.04em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.18)] sm:text-[54px]">
                        {card.value}
                      </span>
                      {card.unit ? (
                        <span className="text-[20px] font-medium tracking-[-0.01em] text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.18)]">
                          {card.unit}
                        </span>
                      ) : null}
                    </div>

                    <svg
                      viewBox="0 0 220 52"
                      fill="none"
                      aria-hidden="true"
                      className="mt-4 h-11 w-full text-white/45"
                    >
                      <path
                        d={path}
                        stroke="currentColor"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                      />
                      <circle cx="216" cy="8" r="2.5" fill="currentColor" className="text-white/80" />
                    </svg>
                  </div>

                  {/* Bottom-left Footer */}
                  <div className="relative z-10 border-t border-white/15 pt-3.5">
                    <p className="text-[13px] font-medium leading-snug text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
                      {card.footer}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Controls: Prev / Tactile Pill Tabs / Next */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-8 sm:gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous stat card"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#141416]/15 bg-white/80 text-[#141416] transition-colors hover:border-[#0033FF] hover:text-[#0033FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#9db1ff] dark:hover:text-[#9db1ff]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2} />
            </button>

            <div
              role="tablist"
              aria-label="Select architecture metric"
              className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#141416]/10 bg-white/70 p-1 backdrop-blur-xs dark:border-white/10 dark:bg-white/5"
            >
              {cards.map((card, index) => {
                const selected = index === activeIndex;
                return (
                  <button
                    key={card.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveIndex(index)}
                    className={[
                      "rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-all duration-200 motion-reduce:transition-none",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF]",
                      selected
                        ? "bg-[#141416] text-white shadow-xs dark:bg-white dark:text-[#141416]"
                        : "text-[#52525b] hover:text-[#141416] dark:text-[#a8a8a8] dark:hover:text-white",
                    ].join(" ")}
                  >
                    <span className="hidden sm:inline">{card.eyebrow}</span>
                    <span className="sm:hidden tabular-nums">{index + 1}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next stat card"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#141416]/15 bg-white/80 text-[#141416] transition-colors hover:border-[#0033FF] hover:text-[#0033FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#9db1ff] dark:hover:text-[#9db1ff]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
