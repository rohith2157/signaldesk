"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      router.push(data.redirectTo || "/app/profiler");
      router.refresh();
    } catch {
      setError("Network error while registering.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as { ok: boolean; redirectTo?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Demo session failed.");
        return;
      }
      router.push(data.redirectTo || "/app/people");
      router.refresh();
    } catch {
      setError("Demo session failed.");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#f3f5f8] px-4 py-8 dark:bg-[#050505]">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <BrandLogo href="/" />
        <ThemeToggle />
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-[18px] border border-[#e6e9ee] bg-white p-7 shadow-sm dark:border-[#2a2a2a] dark:bg-[#111111]">
        <h1 className="font-serif text-[30px] font-semibold leading-tight text-[#14171c] dark:text-[#f5f5f5]">
          Start discovering Indian founders
        </h1>
        <p className="mt-1.5 text-[13.5px] text-[#5f6672] dark:text-[#a8a8a8]">
          Create your SignalDesk workspace, then upload your resume in Step 1.
        </p>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={demoLoading || loading}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#0032ff] px-4 py-2.5 text-[14px] font-semibold text-white shadow-sm hover:bg-[#0028cc] disabled:opacity-70 transition-colors cursor-pointer"
        >
          {demoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>Continue as Demo Evaluator</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#99a0ab]">
          <div className="h-px flex-1 bg-[#e6e9ee] dark:bg-[#2a2a2a]" />
          <span>or create your workspace</span>
          <div className="h-px flex-1 bg-[#e6e9ee] dark:bg-[#2a2a2a]" />
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          {error && (
            <div className="rounded-[9px] border border-[#b34752]/30 bg-[#fbecef] px-3.5 py-2.5 text-[13px] font-medium text-[#b34752] dark:bg-[#391f22] dark:text-[#ff8b94]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="fullName" className="block text-[12.5px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
              Full name
            </label>
            <input
              id="fullName"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Maheshwaram Rohith"
              className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3.5 py-2.5 text-[14px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-[12.5px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rohith@example.in"
              className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3.5 py-2.5 text-[14px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-[12.5px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
              Password (8+ characters)
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3.5 py-2.5 text-[14px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || demoLoading}
            className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#e6e9ee] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#14171c] hover:border-[#cfd5dd] disabled:opacity-70 dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5] transition-colors cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Create account &amp; upload resume</span>}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-5 text-center text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#0032ff] hover:underline dark:text-[#9db1ff]">
            Sign in
          </Link>
        </p>
      </div>

      <p className="text-center text-[12px] text-[#99a0ab]">
        Zero paid API keys · Everything runs locally on PostgreSQL 18
      </p>
    </div>
  );
}
