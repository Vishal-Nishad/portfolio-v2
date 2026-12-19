"use client";

import dynamic from "next/dynamic";
import { useHud } from "../../hero/scenes/kit";
import type { LoopHud } from "./DayLoopScene";

const Scene = dynamic(() => import("./DayLoopScene"), { ssr: false });

const STEPS = ["think", "build", "eat", "gym", "repeat"];

/** The developer's day loop – rendered straight onto the page, no card. */
export function DayLoop() {
  const [hud, push] = useHud<LoopHud>({ label: "THINK", sub: "designing the system", clock: "09:00", idx: 0 });
  return (
    <div className="relative h-full w-full select-none">
      <Scene onHud={push} />
      <div aria-hidden className="pointer-events-none absolute left-1 top-1 font-mono sm:left-2 sm:top-2">
        <p className="text-2xl font-semibold tabular-nums tracking-tight text-fg sm:text-3xl">{hud.clock}</p>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-widest text-accent">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
          {hud.label}
          <span className="font-normal tracking-normal text-faint">· {hud.sub}</span>
        </p>
      </div>
      <p aria-hidden className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] text-faint">
        {STEPS.map((s, i) => (
          <span key={s}>
            <span className={i === hud.idx ? "text-fg" : ""}>{s}</span>
            {i < STEPS.length - 1 && <span className="mx-1.5 text-accent">→</span>}
          </span>
        ))}
      </p>
    </div>
  );
}
