"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

const SEG = 24;
const HALF = 12;

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

export type DealCard = {
  content: ReactNode;
  label: string;
};

export interface CardDealProps {
  cards: readonly DealCard[];
  children?: ReactNode;
  tint?: string;
  tintInk?: string;
  curl?: number;
  length?: number;
  className?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

interface FaceProps {
  card: DealCard;
  col: number;
  tint: string;
  tintInk: string;
}

function Face({ card, col, tint, tintInk }: FaceProps) {
  const baseVars: CSSVars = {
    "--deal-bg": tint,
    "--deal-ink": tintInk,
    "--deal-mute": `color-mix(in srgb, ${tintInk} 76%, transparent)`,
    width: `${SEG * 100}%`,
    left: `${-col * 100}%`,
  };

  const lightFillVars: CSSVars = {
    "--deal-bg": "#ffffff",
    "--deal-ink": "#0a0a0b",
    "--deal-mute": "#52525b",
    maskImage:
      "radial-gradient(96% 96% at 100% 0%, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.56) 28%, rgba(0, 0, 0, 0.14) 52%, transparent 74%)",
    WebkitMaskImage:
      "radial-gradient(96% 96% at 100% 0%, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.56) 28%, rgba(0, 0, 0, 0.14) 52%, transparent 74%)",
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 bottom-0 overflow-hidden rounded-[20px] select-none"
      style={baseVars}
    >
      {/* Tinted base face */}
      <div className="relative h-full w-full">{card.content}</div>

      {/* Soft top-right radial mask light fill */}
      <div
        className="pointer-events-none absolute inset-0"
        style={lightFillVars}
      >
        {card.content}
      </div>

      {/* Pointer-following radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: "calc(var(--form, 0) * var(--glow, 0.18))",
          backgroundImage:
            "radial-gradient(360px circle at var(--gx, 50%) var(--gy, 50%), rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0.1) 36%, transparent 70%)",
        }}
      />

      {/* Directional strip shading and specular bevel edges */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundColor: "rgba(0, 0, 0, calc(var(--shade, 0) * 0.3))",
          backgroundImage: [
            "linear-gradient(to left, rgba(255, 255, 255, calc(var(--edge-r, 0) * 0.24)), transparent 55%)",
            "linear-gradient(to right, rgba(0, 0, 0, calc(var(--edge-l, 0) * 0.2)), transparent 55%)",
          ].join(", "),
        }}
      />

      {/* Crisp inner border curving with each strip */}
      <div className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-white/20" />
    </div>
  );
}

interface StripProps {
  side: "left" | "right";
  step: number;
  card: DealCard;
  tint: string;
  tintInk: string;
  curl: number;
  reducedMotion: boolean;
}

function Strip({
  side,
  step,
  card,
  tint,
  tintInk,
  curl,
  reducedMotion,
}: StripProps) {
  if (step >= HALF) return null;

  const isRight = side === "right";
  const col = isRight ? HALF + step : HALF - 1 - step;
  const u = (step + 0.5) / HALF;

  // Weight curvature slightly toward outer edges so the center remains supple.
  const baseStepDeg = (curl / HALF) * (0.65 + 0.7 * u);
  const signedStepDeg = isRight ? baseStepDeg : -baseStepDeg;
  const panBiasDeg = (1.6 + 2.4 * u) * (isRight ? 1 : -1);

  const shadeWeight = 0.22 + 0.78 * u;
  const edgeRWeight = isRight ? 0.35 + 0.65 * u : 0.12 * u;
  const edgeLWeight = isRight ? 0.12 * u : 0.35 + 0.65 * u;

  const isRoot = step === 0;
  const stripWidthPct = (1 / SEG) * 100;
  const rootLeftPct = (col / SEG) * 100;

  const stripStyle: CSSVars = {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: isRoot ? `${stripWidthPct}%` : "100%",
    left: isRoot ? `${rootLeftPct}%` : isRight ? "100%" : "-100%",
    transformOrigin: isRight ? "left center" : "right center",
    transformStyle: "preserve-3d",
    "--shade": reducedMotion
      ? 0
      : `calc((1 - var(--form, 1)) * ${shadeWeight.toFixed(4)})`,
    "--edge-r": reducedMotion
      ? 0
      : `calc((1 - var(--form, 1)) * ${edgeRWeight.toFixed(4)})`,
    "--edge-l": reducedMotion
      ? 0
      : `calc((1 - var(--form, 1)) * ${edgeLWeight.toFixed(4)})`,
    transform: reducedMotion
      ? "rotateY(0deg)"
      : `rotateY(calc((1 - var(--form, 1)) * (${signedStepDeg.toFixed(4)}deg + var(--pan, 0) * ${panBiasDeg.toFixed(4)}deg)))`,
  };

  return (
    <div style={stripStyle}>
      {/* Front slice (tiny scaleX overlap prevents subpixel seams during 3D curl) */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden [backface-visibility:hidden]"
        style={{ transform: "scaleX(1.015)" }}
      >
        <Face card={card} col={col} tint={tint} tintInk={tintInk} />
      </div>

      {/* Back face slice for steep curls or flight banking */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden [backface-visibility:hidden]"
        style={{
          transform: "rotateY(180deg) scaleX(1.015)",
        }}
      >
        <div
          className="h-full w-full"
          style={{
            backgroundColor: tint,
            color: tintInk,
            opacity: 0.96,
          }}
        />
      </div>

      {/* Recursive child hinge */}
      <Strip
        side={side}
        step={step + 1}
        card={card}
        tint={tint}
        tintInk={tintInk}
        curl={curl}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

export function CardDeal({
  cards,
  children,
  tint = "#0032ff",
  tintInk = "#ffffff",
  curl = 95,
  length = 3.0,
  className = "",
}: CardDealProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyReduced = () => {
      const container = containerRef.current;
      if (container) {
        container.style.setProperty("--p", "1");
      }
      cardRefs.current.forEach((el) => {
        if (!el) return;
        el.style.setProperty("--form", "1");
        el.style.setProperty("--pan", "0");
        el.style.opacity = "1";
        el.style.transform =
          "translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)";
      });
    };

    const syncPreference = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        applyReduced();
      }
    };

    syncPreference();
    mq.addEventListener("change", syncPreference);
    return () => {
      mq.removeEventListener("change", syncPreference);
    };
  }, [cards.length]);

  useEffect(() => {
    if (reducedMotion) return;
    const container = containerRef.current;
    if (!container) return;

    let rafId = 0;
    let isVisible = true;
    const totalCards = Math.max(cards.length, 1);

    const update = () => {
      rafId = 0;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const vw = window.innerWidth || 1;
      const travel = Math.max(container.offsetHeight - vh, 1);
      const p = clamp(-rect.top / travel, 0, 1);

      container.style.setProperty("--p", p.toFixed(4));

      const isSingleCol = vw < 640;

      cardRefs.current.forEach((el, index) => {
        if (!el) return;

        // Stagger each card's deal window across the scroll track.
        const start = 0.08 + (index / totalCards) * 0.46;
        const duration = 0.36;
        const localT = clamp((p - start) / duration, 0, 1);
        const eased = easeOutCubic(localT);
        const form = smoothstep(0.08, 1, eased);

        const side = index % 2 === 0 ? -1 : 1;
        const arc = Math.sin(eased * Math.PI);
        const remain = 1 - eased;

        // Curved flight from lower left/right corners into grid destination.
        const xSpread = isSingleCol ? 32 : 42;
        const tx = side * remain * xSpread - side * arc * 5;
        const ty = remain * 64 - arc * 12;
        const tz = remain * -200 + arc * 55;
        const rotZ = side * remain * 22;
        const rotX = remain * 26;
        const rotY = side * remain * -28;
        const scale = 0.72 + 0.28 * eased;
        const opacity = localT <= 0 ? 0 : clamp(localT * 3.4, 0, 1);

        el.style.setProperty("--form", form.toFixed(4));
        el.style.setProperty("--pan", (side * remain).toFixed(4));
        el.style.opacity = opacity.toFixed(4);
        el.style.transform = [
          `translate3d(${tx.toFixed(2)}vw, ${ty.toFixed(2)}vh, ${tz.toFixed(1)}px)`,
          `rotateX(${rotX.toFixed(2)}deg)`,
          `rotateY(${rotY.toFixed(2)}deg)`,
          `rotateZ(${rotZ.toFixed(2)}deg)`,
          `scale(${scale.toFixed(4)})`,
        ].join(" ");
      });
    };

    const scheduleUpdate = () => {
      if (!isVisible || rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    // Initial synchronous calculation for mid-scroll loads or anchor jumps.
    update();

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible) {
          scheduleUpdate();
        }
      },
      { rootMargin: "240px 0px" }
    );

    observer.observe(container);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [cards.length, reducedMotion]);

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
    index: number
  ) => {
    const el = cardRefs.current[index];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const gx = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
    const gy = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);
    el.style.setProperty("--gx", `${gx.toFixed(2)}%`);
    el.style.setProperty("--gy", `${gy.toFixed(2)}%`);
    el.style.setProperty("--glow", "0.85");
  };

  const handlePointerLeave = (index: number) => {
    const el = cardRefs.current[index];
    if (!el) return;
    el.style.setProperty("--glow", "0.18");
  };

  const trackVars: CSSVars = {
    minHeight: reducedMotion ? "auto" : `${Math.max(1, length) * 100}vh`,
    "--p": reducedMotion ? 1 : 0,
  };

  return (
    <section
      ref={containerRef}
      style={trackVars}
      className={`relative w-full overflow-x-clip ${className}`}
    >
      <div
        className={`${
          reducedMotion ? "relative py-16 sm:py-24" : "sticky top-0 h-dvh"
        } flex w-full items-center justify-center overflow-hidden`}
      >
        {/* Ambient background / overlay children driven by --p */}
        {children}

        {/* Dealt card grid */}
        <div
          className="relative z-10 mx-auto grid w-full max-w-[860px] grid-cols-1 gap-3.5 px-4 sm:grid-cols-2 sm:gap-6 sm:px-8"
          style={{ perspective: "1400px" }}
        >
          {cards.map((card, index) => {
            const initialCardVars: CSSVars = {
              "--form": reducedMotion ? 1 : 0,
              "--pan": 0,
              "--gx": "50%",
              "--gy": "50%",
              "--glow": 0.18,
              transformStyle: "preserve-3d",
              opacity: reducedMotion ? 1 : 0,
            };

            return (
              <div
                key={card.label}
                ref={(node) => {
                  cardRefs.current[index] = node;
                }}
                aria-label={card.label}
                onPointerMove={(e) => handlePointerMove(e, index)}
                onPointerLeave={() => handlePointerLeave(index)}
                style={initialCardVars}
                className="relative aspect-[2.15/1] w-full will-change-transform sm:aspect-[1.42/1]"
              >
                <span className="sr-only">{card.label}</span>

                {/* Settled elevation shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[20px] shadow-[0_28px_64px_-22px_rgba(4,10,38,0.65)] transition-opacity duration-200"
                  style={{ opacity: "var(--form, 0)" }}
                />

                {/* 24-strip hinged 3D surface (12 left + 12 right from center) */}
                <div
                  className="relative h-full w-full"
                  style={{ transformStyle: "preserve-3d" }}
                >
                  <Strip
                    side="left"
                    step={0}
                    card={card}
                    tint={tint}
                    tintInk={tintInk}
                    curl={curl}
                    reducedMotion={reducedMotion}
                  />
                  <Strip
                    side="right"
                    step={0}
                    card={card}
                    tint={tint}
                    tintInk={tintInk}
                    curl={curl}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default CardDeal;
