"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";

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
        "transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
        "hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0D1115]",
        position === "top" ? "shadow-[0_14px_30px_-8px_rgba(0,51,255,0.48)]" : "shadow-[0_18px_36px_-10px_rgba(0,0,0,0.65)]",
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
          "relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-[#e5e7eb] to-[#9ca3af] shadow-inner ring-1 ring-black/40 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          untied ? "rotate-90 scale-95" : "rotate-0 scale-100",
        ].join(" ")}
      >
        <span className="h-3.5 w-3.5 rounded-full bg-[#0D1115] shadow-inner" />
      </span>
    </button>
  );
}

export function EnvelopeFooter() {
  const [open, setOpen] = useState(false);

  return (
    <footer className="relative mt-10 w-full overflow-x-clip bg-[#0D1115] text-white">
      {/* Top White Envelope Flap */}
      <div className="relative z-10 rounded-b-[42px] sm:rounded-b-[68px] bg-white px-4 pt-16 pb-20 text-center text-[#0D1115] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] dark:bg-[#f7f8fa]">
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
      <div className="relative z-20 -mt-12 mx-auto max-w-[1536px] px-4 sm:px-8">
        <div className="flex flex-col items-center">
          {/* Top String-Tie Disc sitting cleanly on flap edge */}
          <div className="relative z-30">
            <StringTieDisc
              untied={open}
              position="top"
              onClick={() => setOpen((prev) => !prev)}
              ariaLabel={open ? "Tie envelope back up" : "Untie string-tie envelope note"}
              ariaExpanded={open}
            />
          </div>

          {/* Animated SVG Crossed String connecting Top & Bottom Discs */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative z-20 -my-12 w-full max-w-[160px]"
          >
            <svg
              viewBox="0 0 160 150"
              className="mx-auto h-36 w-40 overflow-visible"
              fill="none"
            >
              {/* Figure-8 cord when tied; gracefully loosens downward when untied */}
              <path
                d={
                  open
                    ? "M80 28 C 36 52, 42 108, 80 124 C 118 108, 124 52, 80 28"
                    : "M80 26 C 62 66, 98 84, 80 124 M80 26 C 98 66, 62 84, 80 124"
                }
                stroke="#2563eb"
                strokeWidth="3.2"
                strokeLinecap="round"
                className="transition-all duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
              />
              {/* Loose waxed thread tail on right */}
              <path
                d={open ? "M80 28 Q 112 18, 134 38" : "M80 26 Q 108 16, 126 10"}
                stroke="#3b82f6"
                strokeWidth="2.6"
                strokeLinecap="round"
                className="transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
              />
            </svg>
          </div>

          {/* Interactive Hint Badge when closed */}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="mt-1 mb-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 font-mono text-[11px] tracking-wider text-[#EEF0F3]/85 hover:border-[#0033FF] hover:bg-[#0033FF]/20 hover:text-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] cursor-pointer"
          >
            {open ? "UNTIED · P.S. NOTE OPEN" : "CLICK CIRCLE TO UNTIE P.S. NOTE"}
          </button>

          {/* Smooth CSS Grid-Row Unfurling Warm Cream Postcard (#F7F3EA) */}
          <div
            className={[
              "grid w-full max-w-[660px] transition-[grid-template-rows,opacity,transform] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              open
                ? "grid-rows-[1fr] opacity-100 translate-y-0 my-3"
                : "grid-rows-[0fr] opacity-0 -translate-y-3 pointer-events-none",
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

                <div className="mt-6 flex flex-wrap items-center gap-3.5">
                  <a
                    href="mailto:maheshwaramrohith2157@gmail.com?subject=Proofr%20Founding%20Engineer%20Internship%20%E2%80%94%20Maheshwaram%20Rohith"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1115] px-5 py-2.5 text-[13px] font-semibold text-white transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#0033FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF]"
                  >
                    <span>Reach Out / Hire Rohith</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
                  </a>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#0D1115]/20 bg-white/80 px-4 py-2 text-[12.5px] font-semibold text-[#0D1115] transition-colors duration-150 hover:border-[#0033FF] hover:text-[#0033FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF]"
                  >
                    <span>Open Live App</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="text-[13px] font-medium text-[#52525b] underline underline-offset-4 hover:text-[#0D1115] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] rounded"
                  >
                    Tie it back up
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom String-Tie Disc */}
          <div className="relative z-30 mt-1">
            <StringTieDisc
              untied={open}
              position="bottom"
              onClick={() => setOpen((prev) => !prev)}
              ariaLabel={open ? "Close envelope note" : "Open envelope note"}
              ariaExpanded={open}
            />
          </div>
        </div>
      </div>

      {/* Lower Contact Links & Handwritten Signature Band */}
      <div className="mx-auto max-w-[1536px] px-5 pt-10 pb-12 sm:px-10">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          {/* Left: Real Resume Contact Details & Links */}
          <div className="space-y-5">
            <div>
              <p className="text-[12px] font-medium text-[#EEF0F3]/65">Email</p>
              <a
                href="mailto:maheshwaramrohith2157@gmail.com"
                className="mt-0.5 inline-block text-[18px] sm:text-[20px] font-semibold tracking-tight text-white hover:text-[#9db1ff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] rounded"
              >
                maheshwaramrohith2157@gmail.com
              </a>
            </div>

            <div>
              <p className="text-[12px] font-medium text-[#EEF0F3]/65">Phone</p>
              <a
                href="tel:+918333035340"
                className="mt-0.5 inline-block font-mono text-[17px] sm:text-[19px] font-semibold text-white hover:text-[#9db1ff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0033FF] rounded"
              >
                +91 83330 35340
              </a>
            </div>

            <div className="flex flex-col items-start gap-2.5 pt-2 text-[15px] text-[#EEF0F3]">
              <a
                href="https://github.com/rohith2157"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 border-b border-white/30 pb-0.5 hover:border-[#0033FF] hover:text-white transition-colors"
              >
                <span>github.com/rohith2157</span>
                <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
              </a>
              <a
                href="https://www.linkedin.com/in/rohith-maheshwaram-b2777531a"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 border-b border-white/30 pb-0.5 hover:border-[#0033FF] hover:text-white transition-colors"
              >
                <span>linkedin.com/in/rohith-maheshwaram-b2777531a</span>
                <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
              </a>
              <a
                href="https://huggingface.co/rohith2157"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 border-b border-white/30 pb-0.5 hover:border-[#0033FF] hover:text-white transition-colors"
              >
                <span>huggingface.co/rohith2157</span>
                <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
              </a>
            </div>
          </div>

          {/* Right: Warm Regards + Signature SVG */}
          <div className="flex flex-col items-start md:items-end">
            <span className="font-serif text-[22px] sm:text-[26px] font-semibold text-white">
              Warm Regards,
            </span>
            <svg
              viewBox="0 0 280 96"
              aria-label="Maheshwaram Rohith signature"
              className="mt-2 h-20 w-60 text-white"
              fill="none"
            >
              <path
                d="M14 74 C 18 32, 34 14, 44 58 C 50 38, 66 20, 74 56 C 84 64, 96 48, 108 52 C 118 55, 118 68, 106 68 C 98 68, 102 52, 118 52 L 132 50 C 138 36, 144 26, 146 62 M132 52 C 148 48, 160 44, 168 58 C 174 44, 188 46, 192 60 C 198 48, 210 52, 224 52"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M22 82 Q 130 72, 248 76"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-mono text-[11.5px] tracking-wider text-[#EEF0F3]/65 uppercase">
              Maheshwaram Rohith · AI/ML &amp; Full-Stack Engineer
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
