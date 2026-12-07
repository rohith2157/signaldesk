import Link from "next/link";

export function BrandLogo({
  href = "/",
  size = "md",
  light = false,
}: {
  href?: string;
  size?: "sm" | "md";
  light?: boolean;
}) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const textSize = size === "sm" ? "text-[17px]" : "text-[19px]";

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <span
        className={`${iconSize} relative flex items-center justify-center rounded-[9px] bg-gradient-to-br from-[#0032ff] to-[#1e40af] text-white shadow-sm ring-1 ring-white/20 transition-transform duration-150 group-hover:scale-[1.04]`}
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
          <path
            d="M4.5 14.5L9 10l4 3.5L19.5 7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19.5" cy="7" r="2.1" fill="currentColor" />
          <circle cx="4.5" cy="14.5" r="1.8" fill="currentColor" fillOpacity="0.85" />
          <circle cx="13" cy="13.5" r="1.6" fill="currentColor" fillOpacity="0.85" />
        </svg>
      </span>
      <span className="flex items-baseline gap-1.5">
        <span
          className={`font-serif font-semibold tracking-tight ${textSize} ${
            light ? "text-white" : "text-[#14171c] dark:text-[#f5f5f5]"
          }`}
        >
          SignalDesk
        </span>
        <span
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
            light
              ? "bg-white/15 text-white"
              : "bg-[#e9edff] text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
          }`}
        >
          IN
        </span>
      </span>
    </Link>
  );
}
