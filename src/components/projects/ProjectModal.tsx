"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, ExternalLink, Sparkles, X } from "lucide-react";
import { PROJECTS } from "@/data/portfolio";
import { useUI } from "../Providers";
import { ArchitectureFlow } from "./ArchitectureFlow";

export function ProjectModal({
  id,
  onClose,
  onNavigate,
}: {
  id: string | null;
  onClose: () => void;
  onNavigate: (id: string) => void;
}) {
  const { openAssistant } = useUI();
  const idx = id ? PROJECTS.findIndex((p) => p.id === id) : -1;
  const p = idx >= 0 ? PROJECTS[idx] : null;
  const body = useRef<HTMLDivElement>(null);

  const go = (dir: 1 | -1) => {
    if (idx < 0) return;
    onNavigate(PROJECTS[(idx + dir + PROJECTS.length) % PROJECTS.length].id);
  };

  // keyboard + scroll lock
  useEffect(() => {
    if (!p) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id]);

  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [id]);

  const d = p?.deepDive;
  const extra = [
    ...(d?.decisions ?? []).map((x) => ({ ...x, kind: "Decision" })),
    ...(d?.challenges ?? []).map((x) => ({ ...x, kind: "Challenge" })),
  ];

  return (
    <AnimatePresence>
      {p && d && (
        <motion.div
          key="overlay"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-title"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="hud relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-line-strong bg-elev shadow-2xl sm:rounded-2xl"
          >
            {/* top bar */}
            <div className="flex items-center gap-3 border-b border-line px-5 py-3 sm:px-7">
              <span className="whitespace-nowrap font-mono text-[11px] tracking-widest text-faint">
                CASE STUDY
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                  p.category === "Production" ? "bg-accent text-accent-ink" : "bg-fg/10 text-fg"
                }`}
              >
                <span className="sm:hidden">{p.category}</span>
                <span className="hidden sm:inline">{p.badge}</span>
              </span>
              <div className="ml-auto flex items-center gap-1">
                <button type="button" onClick={() => go(-1)} aria-label="Previous project" className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sunken hover:text-fg">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next project" className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sunken hover:text-fg">
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={onClose} aria-label="Close" className="ml-1 grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:border-accent hover:text-fg">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div ref={body} className="overflow-y-auto px-5 pb-6 pt-6 sm:px-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.22 }}
                >
                  {/* title */}
                  <div className="flex items-start gap-4">
                    {p.image && (
                      <div className="relative hidden h-14 w-28 shrink-0 overflow-hidden rounded-xl border border-line bg-[#0d0f12] sm:block">
                        <Image src={p.image} alt="" fill sizes="224px" className="object-contain p-1" />
                      </div>
                    )}
                    <div>
                      <h2 id="project-title" className="font-display text-2xl font-bold leading-tight text-fg sm:text-3xl">
                        {p.title}
                      </h2>
                      <p className="mt-2 text-[15px] leading-relaxed text-muted">{p.tagline}</p>
                      {d.scope && <p className="mt-2 font-mono text-xs text-accent">{d.scope}</p>}
                    </div>
                  </div>

                  {/* metrics */}
                  {p.metrics && (
                    <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {p.metrics.map((m) => (
                        <div key={m} className="rounded-xl border border-line bg-sunken px-4 py-3">
                          <p className="font-display text-[15px] font-semibold leading-snug text-fg">{m}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* architecture */}
                  <div className="mt-6">
                    <ArchitectureFlow nodes={p.architecture} />
                  </div>

                  {/* problem / impact OR overview */}
                  {p.problem || p.impact ? (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      {p.problem && (
                        <div className="rounded-xl border border-line p-4">
                          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-faint">Problem</p>
                          <p className="mt-2 text-sm leading-relaxed text-muted">{p.problem}</p>
                        </div>
                      )}
                      {p.impact && (
                        <div className="rounded-xl border border-accent/40 bg-accent/[0.07] p-4">
                          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">Impact</p>
                          <p className="mt-2 text-sm font-medium leading-relaxed text-fg">{p.impact}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-6 text-sm leading-relaxed text-muted">{d.overview}</p>
                  )}

                  {/* what I built */}
                  <h3 className="mt-7 font-mono text-[11px] font-semibold uppercase tracking-widest text-faint">
                    {d.highlightsTitle ?? "Engineering breakdown"}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {d.highlights.map((h) => (
                      <li key={h} className="flex gap-3 text-[14px] leading-relaxed text-fg/90">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 bg-accent" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  {extra.length > 0 && (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      {extra.map((x) => (
                        <div key={x.title} className="rounded-xl border border-line p-4">
                          <p className="font-mono text-[10px] uppercase tracking-widest text-accent">{x.kind}</p>
                          <p className="mt-1 font-semibold text-fg">{x.title}</p>
                          <p className="mt-1 text-sm leading-relaxed text-muted">{x.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {d.learnings?.length ? (
                    <>
                      <h3 className="mt-7 font-mono text-[11px] font-semibold uppercase tracking-widest text-faint">Learnings</h3>
                      <ul className="mt-3 space-y-2">
                        {d.learnings.map((l) => (
                          <li key={l} className="flex gap-3 text-[14px] leading-relaxed text-muted">
                            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                            <span>{l}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}

                  {/* stack + actions */}
                  <div className="mt-7 flex flex-wrap gap-1.5">
                    {p.stack.map((t) => (
                      <span key={t} className="rounded-md border border-line bg-sunken px-2.5 py-1 font-mono text-[11px] text-fg">
                        {t}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line bg-sunken/60 px-5 py-3 sm:px-7">
              {p.links
                ?.filter((l) => l.url)
                .map((l) => (
                  <a
                    key={l.label}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-fg px-3.5 py-2 text-xs font-semibold text-bg transition hover:opacity-90"
                  >
                    {l.label} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ))}
              <button
                type="button"
                onClick={() => openAssistant(`Walk me through the ${p.title} project – what problem did it solve and how was it built?`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-3.5 py-2 text-xs font-semibold text-fg transition hover:border-accent"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent" /> Ask AI about this
              </button>
              <span className="ml-auto hidden font-mono text-[10px] text-faint sm:block">← → to browse · esc to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
