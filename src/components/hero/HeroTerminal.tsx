"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  ACHIEVEMENTS,
  EDUCATION,
  EXPERIENCE,
  PROFILE,
  PROJECTS,
  SKILLS,
} from "@/data/portfolio";
import { useUI } from "../Providers";

type Line = { kind: "in" | "out" | "err" | "ok" | "dim"; text: string };

const PROMPT = "vishal@portfolio:~$";

const COMMANDS: Record<string, string> = {
  help: "list available commands",
  whoami: "who is Vishal?",
  skills: "technical skills by category",
  experience: "where I work and what I shipped",
  projects: "list projects",
  "open <n>": "open a project deep dive",
  education: "education",
  achievements: "achievements & certifications",
  contact: "how to reach me",
  resume: "open my resume",
  "ask <question>": "ask my AI assistant",
  theme: "toggle light / dark",
  clear: "clear the screen",
};

export function HeroTerminal({ onExit }: { onExit?: () => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { openAssistant, openProject } = useUI();
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState(-1);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const booted = useRef(false);

  const print = (...ls: Line[]) => setLines((prev) => [...prev, ...ls]);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    setLines([
      { kind: "dim", text: "booting portfolio shell v2.0 …" },
      { kind: "ok", text: "✓ services healthy · 0 errors" },
      { kind: "dim", text: "type 'help' to see what I can do – Tab autocompletes, ↑↓ for history" },
    ]);
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [lines]);

  function run(raw: string) {
    const cmdline = raw.trim();
    print({ kind: "in", text: cmdline });
    if (!cmdline) return;
    setHistory((h) => [cmdline, ...h].slice(0, 30));
    setHIdx(-1);
    const [cmd, ...rest] = cmdline.split(/\s+/);
    const arg = rest.join(" ");

    switch (cmd.toLowerCase()) {
      case "help":
        print(
          ...Object.entries(COMMANDS).map(([k, v]) => ({
            kind: "out" as const,
            text: `  ${k.padEnd(16)} ${v}`,
          })),
        );
        break;
      case "whoami":
      case "about":
        print(
          { kind: "ok", text: `${PROFILE.name} – ${PROFILE.role} @ ${PROFILE.company}` },
          { kind: "out", text: PROFILE.summary },
        );
        break;
      case "skills":
        SKILLS.groups.forEach((g) =>
          print({ kind: "out", text: `▸ ${g.title}: ${g.items.map((i) => i.name).join(", ")}` }),
        );
        break;
      case "experience":
        EXPERIENCE.forEach((e) => {
          print({ kind: "ok", text: `${e.role} · ${e.company} · ${e.period}` });
          e.highlights.slice(0, 3).forEach((h) => print({ kind: "out", text: `  • ${h}` }));
          print({ kind: "dim", text: "  … scroll to Experience for the full list" });
        });
        break;
      case "projects":
      case "ls":
        PROJECTS.forEach((p, i) =>
          print({ kind: "out", text: `  [${i + 1}] ${p.title.padEnd(38)} ${p.category}` }),
        );
        print({ kind: "dim", text: "  → 'open 1' for a deep-dive" });
        break;
      case "open":
      case "cd": {
        const n = Number(arg);
        const p = Number.isInteger(n) ? PROJECTS[n - 1] : PROJECTS.find((x) => x.id === arg);
        if (!p) {
          print({ kind: "err", text: `no such project: ${arg || "(empty)"} – try 'projects'` });
        } else {
          print({ kind: "ok", text: `opening ${p.title} …` });
          openProject(p.id);
        }
        break;
      }
      case "education":
        EDUCATION.forEach((e) =>
          print({ kind: "out", text: `▸ ${e.school} – ${e.degree}${e.score ? ` (${e.score})` : ""}` }),
        );
        break;
      case "achievements":
      case "certs":
        ACHIEVEMENTS.items.forEach((a) => print({ kind: "out", text: `▸ [${a.kind}] ${a.title}` }));
        break;
      case "contact":
        print(
          { kind: "out", text: `email    ${PROFILE.email}` },
          { kind: "out", text: `phone    ${PROFILE.phone}` },
          { kind: "out", text: `linkedin ${PROFILE.linkedin}` },
          { kind: "out", text: `github   ${PROFILE.github}` },
        );
        break;
      case "resume":
        print({ kind: "ok", text: "opening resume in a new tab …" });
        window.open(PROFILE.resumeUrl, "_blank", "noopener,noreferrer");
        break;
      case "ask":
        if (!arg) print({ kind: "err", text: "usage: ask <your question>" });
        else {
          print({ kind: "ok", text: "handing over to the AI assistant …" });
          openAssistant(arg);
        }
        break;
      case "theme":
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
        print({ kind: "ok", text: "theme toggled" });
        break;
      case "clear":
        setLines([]);
        break;
      case "sudo":
        if (arg.replace(/\s+/g, "-").toLowerCase().startsWith("hire")) {
          print(
            { kind: "ok", text: "[sudo] permission granted ✓" },
            { kind: "out", text: "great choice. scrolling to contact …" },
          );
          setTimeout(() => {
            onExit?.();
            document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
          }, 700);
        } else print({ kind: "err", text: "nice try 🙂 – but 'sudo hire vishal' works" });
        break;
      case "rm":
        print({ kind: "err", text: "rm: refusing to delete production. idempotency matters." });
        break;
      default:
        print({ kind: "err", text: `command not found: ${cmd} – type 'help'` });
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      run(input);
      setInput("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const i = Math.min(hIdx + 1, history.length - 1);
      if (history[i]) {
        setHIdx(i);
        setInput(history[i]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const i = hIdx - 1;
      setHIdx(Math.max(i, -1));
      setInput(i >= 0 ? history[i] : "");
    } else if (e.key === "Tab") {
      e.preventDefault();
      const names = Object.keys(COMMANDS).map((k) => k.split(" ")[0]);
      const match = names.find((n) => n.startsWith(input.toLowerCase()));
      if (match && input) setInput(match + " ");
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  }

  const color: Record<Line["kind"], string> = {
    in: "text-fg",
    out: "text-muted",
    err: "text-red-500 dark:text-red-400",
    ok: "text-ok",
    dim: "text-faint",
  };

  return (
    <div
      className="flex h-full cursor-text flex-col font-mono text-[12px] leading-relaxed"
      onClick={() => inputRef.current?.focus()}
    >
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto pr-1" aria-live="polite">
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre-wrap break-words ${color[l.kind]}`}>
            {l.kind === "in" ? (
              <>
                <span className="text-accent">{PROMPT}</span> {l.text}
              </>
            ) : (
              l.text
            )}
          </div>
        ))}
        <label className="flex items-center gap-2">
          <span className="shrink-0 text-accent">{PROMPT}</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoFocus
            autoComplete="off"
            aria-label="Terminal input"
            className="w-full bg-transparent text-fg caret-accent outline-none"
          />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-line pt-2">
        {["whoami", "skills", "projects", "sudo hire vishal"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              run(c);
            }}
            className="rounded-md border border-line px-2 py-0.5 text-[11px] text-muted transition hover:border-accent hover:text-fg"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
