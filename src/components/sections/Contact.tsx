"use client";

import { ArrowUpRight, CornerDownLeft, Loader2, PenLine } from "lucide-react";
import { CONTACT, EXPERIENCE, PROFILE } from "@/data/portfolio";
import { Reveal } from "../ui/Reveal";
import { useContactForm, useCopyEmail } from "./contact/useContactForm";

const CHANNELS = [
  { label: "LinkedIn", value: "Connect with me", href: PROFILE.linkedin },
  { label: "GitHub", value: "See my code", href: PROFILE.github },
  { label: "Resume", value: "Download PDF", href: PROFILE.resumeUrl },
  {
    label: "Phone",
    value: PROFILE.phone,
    href: `tel:${PROFILE.phone.replace(/[^+\d]/g, "")}`,
  },
];
/** Each stamp sits at a slight angle and straightens on hover. */
const TILT = [-2, 1.5, 1, -1.5];

const ext = (href: string) =>
  href.startsWith("http")
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

export function Contact() {
  const { copied, copy } = useCopyEmail();

  return (
    <section
      id="contact"
      className="relative scroll-mt-20 overflow-hidden border-t border-line"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[420px] opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side at 50% 100%, color-mix(in oklab, var(--accent) 30%, transparent), transparent)",
        }}
      />
      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <Reveal className="text-center">
          <h2 className="font-display text-4xl font-bold tracking-tight text-fg sm:text-6xl">
            Let&apos;s build something{" "}
            <span className="text-accent">reliable</span>.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-muted">{CONTACT.subtitle}</p>
        </Reveal>

        <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-14">
          {/* ── left: mail terminal (first on mobile too) ── */}
          <Reveal delay={0.05} className="flex flex-col">
            <Terminal />
          </Reveal>

          {/* ── right: your own inbox + stamps ── */}
          <Reveal delay={0.12} className="flex flex-col">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
              ● Not a terminal person?
            </p>
            <p className="mt-3 text-muted">
              No worries. Grab my email or pick a channel below.
            </p>
            <button
              type="button"
              onClick={copy}
              aria-label="Copy email address"
              className="mt-6 inline-flex max-w-full items-center gap-3 rounded-full border border-dashed border-accent/60 px-5 py-3 font-mono text-sm text-fg transition hover:border-solid hover:bg-accent/10"
            >
              <span className="truncate">{PROFILE.email}</span>
              <span className="shrink-0 text-accent">
                {copied ? "copied ✓" : "copy"}
              </span>
            </button>
            <div className="mt-8 grid flex-1 auto-rows-fr grid-cols-2 gap-3">
              {CHANNELS.map((c, i) => (
                <a
                  key={c.label}
                  href={c.href}
                  {...ext(c.href)}
                  style={{
                    ["--tilt" as string]: `${TILT[i % TILT.length]}deg`,
                  }}
                  className="group relative flex flex-col justify-end rounded-xl border-2 border-dashed border-line-strong p-4 transition duration-300 rotate-(--tilt) hover:rotate-0 hover:border-accent"
                >
                  <span className="font-display text-lg font-semibold text-fg">
                    {c.label}
                  </span>
                  <span className="mt-1 block truncate font-mono text-[11px] text-faint">
                    {c.value}
                  </span>
                  <ArrowUpRight className="absolute right-3 top-3 h-4 w-4 text-faint transition group-hover:text-accent" />
                </a>
              ))}
            </div>
            {/* signed off, like a letter */}
            <div className="mt-6 flex items-end gap-4">
              <p className="shrink-0 -rotate-3 whitespace-nowrap font-signature text-5xl leading-none text-accent">
                — {PROFILE.firstName}
              </p>
              <p className="pb-1 font-mono text-[11px] uppercase tracking-widest text-faint">
                {PROFILE.role} @ {EXPERIENCE[0]?.company}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const FIELDS = [
  {
    label: "from",
    key: "name",
    placeholder: "Your name",
    type: "text",
    required: true,
    auto: "name",
  },
  {
    label: "reply-to",
    key: "email",
    placeholder: "you@company.com",
    type: "email",
    required: true,
    auto: "email",
  },
  {
    label: "subject",
    key: "subject",
    placeholder: "Backend role at Acme (optional)",
    type: "text",
    required: false,
    auto: "off",
  },
] as const;

/** The contact form as a mail terminal. Always dark, in both themes, like a real terminal. */
function Terminal() {
  const { field, submit, status, reset } = useContactForm();
  const sent = status.kind === "sent" && !!status.id;
  const line =
    "w-full bg-transparent text-[#e8e6e1] caret-[#ff6a2b] outline-none placeholder:text-white/35";
  const tone =
    status.kind === "error"
      ? "text-red-400"
      : status.kind === "sent"
        ? "text-[#4ade80]"
        : "text-white/45";

  return (
    <form
      onSubmit={submit}
      className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-line-strong bg-[#0d0f12] font-mono text-[13px] shadow-[0_30px_80px_-30px_rgba(255,106,43,0.35)]"
    >
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-3 truncate text-xs text-white/40">
          visitor@portfolio: ~/mail
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5 text-[#e8e6e1]">
        <p className="break-all text-white/55">
          <span className="text-[#4ade80]">$</span> compose --to{" "}
          <span className="whitespace-nowrap text-[#ff6a2b]">{PROFILE.email}</span>
        </p>

        {FIELDS.map((f) => (
          <label key={f.key} className="flex items-center gap-3">
            <span className="w-20 shrink-0 text-[#7cc4ff]">{f.label}:</span>
            <input
              {...field(f.key)}
              type={f.type}
              required={f.required}
              autoComplete={f.auto}
              maxLength={
                f.key === "subject" ? 150 : f.key === "email" ? 200 : 100
              }
              placeholder={f.placeholder}
              className={`${line} min-w-0 border-b border-dashed border-white/10 py-1 focus:border-[#ff6a2b]`}
            />
          </label>
        ))}

        <label className="flex flex-1 flex-col pt-1">
          <span className="text-[#7cc4ff]">message:</span>
          {sent ? (
            <div
              aria-live="polite"
              className="mt-2 flex-1 space-y-1 rounded-lg border border-white/10 bg-white/[0.02] p-3 text-[12px] leading-relaxed"
            >
              <p className="text-white/55">
                <span className="text-[#4ade80]">$</span> send
              </p>
              <p className="text-white/55">
                → connecting to mail server…{" "}
                <span className="text-[#4ade80]">ok</span>
              </p>
              <p className="text-white/55">
                → message accepted · id{" "}
                <span className="text-[#7cc4ff]">
                  {status.id!.replace(/[<>]/g, "").split("@")[0].slice(0, 12)}…
                </span>
              </p>
              <p className="text-[#4ade80]">
                ✓ sent to Vishal&apos;s inbox. Thank you!
              </p>
            </div>
          ) : (
            <textarea
              {...field("message")}
              required
              minLength={10}
              maxLength={5000}
              rows={4}
              placeholder="> Tell me about the role, the team or the project…"
              className={`${line} mt-2 min-h-28 flex-1 resize-none rounded-lg border border-white/10 bg-white/[0.02] p-3 focus:border-[#ff6a2b]`}
            />
          )}
        </label>

        {/* honeypot for bots – hidden from people and screen readers */}
        <input
          {...field("company")}
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span role="status" className={`text-[11px] ${tone}`}>
            {sent
              ? "done_"
              : status.kind === "sending"
                ? "→ connecting to mail server…"
                : (status.note ?? "ready_")}
          </span>
          {sent ? (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-white/70 transition hover:border-[#ff6a2b] hover:text-[#ff6a2b]"
            >
              <PenLine className="h-4 w-4" /> new message
            </button>
          ) : (
            <button
              type="submit"
              disabled={status.kind === "sending"}
              className="inline-flex items-center gap-2 rounded-lg border border-[#ff6a2b] px-4 py-2 text-[#ff6a2b] transition hover:bg-[#ff6a2b] hover:text-[#111] disabled:opacity-60"
            >
              {status.kind === "sending" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CornerDownLeft className="h-4 w-4" />
              )}
              {status.kind === "sending" ? "sending…" : "send"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
