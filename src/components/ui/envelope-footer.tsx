"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface ProfileLink {
  readonly label: string;
  readonly href: string;
}

const PROFILE_LINKS: readonly ProfileLink[] = [
  { label: "rohithprofile.github.io", href: "https://rohithprofile.github.io/" },
  { label: "github.com/rohith2157", href: "https://github.com/rohith2157" },
  {
    label: "linkedin.com/in/rohith-maheshwaram-b2777531a",
    href: "https://www.linkedin.com/in/rohith-maheshwaram-b2777531a/",
  },
  { label: "x.com/MaheshwaramRhit", href: "https://x.com/MaheshwaramRhit" },
  { label: "instagram.com/ro_0hittt", href: "https://www.instagram.com/ro_0hittt/" },
  { label: "huggingface.co/rohith2157", href: "https://huggingface.co/rohith2157" },
];

function StringTieDisc({
  untied,
  position,
  onClick,
  ariaLabel,
  ariaExpanded,
}: {
  untied: boolean;
  position: "top" | "bottom";
  onClick: () => void;
  ariaLabel: string;
  ariaExpanded: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      className={[
        "group relative flex h-24 w-24 items-center justify-center rounded-full cursor-pointer select-none",
        "transition-transform duration-[280ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
        "hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0D1115]",
        position === "top"
          ? "shadow-[0_14px_30px_-8px_rgba(0,51,255,0.48)]"
          : "shadow-[0_18px_36px_-10px_rgba(0,0,0,0.65)]",
      ].join(" ")}
      style={{
        background:
          "radial-gradient(circle at 32% 28%, #5b93ff 0%, #2463eb 52%, #0033FF 100%)",
      }}
    >
      {/* Tactile outer stitch ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-white/35"
      />
      {/* Concentric leather bevel */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/30"
      />
      {/* Center metallic eyelet & inner grommet */}
      <span
        aria-hidden="true"
        className={[
          "relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-[#e5e7eb] to-[#9ca3af] shadow-inner ring-1 ring-black/40",
          "transition-transform duration-[280ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          untied ? "rotate-90 scale-95" : "rotate-0 scale-100",
        ].join(" ")}
      >
        <span className="h-3.5 w-3.5 rounded-full bg-[#0D1115] shadow-inner" />
      </span>
    </button>
  );
}

export function EnvelopeFooter() {
  const [sealed, setSealed] = useState(false);
  const [open, setOpen] = useState(false);
  const tieTriggerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const target = tieTriggerRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setSealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const toggleOpen = () => {
    setSealed(true);
    setOpen((prev) => !prev);
  };

  return (
    <footer className="relative mt-10 w-full overflow-x-clip bg-[#0D1115] text-white">
      {/* Top White Envelope Flap */}
      <div
        ref={tieTriggerRef}
        className="relative z-10 rounded-b-[42px] sm:rounded-b-[68px] bg-white px-4 pt-6 pb-20 text-center text-[#0D1115] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] dark:bg-[#f7f8fa]"
      >
        {/* Flap Top Micro-Row */}
        <div className="mx-auto mb-10 sm:mb-12 flex max-w-[1440px] items-center justify-between gap-2 px-2 sm:px-6 font-mono text-[11.5px] tracking-tight text-[#0D1115]/70">
          <span>(Portfolio)</span>
          <span>(2024–2028)</span>
          <span className="text-right">(SignalDesk · Proofr)</span>
        </div>

        <div className="mx-auto max-w-4xl">
          <h2 className="font-serif text-[52px] sm:text-[78px] lg:text-[90px] font-semibold leading-[0.98] tracking-[-0.03em] text-[#0D1115]">
            Thank{" "}
            <span className="italic font-normal">You</span>
          </h2>

          {/* Tilted Layered Sub-banners */}
          <div className="mt-5 flex flex-col items-center">
            <span className="inline-block -rotate-2 bg-[#0033FF] px-6 py-1.5 font-serif text-[20px] sm:text-[26px] font-medium leading-tight text-white shadow-sm">
              Looking Forward to
            </span>
            <span className="-mt-1 inline-block rotate-1 bg-[#0D1115] px-7 py-2 font-serif text-[22px] sm:text-[28px] font-medium leading-tight text-white shadow-md">
              Connect with You!
            </span>
          </div>
        </div>
      </div>

      {/* String-Tie Closure Mechanism + Smooth Expanding P.S. Postcard */}
      <div className="relative z-20 -mt-12 mx-auto max-w-[1536px] px-4 pb-8 sm:px-8">
        <div className="flex flex-col items-center">
          {/* Top String-Tie Disc sitting cleanly on flap edge */}
          <div className="relative z-30">
            <StringTieDisc
              untied={open}
              position="top"
              onClick={toggleOpen}
              ariaLabel={open ? "Tie envelope back up" : "Untie string-tie envelope note"}
              ariaExpanded={open}
            />
          </div>

          {/* Animated SVG Figure-8 Wrap (Auto-seals on scroll; unwinds when open) */}
          <div
            aria-hidden="true"
            className={[
              "pointer-events-none relative z-20 -my-12 w-full max-w-[160px]",
              "transition-[opacity,transform] duration-[280ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              open ? "opacity-0 scale-95 -translate-y-2" : "opacity-100 scale-100 translate-y-0",
            ].join(" ")}
          >
            <svg
              viewBox="0 0 160 150"
              className="mx-auto h-36 w-40 overflow-visible"
              fill="none"
            >
              {/* Figure-8 cord wrap: animates from unsealed -> tightly wrapped on viewport entry */}
              <path
                pathLength={1}
                d="M80 26 C 58 62, 102 86, 80 124 C 58 86, 102 62, 80 26"
                stroke="#2563eb"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  strokeDasharray: 1,
                  strokeDashoffset: open ? 1 : sealed ? 0 : 0.78,
                }}
                className="transition-[stroke-dashoffset] duration-[300ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
              />
              {/* Waxed thread tail */}
              <path
                pathLength={1}
                d="M80 26 Q 108 16, 126 10"
                stroke="#3b82f6"
                strokeWidth="2.6"
                strokeLinecap="round"
                style={{
                  strokeDasharray: 1,
                  strokeDashoffset: open ? 1 : sealed ? 0 : 1,
                }}
                className="transition-[stroke-dashoffset] duration-[260ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
              />
            </svg>
          </div>

          {/* Interactive Hint Badge */}
          <button
            type="button"
            onClick={toggleOpen}
            className="mt-1 mb-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 font-mono text-[11px] tracking-wider text-[#EEF0F3]/85 hover:border-[#0033FF] hover:bg-[#0033FF]/20 hover:text-white transition-[border-color,background-color,color] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] cursor-pointer"
          >
            {open ? "UNTIED · P.S. NOTE OPEN" : "CLICK CIRCLE TO UNTIE P.S. NOTE"}
          </button>

          {/* Smooth CSS Grid-Row Unfurling Warm Cream Postcard (#F7F3EA) */}
          <div
            className={[
              "grid w-full max-w-[660px]",
              "transition-[grid-template-rows,opacity,transform,margin] duration-[300ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              open
                ? "grid-rows-[1fr] opacity-100 translate-y-0 my-3"
                : "grid-rows-[0fr] opacity-0 -translate-y-2 my-0 pointer-events-none",
            ].join(" ")}
          >
            <div className="overflow-hidden">
              <div
                className="relative rounded-[16px] border border-[#e5decb] bg-[#F7F3EA] p-6 sm:p-8 text-[#0D1115] shadow-[0_28px_60px_-18px_rgba(0,0,0,0.7)]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(to bottom, transparent 0px, transparent 30px, rgba(13, 17, 21, 0.08) 31px)",
                }}
              >
                {/* Vintage Postmark Stamp + Airmail Waves */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-5 top-5 hidden sm:flex items-center gap-1.5 text-[#0033FF]/45"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-[#0033FF]/50 font-mono text-[8px] font-semibold tracking-wider text-center leading-tight">
                    PROOFR
                    <br />
                    2026
                  </div>
                  <svg viewBox="0 0 64 28" className="h-7 w-16" fill="none">
                    <path d="M2 7 Q16 2 30 7 T58 7" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M2 14 Q16 9 30 14 T58 14" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M2 21 Q16 16 30 21 T58 21" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </div>

                <p className="font-mono text-[12px] font-bold tracking-[0.16em] text-[#0033FF]">
                  P.S. · TO YASH &amp; TEAM PROOFR
                </p>

                <p className="mt-3 max-w-xl font-serif text-[20px] sm:text-[23px] leading-[1.45] text-[#0D1115]">
                  Shortlisted from 2,200+ applicants—instead of dropping a static link, I shipped{" "}
                  <span className="font-semibold underline decoration-[#0033FF]/60 underline-offset-4">
                    SignalDesk
                  </span>{" "}
                  end-to-end (3-facet vectors, zero-API MX checks, FActScore guardrails &amp; interactive physics UI). Give me the Founding Engineer Internship seat—we&apos;ll ship at 10x pace from Sprint 1.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="mailto:maheshwaramrohith2157@gmail.com?subject=Proofr%20Founding%20Engineer%20Internship%20%E2%80%94%20Maheshwaram%20Rohith"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1115] px-5 py-2.5 text-[13px] font-semibold text-white transition-[transform,background-color] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:-translate-y-0.5 hover:bg-[#0033FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF]"
                  >
                    <span>Reach Out / Hire Rohith</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                  <a
                    href="https://rohithprofile.github.io/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#0D1115]/20 bg-white/80 px-4 py-2 text-[12.5px] font-semibold text-[#0D1115] transition-colors duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:border-[#0033FF] hover:text-[#0033FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF]"
                  >
                    <span>View Portfolio</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
                  </a>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#0D1115]/20 bg-white/80 px-4 py-2 text-[12.5px] font-semibold text-[#0D1115] transition-colors duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:border-[#0033FF] hover:text-[#0033FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF]"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="text-[13px] font-medium text-[#52525b] underline underline-offset-4 transition-colors duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:text-[#0D1115] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] rounded"
                  >
                    Tie it back up
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom String-Tie Disc: slides DOWN ~28px carrying a dangling blue cord loop */}
          <div
            className={[
              "relative z-30 mt-1",
              "transition-transform duration-[300ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              open ? "translate-y-[28px]" : "translate-y-0",
            ].join(" ")}
          >
            {/* Dangling blue cord loop carried by bottom disc when open */}
            <svg
              aria-hidden="true"
              viewBox="0 0 80 54"
              fill="none"
              className={[
                "pointer-events-none absolute -top-9 left-1/2 h-14 w-20 -translate-x-1/2 overflow-visible",
                "transition-[opacity,transform] duration-[280ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                open ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-90 -translate-y-2",
              ].join(" ")}
            >
              <path
                d="M40 44 C 14 26, 20 4, 40 4 C 60 4, 66 26, 40 44"
                stroke="#2563eb"
                strokeWidth="3"
                strokeLinecap="round"
                className="drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
              />
              <path
                d="M40 44 Q 56 32, 68 38"
                stroke="#3b82f6"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>

            <StringTieDisc
              untied={open}
              position="bottom"
              onClick={toggleOpen}
              ariaLabel={open ? "Close envelope note" : "Open envelope note"}
              ariaExpanded={open}
            />
          </div>
        </div>
      </div>

      {/* Lower Contact Links & Handwritten Signature Band */}
      <div className="mx-auto max-w-[1536px] px-5 pt-10 pb-12 sm:px-10">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          {/* Left: Real Contact Details & Underlined Profile Links */}
          <div className="space-y-5">
            <div>
              <p className="text-[12px] font-medium text-[#EEF0F3]/65">Email</p>
              <a
                href="mailto:maheshwaramrohith2157@gmail.com"
                className="group mt-0.5 inline-flex items-center gap-1.5 text-[18px] sm:text-[20px] font-semibold tracking-tight text-white transition-colors duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:text-[#9db1ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] rounded"
              >
                <span>maheshwaramrohith2157@gmail.com</span>
                <ArrowUpRight
                  className="h-4 w-4 opacity-0 -translate-x-1 translate-y-1 transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-x-0 motion-reduce:translate-y-0 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0"
                  strokeWidth={2}
                />
              </a>
            </div>

            <div>
              <p className="text-[12px] font-medium text-[#EEF0F3]/65">Phone</p>
              <a
                href="tel:+918333035340"
                className="group mt-0.5 inline-flex items-center gap-1.5 font-mono text-[17px] sm:text-[19px] font-semibold text-white transition-colors duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:text-[#9db1ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] rounded"
              >
                <span>+91 83330 35340</span>
                <ArrowUpRight
                  className="h-4 w-4 opacity-0 -translate-x-1 translate-y-1 transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-x-0 motion-reduce:translate-y-0 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0"
                  strokeWidth={2}
                />
              </a>
            </div>

            <div className="flex flex-col items-start gap-2.5 pt-2 text-[15px] text-[#EEF0F3]">
              {PROFILE_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 border-b border-white/30 pb-0.5 transition-colors duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:border-[#3b82f6] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] rounded-t"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-[#9db1ff] opacity-0 -translate-x-1 translate-y-1 transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-x-0 motion-reduce:translate-y-0 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0"
                    strokeWidth={2}
                  />
                </a>
              ))}
            </div>
          </div>

          {/* Right: Warm Regards + Sweeping Handwritten M. Rohith Signature SVG */}
          <div className="flex flex-col items-start md:items-end">
            <span className="font-serif text-[22px] sm:text-[26px] font-semibold text-white">
              Warm Regards,
            </span>
            <svg
              viewBox="0 0 320 104"
              aria-label="M. Rohith handwritten signature"
              className="mt-2 h-20 w-64 text-white"
              fill="none"
            >
              {/* Sweeping M. */}
              <path
                d="M12 78 C 18 30, 32 14, 42 58 C 48 34, 62 18, 70 58 C 72 64, 78 62, 82 56"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="88" cy="60" r="2" fill="currentColor" />
              {/* Flowing Rohith */}
              <path
                d="M108 66 C 110 34, 114 22, 128 24 C 142 26, 134 48, 116 48 C 128 50, 136 62, 148 56 C 154 48, 166 48, 168 58 C 170 66, 154 66, 156 54 C 168 48, 178 24, 182 22 C 184 20, 180 58, 182 60 C 188 46, 198 46, 202 60 C 206 50, 214 50, 218 60 C 224 44, 232 24, 234 24 C 234 40, 232 54, 236 60 C 242 46, 252 46, 256 60 C 264 56, 278 52, 294 50"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* i dot + t crossbar */}
              <circle cx="216" cy="39" r="1.8" fill="currentColor" />
              <path
                d="M222 36 Q 242 32, 260 34"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* Sweeping underline flourish */}
              <path
                d="M22 86 Q 154 70, 302 78"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-mono text-[11.5px] tracking-wider text-[#EEF0F3]/65 uppercase">
              MAHESHWARAM ROHITH · FOUNDING ENGINEER TRACK
            </span>
          </div>
        </div>

        {/* Bottom Legal / Navigation Strip */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6 text-[12px] text-[#EEF0F3]/60">
          <span>SignalDesk · Built for Indian Startup Discovery &amp; Proofr Tech Challenge</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/login" className="hover:text-white transition-colors">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-white transition-colors">
              Create account
            </Link>
            <Link href="/app/profiler" className="hover:text-white transition-colors">
              Profiler
            </Link>
            <Link href="/app/people" className="hover:text-white transition-colors">
              People
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
