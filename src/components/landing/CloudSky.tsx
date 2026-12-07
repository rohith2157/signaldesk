export function CloudSky() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[780px] overflow-hidden"
    >
      {/* Signature mpped.com Sky-Blue / Dusk Gradient with Headline Keep-Out Mask */}
      <div
        className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity duration-200"
        style={{
          background:
            "radial-gradient(125% 78% at 50% 0%, rgba(0, 50, 255, 0.13) 0%, rgba(186, 214, 255, 0.48) 32%, rgba(224, 240, 255, 0.42) 56%, rgba(243, 245, 248, 0.96) 84%, #f3f5f8 100%)",
        }}
      />
      {/* Dark Mode Atmospheric Dusk */}
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-200"
        style={{
          background:
            "radial-gradient(125% 78% at 50% 0%, rgba(0, 50, 255, 0.34) 0%, rgba(23, 36, 82, 0.48) 38%, rgba(5, 5, 5, 0.96) 82%, #050505 100%)",
        }}
      />
      {/* Soft Cloud Blooms */}
      <div
        className="absolute -top-24 left-1/2 h-[420px] w-[960px] -translate-x-1/2 rounded-full opacity-60 blur-3xl dark:opacity-20"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, rgba(191, 219, 254, 0.4) 48%, transparent 75%)",
        }}
      />
      <div
        className="absolute top-28 left-1/4 h-[260px] w-[480px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(0, 50, 255, 0.16) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}
