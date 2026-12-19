"use client";

import Link from "next/link";
import dynamic from "next/dynamic";

const SelfHealing = dynamic(() => import("./sims/SelfHealing").then((m) => m.SelfHealing), { ssr: false });
const DroneDelivery = dynamic(() => import("./sims/DroneDelivery").then((m) => m.DroneDelivery), { ssr: false });
const SmartIntersection = dynamic(() => import("./sims/SmartIntersection").then((m) => m.SmartIntersection), { ssr: false });
const OrbitalTraffic = dynamic(() => import("./sims/OrbitalTraffic").then((m) => m.OrbitalTraffic), { ssr: false });

const OPTIONS = [
  {
    id: "A",
    name: "Self-healing infrastructure",
    tag: "SIM · AUTONOMOUS OPS",
    problem: "Servers fail at 3 a.m. and requests are lost until a human wakes up.",
    solution: "Health checks detect the failure, traffic reroutes instantly and a replacement boots – uptime stays ~99.9%.",
    hint: "Click any service to kill it and watch the system heal itself.",
    why: "Closest to your real work (reliability, queues, Lambda) – tells your story in 5 seconds.",
    Sim: SelfHealing,
  },
  {
    id: "B",
    name: "Autonomous drone delivery",
    tag: "SIM · MEDICAL LOGISTICS",
    problem: "Urgent medicine stuck in city traffic; weather and no-fly zones make routing hard.",
    solution: "A drone fleet is dispatched per request and re-plans around hazards in real time.",
    hint: "Move your cursor over it – you become a storm cell the drones must avoid.",
    why: "Most playful and interactive; strong 'future' feel.",
    Sim: DroneDelivery,
  },
  {
    id: "C",
    name: "Smart intersection, no traffic lights",
    tag: "SIM · AUTONOMOUS TRAFFIC",
    problem: "Traffic lights waste time – cars wait at red even when the road is empty.",
    solution: "Self-driving cars reserve the intersection cells they need from a server; zero collisions, less waiting.",
    hint: "Watch the orange cells – each is a live reservation granted by the server.",
    why: "A distributed-systems idea (locking / reservations) shown as something everyone understands.",
    Sim: SmartIntersection,
  },
  {
    id: "D",
    name: "Space traffic control",
    tag: "SIM · ORBITAL SAFETY",
    problem: "Thousands of satellites share orbits with debris – one collision creates thousands more.",
    solution: "A predictor looks ahead, flags conjunctions and the satellite raises its orbit to dodge, then returns.",
    hint: "Watch for red CONJUNCTION markers and satellites going orange.",
    why: "The most cinematic and 'wow' at first glance.",
    Sim: OrbitalTraffic,
  },
];

export function HeroLab() {
  return (
    <main className="dark min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-accent">Design lab · not live</p>
            <h1 className="font-display text-lg font-semibold">Hero visual – pick one</h1>
          </div>
          <div className="flex items-center gap-2">
            <nav className="hidden gap-1 font-mono text-xs sm:flex">
              {OPTIONS.map((o) => (
                <a key={o.id} href={`#opt-${o.id}`} className="rounded-md border border-line px-2.5 py-1.5 text-muted hover:border-accent hover:text-fg">
                  {o.id}
                </a>
              ))}
            </nav>
            <Link href="/" className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">
              ← Back to site
            </Link>
          </div>
        </div>
      </header>

      {OPTIONS.map(({ id, name, tag, problem, solution, hint, why, Sim }) => (
        <section key={id} id={`opt-${id}`} className="scroll-mt-16 border-b border-line">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div>
              <div className="flex items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent font-display text-xl font-bold text-accent-ink">
                  {id}
                </span>
                <h2 className="font-display text-2xl font-semibold">{name}</h2>
              </div>
              <dl className="mt-6 space-y-4">
                <div className="rounded-xl border border-line bg-elev p-4">
                  <dt className="font-mono text-[11px] uppercase tracking-widest text-[#ff4d4f]">Problem</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed text-muted">{problem}</dd>
                </div>
                <div className="rounded-xl border border-line bg-elev p-4">
                  <dt className="font-mono text-[11px] uppercase tracking-widest text-ok">Solution shown live</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed text-muted">{solution}</dd>
                </div>
              </dl>
              <p className="mt-5 font-mono text-xs text-accent">▸ {hint}</p>
              <p className="mt-2 text-sm text-faint">Why pick it: {why}</p>
            </div>

            {/* frame mirrors the hero's right column */}
            <div className="hud relative h-[420px] overflow-hidden rounded-xl border border-line bg-[#0b0c0e] sm:h-[480px]">
              <Sim />
              <div className="pointer-events-none absolute left-4 top-3">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-fg">{tag}</p>
                <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-ok">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ok" /> live simulation
                </p>
              </div>
            </div>
          </div>
        </section>
      ))}

      <p className="py-14 text-center font-mono text-xs text-faint">
        Tell me A, B, C or D – or keep the robot arm. I&apos;ll then fit it into the hero (same frame, same HUD style).
      </p>
    </main>
  );
}
