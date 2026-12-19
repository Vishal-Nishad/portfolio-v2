"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, FileText, Mail, Sparkles, SquareTerminal } from "lucide-react";
import { PROFILE } from "@/data/portfolio";
import { useUI } from "../Providers";
import { GithubIcon, LinkedinIcon } from "../ui/BrandIcons";
import { HeroShowcase } from "./HeroShowcase";
import { Lanyard } from "./badge/Lanyard";

const ease = [0.22, 1, 0.36, 1] as const;

function RotatingRole() {
  const roles = PROFILE.rotatingRoles;
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % roles.length), 2600);
    return () => clearInterval(t);
  }, [roles.length]);
  return (
    <span className="relative inline-flex h-[1.3em] overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={roles[i]}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.45, ease }}
          className="whitespace-nowrap font-semibold text-accent"
        >
          {roles[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** `badge` adds the hanging ID badge between the intro and the robot showcase (preview at /lab/badge). */
export function Hero({ badge = false }: { badge?: boolean }) {
  const { openAssistant, openTerminal } = useUI();

  return (
    <section id="top" className="relative overflow-hidden pt-16">
      <div aria-hidden className="bg-dots mask-fade-b absolute inset-0" />
      <div
        aria-hidden
        className="pointer-events-none absolute right-[-10%] top-10 h-[620px] w-[720px] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--accent) 45%, transparent), transparent)" }}
      />

      <div className={`relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] content-center items-start gap-6 lg:items-stretch px-4 pb-14 pt-10 sm:px-6 sm:pt-16 lg:min-h-[calc(100dvh-4rem)] ${badge ? "lg:grid-cols-[minmax(0,1fr)_260px_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"} lg:gap-4 lg:pb-16`}>
        {/* Copy */}
        <div className="relative z-10">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease }}
            className="font-mono text-sm text-muted"
          >
            {PROFILE.greeting} 👋
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.14, ease }}
            className="mt-2 font-display text-[3.2rem] font-bold leading-[0.95] tracking-[-0.03em] text-fg sm:text-7xl lg:text-[5.5rem]"
          >
            Vishal
            <br />
            Nishad<span className="text-accent">.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.26, ease }}
            className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-muted"
          >
            {PROFILE.summary}
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease }}
            className="mt-5 font-display text-2xl text-fg sm:text-3xl"
          >
            <RotatingRole />
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.32, ease }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <a
              href="#contact"
              className="group inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-ink transition hover:brightness-110"
            >
              Contact me
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </a>
            <a
              href={PROFILE.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-elev px-5 py-3 text-sm font-semibold text-fg transition hover:border-fg"
            >
              <FileText className="h-4 w-4" />
              My resume
            </a>
            <button
              type="button"
              onClick={() => openAssistant()}
              className="inline-flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-fg transition hover:text-accent"
            >
              <Sparkles className="h-4 w-4 text-accent" />
              Ask my AI
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="mt-8 flex flex-wrap items-center gap-2"
          >
            {[
              { href: PROFILE.github, label: "GitHub", icon: <GithubIcon /> },
              { href: PROFILE.linkedin, label: "LinkedIn", icon: <LinkedinIcon /> },
              { href: `mailto:${PROFILE.email}`, label: "Email", icon: <Mail className="h-4 w-4" /> },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                target={s.href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                aria-label={s.label}
                className="grid h-10 w-10 place-items-center rounded-xl border border-line-strong text-muted transition hover:-translate-y-0.5 hover:border-accent hover:text-accent"
              >
                {s.icon}
              </a>
            ))}
            <button
              type="button"
              onClick={openTerminal}
              className="ml-1 inline-flex h-10 items-center gap-2 rounded-xl border border-dashed border-line-strong px-3 font-mono text-xs text-muted transition hover:border-accent hover:text-fg"
            >
              <SquareTerminal className="h-4 w-4 text-accent" />
              &gt; terminal
            </button>
          </motion.div>
        </div>

        {/* Robots at work */}
        {badge && (
          <div className="relative hidden lg:block">
            {/* hangs from the very top of the page, behind the navbar */}
            <div className="pointer-events-none absolute -top-40 bottom-0 z-20" style={{ left: -220, right: -220 }}>
              <Lanyard />
            </div>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease }}
          className="lg:flex lg:flex-col"
        >
          <HeroShowcase />
        </motion.div>
      </div>
    </section>
  );
}
