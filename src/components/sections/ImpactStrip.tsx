import { IMPACT_STATS } from "@/data/portfolio";
import { Reveal } from "../ui/Reveal";

export function ImpactStrip() {
  return (
    <section aria-label="Impact at a glance" className="relative border-y border-line bg-sunken/50">
      <div className="mx-auto grid max-w-6xl grid-cols-2 divide-line px-4 sm:px-6 lg:grid-cols-4 lg:divide-x">
        {IMPACT_STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.06} className="px-2 py-7 sm:px-6 lg:py-9">
            <p className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">
              <span className="text-accent">{s.value}</span>
            </p>
            <p className="mt-1 text-sm font-medium text-fg">{s.label}</p>
            <p className="mt-0.5 text-xs text-faint">{s.detail}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
