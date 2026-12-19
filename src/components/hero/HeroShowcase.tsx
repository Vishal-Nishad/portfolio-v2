"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTheme } from "next-themes";
import type { Telemetry } from "./RobotScene";
import { useHud } from "./scenes/kit";
import type { CareHud } from "./scenes/ElderCare";
import type { RiverHud } from "./scenes/RiverCleanup";
import type { SortHud } from "./scenes/RecyclingSorter";

/**
 * Hero showcase: four robot scenes, one at a time, in a fixed order.
 * Each scene reports when it has finished its task; the carousel then slides
 * to the next one – unless the visitor is hovering it or just used the controls.
 */

const booting = () => (
  <div className="grid h-full place-items-center font-mono text-xs text-faint">
    <span>
      booting actuators<span className="caret">_</span>
    </span>
  </div>
);
const ElderCare = dynamic(() => import("./scenes/ElderCare").then((m) => m.ElderCare), { ssr: false, loading: booting });
const RiverCleanup = dynamic(() => import("./scenes/RiverCleanup").then((m) => m.RiverCleanup), { ssr: false, loading: booting });
const RecyclingSorter = dynamic(() => import("./scenes/RecyclingSorter").then((m) => m.RecyclingSorter), { ssr: false, loading: booting });
const RobotScene = dynamic(() => import("./RobotScene"), { ssr: false, loading: booting });

const SLIDES = [
  { key: "care", label: "Elder care", short: "Care", sub: "home care assistant" },
  { key: "river", label: "River cleanup", short: "River", sub: "river cleanup · autonomous" },
  { key: "sort", label: "Recycling", short: "Sort", sub: "waste sorting · vision + pick" },
  { key: "arm", label: "Live arm", short: "Arm", sub: "6-axis manipulator · IK solver" },
] as const;

/** the interactive arm has no "task", so it gets a fixed time slot */
const ARM_SLOT_MS = 14000;
/** never stay on a slide longer than this, even if a scene never reports done */
const MAX_SLOT_MS = 45000;
/** minimum time on a slide before auto-advancing */
const MIN_SLOT_MS = 4000;
/** how long auto-advance pauses after the visitor uses the controls */
const MANUAL_PAUSE_MS = 15000;

function Bar({ label, value, max = 180 }: { label: string; value: number; max?: number }) {
  const pct = Math.min(100, (Math.abs(value) / max) * 100);
  return (
    <div className="flex items-center gap-2">
      <span className="w-6 text-faint">{label}</span>
      <span className="relative h-1 w-16 overflow-hidden rounded-full bg-fg/10 sm:w-20">
        <span className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-150" style={{ width: `${pct}%` }} />
      </span>
      <span className="w-14 text-right tabular-nums text-fg">{value.toFixed(1)}°</span>
    </div>
  );
}

function Stat({ k, v, color = "text-fg", align = "left" }: { k: string; v: string; color?: string; align?: "left" | "right" }) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <p className={`text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl ${color}`}>{v}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-widest text-faint">{k}</p>
    </div>
  );
}

export function HeroShowcase() {
  const { resolvedTheme } = useTheme();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);

  const [care, pushCare] = useHud<CareHud>({ step: 0, status: "08:00 · MEDICATION REMINDER" });
  const [river, pushRiver] = useHud<RiverHud>({ status: "SCANNING WATER", removed: 0, kg: 0 });
  const [sort, pushSort] = useHud<SortHud>({ status: "WAITING FOR NEXT ITEM", counts: [0, 0, 0], accuracy: 0 });
  const [tm, setTm] = useState<Telemetry>({ j1: 0, j2: 0, j3: 0, reach: 0, mode: "IDLE", grip: false });

  const frame = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const done = useRef(false);
  const hovering = useRef(false);
  const visible = useRef(true);
  const slideStart = useRef(0);
  const pausedUntil = useRef(0);

  const go = useCallback((to: number, direction: number, manual: boolean) => {
    const n = (to + SLIDES.length) % SLIDES.length;
    if (manual) pausedUntil.current = performance.now() + MANUAL_PAUSE_MS;
    indexRef.current = n;
    done.current = false;
    slideStart.current = performance.now();
    setDir(direction);
    setIndex(n);
  }, []);

  const markDone = useCallback((slide: number) => {
    if (slide === indexRef.current) done.current = true;
  }, []);

  // auto-advance loop
  useEffect(() => {
    slideStart.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const i = indexRef.current;
      const elapsed = now - slideStart.current;
      const finished = done.current || (SLIDES[i].key === "arm" && elapsed > ARM_SLOT_MS) || elapsed > MAX_SLOT_MS;
      if (!visible.current || document.hidden) {
        // don't burn through slides while nobody is looking
        slideStart.current += 500;
        return;
      }
      if (finished && elapsed > MIN_SLOT_MS && !hovering.current && now > pausedUntil.current) go(i + 1, 1, false);
    }, 500);
    return () => window.clearInterval(id);
  }, [go]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const slide = SLIDES[index];
  const status =
    slide.key === "care"
      ? care.status
      : slide.key === "river"
        ? river.status
        : slide.key === "sort"
          ? sort.status
          : tm.mode === "TRACK"
            ? "TRACKING CURSOR"
            : "AUTONOMOUS";

  // soft vignette: the scene dissolves into the page instead of sitting in a box
  // Scenes that float in empty space (sorter, arm) use a round vignette; full-bleed scenes
  // (room, river) get a soft feathered rectangle so they stay large instead of turning into a circle.
  const fullBleed = slide.key === "care" || slide.key === "river";
  const fadeStyle = fullBleed
    ? {
        maskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.25) 7%, rgba(0,0,0,0.7) 15%, #000 25%, #000 75%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.25) 93%, transparent 100%), linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.75) 13%, #000 21%, #000 72%, rgba(0,0,0,0.7) 84%, rgba(0,0,0,0.25) 93%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.25) 7%, rgba(0,0,0,0.7) 15%, #000 25%, #000 75%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.25) 93%, transparent 100%), linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.75) 13%, #000 21%, #000 72%, rgba(0,0,0,0.7) 84%, rgba(0,0,0,0.25) 93%, transparent 100%)",
        maskComposite: "intersect",
        WebkitMaskComposite: "source-in",
      }
    : {
        maskImage: "radial-gradient(closest-side at 50% 50%, #000 58%, rgba(0,0,0,0.55) 78%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(closest-side at 50% 50%, #000 58%, rgba(0,0,0,0.55) 78%, transparent 100%)",
      };

  return (
    // on desktop the column stretches to the intro's height, and the scene takes whatever is left
    <div className="relative flex select-none flex-col lg:flex-1">
      <p className="mb-1 text-center font-mono text-sm leading-relaxed text-muted">
        AI is leaving the screen, <span className="text-fg">and I build the backends it runs on.</span>
      </p>
      <div
        ref={frame}
        className="relative h-[400px] sm:h-[480px] lg:h-auto lg:min-h-[420px] lg:flex-1"
        onPointerEnter={(e) => e.pointerType === "mouse" && (hovering.current = true)}
        onPointerLeave={() => (hovering.current = false)}
        role="region"
        aria-roledescription="carousel"
        aria-label="Robots doing useful work"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(index + 1, 1, true);
          if (e.key === "ArrowLeft") go(index - 1, -1, true);
        }}
      >
        <div className="absolute inset-0 overflow-hidden" style={fadeStyle}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={slide.key}
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: `${d * 60}%`, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: `${d * -60}%`, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -450) go(index + 1, 1, true);
                else if (info.offset.x > 70 || info.velocity.x > 450) go(index - 1, -1, true);
              }}
              className="absolute inset-0 cursor-grab active:cursor-grabbing"
            >
              {slide.key === "care" && <ElderCare onHud={pushCare} onDone={() => markDone(0)} light={resolvedTheme === "light"} />}
              {slide.key === "river" && <RiverCleanup onHud={pushRiver} onDone={() => markDone(1)} light={resolvedTheme === "light"} />}
              {slide.key === "sort" && <RecyclingSorter onHud={pushSort} onDone={() => markDone(2)} light={resolvedTheme === "light"} />}
              {slide.key === "arm" && <RobotScene onTelemetry={setTm} light={resolvedTheme === "light"} />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* HUD – plain text floating on the page, same voice as the day-loop scene */}
        <div className="pointer-events-none absolute inset-0 font-mono text-[11px]">
          <div className="absolute left-1 top-2">
            <p className="flex items-center gap-1.5 font-semibold tracking-widest text-accent">
              <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-accent" />
              {status}
            </p>
            <p className="mt-0.5 text-faint">{slide.sub}</p>
          </div>

          <div className="absolute inset-x-1 bottom-1">
            {slide.key === "care" && (
              <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
                {["reminder", "fetch water", "deliver", "drinks", "clear up"].map((s, i, all) => (
                  <span key={s} className="flex items-center gap-1.5">
                    <span className={i === care.step ? "font-semibold text-fg" : i < care.step ? "text-ok" : "text-faint"}>
                      {i < care.step ? "✓ " : ""}
                      {s}
                    </span>
                    {i < all.length - 1 && <span className="text-accent">→</span>}
                  </span>
                ))}
              </p>
            )}
            {slide.key === "river" && (
              <div className="flex items-end justify-between gap-3">
                <Stat k="Plastic removed" v={`${river.removed} items`} color="text-ok" />
                <Stat k="Weight" v={`${river.kg.toFixed(2)} kg`} color="text-accent" align="right" />
              </div>
            )}
            {slide.key === "sort" && (
              <div className="flex items-end justify-between gap-3">
                <Stat k="Plastic" v={String(sort.counts[0])} color="text-[#4fb3ff]" />
                <Stat k="Metal" v={String(sort.counts[1])} />
                <Stat k="Paper" v={String(sort.counts[2])} color="text-[#d9a35b]" align="right" />
              </div>
            )}
            {slide.key === "arm" && (
              <div className="flex items-end justify-between gap-3">
                <div className="space-y-1">
                  <Bar label="J1" value={tm.j1} />
                  <Bar label="J2" value={tm.j2} />
                  <Bar label="J3" value={tm.j3} />
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold tabular-nums tracking-tight text-fg sm:text-3xl">{Math.round(tm.reach * 100)}%</p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-widest text-faint">reach</p>
                  <p className={`mt-0.5 ${tm.grip ? "text-accent" : "text-faint"}`}>{tm.grip ? "grip engaged" : "click to grip"}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* controls – text tabs, no boxes */}
      <div className="mt-3 flex items-center justify-center gap-1 font-mono text-[11px]">
        <button
          type="button"
          aria-label="Previous robot"
          onClick={() => go(index - 1, -1, true)}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:text-accent"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {SLIDES.map((s, i) => (
          <button
            key={s.key}
            type="button"
            aria-label={`Show ${s.label}`}
            aria-current={i === index}
            onClick={() => go(i, i >= index ? 1 : -1, true)}
            className={`relative flex items-center gap-1.5 px-2 py-1.5 transition sm:px-2.5 ${
              i === index ? "text-fg" : "text-faint hover:text-fg"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full transition ${i === index ? "bg-accent shadow-[0_0_10px_rgba(255,106,43,0.8)]" : "bg-fg/20"}`} />
            <span className="hidden sm:inline">{s.label}</span>
            <span className="sm:hidden">{s.short}</span>
          </button>
        ))}
        <button
          type="button"
          aria-label="Next robot"
          onClick={() => go(index + 1, 1, true)}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:text-accent"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
