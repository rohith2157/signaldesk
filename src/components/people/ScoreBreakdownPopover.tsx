"use client";

import { useState } from "react";
import { BarChart2, X } from "lucide-react";

export interface MatchedSignalDisplay {
  key: string;
  category: string;
  token: string;
  weight: number;
  idf: number;
  rarityScore: number;
  userEvidence: string;
  founderEvidence: string;
}

export function ScoreBreakdownPopover({
  rank,
  totalScore,
  semanticScore,
  rarityOverlapScore,
  hiringIntentScore,
  stagePropensityScore,
  rrfScore,
  signals,
}: {
  rank: number;
  totalScore: number;
  semanticScore: number;
  rarityOverlapScore: number;
  hiringIntentScore: number;
  stagePropensityScore: number;
  rrfScore: number;
  signals: MatchedSignalDisplay[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Click to inspect RRF + IDF score breakdown"
        className="inline-flex items-center gap-1 rounded-[7px] bg-[#eef1f5] px-2 py-0.5 font-mono text-[11.5px] font-semibold tnum text-[#14171c] hover:bg-[#e9edff] hover:text-[#0032ff] dark:bg-[#1b1f2a] dark:text-[#f5f5f5] dark:hover:bg-[#172452] dark:hover:text-[#9db1ff] cursor-pointer"
      >
        <span>{Math.round(totalScore * 100)}</span>
        <BarChart2 className="h-3 w-3 opacity-70" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-[12px] border border-[#e6e9ee] bg-white p-3.5 shadow-lg text-left dark:border-[#2a2a2a] dark:bg-[#111111]">
          <div className="flex items-center justify-between border-b border-[#e6e9ee] pb-2 mb-2.5 dark:border-[#2a2a2a]">
            <span className="text-[12px] font-semibold text-[#14171c] dark:text-white">
              Rank #{rank} Score Breakdown
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[#5f6672] hover:text-[#14171c] dark:hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 font-mono text-[11px] tnum">
            <div className="flex justify-between">
              <span className="text-[#5f6672] dark:text-[#a8a8a8]">IDF Rarity (40%)</span>
              <span className="font-semibold text-[#0032ff] dark:text-[#9db1ff]">
                {(rarityOverlapScore * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5f6672] dark:text-[#a8a8a8]">3-Facet BGE Cosine (35%)</span>
              <span className="font-semibold text-[#14171c] dark:text-white">
                {(semanticScore * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5f6672] dark:text-[#a8a8a8]">Hiring Intent (15%)</span>
              <span className="font-semibold text-[#14171c] dark:text-white">
                {(hiringIntentScore * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5f6672] dark:text-[#a8a8a8]">Stage Reply Prior (10%)</span>
              <span className="font-semibold text-[#14171c] dark:text-white">
                {(stagePropensityScore * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between border-t border-[#e6e9ee] pt-1.5 dark:border-[#2a2a2a]">
              <span className="text-[#5f6672] dark:text-[#a8a8a8]">RRF (k=60)</span>
              <span className="font-semibold text-[#059669] dark:text-[#34d399]">{rrfScore.toFixed(3)}</span>
            </div>
          </div>

          {signals.length > 0 && (
            <div className="mt-2.5 border-t border-[#e6e9ee] pt-2 dark:border-[#2a2a2a]">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5f6672] mb-1">
                Top Shared Ties
              </div>
              <div className="space-y-1">
                {signals.slice(0, 3).map((s) => (
                  <div key={s.key} className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#14171c] dark:text-white truncate pr-2">
                      {s.token}
                    </span>
                    <span className="font-mono text-[#0032ff] dark:text-[#9db1ff]">
                      w={s.rarityScore.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
