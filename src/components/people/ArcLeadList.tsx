"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Check, ExternalLink, MapPin, ShieldCheck, Sparkles, Zap } from "lucide-react";
import type { PeopleMatchRow } from "./FounderProfileDrawer";

export function ArcLeadList({
  rows,
  selectedIds,
  onToggleSelect,
  onInspect,
  onGenerateSingle,
}: {
  rows: PeopleMatchRow[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onInspect: (row: PeopleMatchRow) => void;
  onGenerateSingle: (id: string) => void;
}) {
  const featured = useMemo(() => rows.slice(0, 12), [rows]);
  const [activeIdx, setActiveIdx] = useState(0);

  if (featured.length === 0) return null;

  const safeIdx = Math.min(activeIdx, featured.length - 1);
  const current = featured[safeIdx];
  const scorePct = Math.round(current.totalScore * 100);
  const isSelected = selectedIds.has(current.id);

  // Visible window of up to 7 titles turning cleanly along an arc around safeIdx
  const windowHalf = 3;
  const visibleWindow = featured
    .map((row, idx) => ({ row, idx, offset: idx - safeIdx }))
    .filter((item) => Math.abs(item.offset) <= windowHalf);

  return (
    <section
      aria-label="Ranked Founder Arc Spotlight"
      className="rounded-[16px] border border-[#e4e4e7] bg-white p-4 sm:p-5 shadow-xs dark:border-[#2a2a2a] dark:bg-[#111111]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
            <Sparkles className="h-3 w-3" strokeWidth={2} />
            Arc Lead Spotlight
          </span>
          <span className="text-[12px] text-[#52525b] dark:text-[#a8a8a8]">
            Top {featured.length} ranked matches · Click or hover any founder along the arc
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#5f6672] dark:text-[#a8a8a8]">
          <button
            type="button"
            onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            disabled={safeIdx === 0}
            className="rounded-full border border-[#e4e4e7] px-2.5 py-0.5 hover:border-[#0032ff] disabled:opacity-40 dark:border-[#2a2a2a] cursor-pointer"
          >
            Prev
          </button>
          <span className="px-1.5 tnum">
            {safeIdx + 1} / {featured.length}
          </span>
          <button
            type="button"
            onClick={() => setActiveIdx((i) => Math.min(featured.length - 1, i + 1))}
            disabled={safeIdx >= featured.length - 1}
            className="rounded-full border border-[#e4e4e7] px-2.5 py-0.5 hover:border-[#0032ff] disabled:opacity-40 dark:border-[#2a2a2a] cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-center">
        {/* Left: Arc List of Ranked Founders */}
        <div className="lg:col-span-5 relative py-2 pl-2 pr-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-3 bottom-3 w-12 rounded-r-full border-r border-dashed border-[#e4e4e7] dark:border-[#2a2a2a]"
          />
          <div className="space-y-1.5">
            {visibleWindow.map(({ row, idx, offset }) => {
              const abs = Math.abs(offset);
              // Trigonometric curve turning along a horizontal arc
              const arcIndentPx = Math.round((1 - Math.cos((offset / 3.4) * (Math.PI / 2))) * 26);
              const isActive = idx === safeIdx;
              const opacity = isActive ? 1 : abs === 1 ? 0.86 : abs === 2 ? 0.68 : 0.5;

              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  style={{
                    marginLeft: `${arcIndentPx}px`,
                    opacity,
                  }}
                  className={`flex w-[calc(100%-26px)] items-center justify-between gap-2 rounded-full px-3.5 py-2 text-left transition-all duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032ff] ${
                    isActive
                      ? "bg-[#0032ff] text-white shadow-sm scale-[1.01]"
                      : "bg-[#fafafa] text-[#09090b] hover:bg-[#eef2ff] dark:bg-[#1b1f2a] dark:text-[#f5f5f5] dark:hover:bg-[#172452]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex h-5 min-w-[26px] items-center justify-center rounded-full px-1.5 font-mono text-[10.5px] font-semibold tnum shrink-0 ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-[#e4e4e7] text-[#52525b] dark:bg-[#2a2a2a] dark:text-[#a8a8a8]"
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <span className="truncate text-[13px] font-semibold">{row.founder.fullName}</span>
                  </div>
                  <span
                    className={`truncate text-[11.5px] shrink-0 max-w-[115px] ${
                      isActive ? "text-white/85" : "text-[#5f6672] dark:text-[#a8a8a8]"
                    }`}
                  >
                    {row.startup.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Lead Signal Preview Panel */}
        <div className="lg:col-span-7 rounded-[14px] border border-[#e4e4e7] bg-[#fafafa] p-5 transition-all duration-200 ease-out dark:border-[#2a2a2a] dark:bg-[#171920]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e4e4e7] pb-3.5 dark:border-[#2a2a2a]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#0032ff] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white tnum">
                  Rank #{current.rank} · {scorePct}% Fit
                </span>
                <span className="rounded-full border border-[#e4e4e7] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#52525b] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8]">
                  {current.startup.sector} · {current.startup.stage}
                </span>
                {current.founder.city && (
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                    <MapPin className="h-3 w-3" />
                    {current.founder.city}
                  </span>
                )}
              </div>
              <h3 className="mt-2 font-serif text-[23px] font-semibold leading-tight text-[#09090b] dark:text-white">
                {current.founder.fullName}
              </h3>
              <p className="mt-0.5 text-[13px] text-[#52525b] dark:text-[#a8a8a8]">
                {current.founder.roleTitle} at{" "}
                <span className="font-semibold text-[#09090b] dark:text-white">{current.startup.name}</span>
                {current.startup.acceleratorBatch ? ` · ${current.startup.acceleratorBatch}` : ""}
              </p>
            </div>

            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-1 font-mono text-[11.5px] font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {current.founder.emailConfidence}% Verified
              </span>
              {current.founder.email && (
                <div className="mt-1 font-mono text-[11px] text-[#5f6672] dark:text-[#a8a8a8]">
                  {current.founder.email}
                </div>
              )}
            </div>
          </div>

          <p className="mt-3 text-[13px] leading-relaxed text-[#52525b] dark:text-[#d4d4d8] line-clamp-2">
            {current.founder.bioSummary}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {current.primaryTie && (
              <span className="rounded-full bg-[#eef2ff] px-2.5 py-1 text-[11.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                • Shared Tie: {current.primaryTie}
              </span>
            )}
            <span className="rounded-full border border-[#e4e4e7] bg-white px-2.5 py-1 font-mono text-[11px] text-[#52525b] tnum dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8]">
              IDF Rarity {(current.rarityOverlapScore * 100).toFixed(0)}% · Semantic {(current.semanticScore * 100).toFixed(0)}%
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e4e4e7]/70 dark:border-[#2a2a2a]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onInspect(current)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#09090b] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#27272a] dark:bg-white dark:text-[#09090b] dark:hover:bg-[#e4e4e7] transition-colors cursor-pointer"
              >
                <span>Open Full Signal</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onGenerateSingle(current.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0032ff] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0028cc] transition-colors cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Draft Grounded Email</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleSelect(current.id)}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#0032ff] bg-[#eef2ff] text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
                    : "border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0032ff]/50 dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8]"
                }`}
              >
                {isSelected && <Check className="h-3.5 w-3.5" />}
                <span>{isSelected ? "Selected" : "Select"}</span>
              </button>
            </div>

            {current.startup.websiteUrl && (
              <a
                href={current.startup.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#5f6672] hover:text-[#0032ff] dark:text-[#a8a8a8]"
              >
                <span>{current.startup.domain}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
