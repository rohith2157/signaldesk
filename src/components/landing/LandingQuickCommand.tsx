"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Menu, Search, X } from "lucide-react";

const JUMP_ITEMS = [
  { label: "Top Hero & Live Demo", hint: "Section · Overview", href: "#top" },
  { label: "5 Core Numbers (Spin Ring)", hint: "Architecture · Metrics", href: "#numbers" },
  { label: "Four Signals Deck (Card Deal)", hint: "Workflow · Parse → Send", href: "#workflow-deck" },
  { label: "3-Step Recruiting Engine", hint: "Interactive Showcase", href: "#how" },
  { label: "$0.00 Open-Source Stack", hint: "Architecture · Verified", href: "#stack" },
  { label: "India Hubs & FAQ", hint: "Bengaluru · Hyderabad · Delhi", href: "#reach" },
  { label: "Launch Demo Workspace", hint: "Workspace · /app/people", href: "/login" },
  { label: "Upload Your PDF Resume", hint: "Onboarding · /register", href: "/register" },
];

export function LandingQuickCommand() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return JUMP_ITEMS;
    return JUMP_ITEMS.filter(
      (i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)
    );
  }, [query]);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery("");
    if (href === "#top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (href.startsWith("#")) {
      document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    router.push(href);
  };

  return (
    <>
      {/* Floating designs.here-inspired Bottom Search Pill */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open quick navigation search"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-3 rounded-[10px] border border-white/15 bg-[#171717]/95 px-3.5 py-2 text-[12.5px] font-medium text-white shadow-[0_14px_34px_-10px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:bg-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563FF]"
      >
        <Menu className="h-3.5 w-3.5 text-white/70" strokeWidth={2} />
        <span>Search</span>
        <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10.5px] text-white/85">
          /
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-24 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-[14px] border border-[#171717]/15 bg-white shadow-2xl dark:border-[#2a2a2a] dark:bg-[#111111]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-[#e5e7eb] px-4 py-3 dark:border-[#2a2a2a]">
              <Search className="h-4 w-4 text-[#5c5c5c]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to workflow section, stack, or workspace..."
                className="flex-1 bg-transparent text-[13.5px] text-[#171717] placeholder:text-[#737373] focus:outline-none dark:text-white"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-[#5c5c5c] hover:text-[#171717] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {filtered.map((item) => (
                <button
                  key={item.href + item.label}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="flex w-full items-center justify-between rounded-[9px] px-3 py-2.5 text-left hover:bg-[#F7F7F6] dark:hover:bg-[#1b1f2a] cursor-pointer"
                >
                  <div>
                    <div className="text-[13px] font-semibold text-[#171717] dark:text-white">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#5c5c5c] dark:text-[#a8a8a8]">
                      {item.hint}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#2563FF]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
