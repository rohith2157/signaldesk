"use client";

import { useState } from "react";
import { BarChart3, CheckCircle2, DollarSign, Mail, MessageSquare, Sparkles, Users } from "lucide-react";

export interface AnalyticsData {
  funnel: Array<{ label: string; count: number }>;
  kpis: {
    leadsCount: number;
    draftedCount: number;
    sentCount: number;
    repliedCount: number;
    meetingsCount: number;
    replyRatePct: number;
    costUsd: number;
  };
  heatmap: Array<{ date: string; count: number }>;
  topWinningTags: Array<{ tag: string; matches: number; sentOrReplied: number }>;
  stageBreakdown: Array<{ stage: string; count: number }>;
}

export function AnalyticsClient({ initialData }: { initialData: AnalyticsData }) {
  const [data] = useState<AnalyticsData>(initialData);
  const maxFunnel = Math.max(1, ...data.funnel.map((f) => f.count));
  const maxHeat = Math.max(1, ...data.heatmap.map((h) => h.count));

  // Group 84 days into 12 columns x 7 rows for GitHub-style SVG heatmap
  const weeks: Array<Array<{ date: string; count: number }>> = [];
  for (let w = 0; w < 12; w++) {
    weeks.push(data.heatmap.slice(w * 7, w * 7 + 7));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
            Outreach Telemetry &amp; Conversion Funnel
          </span>
          <h1 className="mt-1 font-serif text-[30px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
            Analytics
          </h1>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-3.5 py-1.5 text-[12px] font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
          <DollarSign className="h-3.5 w-3.5" />
          <span>$0.00 / 1,000 Founders Verified &amp; Drafted</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: "Ranked Leads", val: data.kpis.leadsCount, icon: Users },
          { label: "Drafts Prepared", val: data.kpis.draftedCount, icon: Sparkles },
          { label: "Emails Sent", val: data.kpis.sentCount, icon: Mail },
          { label: "Replies Logged", val: `${data.kpis.repliedCount} (${data.kpis.replyRatePct}%)`, icon: MessageSquare },
          { label: "Meetings Booked", val: data.kpis.meetingsCount, icon: CheckCircle2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-[14px] border border-[#e6e9ee] bg-white p-4 dark:border-[#2a2a2a] dark:bg-[#111111]"
            >
              <div className="flex items-center justify-between text-[12px] font-medium text-[#5f6672] dark:text-[#a8a8a8]">
                <span>{kpi.label}</span>
                <Icon className="h-4 w-4 text-[#0032ff] dark:text-[#9db1ff]" />
              </div>
              <div className="mt-2 font-mono text-[24px] font-semibold tnum text-[#14171c] dark:text-white">
                {kpi.val}
              </div>
            </div>
          );
        })}
      </div>

      {/* SVG Daily Outreach Heatmap + Conversion Funnel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#14171c] dark:text-white">
                Daily Outreach Activity Heatmap
              </h2>
              <p className="text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                Last 12 weeks of PostgreSQL OutreachEvent telemetry
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#0032ff] dark:text-[#9db1ff]">84d SVG</span>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 360 155" className="w-full max-w-[460px] h-auto" aria-label="Daily outreach heatmap">
              {weeks.map((week, wIdx) =>
                week.map((day, dIdx) => {
                  const intensity = day.count === 0 ? 0 : Math.min(1, day.count / maxHeat);
                  const fill =
                    intensity === 0
                      ? "#eef1f5"
                      : intensity < 0.35
                        ? "#c7d4ff"
                        : intensity < 0.7
                          ? "#5c7cff"
                          : "#0032ff";
                  return (
                    <rect
                      key={day.date}
                      x={wIdx * 28 + 12}
                      y={dIdx * 20 + 8}
                      width="20"
                      height="15"
                      rx="4"
                      fill={fill}
                      className="dark:opacity-90"
                    >
                      <title>{`${day.date}: ${day.count} outreach events`}</title>
                    </rect>
                  );
                })
              )}
            </svg>
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="lg:col-span-6 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#14171c] dark:text-white">
                Conversion Funnel
              </h2>
              <p className="text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                Leads → Drafted → Sent → Replied → Meetings
              </p>
            </div>
            <BarChart3 className="h-4 w-4 text-[#0032ff] dark:text-[#9db1ff]" />
          </div>

          <div className="space-y-3">
            {data.funnel.map((step) => {
              const pct = Math.max(4, Math.round((step.count / maxFunnel) * 100));
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold text-[#14171c] dark:text-white">{step.label}</span>
                    <span className="font-mono font-semibold tnum text-[#0032ff] dark:text-[#9db1ff]">
                      {step.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#eef1f5] dark:bg-[#1b1f2a] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0032ff] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Winning Connection Tags & Stage Distribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
          <h2 className="text-[15px] font-semibold text-[#14171c] dark:text-white mb-3">
            Top Winning Connection Tags
          </h2>
          {data.topWinningTags.length === 0 ? (
            <p className="text-[13px] text-[#5f6672]">No shared connection tags matched yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {data.topWinningTags.map((t) => (
                <div
                  key={t.tag}
                  className="flex items-center justify-between rounded-[10px] border border-[#e6e9ee] bg-[#f3f5f8]/60 px-3.5 py-2.5 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                >
                  <span className="text-[13px] font-semibold text-[#0032ff] dark:text-[#9db1ff] truncate pr-2">
                    • {t.tag}
                  </span>
                  <span className="font-mono text-[11.5px] text-[#5f6672] dark:text-[#a8a8a8] tnum shrink-0">
                    {t.matches} matched · {t.sentOrReplied} pitched
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
          <h2 className="text-[15px] font-semibold text-[#14171c] dark:text-white mb-3">
            Startup Stage Focus
          </h2>
          <div className="space-y-2">
            {data.stageBreakdown.map((s) => (
              <div
                key={s.stage}
                className="flex items-center justify-between rounded-[9px] border border-[#e6e9ee] px-3 py-2 text-[12.5px] dark:border-[#2a2a2a]"
              >
                <span className="font-semibold text-[#14171c] dark:text-white">{s.stage}</span>
                <span className="font-mono font-semibold text-[#0032ff] dark:text-[#9db1ff] tnum">
                  {s.count} founders
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
