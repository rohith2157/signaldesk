const INSTITUTIONS = [
  "IIT Bombay",
  "IIIT Hyderabad",
  "IIT Madras",
  "Anurag University",
  "BITS Pilani",
  "IIT Delhi",
  "NIT Surathkal",
  "NIT Warangal",
  "IIT Kanpur",
  "IIT Roorkee",
  "DTU Delhi",
  "JNTUH Hyderabad",
  "Swecha / Viswam.AI",
  "Smart India Hackathon",
];

export function InstitutionMarquee() {
  const items = [...INSTITUTIONS, ...INSTITUTIONS];

  return (
    <section className="border-y border-[#e6e9ee] bg-white/70 py-5 dark:border-[#2a2a2a] dark:bg-[#111111]/70 overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 mb-3 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5f6672] dark:text-[#a8a8a8]">
          Canonical entity matching tuned for Indian campuses, cohorts &amp; startups
        </p>
      </div>
      <div className="relative overflow-hidden">
        <div className="animate-marquee flex items-center gap-4">
          {items.map((name, idx) => (
            <span
              key={`${name}-${idx}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#e6e9ee] bg-[#f3f5f8] px-4 py-1.5 text-[13px] font-medium text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#0032ff] dark:bg-[#9db1ff]" />
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
