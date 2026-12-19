"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Bot, RotateCcw, Sparkles, X } from "lucide-react";
import { PROFILE } from "@/data/portfolio";
import { PROJECTS } from "@/data/portfolio";
import { SUGGESTED_QUESTIONS } from "@/lib/knowledge";
import { useUI } from "./Providers";

type Msg = { role: "user" | "assistant"; content: string };

/** Minimal, safe markdown: **bold**, bullet lists, and /projects/... links. */
function RichText({ text }: { text: string }) {
  const { openProject } = useUI();
  const blocks = text.split(/\n{2,}/);
  const inline = (s: string, key: string) =>
    s.split(/(\*\*[^*]+\*\*|\/projects\/[a-z0-9-]+|https?:\/\/[^\s)]+)/g).map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**"))
        return (
          <strong key={`${key}-${i}`} className="font-semibold text-fg">
            {part.slice(2, -2)}
          </strong>
        );
      if (part.startsWith("/projects/")) {
        const p = PROJECTS.find((x) => x.id === part.slice(10));
        if (!p) return <span key={`${key}-${i}`}>{part}</span>;
        return (
          <button
            key={`${key}-${i}`}
            type="button"
            onClick={() => openProject(p.id)}
            className="font-semibold text-accent underline underline-offset-2"
          >
            Open “{p.title}” deep dive →
          </button>
        );
      }
      if (/^https?:\/\//.test(part))
        return (
          <a key={`${key}-${i}`} href={part} target="_blank" rel="noopener noreferrer" className="break-all text-accent underline underline-offset-2">
            {part}
          </a>
        );
      return <span key={`${key}-${i}`}>{part}</span>;
    });

  return (
    <div className="space-y-2">
      {blocks.map((b, bi) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
          return (
            <ul key={bi} className="list-disc space-y-1 pl-4 marker:text-accent">
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*[-•*]\s+/, ""), `${bi}-${li}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bi} className="whitespace-pre-wrap">
            {inline(b, String(bi))}
          </p>
        );
      })}
    </div>
  );
}

export function AiAssistant({ open, seed, onClose }: { open: boolean; seed?: string; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"live" | "offline" | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastSeed = useRef<string | undefined>(undefined);

  const send = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || busy) return;
      const history: Msg[] = [...messages, { role: "user", content: q }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });
        if (!res.ok || !res.body) {
          const err = await res.json().catch(() => ({}));
          throw new Error((err as { error?: string }).error || "Something went wrong.");
        }
        setMode(res.headers.get("X-Assistant-Mode") === "live" ? "live" : "offline");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setMessages([...history, { role: "assistant", content: acc }]);
        }
      } catch (e) {
        setMessages([
          ...history,
          {
            role: "assistant",
            content: `${e instanceof Error ? e.message : "Something went wrong."} You can always email ${PROFILE.email}.`,
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy, messages],
  );

  // Auto-send a question passed in from elsewhere (terminal, project page).
  useEffect(() => {
    if (open && seed && seed !== lastSeed.current) {
      lastSeed.current = seed;
      void send(seed);
    }
    if (!open) lastSeed.current = undefined;
  }, [open, seed, send]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="AI assistant"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 36 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-line-strong bg-elev shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-5 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-sunken">
                <Bot className="h-5 w-5 text-accent" />
              </span>
              <div className="flex-1">
                <p className="font-display font-semibold text-fg">Ask about {PROFILE.firstName}</p>
                <p className="font-mono text-[10px] text-faint">
                  {mode === "offline"
                    ? "offline mode · answers from portfolio data"
                    : "powered by Claude · grounded in this portfolio"}
                </p>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sunken hover:text-fg"
                  aria-label="Start over"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sunken hover:text-fg"
                aria-label="Close assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
              {messages.length === 0 && (
                <div>
                  <div className="rounded-2xl border border-line bg-sunken/70 p-4 text-sm leading-relaxed text-muted">
                    <Sparkles className="mb-2 h-4 w-4 text-accent" />
                    Hi! I can answer questions about {PROFILE.firstName}&apos;s experience, projects, AWS work, skills and
                    how to get in touch. Every answer is grounded in this portfolio.
                  </div>
                  <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-faint">Try asking</p>
                  <div className="mt-2 flex flex-col gap-2">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => send(q)}
                        className="rounded-xl border border-line px-3.5 py-2.5 text-left text-sm text-muted transition hover:border-accent hover:text-fg"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <p className="max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-ink">
                      {m.content}
                    </p>
                  </div>
                ) : (
                  <div key={i} className="max-w-[92%] rounded-2xl rounded-bl-md border border-line bg-sunken/70 px-4 py-3 text-sm leading-relaxed text-muted">
                    {m.content ? (
                      <RichText text={m.content} />
                    ) : (
                      <span className="inline-flex gap-1" aria-label="Thinking">
                        {[0, 1, 2].map((d) => (
                          <motion.span
                            key={d}
                            className="h-1.5 w-1.5 rounded-full bg-accent"
                            animate={{ opacity: [0.2, 1, 0.2] }}
                            transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                ),
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="border-t border-line p-4"
            >
              <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-sunken/70 p-2 focus-within:border-accent">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  maxLength={1000}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send(input);
                    }
                  }}
                  placeholder="Ask anything about Vishal's work…"
                  className="max-h-32 min-h-[2.25rem] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-fg outline-none placeholder:text-faint"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  className="grid h-9 w-9 place-items-center rounded-xl bg-fg text-bg transition hover:opacity-90 disabled:opacity-30"
                  aria-label="Send"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
