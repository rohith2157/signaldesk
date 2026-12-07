"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function LandingNavbar() {
  const router = useRouter();
  const [loadingDemo, setLoadingDemo] = useState(false);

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
    <header className="sticky top-0 z-40 border-b border-[#e6e9ee]/80 bg-[#f3f5f8]/80 backdrop-blur-md dark:border-[#2a2a2a]/80 dark:bg-[#050505]/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo href="/" />

        <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[#5f6672] dark:text-[#a8a8a8]">
          <a href="#how" className="hover:text-[#14171c] dark:hover:text-white transition-colors">
            How it works
          </a>
          <a href="#stack" className="hover:text-[#14171c] dark:hover:text-white transition-colors">
            $0 OSS Stack
          </a>
          <a href="#reach" className="hover:text-[#14171c] dark:hover:text-white transition-colors">
            India Hubs
          </a>
          <a href="#faq" className="hover:text-[#14171c] dark:hover:text-white transition-colors">
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center rounded-[9px] border border-[#e6e9ee] bg-white px-3.5 py-2 text-[13px] font-medium text-[#14171c] hover:border-[#cfd5dd] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#f5f5f5] transition-colors"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={launchDemo}
            disabled={loadingDemo}
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0028cc] disabled:opacity-70 transition-colors cursor-pointer"
          >
            {loadingDemo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <span>Try Demo Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
