import { Reveal } from "./Reveal";

/** Glowing ring node, the same one the Education timeline uses. */
export function RailNode({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid h-[15px] w-[15px] place-items-center rounded-full border-2 border-accent bg-bg shadow-[0_0_14px_rgba(255,106,43,0.55)] ${className}`}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-accent" />
    </span>
  );
}

/** Vertical orange rail that fades out downwards. */
export function RailLine({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`absolute w-px bg-gradient-to-b from-accent via-accent/35 to-transparent ${className}`}
    />
  );
}

/** "● LABEL · note" in the HUD mono style. */
export function HudLine({ label, note, className = "" }: { label: string; note?: string; className?: string }) {
  return (
    <p className={`font-mono text-[11px] ${className}`}>
      <span className="font-semibold uppercase tracking-widest text-accent">● {label}</span>
      {note ? (
        <>
          <span className="px-2 text-faint">·</span>
          <span className="tracking-wide text-faint">{note}</span>
        </>
      ) : null}
    </p>
  );
}

/**
 * Outlined card: visible border, transparent fill so it sits on the page, and a short
 * glowing segment on the top edge that runs the full width on hover.
 */
export const PANEL =
  "group/panel relative rounded-2xl border border-line-strong p-6 transition-colors duration-300 hover:border-accent/60 sm:p-7";

export function PanelGlow() {
  return (
    <>
      <span
        aria-hidden
        className="absolute -top-px left-6 h-px w-14 bg-accent shadow-[0_0_12px_rgba(255,106,43,0.8)] transition-[width] duration-500 ease-out group-hover/panel:w-[calc(100%-3rem)] sm:left-7 sm:group-hover/panel:w-[calc(100%-3.5rem)]"
      />
      <span
        aria-hidden
        className="absolute -top-[4px] left-6 h-[7px] w-[7px] rounded-full bg-accent shadow-[0_0_10px_rgba(255,106,43,0.9)] sm:left-7"
      />
    </>
  );
}

/** A category in its own outlined card: "● LABEL · note", a title, then the content. */
export function Zone({
  label,
  note,
  title,
  delay = 0,
  className = "",
  children,
}: {
  label: string;
  note?: string;
  title?: string;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal delay={delay} className={className}>
      <div className={`${PANEL} h-full`}>
        <PanelGlow />
        <HudLine label={label} note={note} />
        {title ? <h3 className="mt-1.5 font-display text-xl font-semibold text-fg sm:text-2xl">{title}</h3> : null}
        {children}
      </div>
    </Reveal>
  );
}
