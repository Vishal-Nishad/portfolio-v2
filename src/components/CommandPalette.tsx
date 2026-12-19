"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Command } from "cmdk";
import {
  ArrowRight,
  Copy,
  FileText,
  FolderGit2,
  Hash,
  Mail,
  MoonStar,
  Sparkles,
  SquareTerminal,
} from "lucide-react";
import { NAV_LINKS, PROFILE, PROJECTS } from "@/data/portfolio";
import { GithubIcon, LinkedinIcon } from "./ui/BrandIcons";
import { useUI } from "./Providers";

const itemCls =
  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted outline-none data-[selected=true]:bg-accent/10 data-[selected=true]:text-fg";
const groupCls =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-faint";

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { openAssistant, openProject, openTerminal } = useUI();

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  const goSection = (id: string) => {
    if (window.location.pathname === "/") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      history.replaceState(null, "", `#${id}`);
    } else router.push(`/#${id}`);
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command palette"
      overlayClassName="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
      contentClassName="fixed left-1/2 top-[14vh] z-50 w-[92vw] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-line-strong bg-elev shadow-2xl"
    >
      <div className="flex items-center gap-2 border-b border-line px-4">
        <ArrowRight className="h-4 w-4 text-accent" />
        <Command.Input
          placeholder="Type a command or search…"
          className="h-13 w-full bg-transparent py-4 text-sm text-fg outline-none placeholder:text-faint"
        />
        <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint">ESC</kbd>
      </div>
      <Command.List className="max-h-[60vh] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-faint">
          No results. Try “projects”, “resume” or “ask”.
        </Command.Empty>

        <Command.Group heading="Quick actions" className={groupCls}>
          <Command.Item className={itemCls} onSelect={() => run(() => openAssistant())}>
            <Sparkles className="h-4 w-4 text-accent" /> Ask my AI assistant
          </Command.Item>
          <Command.Item className={itemCls} onSelect={() => run(openTerminal)}>
            <SquareTerminal className="h-4 w-4" /> Open terminal
          </Command.Item>
          <Command.Item
            className={itemCls}
            onSelect={() => run(() => window.open(PROFILE.resumeUrl, "_blank", "noopener,noreferrer"))}
          >
            <FileText className="h-4 w-4" /> Open resume
          </Command.Item>
          <Command.Item
            className={itemCls}
            onSelect={() => run(() => void navigator.clipboard?.writeText(PROFILE.email))}
          >
            <Copy className="h-4 w-4" /> Copy email address
          </Command.Item>
          <Command.Item
            className={itemCls}
            onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}
          >
            <MoonStar className="h-4 w-4" /> Toggle theme
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Navigate" className={groupCls}>
          {NAV_LINKS.map((l) => (
            <Command.Item key={l.id} className={itemCls} onSelect={() => run(() => goSection(l.id))}>
              <Hash className="h-4 w-4" /> {l.label}
            </Command.Item>
          ))}
        </Command.Group>

        <Command.Group heading="Project deep-dives" className={groupCls}>
          {PROJECTS.map((p) => (
            <Command.Item
              key={p.id}
              value={`${p.title} ${p.stack.join(" ")}`}
              className={itemCls}
              onSelect={() => run(() => openProject(p.id))}
            >
              <FolderGit2 className="h-4 w-4" />
              <span className="flex-1 truncate">{p.title}</span>
              <span className="font-mono text-[10px] text-faint">{p.category}</span>
            </Command.Item>
          ))}
        </Command.Group>

        <Command.Group heading="Connect" className={groupCls}>
          <Command.Item className={itemCls} onSelect={() => run(() => window.open(PROFILE.github, "_blank"))}>
            <GithubIcon /> GitHub
          </Command.Item>
          <Command.Item className={itemCls} onSelect={() => run(() => window.open(PROFILE.linkedin, "_blank"))}>
            <LinkedinIcon /> LinkedIn
          </Command.Item>
          <Command.Item className={itemCls} onSelect={() => run(() => (window.location.href = `mailto:${PROFILE.email}`))}>
            <Mail className="h-4 w-4" /> Email me
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
