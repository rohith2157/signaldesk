"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getCoreRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  useLegacyTable,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowUpDown,
  CheckSquare,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Zap,
} from "lucide-react";
import { FounderProfileDrawer, type PeopleMatchRow } from "./FounderProfileDrawer";
import { ScoreBreakdownPopover } from "./ScoreBreakdownPopover";
import { ArcLeadList } from "./ArcLeadList";

const columnHelper = legacyCreateColumnHelper<PeopleMatchRow>();

const STAGE_LABELS: Record<string, string> = {
  PRE_SEED: "Pre-Seed",
  SEED: "Seed",
  SERIES_A: "Series A",
  SERIES_B_PLUS: "Series B+",
  GROWTH: "Growth",
  BOOTSTRAPPED: "Bootstrapped",
};

export function PeopleDirectoryClient({
  initialMatches,
  userSummary,
}: {
  initialMatches: PeopleMatchRow[];
  userSummary: { fullName: string; school: string | null };
}) {
  const router = useRouter();
  const scrollParentRef = useRef<HTMLDivElement | null>(null);

  const [matches, setMatches] = useState<PeopleMatchRow[]>(initialMatches);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerRow, setDrawerRow] = useState<PeopleMatchRow | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("ALL");
  const [sector, setSector] = useState("ALL");
  const [stage, setStage] = useState("ALL");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [hideExecs, setHideExecs] = useState(true);

  const [recomputing, setRecomputing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [showArc, setShowArc] = useState(true);

  const fetchMatches = useCallback(async () => {
    const res = await fetch("/api/matches?hideExecs=false");
    const data = (await res.json()) as { ok?: boolean; matches?: PeopleMatchRow[] };
    if (data.ok && data.matches) {
      setMatches(data.matches);
    }
  }, []);

  useEffect(() => {
    if (initialMatches.length === 0) {
      void fetchMatches();
    }
  }, [initialMatches.length, fetchMatches]);

  const cities = useMemo(
    () => Array.from(new Set(matches.map((m) => m.startup.city).filter(Boolean))).sort(),
    [matches]
  );
  const sectors = useMemo(
    () => Array.from(new Set(matches.map((m) => m.startup.sector).filter(Boolean))).sort(),
    [matches]
  );
  const stages = useMemo(
    () => Array.from(new Set(matches.map((m) => m.startup.stage).filter(Boolean))),
    [matches]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matches.filter((m) => {
      if (hideExecs && (m.founder.isExecutiveHidden || m.founder.seniorityTier >= 3)) return false;
      if (verifiedOnly && m.founder.emailConfidence < 80) return false;
      if (city !== "ALL" && m.startup.city !== city) return false;
      if (sector !== "ALL" && m.startup.sector !== sector) return false;
      if (stage !== "ALL" && m.startup.stage !== stage) return false;
      if (q) {
        const hay = [
          m.founder.fullName,
          m.founder.roleTitle,
          m.startup.name,
          m.startup.sector,
          m.startup.city,
          m.primaryTie || "",
          m.startup.techStack.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, hideExecs, verifiedOnly, city, sector, stage, search]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectTopUncontacted = (n: number) => {
    const eligible = filteredRows
      .filter((r) => !r.lastContactedAt && !["SENT", "REPLIED", "MEETING_BOOKED", "COMPLETED"].includes(r.pipelineStage))
      .slice(0, n)
      .map((r) => r.id);
    setSelectedIds(new Set(eligible));
  };

  const handleQueueDrafts = async (ids: string[]) => {
    if (ids.length === 0) return;
    setGenerating(true);
    setBanner(null);
    try {
      const res = await fetch("/api/drafts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchIds: ids }),
      });
      const data = (await res.json()) as { ok?: boolean; queuedCount?: number; error?: string };
      if (!res.ok || !data.ok) {
        setBanner(data.error || "Failed to queue drafts.");
        return;
      }
      router.push("/app/inbox");
      router.refresh();
    } finally {
      setGenerating(false);
    }
  };

  const handleRecompute = async () => {
    setRecomputing(true);
    setBanner(null);
    try {
      const res = await fetch("/api/matches/recompute", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; count?: number; durationMs?: number };
      if (data.ok) {
        await fetchMatches();
        setBanner(`Recomputed ${data.count} bilateral matches in ${data.durationMs} ms.`);
      }
    } finally {
      setRecomputing(false);
    }
  };

  const handleSyncStartups = async () => {
    setSyncing(true);
    setBanner(null);
    try {
      const res = await fetch("/api/startups/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeLiveWeb: true }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: { totalStartups: number; totalFounders: number; ycIndiaUpserted: number; hnUpserted: number };
      };
      if (data.ok && data.summary) {
        await handleRecompute();
        setBanner(
          `Synced ${data.summary.totalStartups} startups & ${data.summary.totalFounders} founders (YC +${data.summary.ycIndiaUpserted}, HN +${data.summary.hnUpserted}).`
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  const columns = useMemo(
    (): LegacyColumnDef<PeopleMatchRow, unknown>[] => [
      columnHelper.display({
        id: "select",
        size: 44,
        header: () => {
          const allSelected =
            filteredRows.length > 0 && filteredRows.every((r) => selectedIds.has(r.id));
          return (
            <button
              type="button"
              onClick={() => {
                if (allSelected) setSelectedIds(new Set());
                else setSelectedIds(new Set(filteredRows.map((r) => r.id)));
              }}
              aria-label="Select all visible founders"
              className="flex items-center justify-center text-[#5f6672] hover:text-[#0032ff] cursor-pointer"
            >
              {allSelected ? (
                <CheckSquare className="h-4 w-4 text-[#0032ff]" />
              ) : (
                <Square className="h-4 w-4" />
              )}
            </button>
          );
        },
        cell: ({ row }) => {
          const checked = selectedIds.has(row.original.id);
          return (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleSelect(row.original.id);
              }}
              aria-label={`Select ${row.original.founder.fullName}`}
              className="flex items-center justify-center text-[#5f6672] hover:text-[#0032ff] cursor-pointer"
            >
              {checked ? (
                <CheckSquare className="h-4 w-4 text-[#0032ff] dark:text-[#9db1ff]" />
              ) : (
                <Square className="h-4 w-4" />
              )}
            </button>
          );
        },
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
      columnHelper.accessor("rank", {
        header: "Rank",
        size: 74,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[12px] font-semibold tnum text-[#5f6672] dark:text-[#a8a8a8]">
                #{info.getValue()}
              </span>
              <ScoreBreakdownPopover
                rank={row.rank}
                totalScore={row.totalScore}
                semanticScore={row.semanticScore}
                rarityOverlapScore={row.rarityOverlapScore}
                hiringIntentScore={row.hiringIntentScore}
                stagePropensityScore={row.stagePropensityScore}
                rrfScore={row.rrfScore}
                signals={Array.isArray(row.matchedSignals) ? row.matchedSignals : []}
              />
            </div>
          );
        },
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
      columnHelper.accessor((r) => r.founder.fullName, {
        id: "person",
        header: "Person",
        size: 195,
        cell: ({ row }) => (
          <div className="min-w-0 overflow-hidden">
            <div className="font-semibold text-[13.5px] text-[#14171c] dark:text-white truncate">
              {row.original.founder.fullName}
            </div>
            <div className="text-[11px] text-[#5f6672] dark:text-[#a8a8a8] truncate">
              {row.original.founder.archetype || "Startup Builder"}
            </div>
          </div>
        ),
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
      columnHelper.accessor((r) => r.founder.roleTitle, {
        id: "role",
        header: "Role",
        size: 185,
        cell: ({ getValue }) => {
          const val = (getValue() as string) || "";
          return (
            <span
              title={val}
              className="block w-full text-[12.5px] text-[#5f6672] dark:text-[#a8a8a8] truncate"
            >
              {val}
            </span>
          );
        },
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
      columnHelper.accessor((r) => r.startup.name, {
        id: "startup",
        header: "Startup",
        size: 215,
        cell: ({ row }) => {
          const s = row.original.startup;
          return (
            <div className="min-w-0 overflow-hidden">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-semibold text-[13px] text-[#14171c] dark:text-white truncate">
                  {s.name}
                </span>
                <span className="rounded bg-[#eef1f5] px-1.5 py-0.5 text-[10px] font-semibold text-[#14171c] dark:bg-[#1b1f2a] dark:text-[#f5f5f5] shrink-0">
                  {STAGE_LABELS[s.stage] || s.stage}
                </span>
              </div>
              <div className="text-[11px] text-[#5f6672] dark:text-[#a8a8a8] truncate">
                {s.sector}
                {s.acceleratorBatch ? ` · ${s.acceleratorBatch}` : ""}
              </div>
            </div>
          );
        },
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
      columnHelper.accessor((r) => r.startup.city, {
        id: "city",
        header: "City",
        size: 115,
        cell: ({ getValue }) => (
          <span className="block w-full text-[12.5px] text-[#5f6672] dark:text-[#a8a8a8] truncate">
            {getValue() as string}
          </span>
        ),
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
      columnHelper.accessor("primaryTie", {
        id: "connection",
        header: "Connection",
        size: 245,
        cell: ({ row }) => {
          const tie = row.original.primaryTie;
          const extra = Math.max(0, row.original.tieCount - 1);
          return (
            <div className="flex items-center gap-1.5 min-w-0">
              {tie ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0032ff] truncate dark:bg-[#172452] dark:text-[#9db1ff]">
                  <span>• {tie}</span>
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#eef1f5] px-2.5 py-0.5 text-[11px] font-medium text-[#5f6672] truncate dark:bg-[#1b1f2a] dark:text-[#a8a8a8]">
                  {row.original.startup.sector} Fit
                </span>
              )}
              {extra > 0 && (
                <span className="rounded-full border border-[#e6e9ee] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#5f6672] shrink-0 dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8]">
                  +{extra}
                </span>
              )}
            </div>
          );
        },
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
      columnHelper.accessor((r) => r.founder.emailConfidence, {
        id: "email",
        header: "Verified Email",
        size: 155,
        cell: ({ row }) => {
          const f = row.original.founder;
          const conf = f.emailConfidence;
          return (
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tnum ${
                  conf >= 85
                    ? "bg-[#ecfdf5] text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                    : conf >= 65
                      ? "bg-[#fff5df] text-[#a8720d] dark:bg-[#362a15] dark:text-[#f1bc62]"
                      : "bg-[#eef1f5] text-[#5f6672] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]"
                }`}
              >
                <ShieldCheck className="h-3 w-3" />
                {conf}%
              </span>
              <span className="text-[11px] font-mono text-[#5f6672] dark:text-[#a8a8a8] truncate max-w-[85px]">
                {f.emailStatus === "SMTP_VERIFIED"
                  ? "SMTP"
                  : f.emailStatus === "GITHUB_COMMIT_VERIFIED"
                    ? "GH Patch"
                    : "MX"}
              </span>
            </div>
          );
        },
      }) as LegacyColumnDef<PeopleMatchRow, unknown>,
    ],
    [filteredRows, selectedIds, toggleSelect]
  );

  const table = useLegacyTable({
    data: filteredRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const { rows } = table.getRowModel();

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 58,
    overscan: 10,
  });

  return (
    <div className="space-y-4">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
              Step 2 · Ranked Indian Founders
            </span>
            <span className="font-mono text-[12px] text-[#5f6672] dark:text-[#a8a8a8] tnum">
              {filteredRows.length} ranked for {userSummary.fullName}
              {userSummary.school ? ` (${userSummary.school})` : ""}
            </span>
          </div>
          <h1 className="mt-1.5 font-serif text-[30px] font-semibold leading-tight text-[#14171c] dark:text-[#f5f5f5]">
            People
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectTopUncontacted(10)}
            className="rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white cursor-pointer"
          >
            Select Top 10 Uncontacted
          </button>
          <button
            type="button"
            onClick={() => selectTopUncontacted(25)}
            className="rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white cursor-pointer"
          >
            Select Top 25
          </button>
          <button
            type="button"
            onClick={handleRecompute}
            disabled={recomputing}
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12.5px] font-medium text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8] cursor-pointer"
          >
            {recomputing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            <span>Recompute</span>
          </button>
          <button
            type="button"
            onClick={handleSyncStartups}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12.5px] font-medium text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8] cursor-pointer"
          >
            {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>Live Sync YC/HN</span>
          </button>
          <button
            type="button"
            onClick={() => setShowArc((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-[9px] border px-3 py-2 text-[12.5px] font-semibold transition-colors cursor-pointer ${
              showArc
                ? "border-[#0032ff]/35 bg-[#e9edff]/70 text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
                : "border-[#e6e9ee] bg-white text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{showArc ? "Hide Arc Spotlight" : "Arc Spotlight"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleQueueDrafts(Array.from(selectedIds))}
            disabled={selectedIds.size === 0 || generating}
            data-testid="generate-drafts-btn"
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0028cc] disabled:opacity-50 transition-all cursor-pointer"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            <span>Generate Drafts ({selectedIds.size})</span>
          </button>
        </div>
      </div>

      {banner && (
        <div className="rounded-[10px] border border-[#0032ff]/25 bg-[#e9edff]/70 px-4 py-2.5 text-[13px] font-medium text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
          {banner}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[#e6e9ee] bg-white p-3 dark:border-[#2a2a2a] dark:bg-[#111111]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#99a0ab]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search founder, startup, niche tech, or shared tie..."
            className="w-full rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8]/60 pl-9 pr-3 py-1.5 text-[13px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
          />
        </div>

        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8]/60 px-2.5 py-1.5 text-[12.5px] font-medium text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
        >
          <option value="ALL">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          className="rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8]/60 px-2.5 py-1.5 text-[12.5px] font-medium text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
        >
          <option value="ALL">All Sectors</option>
          {sectors.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8]/60 px-2.5 py-1.5 text-[12.5px] font-medium text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
        >
          <option value="ALL">All Stages</option>
          {stages.map((st) => (
            <option key={st} value={st}>
              {STAGE_LABELS[st] || st}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e6e9ee] px-2.5 py-1.5 text-[12px] font-medium text-[#5f6672] dark:border-[#2a2a2a] dark:text-[#a8a8a8] cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="accent-[#0032ff]"
          />
          <span>Verified Only (80%+)</span>
        </label>

        <label className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e6e9ee] px-2.5 py-1.5 text-[12px] font-medium text-[#5f6672] dark:border-[#2a2a2a] dark:text-[#a8a8a8] cursor-pointer">
          <input
            type="checkbox"
            checked={hideExecs}
            onChange={(e) => setHideExecs(e.target.checked)}
            className="accent-[#0032ff]"
          />
          <span>Hide Senior Execs</span>
        </label>

        {(search || city !== "ALL" || sector !== "ALL" || stage !== "ALL" || verifiedOnly || !hideExecs) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCity("ALL");
              setSector("ALL");
              setStage("ALL");
              setVerifiedOnly(false);
              setHideExecs(true);
            }}
            className="rounded-[8px] border border-[#0032ff]/30 bg-[#e9edff]/70 px-2.5 py-1.5 text-[12px] font-semibold text-[#0032ff] hover:bg-[#e9edff] dark:bg-[#172452] dark:text-[#9db1ff] cursor-pointer"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Arc Lead Spotlight (Interactive Curved Rail + Lead Preview) */}
      {showArc && filteredRows.length > 0 && (
        <ArcLeadList
          rows={filteredRows}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onInspect={(row) => setDrawerRow(row)}
          onGenerateSingle={(id) => void handleQueueDrafts([id])}
        />
      )}

      {/* Virtualized @tanstack/react-table + @tanstack/react-virtual Table */}
      <div className="rounded-[14px] border border-[#e6e9ee] bg-white overflow-hidden shadow-xs dark:border-[#2a2a2a] dark:bg-[#111111]">
        <div
          ref={scrollParentRef}
          className="h-[600px] overflow-auto relative"
        >
          <div style={{ minWidth: "1180px" }}>
            {/* Sticky Flex Header */}
            <div className="sticky top-0 z-10 border-b border-[#e6e9ee] bg-[#eef1f5] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]">
              {table.getHeaderGroups().map((hg) => (
                <div key={hg.id} style={{ display: "flex", width: "100%" }}>
                  {hg.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    return (
                      <div
                        key={header.id}
                        style={{
                          width: header.getSize(),
                          flex: header.id === "connection" || header.id === "startup" ? "1 1 0%" : `0 0 ${header.getSize()}px`,
                          minWidth: 0,
                        }}
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        className={`flex items-center gap-1 px-3 py-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8] ${
                          canSort ? "cursor-pointer select-none hover:text-[#14171c] dark:hover:text-white" : ""
                        }`}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Virtualized Rows Body (display: flex + translateY) */}
            {rows.length === 0 ? (
              <div className="py-16 text-center text-[14px] text-[#5f6672] dark:text-[#a8a8a8]">
                No founders match your active filters. Try clearing filters or clicking Recompute.
              </div>
            ) : (
              <div
                style={{
                  height: `${rowVirtualizer.getTotalSize()}px`,
                  position: "relative",
                  width: "100%",
                }}
              >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const row = rows[virtualRow.index];
                  const isSelected = selectedIds.has(row.original.id);
                  const isTop1 = row.original.rank === 1;

                  return (
                    <div
                      key={row.id}
                      onClick={() => setDrawerRow(row.original)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      className={`border-b border-[#e6e9ee] transition-colors cursor-pointer hover:z-20 focus-within:z-30 dark:border-[#2a2a2a] ${
                        isSelected || isTop1
                          ? "bg-[#e9edff]/65 border-l-[3px] border-l-[#0032ff] dark:bg-[#172452]/55"
                          : "hover:bg-[#f3f5f8] dark:hover:bg-[#1b1f2a]/65"
                      }`}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <div
                          key={cell.id}
                          style={{
                            width: cell.column.getSize(),
                            flex:
                              cell.column.id === "connection" || cell.column.id === "startup"
                                ? "1 1 0%"
                                : `0 0 ${cell.column.getSize()}px`,
                            minWidth: 0,
                          }}
                          className={`px-3 py-2 ${cell.column.id === "rank" ? "overflow-visible" : "overflow-hidden"}`}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Founder Profile Drawer */}
      <FounderProfileDrawer
        row={drawerRow}
        onClose={() => setDrawerRow(null)}
        onQueueDraft={(matchId) => void handleQueueDrafts([matchId])}
        onVerified={(founderId, updated) => {
          setMatches((prev) =>
            prev.map((m) =>
              m.founder.id === founderId
                ? {
                    ...m,
                    founder: {
                      ...m.founder,
                      email: updated.email,
                      emailStatus: updated.emailStatus,
                      emailConfidence: updated.emailConfidence,
                      mxHost: updated.mxHost,
                    },
                  }
                : m
            )
          );
          setDrawerRow((curr) =>
            curr && curr.founder.id === founderId
              ? {
                  ...curr,
                  founder: {
                    ...curr.founder,
                    email: updated.email,
                    emailStatus: updated.emailStatus,
                    emailConfidence: updated.emailConfidence,
                    mxHost: updated.mxHost,
                  },
                }
              : curr
          );
        }}
      />
    </div>
  );
}
