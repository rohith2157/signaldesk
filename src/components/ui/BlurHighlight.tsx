"use client";

import { useEffect, useRef, useState } from "react";

export interface BlurHighlightSegment {
  text: string;
  highlight?: boolean;
}

export function BlurHighlight({
  segments,
  className = "",
}: {
  segments: BlurHighlightSegment[];
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <p ref={ref} className={className}>
      {segments.map((seg, i) => {
        const delayMs = visible ? Math.min(i * 35, 220) : 0;
        return (
          <span
            key={i}
            style={{ transitionDelay: `${delayMs}ms` }}
            className={`inline transition-all duration-200 ease-out motion-reduce:transition-none ${
              visible
                ? "opacity-100 blur-0 translate-y-0"
                : "opacity-0 blur-[6px] translate-y-1"
            } ${
              seg.highlight
                ? "rounded-md bg-[#eef2ff] px-1.5 py-0.5 font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
                : ""
            }`}
          >
            {seg.text}
          </span>
        );
      })}
    </p>
  );
}
