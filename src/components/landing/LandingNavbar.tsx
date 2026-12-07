"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { GooeyNav, useUiTheme, type GooeyNavItem } from "@/components/ui/GooeyNav";

const LANDING_NAV_ITEMS: GooeyNavItem[] = [
  { label: "How it works", href: "#how" },
  { label: "$0 OSS Stack", href: "#stack" },
  { label: "India Hubs", href: "#reach" },
  { label: "FAQ", href: "#faq" },
];

export function LandingNavbar() {
  const router = useRouter();
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [activeNav, setActiveNav] = useState(0);
  const uiTheme = useUiTheme();

  useEffect(() => {
    router.prefetch("/login");
    router.prefetch("/register");
    router.prefetch("/app/people");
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
    <>
      <header className="fixed top-0 inset-x-0 z-50 border-b border-[#e4e4e7]/85 bg-white/90 backdrop-blur-md dark:border-[#2a2a2a]/85 dark:bg-[#050505]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo href="/" />

        <div className="hidden md:flex items-center">
          <GooeyNav
            items={LANDING_NAV_ITEMS}
            activeIndex={activeNav}
            theme={uiTheme}
            color="#0032ff"
            activeTextColor="#ffffff"
            size="sm"
            frame={true}
            particleCount={8}
            spread={44}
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

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center whitespace-nowrap rounded-full border border-[#e4e4e7] bg-white px-4 py-1.5 text-[13px] font-medium text-[#09090b] hover:border-[#d4d4d8] hover:bg-[#fafafa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#f5f5f5] transition-colors duration-150"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={launchDemo}
            disabled={loadingDemo}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0028cc] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032ff] focus-visible:ring-offset-2 transition-all duration-200 ease-out cursor-pointer"
          >
            {loadingDemo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
            ) : (
              <>
                <span>Try Demo</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </>
            )}
          </button>
        </div>
      </div>
    </header>
    <div className="h-16" aria-hidden="true" />
  </>
  );
}
