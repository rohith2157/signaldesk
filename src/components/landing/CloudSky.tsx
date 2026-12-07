export function CloudSky() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] overflow-hidden bg-[#fafafa] dark:bg-[#050505]"
    >
      {/* Open Subtle Matrix Grid */}
      <div
        className="absolute inset-0 opacity-75 dark:opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(228, 228, 231, 0.72) 1px, transparent 1px), linear-gradient(to bottom, rgba(228, 228, 231, 0.72) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />

      {/* Subtle Matrix Trail Columns */}
      <div className="matrix-trail-layer absolute inset-0 overflow-hidden">
        <span className="matrix-trail-beam" style={{ left: "14%", animationDelay: "0s", animationDuration: "5.2s" }} />
        <span className="matrix-trail-beam" style={{ left: "27%", animationDelay: "1.4s", animationDuration: "6.4s" }} />
        <span className="matrix-trail-beam" style={{ left: "41%", animationDelay: "0.7s", animationDuration: "4.8s" }} />
        <span className="matrix-trail-beam" style={{ left: "58%", animationDelay: "2.1s", animationDuration: "5.8s" }} />
        <span className="matrix-trail-beam" style={{ left: "73%", animationDelay: "0.9s", animationDuration: "6.1s" }} />
        <span className="matrix-trail-beam" style={{ left: "86%", animationDelay: "1.8s", animationDuration: "5.0s" }} />
      </div>

      {/* Single Accent Whisper Bloom + Center Headline Keep-Out Mask */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            "radial-gradient(64% 58% at 50% 42%, rgba(255, 255, 255, 0.96) 0%, rgba(250, 250, 250, 0.84) 52%, rgba(250, 250, 250, 0.25) 100%)",
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            "radial-gradient(64% 58% at 50% 42%, rgba(5, 5, 5, 0.94) 0%, rgba(5, 5, 5, 0.78) 54%, rgba(5, 5, 5, 0.2) 100%)",
        }}
      />
      <div
        className="absolute -top-24 left-1/2 h-[300px] w-[720px] -translate-x-1/2 rounded-full opacity-35 blur-3xl dark:opacity-25"
        style={{
          background: "radial-gradient(circle, rgba(0, 50, 255, 0.14) 0%, transparent 72%)",
        }}
      />
    </div>
  );
}
