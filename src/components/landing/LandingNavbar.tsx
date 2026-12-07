"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Compass, Loader2 } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { GooeyNav, useUiTheme, type GooeyNavItem } from "@/components/ui/GooeyNav";

const LANDING_NAV_ITEMS: GooeyNavItem[] = [
  { label: "Workflow", href: "#how" },
  { label: "Stack", href: "#stack" },
  { label: "India Hubs", href: "#reach" },
  { label: "FAQ", href: "#faq" },
];

export function LandingNavbar() {
  const router = useRouter();
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [activeNav, setActiveNav] = useState(0);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const uiTheme = useUiTheme();

  useEffect(() => {
    router.prefetch("/login");
    router.prefetch("/register");
    router.prefetch("/app/people");

    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 440);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [router]);

  const launchDemo = async () => {
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/auth/demo-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        router.push("/app/people");
        router.refresh();
        return;
      }
      router.push("/login");
    } catch {
      router.push("/login");
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <header
      className={[
        "fixed top-0 inset-x-0 z-50 transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
        scrolledPastHero
          ? "border-b border-[#171717]/10 bg-white/92 backdrop-blur-md shadow-2xs dark:border-[#2a2a2a] dark:bg-[#050505]/92"
          : "border-b border-transparent bg-transparent",
      ].join(" ")}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Left Brand Wordmark matching designs.here clean lockup */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-md"
        >
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-[7px] transition-colors ${
              scrolledPastHero
                ? "bg-[#2563FF] text-white"
                : "bg-white text-[#2563FF]"
            }`}
          >
            <Compass className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span
            className={`text-[15px] font-semibold tracking-[-0.02em] transition-colors ${
              scrolledPastHero
                ? "text-[#171717] dark:text-white"
                : "text-white"
            }`}
          >
            SignalDesk
          </span>
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
              scrolledPastHero
                ? "bg-[#eef2ff] text-[#2563FF] dark:bg-[#172452] dark:text-[#9db1ff]"
                : "bg-white/20 text-white"
            }`}
          >
            IN
          </span>
        </Link>

        {/* Center Navigation: clean white editorial links over blue hero, GooeyNav pill dock after scroll */}
        {scrolledPastHero ? (
          <div className="hidden md:flex items-center">
            <GooeyNav
              items={LANDING_NAV_ITEMS}
              activeIndex={activeNav}
              theme={uiTheme}
              color="#2563FF"
              activeTextColor="#ffffff"
              size="sm"
              frame={true}
              particleCount={8}
              spread={40}
              animationTime={240}
              timeVariance={70}
              gooeyness={0.5}
              wobble={0.45}
              hoverEffect={true}
              onChange={(index, item) => {
                setActiveNav(index);
                if (item.href?.startsWith("#")) {
                  document.querySelector(item.href)?.scrollIntoView({ behavior: "smooth" });
                }
              }}
            />
          </div>
        ) : (
          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-white/90">
            <a href="#how" className="hover:text-white transition-colors duration-150">
              Workflow
            </a>
            <a href="#stack" className="inline-flex items-center gap-1.5 hover:text-white transition-colors duration-150">
              <span>Live Sync</span>
              <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                New
              </span>
            </a>
            <a href="#reach" className="hover:text-white transition-colors duration-150">
              India Hubs
            </a>
            <a href="#faq" className="hover:text-white transition-colors duration-150">
              FAQ
            </a>
          </nav>
        )}

        {/* Right Actions matching designs.here ("Sign in" + crisp white pill/rounded button over hero) */}
        <div className="flex items-center gap-2.5">
          {scrolledPastHero && <ThemeToggle />}
          <Link
            href="/login"
            className={`hidden sm:inline-flex items-center whitespace-nowrap rounded-[8px] px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
              scrolledPastHero
                ? "text-[#171717] hover:bg-[#F7F7F6] dark:text-[#f5f5f5] dark:hover:bg-[#1b1f2a]"
                : "text-white/95 hover:text-white"
            }`}
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={launchDemo}
            disabled={loadingDemo}
            className={[
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[8px] px-3.5 py-1.5 text-[13px] font-semibold shadow-sm transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2",
              scrolledPastHero
                ? "bg-[#2563FF] text-white hover:bg-[#1d4ed8] focus-visible:ring-[#2563FF]"
                : "bg-white text-[#171717] hover:bg-[#F7F7F6] focus-visible:ring-white",
            ].join(" ")}
          >
            {loadingDemo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
            ) : (
              <>
                <span>Open Demo</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
