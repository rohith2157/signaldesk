"use client";

import { useEffect, useRef } from "react";

// Ordered 4x4 Bayer threshold matrix normalized to [0..1) for crisp halftone dissolve
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

export function CloudSky() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : 660;
      const isDark = document.documentElement.dataset.theme === "dark";

      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);

      // Top saturated cobalt gradient matching designs.here sky
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, isDark ? "#0b1a4d" : "#1d4ed8");
      grad.addColorStop(0.45, isDark ? "#15308a" : "#2563ff");
      grad.addColorStop(0.75, isDark ? "#1e40af" : "#3b82f6");
      grad.addColorStop(1, isDark ? "#050505" : "#ffffff");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Crisp 5px ordered-dither square pixels dissolving along an organic horizon wave
      const cell = 5;
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);
      const fadeColor = isDark ? "#050505" : "#ffffff";
      ctx.fillStyle = fadeColor;

      for (let ry = Math.floor(rows * 0.56); ry < rows; ry++) {
        const yNorm = ry / rows; // ~0.56 .. 1.0
        for (let cx = 0; cx < cols; cx++) {
          const xNorm = cx / cols;
          // Gentle asymmetrical crest matching sailboat horizon contour
          const waveOffset =
            Math.sin(xNorm * Math.PI * 2.2 + 0.6) * 0.045 +
            Math.cos(xNorm * Math.PI * 4.5) * 0.02 +
            (xNorm > 0.72 ? -0.11 * ((xNorm - 0.72) / 0.28) : 0);

          const progress = (yNorm - (0.71 + waveOffset)) / 0.26;
          const threshold = BAYER_4X4[(ry & 3) * 4 + (cx & 3)];
          if (progress > threshold) {
            ctx.fillRect(cx * cell, ry * cell, cell, cell);
          }
        }
      }
    };

    draw();
    window.addEventListener("resize", draw);
    const obs = new MutationObserver(draw);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      window.removeEventListener("resize", draw);
      obs.disconnect();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[660px] sm:h-[700px] overflow-hidden bg-[linear-gradient(180deg,#1d4ed8_0%,#2563ff_45%,#3b82f6_75%,#ffffff_100%)] dark:bg-[linear-gradient(180deg,#0b1a4d_0%,#15308a_45%,#1e40af_75%,#050505_100%)]"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Minimal vector sailboat resting on the dithered horizon line */}
      <div className="hidden sm:block absolute left-[14%] sm:left-[18%] bottom-[84px] sm:bottom-[92px] animate-[sailboat-bob_4.5s_ease-in-out_infinite] motion-reduce:animate-none">
        <svg
          width="46"
          height="46"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_4px_10px_rgba(15,23,42,0.18)]"
        >
          {/* Main sail */}
          <path d="M24 7L36 30H24V7Z" fill="#ffffff" />
          {/* Secondary jib sail */}
          <path d="M22 12L14 30H22V12Z" fill="#e2e8f0" />
          {/* Mast */}
          <rect x="22.5" y="7" width="1.6" height="26" fill="#0f172a" />
          {/* Hull */}
          <path d="M9 32H39L35.5 37.5H12.5L9 32Z" fill="#171717" />
        </svg>
      </div>
    </div>
  );
}
