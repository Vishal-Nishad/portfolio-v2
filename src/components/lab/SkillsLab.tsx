"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Play } from "lucide-react";
import { SKILLS, type SkillItem } from "@/data/portfolio";
import { TechIcon } from "../ui/TechIcon";
import { ThemeToggle } from "../ui/ThemeToggle";

/* ------------------------------------------------------------------ */
/* Preview page: 4 alternative Skills designs, all using real data.    */
/* Nothing here is used by the main page.                              */
/* ------------------------------------------------------------------ */

const G = SKILLS.groups;
const byTitle = (t: string) => G.find((g) => g.title === t)?.items ?? [];

function SkillIcon({ skill, className }: { skill: SkillItem; className: string }) {
  if (!skill.iconDark) return <TechIcon icon={skill.icon} className={className} />;
  return (
    <>
      <TechIcon icon={skill.icon} className={`${className} dark:hidden`} />
      <TechIcon icon={skill.iconDark} className={`${className} hidden text-fg dark:block`} />
    </>
  );
}

export function SkillsLab() {
  return (
    <main className="min-h-screen bg-bg text-fg">
      <style>{`
        @keyframes lab-spin { to { transform: rotate(360deg); } }
        @keyframes lab-flow { from { transform: translateX(-24px); } to { transform: translateX(400%); } }
        .lab-orbit:hover .lab-ring, .lab-orbit:hover .lab-upright { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .lab-ring, .lab-upright { animation: none !important; } }
      `}</style>

      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-accent">Design lab · not live</p>
            <h1 className="font-display text-lg font-semibold">Skills section – pick one</h1>
          </div>
          <div className="flex items-center gap-2">
            <nav className="hidden gap-1 font-mono text-xs sm:flex">
              {["A", "B", "C", "D", "E", "F", "G", "H"].map((k) => (
                <a key={k} href={`#opt-${k}`} className="rounded-md border border-line px-2.5 py-1.5 text-muted hover:border-accent hover:text-fg">
                  {k}
                </a>
              ))}
            </nav>
            <ThemeToggle />
            <Link href="/" className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">
              ← Back to site
            </Link>
          </div>
        </div>
      </header>

      <Option id="A" name="Orbit system" note="Logos orbit a core in 3 rings (languages → frameworks/DBs → cloud). Hover a category on the right to light up its ring; hover the orbit to pause.">
        <OrbitOption />
      </Option>

      <Option id="B" name="Code editor" note="Your stack written as a TypeScript file in an editor window – very 'backend engineer'. Each value has its logo; press Run for a tiny console output.">
        <EditorOption />
      </Option>

      <Option id="C" name="Category explorer" note="Categories on the left, big logo tiles on the right that animate in on click. Compact: shows one category at a time, everything one click away.">
        <ExplorerOption />
      </Option>

      <Option id="D" name="Logo wall" note="Minimal, premium (Stripe/Linear-style). Logos sit in monochrome and light up in full colour on hover, name below. No boxes, no clutter.">
        <WallOption />
      </Option>

      <Option id="E" name="Bento grid" note="Apple-style bento: tiles of different sizes, each with its own visual – a big languages tile, a live AWS pipeline for cloud, stacked databases. Feels like a product page.">
        <BentoOption />
      </Option>

      <Option id="F" name="Holographic 3D cards" note="Each category is a card that tilts in 3D toward your cursor with a holographic sheen; logos float at different depths (parallax). Very tactile.">
        <HoloOption />
      </Option>

      <Option id="G" name="Periodic table of skills" note="Every skill is an 'element' with a number and symbol, colour-coded by category. Click the legend to highlight a category. Memorable and creative, still instantly readable.">
        <PeriodicOption />
      </Option>

      <Option id="H" name="Flashlight grid" note="A dark, quiet grid – your cursor is a flashlight that reveals the colour logos and glowing borders underneath. Move the mouse over it.">
        <FlashlightOption />
      </Option>

      <p className="pb-20 text-center font-mono text-xs text-faint">Tell me a letter A–H, or a mix (e.g. “E’s bento with F’s 3D tilt”).</p>
    </main>
  );
}

function Option({ id, name, note, children }: { id: string; name: string; note: string; children: React.ReactNode }) {
  return (
    <section id={`opt-${id}`} className="scroll-mt-20 border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-10 flex flex-wrap items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent font-display text-xl font-bold text-accent-ink">
            {id}
          </span>
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold">{name}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{note}</p>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}

/* ─────────────────────────── A · Orbit ─────────────────────────── */

const RINGS: { titles: string[]; r: number; dur: number; reverse?: boolean }[] = [
  { titles: ["Programming Languages"], r: 19, dur: 40 },
  { titles: ["Frameworks", "Databases"], r: 32, dur: 60, reverse: true },
  { titles: ["Tools & Technologies"], r: 45, dur: 80 },
];

function OrbitOption() {
  const [hover, setHover] = useState<string | null>(null);
  const ringOf = (title: string) => RINGS.findIndex((r) => r.titles.includes(title));
  const activeRing = hover ? ringOf(hover) : -1;

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="lab-orbit relative mx-auto aspect-square w-full max-w-[520px] [container-type:inline-size]">
        {/* glow */}
        <div
          aria-hidden
          className="absolute inset-[20%] rounded-full opacity-60 blur-3xl"
          style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--accent) 35%, transparent), transparent 70%)" }}
        />
        {RINGS.map((ring, ri) => {
          const items = ring.titles.flatMap(byTitle);
          const dim = activeRing !== -1 && activeRing !== ri;
          return (
            <div key={ri} className={`absolute inset-0 transition-opacity duration-300 ${dim ? "opacity-25" : "opacity-100"}`}>
              {/* ring line */}
              <div
                aria-hidden
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors ${
                  activeRing === ri ? "border-accent" : "border-dashed border-line-strong"
                }`}
                style={{ width: `${ring.r * 2}cqw`, height: `${ring.r * 2}cqw` }}
              />
              {/* rotating items */}
              <div
                className="lab-ring absolute inset-0"
                style={{ animation: `lab-spin ${ring.dur}s linear infinite ${ring.reverse ? "reverse" : ""}` }}
              >
                {items.map((s, i) => {
                  const a = (360 / items.length) * i;
                  return (
                    <div
                      key={s.name}
                      className="absolute left-1/2 top-1/2"
                      style={{ transform: `rotate(${a}deg) translate(${ring.r}cqw) rotate(${-a}deg)` }}
                    >
                      <div
                        className="lab-upright"
                        style={{ animation: `lab-spin ${ring.dur}s linear infinite ${ring.reverse ? "normal" : "reverse"}` }}
                      >
                        <div
                          title={s.name}
                          className="group relative grid h-[9cqw] w-[9cqw] max-h-12 max-w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line-strong bg-elev shadow-lg transition hover:scale-125 hover:border-accent"
                        >
                          <SkillIcon skill={s} className="h-[55%] w-[55%]" />
                          <span className="pointer-events-none absolute top-full mt-1.5 whitespace-nowrap rounded bg-fg px-1.5 py-0.5 text-[10px] font-semibold text-bg opacity-0 transition group-hover:opacity-100">
                            {s.name}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        {/* core */}
        <div className="absolute left-1/2 top-1/2 grid h-[22cqw] w-[22cqw] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-accent bg-bg text-center shadow-[0_0_40px_-5px_var(--accent)]">
          <div>
            <p className="font-mono text-[3.2cqw] font-bold text-accent">{"</>"}</p>
            <p className="font-display text-[2.8cqw] font-semibold leading-tight">Backend</p>
            <p className="font-mono text-[2cqw] text-muted">Engineer</p>
          </div>
        </div>
      </div>

      <ul className="divide-y divide-line rounded-2xl border border-line bg-elev">
        {G.map((g, i) => (
          <li
            key={g.title}
            onMouseEnter={() => setHover(g.title)}
            onMouseLeave={() => setHover(null)}
            className={`flex items-center gap-4 px-5 py-4 transition-colors ${hover === g.title ? "bg-fg/[0.04]" : ""}`}
          >
            <span className={`font-mono text-xs ${hover === g.title ? "text-accent" : "text-faint"}`}>0{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="font-display font-semibold">{g.title}</p>
              <p className="truncate text-xs text-muted">{g.items.map((s) => s.name).join(" · ")}</p>
            </div>
            <span className="rounded-md border border-line px-2 py-0.5 font-mono text-xs text-muted">{g.items.length}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─────────────────────────── B · Editor ─────────────────────────── */

const KEYS: Record<string, string> = {
  "Programming Languages": "languages",
  Frameworks: "frameworks",
  Databases: "databases",
  "Tools & Technologies": "cloud",
  "Core Skills": "principles",
};

function EditorOption() {
  const [ran, setRan] = useState(false);
  const total = G.reduce((n, g) => n + g.items.length, 0);
  let line = 1;
  const ln = () => <span className="w-8 shrink-0 select-none pr-4 text-right text-faint/70">{line++}</span>;

  return (
    <div className="dark overflow-hidden rounded-2xl border border-line-strong bg-[#0e0f12] text-[#e6e6e6] shadow-[0_40px_120px_-40px_rgb(0_0_0/0.8)]">
      {/* title bar */}
      <div className="flex items-center gap-3 border-b border-white/10 bg-[#16181c] px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="flex items-center gap-2 rounded-md bg-[#0e0f12] px-3 py-1 font-mono text-xs">
          <TechIcon icon="logos:typescript-icon" className="h-3.5 w-3.5" />
          stack.ts
        </div>
        <button
          type="button"
          onClick={() => setRan(true)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1 font-mono text-xs font-semibold text-accent-ink transition hover:brightness-110"
        >
          <Play className="h-3 w-3 fill-current" /> Run
        </button>
      </div>

      {/* code */}
      <div className="overflow-x-auto py-5 font-mono text-[13px] leading-[2.1]">
        <div className="flex px-3">
          {ln()}
          <span>
            <span className="text-[#c792ea]">export const</span> <span className="text-[#82aaff]">stack</span> ={" "}
            {"{"}
          </span>
        </div>
        {G.map((g) => (
          <div key={g.title} className="flex px-3 hover:bg-white/[0.03]">
            {ln()}
            <span className="pl-6">
              <span className="text-[#7cc4ff]">{KEYS[g.title] ?? g.title}</span>
              <span className="text-faint">: [</span>
              {g.items.map((s, i) => (
                <span key={s.name} className="whitespace-nowrap">
                  <span className="group inline-flex items-center gap-1.5 rounded px-1 align-middle transition hover:bg-accent/15">
                    <SkillIcon skill={s} className="h-3.5 w-3.5" />
                    <span className="text-[#c3e88d]">&quot;{s.name}&quot;</span>
                  </span>
                  {i < g.items.length - 1 && <span className="text-faint">, </span>}
                </span>
              ))}
              <span className="text-faint">],</span>
            </span>
          </div>
        ))}
        <div className="flex px-3">
          {ln()}
          <span>
            {"}"} <span className="text-[#c792ea]">as const</span>;
            <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-accent" />
          </span>
        </div>
      </div>

      {/* console */}
      <div className="border-t border-white/10 bg-[#0b0c0e] px-5 py-3 font-mono text-xs">
        {ran ? (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[#4ade80]">
            ✓ compiled stack.ts – {G.length} categories, {total} skills loaded · status: open to work
          </motion.p>
        ) : (
          <p className="text-faint">$ press Run ▸</p>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────── C · Explorer ─────────────────────────── */

function ExplorerOption() {
  const [active, setActive] = useState(0);
  const g = G[active];
  return (
    <div className="grid overflow-hidden rounded-2xl border border-line bg-elev md:grid-cols-[280px_minmax(0,1fr)]">
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line p-2 md:flex-col md:border-b-0 md:border-r">
        {G.map((cat, i) => (
          <button
            key={cat.title}
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            className={`relative flex shrink-0 items-center gap-3 rounded-xl px-4 py-3.5 text-left transition ${
              i === active ? "bg-fg/[0.06] text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {i === active && <motion.span layoutId="lab-tab" className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent" />}
            <span className={`font-mono text-xs ${i === active ? "text-accent" : "text-faint"}`}>0{i + 1}</span>
            <span className="flex-1 whitespace-nowrap font-medium">{cat.title}</span>
            <span className="hidden font-mono text-xs text-faint md:inline">{cat.items.length}</span>
          </button>
        ))}
      </div>

      <div className="min-h-[360px] p-6 sm:p-8">
        <AnimatePresence mode="wait">
          <motion.div key={g.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <p className="font-mono text-xs uppercase tracking-widest text-accent">{g.subtitle}</p>
            <h3 className="mt-1 font-display text-3xl font-semibold">{g.title}</h3>
            <ul className="mt-7 grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
              {g.items.map((s, i) => (
                <motion.li
                  key={s.name}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.04 }}
                  className="group flex flex-col items-center gap-3 rounded-2xl border border-line bg-bg/40 px-3 py-6 transition hover:-translate-y-1 hover:border-accent"
                >
                  <SkillIcon skill={s} className={`h-10 w-10 transition group-hover:scale-110 ${s.icon.startsWith("mdi:") ? "text-accent" : ""}`} />
                  <span className="text-center text-sm font-medium">{s.name}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────────────────────── D · Logo wall ─────────────────────────── */

function WallOption() {
  return (
    <div className="divide-y divide-line border-y border-line">
      {G.map((g) => (
        <div key={g.title} className="grid gap-6 py-8 md:grid-cols-[200px_minmax(0,1fr)] md:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-faint">{g.title}</p>
            <p className="mt-1 font-mono text-[11px] text-accent">{String(g.items.length).padStart(2, "0")} items</p>
          </div>
          <ul className="flex flex-wrap gap-x-9 gap-y-7">
            {g.items.map((s) => (
              <li key={s.name} className="group flex w-16 flex-col items-center gap-2.5">
                <SkillIcon
                  skill={s}
                  className={`h-10 w-10 opacity-55 grayscale transition duration-300 group-hover:-translate-y-1 group-hover:opacity-100 group-hover:grayscale-0 ${
                    s.icon.startsWith("mdi:") ? "text-fg group-hover:text-accent" : ""
                  }`}
                />
                <span className="text-center text-[11px] leading-tight text-faint transition group-hover:text-fg">{s.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────── E · Bento ─────────────────────────── */

const find = (name: string) => G.flatMap((g) => g.items).find((s) => s.name === name)!;

function BentoTile({ className = "", label, title, children }: { className?: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <div className={`hud group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-elev p-6 transition hover:border-line-strong ${className}`}>
      <p className="font-mono text-[11px] uppercase tracking-widest text-accent">{label}</p>
      <h3 className="mt-1 font-display text-xl font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function BentoOption() {
  const langs = byTitle("Programming Languages");
  const fw = byTitle("Frameworks");
  const dbs = byTitle("Databases");
  const core = byTitle("Core Skills");
  const pipeline = ["Lambda", "SQS", "SNS", "S3"].map(find);
  const infra = ["AWS", "EC2", "ECS", "Docker", "Git", "CloudWatch"].map(find);

  return (
    <div className="grid auto-rows-[minmax(180px,auto)] gap-4 md:grid-cols-4">
      {/* Languages – hero tile */}
      <BentoTile className="md:col-span-2 md:row-span-2" label="01 · Languages" title="What I write production code in">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
        />
        <div className="relative mt-8 flex items-end gap-5">
          <SkillIcon skill={langs[0]} className="h-28 w-28 drop-shadow-[0_10px_30px_rgba(55,118,171,0.45)] transition duration-500 group-hover:-rotate-6 group-hover:scale-105" />
          <div>
            <p className="font-display text-4xl font-bold">Python</p>
            <p className="font-mono text-xs text-muted">primary language</p>
          </div>
        </div>
        <div className="relative mt-auto grid grid-cols-5 gap-3 pt-8">
          {langs.slice(1).map((s) => (
            <div key={s.name} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-bg/40 py-4 transition hover:-translate-y-1 hover:border-accent">
              <SkillIcon skill={s} className="h-8 w-8" />
              <span className="text-xs text-muted">{s.name}</span>
            </div>
          ))}
        </div>
      </BentoTile>

      {/* Cloud – live pipeline */}
      <BentoTile className="md:col-span-2" label="04 · Cloud & tools" title="Event-driven on AWS">
        <div className="mt-6 flex items-center justify-between gap-1">
          {pipeline.map((s, i) => (
            <div key={s.name} className="flex flex-1 items-center gap-1">
              <div className="flex flex-col items-center gap-1.5">
                <div className="grid h-12 w-12 place-items-center rounded-xl border border-line-strong bg-bg/60 shadow-[0_0_24px_-8px_var(--accent)]">
                  <SkillIcon skill={s} className="h-7 w-7" />
                </div>
                <span className="font-mono text-[10px] text-muted">{s.name}</span>
              </div>
              {i < pipeline.length - 1 && (
                <div className="relative mb-5 h-px flex-1 overflow-hidden bg-line-strong">
                  <span className="absolute inset-y-0 w-6 animate-[lab-flow_1.6s_linear_infinite] bg-accent" style={{ animationDelay: `${i * 0.4}s` }} />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {infra.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs">
              <SkillIcon skill={s} className="h-3.5 w-3.5" />
              {s.name}
            </span>
          ))}
        </div>
      </BentoTile>

      {/* Databases – stacked */}
      <BentoTile label="03 · Data" title="Databases">
        <div className="mt-5 flex -space-x-3">
          {dbs.map((s, i) => (
            <div
              key={s.name}
              className="grid h-16 w-16 place-items-center rounded-2xl border border-line-strong bg-bg shadow-xl transition duration-300 group-hover:translate-x-[var(--dx)] group-hover:-translate-y-1"
              style={{ zIndex: 10 - i, ["--dx" as string]: `${i * 14}px` }}
              title={s.name}
            >
              <SkillIcon skill={s} className="h-9 w-9" />
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">{dbs.map((s) => s.name).join(" · ")}</p>
      </BentoTile>

      {/* Core */}
      <BentoTile label="05 · Principles" title="How I build">
        <ul className="mt-4 space-y-1.5 text-sm">
          {core.map((s) => (
            <li key={s.name} className="flex items-center gap-2 text-muted">
              <ArrowRight className="h-3.5 w-3.5 text-accent" />
              {s.name}
            </li>
          ))}
        </ul>
      </BentoTile>

      {/* Frameworks strip */}
      <BentoTile className="md:col-span-4" label="02 · Frameworks" title="APIs, testing & data tooling">
        <div className="mt-5 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {fw.map((s) => (
            <div key={s.name} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-bg/40 py-4 transition hover:-translate-y-1 hover:border-accent">
              <SkillIcon skill={s} className="h-8 w-8" />
              <span className="text-xs text-muted">{s.name}</span>
            </div>
          ))}
        </div>
      </BentoTile>
    </div>
  );
}

/* ─────────────────────────── F · Holographic tilt ─────────────────────────── */

function HoloCard({ title, subtitle, items, index }: { title: string; subtitle: string; items: SkillItem[]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 16}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 20}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--o", "1");
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--o", "0");
  };
  return (
    <div className="[perspective:900px]">
      <div
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="relative h-full min-h-[300px] rounded-3xl border border-line-strong bg-elev p-6 transition-transform duration-200 ease-out [transform-style:preserve-3d]"
        style={{ transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))" }}
      >
        {/* holographic sheen */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-3xl mix-blend-screen transition-opacity duration-300"
          style={{
            opacity: "var(--o,0)",
            background:
              "radial-gradient(400px circle at var(--mx,50%) var(--my,50%), rgba(255,106,43,0.25), transparent 45%), linear-gradient(115deg, transparent 20%, rgba(124,196,255,0.18) 40%, rgba(255,106,43,0.18) 55%, transparent 75%)",
          }}
        />
        <div className="[transform:translateZ(30px)]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-accent">0{index + 1}</span>
            <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-muted">{items.length}</span>
          </div>
          <h3 className="mt-3 font-display text-xl font-semibold">{title}</h3>
          <p className="mt-1 text-xs text-muted">{subtitle}</p>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-4 [transform-style:preserve-3d]">
          {items.map((s, i) => (
            <div
              key={s.name}
              className="flex flex-col items-center gap-1.5"
              style={{ transform: `translateZ(${40 + (i % 3) * 18}px)` }}
            >
              <SkillIcon skill={s} className={`h-9 w-9 drop-shadow-[0_8px_14px_rgba(0,0,0,0.5)] ${s.icon.startsWith("mdi:") ? "text-accent" : ""}`} />
              <span className="text-center text-[11px] leading-tight text-fg/90">{s.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HoloOption() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
      {G.map((g, i) => (
        <HoloCard key={g.title} title={g.title} subtitle={g.subtitle} items={g.items} index={i} />
      ))}
    </div>
  );
}

/* ─────────────────────────── G · Periodic table ─────────────────────────── */

const CAT_COLOR: Record<string, string> = {
  "Programming Languages": "#ff6a2b",
  Frameworks: "#7cc4ff",
  Databases: "#4ade80",
  "Tools & Technologies": "#facc15",
  "Core Skills": "#f472b6",
};

const SYMBOL: Record<string, string> = {
  Python: "Py", SQL: "Sql", JavaScript: "Js", Java: "Jv", HTML: "Ht", CSS: "Cs",
  FastAPI: "Fa", Web2Py: "W2", Django: "Dj", "React.js": "Re", Pytest: "Pt", Unittest: "Ut", Pandas: "Pd", NumPy: "Np",
  MySQL: "My", PostgreSQL: "Pg", MongoDB: "Mg",
  AWS: "Aw", Git: "Gt", Docker: "Dk", CloudWatch: "Cw", Lambda: "λ", S3: "S3", SNS: "Sn", SQS: "Sq", EC2: "Ec", ECS: "Es",
  "REST APIs": "Ra", OOP: "Oo", "SOLID Principles": "So", "Design Patterns": "Dp", "Agile Development": "Ag",
};

function PeriodicOption() {
  const [focus, setFocus] = useState<string | null>(null);
  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {G.map((g) => (
          <button
            key={g.title}
            type="button"
            onClick={() => setFocus((f) => (f === g.title ? null : g.title))}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${
              focus === g.title ? "border-fg text-fg" : "border-line text-muted hover:text-fg"
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: CAT_COLOR[g.title] }} />
            {g.title}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
        {G.flatMap((g) => g.items.map((s) => ({ g, s }))).map(({ g, s }, idx) => {
            const n = idx + 1;
            const c = CAT_COLOR[g.title];
            const dim = focus && focus !== g.title;
            return (
              <div
                key={s.name}
                className={`group relative aspect-square rounded-lg border p-2.5 transition duration-300 hover:z-10 hover:-translate-y-1 hover:scale-105 ${dim ? "opacity-20" : ""}`}
                style={{
                  borderColor: `color-mix(in oklab, ${c} 55%, transparent)`,
                  background: `linear-gradient(160deg, color-mix(in oklab, ${c} 16%, transparent), transparent 70%)`,
                  boxShadow: `0 0 0 0 ${c}`,
                }}
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-[10px] text-muted">{n}</span>
                  <SkillIcon skill={s} className="h-4 w-4 opacity-80" />
                </div>
                <p className="mt-1.5 font-display text-3xl font-bold leading-none" style={{ color: c }}>
                  {SYMBOL[s.name] ?? s.name.slice(0, 2)}
                </p>
                <p className="absolute inset-x-2.5 bottom-2 truncate text-[11px] font-medium text-fg">{s.name}</p>
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-lg opacity-0 transition group-hover:opacity-100"
                  style={{ boxShadow: `0 0 28px -6px ${c}, inset 0 0 0 1px ${c}` }}
                />
              </div>
            );
          })}
      </div>
    </div>
  );
}

/* ─────────────────────────── H · Flashlight ─────────────────────────── */

function FlashCells({ lit }: { lit: boolean }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))]">
      {G.flatMap((g) =>
        g.items.map((s) => (
          <div
            key={s.name}
            className={`flex h-32 flex-col items-center justify-center gap-3 border-b border-r ${lit ? "border-accent/60" : "border-line"}`}
          >
            <SkillIcon
              skill={s}
              className={`h-9 w-9 ${lit ? (s.icon.startsWith("mdi:") ? "text-accent" : "") : "opacity-40 grayscale"} ${
                !lit && s.icon.startsWith("mdi:") ? "text-fg" : ""
              }`}
            />
            <span className={`text-xs ${lit ? "font-medium text-fg" : "text-faint"}`}>{s.name}</span>
            <span className={`font-mono text-[9px] uppercase tracking-widest text-accent ${lit ? "" : "invisible"}`}>
              {g.title.split(" ")[0]}
            </span>
          </div>
        )),
      )}
    </div>
  );
}

function FlashlightOption() {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--fx", `${e.clientX - r.left}px`);
    el.style.setProperty("--fy", `${e.clientY - r.top}px`);
  };
  const mask = "radial-gradient(190px circle at var(--fx,-500px) var(--fy,-500px), #000 35%, transparent 100%)";
  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => {
        ref.current?.style.setProperty("--fx", "-500px");
        ref.current?.style.setProperty("--fy", "-500px");
      }}
      className="relative overflow-hidden rounded-2xl border-l border-t border-line bg-elev"
    >
      <FlashCells lit={false} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          WebkitMaskImage: mask,
          maskImage: mask,
          background: "radial-gradient(circle at var(--fx) var(--fy), color-mix(in oklab, var(--accent) 12%, var(--bg-elev)), var(--bg-elev) 60%)",
        }}
      >
        <FlashCells lit />
      </div>
    </div>
  );
}
