"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, ExternalLink } from "lucide-react";
import { PROJECTS, type ProjectCategory, type ProjectItem } from "@/data/portfolio";
import { SectionHeading } from "../ui/SectionHeading";
import { Reveal } from "../ui/Reveal";
import { useUI } from "../Providers";
import { HudLine, PANEL, PanelGlow, RailNode } from "../ui/Rail";

const STACK_PREVIEW = 4;

const ROWS: { category: ProjectCategory; title: string; note: string }[] = [
  { category: "Production", title: "Production systems", note: "Shipped at Quicket Solutions" },
  { category: "Personal", title: "Personal projects", note: "Built to learn & explore" },
];

export function Projects() {
  return (
    <section id="projects" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <SectionHeading
          title="Projects"
          subtitle="Production systems I've shipped and things I've built."
        />

        <div className="space-y-14">
          {ROWS.map((row) => {
            const items = PROJECTS.filter((p) => p.category === row.category);
            return items.length ? <ProjectRow key={row.category} {...row} items={items} /> : null;
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * One horizontally-scrollable row of cards.
 * - CSS scroll-snap does the layout & snapping, so it's native-smooth on touch/trackpads.
 * - Card width comes from breakpoints (1 + peek / 2 / 3 per view), never a hard-coded count.
 * - Arrows page by exactly one "view"; desktop mouse users can also click-drag.
 */
function ProjectRow({
  category,
  title,
  note,
  items,
}: {
  category: ProjectCategory;
  title: string;
  note: string;
  items: ProjectItem[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ from: 1, to: 1, start: true, end: false, progress: 0, size: 1 });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = card ? card.offsetWidth + gap : el.clientWidth;
    const { scrollLeft: sl, clientWidth: cw, scrollWidth: sw } = el;
    const from = Math.min(items.length, Math.round(sl / step) + 1);
    const perView = Math.max(1, Math.floor((cw + gap + 1) / step));
    setState({
      from,
      to: Math.min(items.length, from + perView - 1),
      start: sl <= 4,
      end: sl + cw >= sw - 4,
      progress: sw > cw ? sl / sw : 0,
      size: sw > 0 ? cw / sw : 1,
    });
  }, [items.length]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);

  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  // click-and-drag for mouse users (touch & trackpads already swipe natively)
  const drag = useRef<{ x: number; sl: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, sl: ref.current?.scrollLeft ?? 0, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = ref.current;
    const d = drag.current;
    if (!el || !d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      el.setPointerCapture(e.pointerId);
      el.style.scrollSnapType = "none";
      el.style.cursor = "grabbing";
    }
    if (d.moved) el.scrollLeft = d.sl - dx;
  };
  const endDrag = () => {
    const el = ref.current;
    const d = drag.current;
    if (!el || !d) return;
    if (d.moved) {
      // snap to the nearest card, then hand snapping back to CSS
      const card = el.firstElementChild as HTMLElement | null;
      const step = card ? card.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0) : el.clientWidth;
      el.scrollTo({ left: Math.round(el.scrollLeft / step) * step, behavior: "smooth" });
      window.setTimeout(() => {
        el.style.scrollSnapType = "";
      }, 400);
      el.style.cursor = "";
    }
    // keep `moved` until the click event has been swallowed
    window.setTimeout(() => (drag.current = null), 0);
  };
  const swallowClickAfterDrag = (e: React.MouseEvent) => {
    if (drag.current?.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const scrollable = !(state.start && state.end);

  return (
    <Reveal>
      <div>
        {/* row header */}
        <div className="mb-7 flex items-end justify-between gap-4">
          <div className="relative pl-8">
            <RailNode className="absolute left-0 top-0.5" />
            <HudLine label={category} note={`${items.length} · ${note}`} />
            <h3 className="mt-1.5 font-display text-2xl font-semibold text-fg sm:text-3xl">{title}</h3>
          </div>

          {scrollable && (
            <div className="flex shrink-0 items-center gap-3">
              <RowButton label={`Previous ${title}`} disabled={state.start} onClick={() => page(-1)}>
                <ArrowLeft className="h-4 w-4" />
              </RowButton>
              <RowButton label={`Next ${title}`} disabled={state.end} onClick={() => page(1)}>
                <ArrowRight className="h-4 w-4" />
              </RowButton>
            </div>
          )}
        </div>

        {/* track */}
        <div className="relative">
          <div
            ref={ref}
            onScroll={update}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onClickCapture={swallowClickAfterDrag}
            onDragStart={(e) => e.preventDefault()}
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label={title}
            className="scroll-x-hidden -my-3 flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain py-3 outline-none"
          >
            {items.map((p) => (
              <div
                key={p.id}
                className="w-[86%] shrink-0 snap-start pt-1 sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
              >
                <ProjectCard project={p} />
              </div>
            ))}
          </div>

          {/* edge fades hint that the row continues */}
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-bg to-transparent transition-opacity duration-300 ${
              state.start ? "opacity-0" : "opacity-100"
            }`}
          />
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-bg to-transparent transition-opacity duration-300 ${
              state.end ? "opacity-0" : "opacity-100"
            }`}
          />
        </div>

        {/* progress rail */}
        {scrollable && (
          <div className="mt-5 flex items-center gap-4">
            <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-line">
              <div
                className="absolute inset-y-0 rounded-full bg-accent transition-[left] duration-150"
                style={{ left: `${state.progress * 100}%`, width: `${state.size * 100}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-widest text-faint">
              {state.end ? "← swipe back" : "swipe →"}
            </span>
          </div>
        )}
      </div>
    </Reveal>
  );
}

function RowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-10 w-10 place-items-center rounded-full border border-line-strong text-fg transition hover:border-accent hover:bg-accent hover:text-accent-ink disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/**
 * A project with no box: a hairline across the top with an orange segment
 * that runs the full width on hover, then plain text in the HUD style.
 */
function ProjectCard({ project: p }: { project: ProjectItem }) {
  const { openProject } = useUI();
  const extraStack = p.stack.length - STACK_PREVIEW;
  const area = p.badge.split(" · ")[1] ?? p.category;

  return (
    <article onClick={() => openProject(p.id)} className={`${PANEL} group flex h-full cursor-pointer flex-col`}>
      <PanelGlow />

      <div className="flex items-center justify-between gap-3">
        <HudLine label={area} />
        {p.image ? (
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-line-strong">
            <Image src={p.image} alt="" fill sizes="36px" className="object-cover" />
          </div>
        ) : (
          <ArrowUpRight className="h-5 w-5 text-faint transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
        )}
      </div>

      <h3 className="mt-4 font-display text-xl font-semibold leading-snug text-fg transition-colors group-hover:text-accent">
        {p.title}
      </h3>
      <p className="mt-2 line-clamp-3 text-[14.5px] leading-relaxed text-muted">{p.tagline}</p>

      {p.metrics && (
        <ul className="mt-5 space-y-1.5">
          {p.metrics.slice(0, 3).map((m) => (
            <li key={m} className="flex items-center gap-2 text-sm font-medium text-fg">
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" />
              {m}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-6">
        <p className="flex flex-wrap items-center gap-y-1 font-mono text-[11px] text-faint">
          {p.stack.slice(0, STACK_PREVIEW).map((t, i) => (
            <span key={t} className="flex items-center">
              {i > 0 && <span className="px-1.5">·</span>}
              <span className="text-muted">{t}</span>
            </span>
          ))}
          {extraStack > 0 && <span className="pl-2">+{extraStack}</span>}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openProject(p.id);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-accent transition hover:text-fg"
          >
            Deep dive
            <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
          {p.links
            ?.filter((l) => l.url)
            .map((l) => (
              <a
                key={l.label}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-muted transition hover:text-fg"
              >
                {l.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
        </div>
      </div>
    </article>
  );
}
