"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Sparkles, Terminal } from "lucide-react";

const FALLBACK_STEPS = [
  { pct: 10, label: "Extracting PDF text & scrubbing PII (mobile/PAN/Aadhaar)..." },
  { pct: 35, label: "Matching canonical Indian universities, cities & tech stacks..." },
  { pct: 65, label: "Computing 3-facet 384-d BGE-small embeddings..." },
  { pct: 90, label: "Scoring bilateral IDF rarity & Seed/Series A hiring intent..." },
  { pct: 100, label: "Founders ranked — opening directory..." },
];

const TILE_SEQUENCES: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8],
  [0, 1, 2, 3, 4, 8, 6, 7, 5],
  [0, 1, 2, 3, 8, 4, 6, 7, 5],
  [0, 8, 2, 3, 1, 4, 6, 7, 5],
  [8, 0, 2, 3, 1, 4, 6, 7, 5],
  [3, 0, 2, 8, 1, 4, 6, 7, 5],
];

const TILE_LABELS = ["IIT", "YC", "MX", "AI", "RRF", "IDF", "OSS", "IN"];

export function ProfilePreparingCube({
  progressPct,
  statusText,
  executionLogs = [],
  onOpenDirectory,
}: {
  progressPct: number;
  statusText?: string;
  executionLogs?: string[];
  onOpenDirectory?: () => void;
}) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrame((prev) => (prev + 1) % TILE_SEQUENCES.length);
    }, 450);
    return () => clearInterval(timer);
  }, []);

  const currentBoard = TILE_SEQUENCES[frame];
  const activeStep =
    [...FALLBACK_STEPS].reverse().find((s) => progressPct >= s.pct) ?? FALLBACK_STEPS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f3f5f8]/95 backdrop-blur-md p-4 dark:bg-[#050505]/95">
      <div className="w-full max-w-lg rounded-[20px] border border-[#e6e9ee] bg-white p-7 shadow-xl text-center dark:border-[#2a2a2a] dark:bg-[#111111]">
        {/* 3x3 Sliding Puzzle Cube */}
        <div className="mx-auto mb-5 grid h-32 w-32 grid-cols-3 gap-1.5 rounded-[14px] bg-[#eef1f5] p-2 border border-[#e6e9ee] dark:bg-[#1b1f2a] dark:border-[#2a2a2a]">
          {currentBoard.map((tileIdx, slotIdx) => {
            if (tileIdx === 8) {
              return (
                <div
                  key={`empty-${slotIdx}`}
                  className="rounded-[8px] bg-[#cfd5dd]/45 transition-all duration-300 dark:bg-[#2a2a2a]/60"
                />
              );
            }
            const isCobalt = tileIdx % 2 === 0;
            return (
              <div
                key={`tile-${tileIdx}`}
                className={`flex items-center justify-center rounded-[8px] font-mono text-[11px] font-semibold tracking-tight transition-all duration-300 shadow-xs ${
                  isCobalt
                    ? "bg-[#0032ff] text-white"
                    : "bg-white text-[#14171c] border border-[#e6e9ee] dark:bg-[#111111] dark:text-[#f5f5f5] dark:border-[#2a2a2a]"
                }`}
              >
                {TILE_LABELS[tileIdx]}
              </div>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e9edff] px-3 py-1 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>SignalDesk Live Vector &amp; RRF Pipeline</span>
        </div>

        <h2 className="mt-2.5 font-serif text-[26px] font-semibold tracking-tight text-[#14171c] dark:text-[#f5f5f5]">
          Preparing your founder map
        </h2>

        <p className="mt-1 min-h-[20px] text-[13px] font-medium text-[#5f6672] dark:text-[#a8a8a8]">
          {statusText || activeStep.label}
        </p>

        {/* Cobalt progress bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[12px] font-mono font-semibold tnum mb-1.5">
            <span className="text-[#5f6672] dark:text-[#a8a8a8]">Pipeline Progress</span>
            <span className="text-[#0032ff] dark:text-[#9db1ff]">{Math.min(100, progressPct)}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#eef1f5] dark:bg-[#1b1f2a]">
            <div
              className="h-full rounded-full bg-[#0032ff] transition-all duration-500 ease-out"
              style={{ width: `${Math.min(100, Math.max(8, progressPct))}%` }}
            />
          </div>
        </div>

        {/* Live Trace Terminal */}
        <div className="mt-5 rounded-[12px] border border-[#1e293b] bg-[#0b1330] p-3.5 text-left">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
              <Terminal className="h-3 w-3 text-[#9db1ff]" />
              Live Execution Trace
            </span>
            <span className="font-mono text-[10px] text-[#34d399]">{executionLogs.length} events</span>
          </div>
          <div className="max-h-36 overflow-y-auto space-y-1.5 font-mono text-[11px] leading-relaxed">
            {executionLogs.length === 0 ? (
              <div className="text-[#94a3b8]">&gt; Initializing PostgreSQL &amp; ranking pipeline...</div>
            ) : (
              executionLogs.map((line, i) => (
                <div key={`${i}-${line.slice(0, 20)}`} className="flex items-start gap-1.5 text-[#e2e8f0]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#34d399] shrink-0 mt-0.5" />
                  <span className="break-words">{line}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {progressPct >= 100 && onOpenDirectory && (
          <button
            type="button"
            onClick={onOpenDirectory}
            className="mt-5 w-full rounded-[10px] bg-[#0032ff] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0028cc] transition-colors cursor-pointer"
          >
            Open Ranked Founders Directory →
          </button>
        )}
      </div>
    </div>
  );
}
