import Image from "next/image";
import { EDUCATION } from "@/data/portfolio";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";
import { DayLoop } from "./dayloop/DayLoop";

/* No cards: a glowing rail + HUD-style labels, matching the day-loop scene beside it. */
export function Education() {
  return (
    <section id="education" className="relative scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <SectionHeading title="Education" />
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
          <ol className="relative space-y-12 pl-9 sm:pl-11">
            {/* rail */}
            <span
              aria-hidden
              className="absolute bottom-2 left-[7px] top-2 w-px bg-gradient-to-b from-accent via-accent/40 to-transparent"
            />
            {EDUCATION.map((e, i) => (
              <Reveal key={e.school} delay={i * 0.08}>
                <li className="relative">
                  {/* node, like the glowing floor ring */}
                  <span
                    aria-hidden
                    className="absolute -left-9 top-3.5 grid h-[15px] w-[15px] place-items-center rounded-full border-2 border-accent bg-bg shadow-[0_0_14px_rgba(255,106,43,0.55)] sm:-left-11"
                  >
                    <span className="h-1 w-1 rounded-full bg-accent" />
                  </span>

                  <div className="flex items-center gap-4">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-line-strong">
                      <Image src={e.logo} alt={`${e.school} logo`} fill sizes="44px" className="object-cover" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-fg sm:text-2xl">{e.school}</h3>
                  </div>

                  {/* HUD line – same voice as the scene's "● BUILD · shipping code" */}
                  <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px]">
                    {e.score && (
                      <span className="flex items-center gap-1.5 font-semibold uppercase tracking-widest text-accent">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                        {e.score}
                      </span>
                    )}
                    {e.score && e.period && <span className="text-faint">·</span>}
                    {e.period && <span className="tracking-wide text-faint">{e.period}</span>}
                  </p>
                  <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted">{e.degree}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <Reveal delay={0.15} className="mx-auto aspect-square w-full max-w-lg">
            <DayLoop />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
