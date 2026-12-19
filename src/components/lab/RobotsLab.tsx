"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useHud } from "../hero/scenes/kit";
import type { RiverHud } from "../hero/scenes/RiverCleanup";
import type { SortHud } from "../hero/scenes/RecyclingSorter";
import type { CareHud } from "../hero/scenes/ElderCare";

const RiverCleanup = dynamic(() => import("../hero/scenes/RiverCleanup").then((m) => m.RiverCleanup), { ssr: false });
const RecyclingSorter = dynamic(() => import("../hero/scenes/RecyclingSorter").then((m) => m.RecyclingSorter), { ssr: false });
const ElderCare = dynamic(() => import("../hero/scenes/ElderCare").then((m) => m.ElderCare), { ssr: false });

function Frame({ unit, sub, status, children, bottom }: { unit: string; sub: string; status: string; children: React.ReactNode; bottom: React.ReactNode }) {
  return (
    <div className="hud relative h-[440px] overflow-hidden rounded-xl sm:h-[540px]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 70% 20%, color-mix(in oklab, var(--accent) 12%, transparent), transparent 60%)" }}
      />
      {children}
      <div className="pointer-events-none absolute left-5 top-4">
        <p className="font-mono text-[12px] font-semibold tracking-wider text-fg">{unit}</p>
        <p className="mt-0.5 font-mono text-[11px] text-muted">{sub}</p>
      </div>
      <div className="pointer-events-none absolute right-5 top-4 inline-flex items-center gap-2 rounded-full border border-line-strong bg-bg/70 px-3 py-1.5 font-mono text-[11px] font-semibold text-fg backdrop-blur">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
        {status}
      </div>
      <div className="pointer-events-none absolute inset-x-5 bottom-4">{bottom}</div>
    </div>
  );
}

function Stat({ k, v, color = "text-fg" }: { k: string; v: string; color?: string }) {
  return (
    <div className="rounded-lg border border-line bg-bg/75 px-3 py-2 backdrop-blur">
      <p className="font-mono text-[10px] uppercase tracking-widest text-faint">{k}</p>
      <p className={`font-mono text-lg font-semibold ${color}`}>{v}</p>
    </div>
  );
}

function Option({ id, name, why, children }: { id: string; name: string; why: string; children: React.ReactNode }) {
  return (
    <section id={`opt-${id}`} className="scroll-mt-16 border-b border-line">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <div className="flex items-center gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent font-display text-xl font-bold text-accent-ink">{id}</span>
            <h2 className="font-display text-2xl font-semibold">{name}</h2>
          </div>
          <p className="mt-4 leading-relaxed text-muted">{why}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

export function RobotsLab() {
  const [river, pushRiver] = useHud<RiverHud>({ status: "SCANNING WATER", removed: 0, kg: 0 });
  const [sort, pushSort] = useHud<SortHud>({ status: "WAITING FOR NEXT ITEM", counts: [0, 0, 0], accuracy: 0 });
  const [care, pushCare] = useHud<CareHud>({ step: 0, status: "08:00 · MEDICATION REMINDER" });

  return (
    <main className="dark min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-accent">Design lab · not live</p>
            <h1 className="font-display text-lg font-semibold">Hero robot doing useful work – pick one</h1>
          </div>
          <div className="flex items-center gap-2">
            <nav className="hidden gap-1 font-mono text-xs sm:flex">
              {["A", "B", "C"].map((k) => (
                <a key={k} href={`#opt-${k}`} className="rounded-md border border-line px-2.5 py-1.5 text-muted hover:border-accent hover:text-fg">
                  {k}
                </a>
              ))}
            </nav>
            <Link href="/" className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">
              ← Back to site
            </Link>
          </div>
        </div>
      </header>

      <Option id="A" name="River cleanup robot" why="A floating platform with the same robotic arm scans the river and pulls plastic bottles, cans and bags out of the water into its bin. Instantly readable: robot + river + trash = cleaning the planet.">
        <Frame
          unit="UNIT RC-01"
          sub="river cleanup · autonomous"
          status={river.status}
          bottom={
            <div className="flex items-end justify-between gap-3">
              <Stat k="Plastic removed" v={`${river.removed} items`} color="text-ok" />
              <Stat k="Weight" v={`${river.kg.toFixed(2)} kg`} color="text-accent" />
            </div>
          }
        >
          <RiverCleanup onHud={pushRiver} />
        </Frame>
      </Option>

      <Option id="B" name="Recycling sorter" why="Mixed waste rides a conveyor through a scanner; the arm picks each item and drops it into the right bin – plastic, metal or paper. The 'dirty job' robots should do, shown in seconds.">
        <Frame
          unit="UNIT RS-02"
          sub="waste sorting · vision + pick"
          status={sort.status}
          bottom={
            <div className="flex items-end gap-2">
              <Stat k="Plastic" v={String(sort.counts[0])} color="text-[#4fb3ff]" />
              <Stat k="Metal" v={String(sort.counts[1])} color="text-[#c4c8cf]" />
              <Stat k="Paper" v={String(sort.counts[2])} color="text-[#d9a35b]" />
            </div>
          }
        >
          <RecyclingSorter onHud={pushSort} />
        </Frame>
      </Option>

      <Option id="C" name="Elder-care home robot" why="At medication time, a friendly home robot fetches water and medicine from the kitchen, brings it to the person in the armchair, hands it over and goes back to its dock. Warm, human, and obviously useful.">
        <Frame
          unit="UNIT HC-03"
          sub="home care assistant"
          status={care.status}
          bottom={
            <ol className="flex flex-wrap gap-1.5">
              {["Reminder", "Fetch water", "Deliver", "Drinks", "Clear up"].map((s, i) => (
                <li
                  key={s}
                  className={`rounded-full border px-2.5 py-1 font-mono text-[11px] backdrop-blur ${
                    i === care.step
                      ? "border-accent bg-accent text-accent-ink"
                      : i < care.step
                        ? "border-ok/40 bg-bg/70 text-ok"
                        : "border-line bg-bg/70 text-faint"
                  }`}
                >
                  {i < care.step ? "✓ " : ""}
                  {s}
                </li>
              ))}
            </ol>
          }
        >
          <ElderCare onHud={pushCare} />
        </Frame>
      </Option>

      <p className="py-14 text-center font-mono text-xs text-faint">Tell me A, B or C (or mix) – I&apos;ll put it in the hero with the same HUD style.</p>
    </main>
  );
}
