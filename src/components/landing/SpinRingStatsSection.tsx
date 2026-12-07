"use client";

import { CheckCircle2, ShieldCheck, Sparkles, Users, Zap } from "lucide-react";
import { SpinRingStats, type SpinStatCard } from "@/components/ui/spin-ring-stats";

const SIGNALDESK_CARDS: SpinStatCard[] = [
  {
    id: "speed",
    eyebrow: "Parse & Match",
    value: "< 1",
    unit: "s",
    footer: "PDF to ranked founders",
    gradient: "linear-gradient(155deg, #2b59c3 0%, #0033FF 55%, #1d4ed8 100%)",
    icon: <Zap className="h-3 w-3" strokeWidth={2} />,
    accentPath: "M4 44 C 48 42, 74 14, 118 22 C 158 29, 182 10, 216 8",
  },
  {
    id: "founders",
    eyebrow: "Startup Coverage",
    value: "64",
    unit: "leads",
    footer: "Across 50 Indian startups",
    gradient: "linear-gradient(155deg, #ea6a47 0%, #DE5B33 60%, #b93815 100%)",
    icon: <Users className="h-3 w-3" strokeWidth={2} />,
    accentPath: "M4 38 C 44 18, 86 48, 130 24 C 166 6, 192 24, 216 12",
  },
  {
    id: "cost",
    eyebrow: "Zero Paid Keys",
    value: "$0.00",
    unit: "/1K",
    footer: "Full local OSS & MX stack",
    gradient: "linear-gradient(155deg, #d8c673 0%, #CBB96B 48%, #90a268 100%)",
    icon: <Sparkles className="h-3 w-3" strokeWidth={2} />,
    accentPath: "M4 30 C 56 30, 82 28, 122 28 C 162 28, 184 14, 216 14",
  },
  {
    id: "verify",
    eyebrow: "MX Deliverability",
    value: "88",
    unit: "%",
    footer: "Free pattern & DNS checks",
    gradient: "linear-gradient(155deg, #7c2d12 0%, #5c2414 55%, #27272a 100%)",
    icon: <ShieldCheck className="h-3 w-3" strokeWidth={2} />,
    accentPath: "M4 46 C 52 38, 92 34, 132 18 C 168 6, 194 12, 216 6",
  },
  {
    id: "grounding",
    eyebrow: "FActScore Guardrail",
    value: "100",
    unit: "%",
    footer: "Zero invented claims",
    gradient: "linear-gradient(155deg, #3f624d 0%, #4b6b53 55%, #1f2937 100%)",
    icon: <CheckCircle2 className="h-3 w-3" strokeWidth={2} />,
    accentPath: "M4 40 C 46 38, 90 12, 138 14 C 176 16, 196 10, 216 8",
  },
];

export function SpinRingStatsSection() {
  return (
    <SpinRingStats
      eyebrow="SIGNALDESK ARCHITECTURE"
      heading="Five numbers we built SignalDesk around."
      subcopy="Every stage of cold outreach stripped of bloat, cost, and generic fluff—engineered for real founder replies."
      cards={SIGNALDESK_CARDS}
    />
  );
}
