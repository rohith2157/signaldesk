"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Calendar,
  Kanban,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { GooeyNav, useUiTheme, type GooeyNavItem } from "@/components/ui/GooeyNav";

const NAV_ITEMS = [
  { href: "/app/profiler", label: "Profiler", icon: UserCheck },
  { href: "/app/people", label: "People", icon: Users },
  { href: "/app/inbox", label: "Inbox", icon: Mail },
  { href: "/app/pipeline", label: "Pipeline", icon: Kanban },
  { href: "/app/meetings", label: "Meetings", icon: Calendar },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

const GOOEY_APP_ITEMS: GooeyNavItem[] = NAV_ITEMS.map((item) => {
  const Icon = item.icon;
  return {
    label: item.label,
    href: item.href,
    icon: <Icon strokeWidth={2} />,
  };
});

export function AppShell({
  user,
  children,
}: {
  user: {
    id: string;
    fullName: string;
    email: string;
    isDemoAccount: boolean;
    safeModeEnabled: boolean;
  };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const uiTheme = useUiTheme();
  const [sandboxReady, setSandboxReady] = useState<boolean | null>(null);
  const [sandboxLabel, setSandboxLabel] = useState<"Mailpit" | "Cloud">("Cloud");

  const activeNavIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
  );

  useEffect(() => {
    NAV_ITEMS.forEach((i) => router.prefetch(i.href));
  }, [router]);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { mailpit?: { ok?: boolean; cloudSandbox?: boolean }; cloudSandbox?: boolean }) => {
        const hasLocalMp = Boolean(d.mailpit?.ok);
        const hasCloud = Boolean(d.cloudSandbox || d.mailpit?.cloudSandbox);
        setSandboxLabel(hasLocalMp ? "Mailpit" : "Cloud");
        setSandboxReady(hasLocalMp || hasCloud);
      })
      .catch(() => setSandboxReady(true));
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f5f8] text-[#14171c] dark:bg-[#050505] dark:text-[#f5f5f5]">
      <header className="sticky top-0 z-40 border-b border-[#e6e9ee] bg-white/90 backdrop-blur-lg shadow-[0_1px_0_rgba(20,23,28,0.04)] dark:border-[#2a2a2a] dark:bg-[#111111]/90">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4 min-w-0">
            <BrandLogo href="/app/people" size="sm" />

            {/* Desktop GooeyNav (unclipped vertical stage for WebGL droplets) */}
            <div className="hidden lg:flex items-center">
              <GooeyNav
                items={GOOEY_APP_ITEMS}
                activeIndex={activeNavIndex}
                theme={uiTheme}
                color="#0032ff"
                activeTextColor="#ffffff"
                size="sm"
                frame={false}
                particleCount={8}
                spread={48}
                animationTime={240}
                timeVariance={70}
                gooeyness={0.5}
                wobble={0.45}
                hoverEffect={true}
                onChange={(_idx, item) => {
                  if (item.href) router.push(item.href);
                }}
              />
            </div>

            {/* Compact mobile/tablet pill nav */}
            <nav className="flex lg:hidden items-center gap-1 overflow-x-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[#0032ff] text-white font-semibold"
                        : "text-[#5f6672] hover:bg-[#eef1f5] hover:text-[#14171c] dark:text-[#a8a8a8] dark:hover:bg-[#1b1f2a] dark:hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              title="Instant deterministic extraction & draft synthesis enabled (<1s). Upgrade any draft with Ollama AI inside Inbox."
              className="hidden xl:inline-flex items-center gap-1 rounded-full border border-[#0032ff]/20 bg-[#e9edff]/70 px-2.5 py-1 text-[11px] font-semibold text-[#0032ff] dark:border-[#9db1ff]/25 dark:bg-[#172452] dark:text-[#9db1ff]"
            >
              <Zap className="h-3 w-3" />
              <span>Instant Mode</span>
            </span>

            {sandboxLabel === "Mailpit" ? (
              <a
                href="http://127.0.0.1:8025"
                target="_blank"
                rel="noreferrer"
                title="Open Mailpit Safe-Send Web UI (:8025)"
                className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-[#e6e9ee] bg-[#f3f5f8] px-2.5 py-1 text-[11.5px] font-medium text-[#5f6672] hover:border-[#0032ff]/40 dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]"
              >
                <ShieldCheck className={`h-3.5 w-3.5 ${user.safeModeEnabled ? "text-[#059669]" : "text-[#a8720d]"}`} />
                <span>{user.safeModeEnabled ? "Safe-Send: Mailpit" : "Live SMTP"}</span>
                {sandboxReady !== null && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${sandboxReady ? "bg-[#059669]" : "bg-[#b34752]"}`}
                  />
                )}
              </a>
            ) : (
              <Link
                href="/app/inbox"
                title="Cloud Safe-Send Sandbox active inside Inbox"
                className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-[#e6e9ee] bg-[#f3f5f8] px-2.5 py-1 text-[11.5px] font-medium text-[#5f6672] hover:border-[#0032ff]/40 dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]"
              >
                <ShieldCheck className={`h-3.5 w-3.5 ${user.safeModeEnabled ? "text-[#059669]" : "text-[#a8720d]"}`} />
                <span>{user.safeModeEnabled ? "Safe-Send: Cloud" : "Live SMTP"}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
              </Link>
            )}

            <div className="hidden sm:flex items-center gap-2 rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8] px-2.5 py-1 text-[12px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]">
              <span className="font-semibold text-[#14171c] dark:text-white max-w-[140px] truncate">
                {user.fullName}
              </span>
              {user.isDemoAccount && (
                <span className="rounded bg-[#e9edff] px-1.5 py-0.5 text-[10px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                  DEMO
                </span>
              )}
            </div>

            <ThemeToggle />

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#e6e9ee] bg-white text-[#5f6672] hover:text-[#b34752] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
