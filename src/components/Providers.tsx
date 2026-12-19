"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";
import { CommandPalette } from "./CommandPalette";
import { AiAssistant } from "./AiAssistant";
import { ProjectModal } from "./projects/ProjectModal";
import { TerminalModal } from "./hero/TerminalModal";

interface UIState {
  openCommand: () => void;
  openAssistant: (prompt?: string) => void;
  openProject: (id: string) => void;
  openTerminal: () => void;
}

const UIContext = createContext<UIState | null>(null);

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used inside <Providers>");
  return ctx;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiSeed, setAiSeed] = useState<string | undefined>();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [termOpen, setTermOpen] = useState(false);

  const openAssistant = useCallback((prompt?: string) => {
    setAiSeed(prompt);
    setCmdOpen(false);
    setProjectId(null);
    setTermOpen(false);
    setAiOpen(true);
  }, []);

  const openProject = useCallback((id: string) => {
    setCmdOpen(false);
    setAiOpen(false);
    setTermOpen(false);
    setProjectId(id);
  }, []);

  const openTerminal = useCallback(() => {
    setCmdOpen(false);
    setTermOpen(true);
  }, []);

  const openCommand = useCallback(() => setCmdOpen(true), []);

  // Ctrl/⌘ + K anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Shareable deep links: /#project=<id>
  useEffect(() => {
    const fromHash = () => {
      const m = window.location.hash.match(/^#project=([a-z0-9-]+)$/);
      if (m) setProjectId(m[1]);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const value = useMemo(
    () => ({ openCommand, openAssistant, openProject, openTerminal }),
    [openCommand, openAssistant, openProject, openTerminal],
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <UIContext.Provider value={value}>
          {children}
          <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
          <ProjectModal
            id={projectId}
            onNavigate={setProjectId}
            onClose={() => {
              setProjectId(null);
              if (window.location.hash.startsWith("#project=")) history.replaceState(null, "", " ");
            }}
          />
          <TerminalModal open={termOpen} onClose={() => setTermOpen(false)} />
          <AiAssistant
            open={aiOpen}
            seed={aiSeed}
            onClose={() => {
              setAiOpen(false);
              setAiSeed(undefined);
            }}
          />
        </UIContext.Provider>
      </MotionConfig>
    </ThemeProvider>
  );
}
