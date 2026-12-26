"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronsDown, CircleCheck } from "lucide-react";
import { EXPERIENCE } from "@/data/portfolio";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";
import { HudLine, PANEL, PanelGlow, RailLine, RailNode } from "../ui/Rail";

/** How many points are visible before the list starts scrolling. */
const VISIBLE = 5;
const MOBILE_VISIBLE = 3;

/** Emphasise numbers like ~99.9%, 350+, 15+ inside a sentence. */
function Emphasize({ text }: { text: string }) {
  const parts = text.split(/(~?\d[\d,.]*\s?%|\d[\d,]*\+|\b502\b)/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-fg">
            {p}
          </strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function parseMonth(s: string): Date | null {
  const m = s.trim().match(/^([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})$/);
  if (!m) return null;
  const idx = MONTHS.indexOf(m[1].toLowerCase());
  return idx < 0 ? null : new Date(Number(m[2]), idx, 1);
}

/** "May 2025 – Present" → "1 yr 8 mos" (inclusive of the start month). */
function duration(period: string, now: Date): string | null {
  const [a, b] = period.split(/\s*[–—-]\s*/);
  const start = a ? parseMonth(a) : null;
  if (!start) return null;
  const end = !b || /present/i.test(b) ? now : parseMonth(b);
  if (!end) return null;
  const months = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1;
  if (months <= 0) return null;
  const y = Math.floor(months / 12);
  const mo = months % 12;
  return [y ? `${y} yr${y > 1 ? "s" : ""}` : "", mo ? `${mo} mo${mo > 1 ? "s" : ""}` : ""].filter(Boolean).join(" ");
}

/** Computed only in the browser so a statically built page never shows a stale duration. */
const noop = () => () => {};
function useDuration(period: string) {
  return useSyncExternalStore(
    noop,
    () => duration(period, new Date()),
    () => null,
  );
}

export function Experience() {
  return (
    <section id="experience" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <SectionHeading title="Experience" />
        <ol className="relative space-y-8">
          {/* timeline rail */}
          <RailLine className="bottom-2 left-[7px] top-9" />
          {EXPERIENCE.map((exp) => (
            <ExperienceCard key={`${exp.company}-${exp.role}`} exp={exp} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function ExperienceCard({ exp }: { exp: (typeof EXPERIENCE)[number] }) {
  const dur = useDuration(exp.period);
  const listRef = useRef<HTMLUListElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(VISIBLE);
  const [maxH, setMaxH] = useState<number | null>(null);
  const [pos, setPos] = useState({ top: 0, size: 1, atStart: true, atEnd: false });
  const scrollable = exp.highlights.length > visible;

  // Cap the list at exactly the first N points, whatever their length
  // (5 on desktop, 3 on phones so the box never gets taller than the screen).
  useLayoutEffect(() => {
    const ul = listRef.current;
    if (!ul) return;
    const measure = () => {
      const n = window.innerWidth < 640 ? MOBILE_VISIBLE : VISIBLE;
      setVisible(n);
      if (exp.highlights.length <= n) return setMaxH(null);
      const last = ul.children[n - 1] as HTMLElement | undefined;
      if (!last) return;
      // + a sliver of the next point so it's obvious there's more below
      setMaxH(last.offsetTop + last.offsetHeight + 26);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ul);
    return () => ro.disconnect();
  }, [exp.highlights.length]);

  // Getting past the list once it's finished.
  // The list scrolls on its own, and browsers tie a swipe / wheel / touchpad
  // gesture to the scroller it starts on. When that scroller is at its end they
  // often don't hand the gesture on to the page (touch on phones, touchpads with
  // momentum, fractional scroll positions on high-DPI screens), so the page felt
  // stuck. The browser's own hand-off is switched off (overscroll-behavior:
  // contain on the list) and done here instead: while the list is at its end,
  // scrolling further that way moves the page. Touch follows the finger and
  // glides on release; wheel and touchpad deltas are eased onto the page.
  useEffect(() => {
    const ul = listRef.current;
    if (!ul || !scrollable) return;
    const html = document.documentElement;

    // a few px of slack: the end position is often a fraction short of the max
    const pastEnd = (dy: number) =>
      dy > 0 ? ul.scrollTop + ul.clientHeight >= ul.scrollHeight - 4 : ul.scrollTop <= 4;

    /** Scroll the page instantly (the site otherwise scrolls smoothly). False at the page's end. */
    const scrollPage = (dy: number) => {
      const before = window.scrollY;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollBy(0, dy);
      html.style.scrollBehavior = prev;
      return window.scrollY !== before;
    };

    // glide after a touch flick
    let glideRaf = 0;
    const stopGlide = () => {
      cancelAnimationFrame(glideRaf);
      glideRaf = 0;
    };
    const glide = (velocity: number) => {
      stopGlide();
      let v = velocity; // px per ms
      let carry = 0;
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(now - last, 34);
        last = now;
        v *= Math.pow(0.997, dt);
        carry += v * dt;
        const whole = Math.trunc(carry);
        carry -= whole;
        if (Math.abs(v) < 0.05 || (whole !== 0 && !scrollPage(whole))) return void (glideRaf = 0);
        glideRaf = requestAnimationFrame(step);
      };
      glideRaf = requestAnimationFrame(step);
    };

    // wheel / touchpad: deltas pile up on a target the page eases towards
    let easeTarget: number | null = null;
    let easeRaf = 0;
    const stopEase = () => {
      cancelAnimationFrame(easeRaf);
      easeRaf = 0;
      easeTarget = null;
    };
    const easePage = (dy: number) => {
      const max = html.scrollHeight - window.innerHeight;
      easeTarget = Math.max(0, Math.min(max, (easeTarget ?? window.scrollY) + dy));
      if (easeRaf) return;
      const step = () => {
        const diff = (easeTarget ?? window.scrollY) - window.scrollY;
        const move = Math.abs(diff) <= 2 ? diff : diff * 0.3;
        if (!move || !scrollPage(move) || Math.abs(diff) <= 2) return stopEase();
        easeRaf = requestAnimationFrame(step);
      };
      easeRaf = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // touchpad pinch-zoom
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      if (!dy || !pastEnd(dy)) return; // the list still has room: it scrolls itself
      if (e.cancelable) e.preventDefault();
      stopGlide();
      easePage(dy);
    };

    // touch
    let lastY = 0;
    let mode: "list" | "page" | "undecided" = "list";
    let samples: { t: number; y: number }[] = [];
    const onStart = (e: TouchEvent) => {
      stopGlide();
      stopEase();
      samples = [];
      if (e.touches.length !== 1) return void (mode = "list");
      lastY = e.touches[0].clientY;
      // starting at an end: the first move decides between the list and the page
      mode = pastEnd(1) || pastEnd(-1) ? "undecided" : "list";
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const dy = lastY - y; // > 0: finger moving up, i.e. scrolling down
      if (!dy) return;
      lastY = y;
      if (mode === "undecided") mode = pastEnd(dy) ? "page" : "list";
      if (mode === "page") {
        if (e.cancelable) e.preventDefault(); // the list (and its bounce) stays still
      } else if (!pastEnd(dy)) {
        samples = [];
        return; // ordinary list scrolling
      }
      // past the end (also when it's reached mid-swipe): the page follows the finger
      scrollPage(dy);
      samples.push({ t: e.timeStamp, y });
      if (samples.length > 8) samples.shift();
    };
    const onEnd = (e: TouchEvent) => {
      mode = "list";
      // speed over the last moments of the swipe; no glide if the finger stopped first
      const recent = samples.filter((s) => e.timeStamp - s.t < 150);
      samples = [];
      if (recent.length < 2 || e.timeStamp - recent[recent.length - 1].t > 100) return;
      const a = recent[0];
      const b = recent[recent.length - 1];
      const v = (a.y - b.y) / Math.max(1, b.t - a.t);
      if (Math.abs(v) > 0.2) glide(Math.max(-6, Math.min(6, v)));
    };
    const onCancel = () => {
      mode = "list";
      samples = [];
    };

    // any scrolling elsewhere stops a glide / ease that's still running
    const onOutside = (e: Event) => {
      if (ul.contains(e.target as Node)) return;
      stopGlide();
      stopEase();
    };

    ul.addEventListener("wheel", onWheel, { passive: false });
    ul.addEventListener("touchstart", onStart, { passive: true });
    ul.addEventListener("touchmove", onMove, { passive: false });
    ul.addEventListener("touchend", onEnd);
    ul.addEventListener("touchcancel", onCancel);
    window.addEventListener("wheel", onOutside, { passive: true });
    window.addEventListener("touchstart", onOutside, { passive: true });
    return () => {
      ul.removeEventListener("wheel", onWheel);
      ul.removeEventListener("touchstart", onStart);
      ul.removeEventListener("touchmove", onMove);
      ul.removeEventListener("touchend", onEnd);
      ul.removeEventListener("touchcancel", onCancel);
      window.removeEventListener("wheel", onOutside);
      window.removeEventListener("touchstart", onOutside);
      stopGlide();
      stopEase();
    };
  }, [scrollable]);

  const onScroll = useCallback(() => {
    const ul = listRef.current;
    if (!ul) return;
    const { scrollTop: st, clientHeight: ch, scrollHeight: sh } = ul;
    setPos({ top: st / sh, size: ch / sh, atStart: st <= 4, atEnd: st + ch >= sh - 4 });
  }, []);

  useEffect(() => {
    onScroll();
  }, [onScroll, maxH]);

  // drag the thumb, or click the track to jump
  const drag = useRef<{ y: number; st: number } | null>(null);
  const onThumbDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, st: listRef.current?.scrollTop ?? 0 };
  };
  const onThumbMove = (e: React.PointerEvent) => {
    const ul = listRef.current;
    const track = trackRef.current;
    if (!drag.current || !ul || !track) return;
    ul.scrollTop = drag.current.st + ((e.clientY - drag.current.y) * ul.scrollHeight) / track.clientHeight;
  };
  const onTrackDown = (e: React.PointerEvent) => {
    const ul = listRef.current;
    const track = trackRef.current;
    if (!ul || !track) return;
    const ratio = (e.clientY - track.getBoundingClientRect().top) / track.clientHeight;
    ul.scrollTo({ top: ratio * ul.scrollHeight - ul.clientHeight / 2, behavior: "smooth" });
  };

  const hiddenCount = exp.highlights.length - visible;

  return (
    <li className="relative pl-9 sm:pl-12">
      {/* timeline node */}
      <RailNode className="absolute left-0 top-8" />

      <Reveal>
        <article className={`${PANEL} sm:p-8`}>
          <PanelGlow />
          {/* header */}
          <HudLine label={dur ?? "Role"} note={exp.period} />
          <h3 className="mt-3 font-display text-2xl font-semibold text-fg sm:text-3xl">{exp.role}</h3>
          <p className="mt-1.5 text-[15px]">
            <span className="font-semibold text-accent">{exp.company}</span>
            {exp.location ? <span className="text-muted"> · {exp.location}</span> : null}
          </p>

          <p className="mt-4 max-w-4xl leading-relaxed text-muted">{exp.summary}</p>

          {/* points – max VISIBLE shown, the rest behind a side scroller */}
          <div className="mt-6 flex gap-4">
            <div className="relative min-w-0 flex-1">
              <ul
                ref={listRef}
                onScroll={onScroll}
                tabIndex={scrollable ? 0 : undefined}
                aria-label={scrollable ? `${exp.highlights.length} contributions, scroll for more` : undefined}
                className={`relative space-y-3.5 ${scrollable ? "scroll-hidden overscroll-y-contain rounded-md" : ""}`}
                style={scrollable && maxH ? { maxHeight: maxH } : undefined}
              >
                {exp.highlights.map((h) => (
                  <li key={h} className="flex gap-3 text-[15px] leading-relaxed text-fg/90">
                    <CircleCheck className="mt-[3px] h-[18px] w-[18px] shrink-0 text-accent" />
                    <span>
                      <Emphasize text={h} />
                    </span>
                  </li>
                ))}
              </ul>

              {scrollable && (
                <>
                  {/* fades so cut-off points read as "more this way" */}
                  <div
                    aria-hidden
                    className={`pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-bg to-transparent transition-opacity duration-300 ${
                      pos.atStart ? "opacity-0" : "opacity-100"
                    }`}
                  />
                  <div
                    aria-hidden
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-bg to-transparent transition-opacity duration-300 ${
                      pos.atEnd ? "opacity-0" : "opacity-100"
                    }`}
                  />
                </>
              )}
            </div>

            {/* custom side scroller – always visible, draggable */}
            {scrollable && (
              <div
                ref={trackRef}
                aria-hidden
                onPointerDown={onTrackDown}
                className="relative w-1.5 shrink-0 cursor-pointer rounded-full bg-line"
              >
                <div
                  onPointerDown={onThumbDown}
                  onPointerMove={onThumbMove}
                  onPointerUp={() => (drag.current = null)}
                  onPointerCancel={() => (drag.current = null)}
                  className="absolute inset-x-0 cursor-grab touch-none rounded-full bg-accent shadow-[0_0_12px_var(--accent)] active:cursor-grabbing"
                  style={{ top: `${pos.top * 100}%`, height: `${pos.size * 100}%` }}
                />
              </div>
            )}
          </div>

          {scrollable && (
            <button
              type="button"
              onClick={() =>
                pos.atEnd
                  ? listRef.current?.scrollTo({ top: 0, behavior: "smooth" })
                  : listRef.current?.scrollBy({ top: 180, behavior: "smooth" })
              }
              className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-accent transition hover:text-fg"
            >
              <ChevronsDown className={`h-3.5 w-3.5 transition ${pos.atEnd ? "rotate-180" : "animate-bounce"}`} />
              {pos.atEnd ? "Back to top" : `Scroll for ${hiddenCount} more`}
            </button>
          )}

          {/* stack */}
          <p className="mt-7 flex flex-wrap items-center gap-y-1.5 font-mono text-xs">
            <span className="mr-3 uppercase tracking-widest text-accent">stack →</span>
            {exp.stack.map((t, i) => (
              <span key={t} className="flex items-center">
                {i > 0 && <span className="px-2 text-faint">·</span>}
                <span className="text-muted transition-colors hover:text-accent">{t}</span>
              </span>
            ))}
          </p>
        </article>
      </Reveal>
    </li>
  );
}
