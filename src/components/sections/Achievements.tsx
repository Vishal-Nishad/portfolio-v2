import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { ACHIEVEMENTS } from "@/data/portfolio";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";
import { HudLine, PANEL, PanelGlow } from "../ui/Rail";

const TAG = { Achievement: "Award", Certification: "Certified" } as const;

/**
 * One horizontal row of outlined cards, like the project rows.
 * More items than fit simply scroll sideways.
 */
export function Achievements() {
  const awards = ACHIEVEMENTS.items.filter(
    (a) => a.kind === "Achievement",
  ).length;
  const certs = ACHIEVEMENTS.items.length - awards;

  return (
    <section id="achievements" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <SectionHeading
          title={ACHIEVEMENTS.title}
          subtitle={ACHIEVEMENTS.subtitle}
        />

        <HudLine
          className="mb-8"
          label="Recognition & certifications"
          note={`${awards} award${awards === 1 ? "" : "s"} · ${certs} certification${certs === 1 ? "" : "s"}`}
        />

        <Reveal>
          <ul className="scroll-x-hidden -mx-4 flex scroll-px-4 snap-x snap-mandatory gap-5 overflow-x-auto px-4 py-2 sm:mx-0 sm:scroll-px-0 sm:px-0">
            {ACHIEVEMENTS.items.map((a) => {
              const award = a.kind === "Achievement";
              return (
                <li
                  key={a.title}
                  className="flex w-[86%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
                >
                  <article className={`${PANEL} group flex w-full flex-col`}>
                    <PanelGlow />
                    <div className="flex items-center justify-between gap-3">
                      <HudLine
                        label={TAG[a.kind]}
                        note={award ? "Competition" : "Course"}
                      />
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-line-strong">
                        <Image
                          src={a.image}
                          alt={`${a.title} logo`}
                          fill
                          sizes="44px"
                          className="object-contain p-1.5"
                        />
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-xl font-semibold leading-snug text-fg transition-colors group-hover:text-accent">
                      {a.title}
                    </h3>
                    <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted">
                      {a.description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                      {a.links.map((l) => (
                        <a
                          key={l.label}
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group/link inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-accent transition hover:text-fg"
                        >
                          {l.label}
                          <ArrowUpRight className="h-3.5 w-3.5 transition group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
                        </a>
                      ))}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
