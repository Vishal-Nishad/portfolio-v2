import { ArrowRight } from "lucide-react";
import { SKILLS, type SkillItem } from "@/data/portfolio";
import { SectionHeading } from "../ui/SectionHeading";
import { TechIcon } from "../ui/TechIcon";
import { Zone } from "../ui/Rail";

/* ── data wiring (edit the lists in src/data/portfolio.ts) ── */
const group = (title: string) => SKILLS.groups.find((g) => g.title === title);
const ALL = SKILLS.groups.flatMap((g) => g.items);
const pick = (names: string[]) => names.map((n) => ALL.find((s) => s.name === n)).filter((s): s is SkillItem => !!s);

const LANGS = group("Programming Languages");
const FRAMEWORKS = group("Frameworks");
const DATABASES = group("Databases");
const TOOLS = group("Tools & Technologies");
const CORE = group("Core Skills");

/** Big logos for the languages: first two side by side, third centred below. */
const FEATURED = pick(["Python", "TypeScript", "Rust"]);
const OTHER_LANGS = (LANGS?.items ?? []).filter((s) => !FEATURED.includes(s));
/** The animated AWS pipeline; remaining tools show as plain icon + name. */
const PIPELINE = pick(["Lambda", "SQS", "SNS", "S3"]);
const OTHER_TOOLS = (TOOLS?.items ?? []).filter((s) => !PIPELINE.includes(s));

/** Brand logo, swapped for a light mono version in dark mode when the logo is too dark. */
function SkillIcon({ skill, className }: { skill: SkillItem; className: string }) {
  if (!skill.iconDark) return <TechIcon icon={skill.icon} className={className} />;
  return (
    <>
      <TechIcon icon={skill.icon} className={`${className} dark:hidden`} />
      <TechIcon icon={skill.iconDark} className={`${className} hidden text-fg dark:block`} />
    </>
  );
}

/** Icon over its name, no border: it lifts and the name lights up on hover. */
function Chip({ skill }: { skill: SkillItem }) {
  return (
    <li className="group/chip flex flex-col items-center gap-2 py-2">
      <SkillIcon
        skill={skill}
        className="h-8 w-8 transition duration-300 group-hover/chip:-translate-y-1 group-hover/chip:drop-shadow-[0_8px_18px_rgba(255,106,43,0.45)]"
      />
      <span className="text-center text-xs text-muted transition group-hover/chip:text-fg">{skill.name}</span>
    </li>
  );
}

/** Small icon + name on one line, separated by dots. */
function Inline({ items }: { items: SkillItem[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-1 gap-y-2 text-sm text-muted">
      {items.map((s, i) => (
        <li key={s.name} className="flex items-center gap-1">
          {i > 0 && <span className="px-1.5 text-faint">·</span>}
          <SkillIcon skill={s} className="h-4 w-4" />
          <span className="transition hover:text-fg">{s.name}</span>
        </li>
      ))}
    </ul>
  );
}

function Featured({ skill }: { skill: SkillItem }) {
  return (
    <div className="group/feat flex flex-col items-center gap-3">
      <SkillIcon
        skill={skill}
        className="h-14 w-14 shrink-0 drop-shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition duration-500 group-hover/feat:-rotate-6 group-hover/feat:scale-110 sm:h-20 sm:w-20"
      />
      <span className="font-display text-xl font-bold text-fg sm:text-3xl">{skill.name}</span>
    </div>
  );
}

export function Skills() {
  return (
    <section id="skills" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-12">
      <SectionHeading title={SKILLS.title} subtitle={SKILLS.subtitle} />

      <div className="grid gap-5 lg:grid-cols-12">
        {/* ── Languages ── */}
        {LANGS && (
          <Zone className="lg:col-span-7" label="Languages" note={LANGS.subtitle}>
            <div className="relative">
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
                style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
              />
              <div className="relative grid grid-cols-2 gap-x-4 gap-y-7 py-10">
                {FEATURED.map((s, i) => (
                  <div
                    key={s.name}
                    className={
                      i === 2 && FEATURED.length === 3 ? "col-span-2 flex justify-center" : "flex justify-center"
                    }
                  >
                    <Featured skill={s} />
                  </div>
                ))}
              </div>
            </div>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {OTHER_LANGS.map((s) => (
                <Chip key={s.name} skill={s} />
              ))}
            </ul>
          </Zone>
        )}

        <div className="grid gap-5 lg:col-span-5">
          {/* ── Cloud: live pipeline ── */}
          {TOOLS && (
            <Zone label="Cloud & tools" title="Event-driven on AWS" delay={0.05}>
              <div className="mt-6 flex items-center">
                {PIPELINE.map((s, i) => (
                  <div key={s.name} className={`flex items-center ${i < PIPELINE.length - 1 ? "flex-1" : ""}`}>
                    <div className="flex flex-col items-center gap-1.5">
                      <SkillIcon skill={s} className="h-9 w-9 drop-shadow-[0_0_14px_rgba(255,106,43,0.35)]" />
                      <span className="font-mono text-[10px] text-muted">{s.name}</span>
                    </div>
                    {i < PIPELINE.length - 1 && (
                      <div className="relative mx-1.5 mb-5 h-px flex-1 overflow-hidden bg-line-strong">
                        <span
                          className="skill-flow absolute inset-y-0 w-6 bg-accent"
                          style={{ animationDelay: `${i * 0.4}s` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <Inline items={OTHER_TOOLS} />
              </div>
            </Zone>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            {/* ── Databases ── */}
            {DATABASES && (
              <Zone label="Data" title={DATABASES.title} delay={0.1}>
                <div className="group mt-5 flex -space-x-2">
                  {DATABASES.items.map((s, i) => (
                    <div
                      key={s.name}
                      title={s.name}
                      className="transition duration-300 group-hover:translate-x-[var(--dx)]"
                      style={{ zIndex: 10 - i, ["--dx" as string]: `${i * 10}px` }}
                    >
                      <SkillIcon skill={s} className="h-11 w-11 drop-shadow-[0_8px_16px_rgba(0,0,0,0.35)]" />
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-muted">{DATABASES.items.map((s) => s.name).join(" · ")}</p>
              </Zone>
            )}

            {/* ── Principles ── */}
            {CORE && (
              <Zone label="Principles" title="How I build" delay={0.15}>
                <ul className="mt-4 space-y-1.5 text-sm">
                  {CORE.items.map((s) => (
                    <li key={s.name} className="flex items-center gap-2 text-muted">
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" />
                      {s.name}
                    </li>
                  ))}
                </ul>
              </Zone>
            )}
          </div>
        </div>

        {/* ── Frameworks ── */}
        {FRAMEWORKS && (
          <Zone className="lg:col-span-12" label="Frameworks" note={FRAMEWORKS.subtitle} delay={0.05}>
            <ul className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {FRAMEWORKS.items.map((s) => (
                <Chip key={s.name} skill={s} />
              ))}
            </ul>
          </Zone>
        )}
      </div>
    </section>
  );
}
