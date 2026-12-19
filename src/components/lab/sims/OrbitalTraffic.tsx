"use client";

import { useEffect, useRef } from "react";
import { C, MONO, drawStats, rng, runCanvas } from "./canvas";

/**
 * Space traffic control: satellites share orbits with debris. A predictor
 * looks a few seconds ahead; when a conjunction (near-collision) is coming,
 * the satellite raises its orbit, lets the debris pass, then returns.
 */

type Orbit = { r: number; inc: number; node: number; phase: number; w: number };
type Sat = Orbit & { name: string; boost: number; boostUntil: number; threat: { x: number; y: number; z: number; t: number } | null };

const TILT = 0.42;

function pos3(o: Orbit, phase: number, extra = 0) {
  const r = o.r + extra;
  // circle in orbital plane → inclination about X → node rotation about Z(up = Y here)
  const x0 = r * Math.cos(phase);
  const z0 = r * Math.sin(phase);
  const y1 = -z0 * Math.sin(o.inc);
  const z1 = z0 * Math.cos(o.inc);
  const x = x0 * Math.cos(o.node) - z1 * Math.sin(o.node);
  const z = x0 * Math.sin(o.node) + z1 * Math.cos(o.node);
  return { x, y: y1, z };
}
function project(p: { x: number; y: number; z: number }) {
  // camera tilted down a little
  const y = p.y * Math.cos(TILT) - p.z * Math.sin(TILT);
  const depth = p.y * Math.sin(TILT) + p.z * Math.cos(TILT);
  return { x: p.x, y, depth };
}

export function OrbitalTraffic() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const R = rng(42);
    const mk = (r: number): Orbit => ({
      r,
      inc: (R() - 0.5) * 1.3,
      node: R() * Math.PI * 2,
      phase: R() * Math.PI * 2,
      w: 0.9 / Math.pow(r, 1.5),
    });
    const sats: Sat[] = ["SAT-A1", "SAT-B4", "SAT-C2", "SAT-D7", "SAT-E3"].map((name, i) => ({
      ...mk(1.45 + i * 0.16),
      name,
      boost: 0,
      boostUntil: 0,
      threat: null,
    }));
    // debris clustered around the satellites' altitudes, some retrograde
    const debris: Orbit[] = Array.from({ length: 46 }, () => {
      const o = mk(1.4 + R() * 0.75);
      if (R() < 0.5) o.w *= -1;
      return o;
    });
    const stars = Array.from({ length: 90 }, () => ({ x: R(), y: R(), a: 0.15 + R() * 0.5 }));
    let clock = 0;
    let predictAcc = 0;
    let avoided = 0;
    let dv = 0;

    const stop = runCanvas(canvas, (ctx, w, h, dt) => {
      clock += dt;
      const cx = w / 2;
      const cy = h / 2 + 12;
      const unit = Math.min(w, h) * 0.2; // px per orbital unit (earth radius = 1)

      /* ── propagate ── */
      sats.forEach((s) => {
        s.phase += s.w * dt;
        const target = clock < s.boostUntil ? 0.22 : 0;
        s.boost += (target - s.boost) * Math.min(1, dt * 2.5);
      });
      debris.forEach((d) => (d.phase += d.w * dt));

      /* ── conjunction prediction (look ahead 3s) ── */
      predictAcc += dt;
      if (predictAcc > 0.2) {
        predictAcc = 0;
        for (const s of sats) {
          if (clock < s.boostUntil) continue;
          s.threat = null;
          outer: for (let k = 1; k <= 15; k++) {
            const t = k * 0.2;
            const sp = pos3(s, s.phase + s.w * t, s.boost);
            for (const d of debris) {
              const dp = pos3(d, d.phase + d.w * t);
              if (Math.hypot(sp.x - dp.x, sp.y - dp.y, sp.z - dp.z) < 0.09) {
                s.threat = { ...sp, t };
                s.boostUntil = clock + t + 1.6;
                avoided++;
                dv += 0.1 + Math.random() * 0.08;
                break outer;
              }
            }
          }
        }
      }

      /* ── render ── */
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, w, h);
      stars.forEach((s) => {
        ctx.fillStyle = `rgba(255,255,255,${s.a})`;
        ctx.fillRect(s.x * w, s.y * h, 1, 1);
      });

      const toScreen = (p: { x: number; y: number; z: number }) => {
        const q = project(p);
        return { x: cx + q.x * unit, y: cy + q.y * unit, depth: q.depth, behind: q.depth < 0 && Math.hypot(q.x, q.y) < 1 };
      };

      // orbit paths (back halves first, then earth, then front)
      const drawOrbit = (o: Orbit, extra: number, color: string, front: boolean) => {
        ctx.strokeStyle = color;
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 96; i++) {
          const p = toScreen(pos3(o, (i / 96) * Math.PI * 2, extra));
          const visible = front ? p.depth >= 0 : p.depth < 0 && !p.behind;
          if (visible) {
            if (pen) ctx.lineTo(p.x, p.y);
            else ctx.moveTo(p.x, p.y);
            pen = true;
          } else pen = false;
        }
        ctx.stroke();
      };
      sats.forEach((s) => drawOrbit(s, s.boost, "rgba(124,196,255,0.12)", false));

      // debris + sats behind earth
      const drawDebris = (front: boolean) =>
        debris.forEach((d) => {
          const p = toScreen(pos3(d, d.phase));
          if (p.behind || (p.depth >= 0) !== front) return;
          ctx.fillStyle = front ? "rgba(196,200,207,0.75)" : "rgba(196,200,207,0.3)";
          ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        });
      drawDebris(false);

      // earth
      const er = unit;
      const glow = ctx.createRadialGradient(cx, cy, er * 0.9, cx, cy, er * 1.35);
      glow.addColorStop(0, "rgba(124,196,255,0.25)");
      glow.addColorStop(1, "rgba(124,196,255,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, er * 1.35, 0, Math.PI * 2);
      ctx.fill();
      const body = ctx.createRadialGradient(cx - er * 0.35, cy - er * 0.4, er * 0.1, cx, cy, er);
      body.addColorStop(0, "#1d3450");
      body.addColorStop(1, "#070b12");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, er, 0, Math.PI * 2);
      ctx.fill();
      // rotating meridians + latitude lines
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, er, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = "rgba(124,196,255,0.16)";
      for (let i = 0; i < 6; i++) {
        const a = clock * 0.15 + (i / 6) * Math.PI;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(Math.cos(a)) * er, er, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = -2; i <= 2; i++) {
        const yy = cy + (i / 3) * er * Math.cos(TILT);
        const rx = Math.sqrt(Math.max(0, 1 - (i / 3) ** 2)) * er;
        ctx.beginPath();
        ctx.ellipse(cx, yy, rx, rx * Math.sin(TILT), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      sats.forEach((s) => drawOrbit(s, s.boost, "rgba(124,196,255,0.28)", true));
      drawDebris(true);

      // satellites
      ctx.font = `600 9px ${MONO}`;
      sats.forEach((s) => {
        const p = toScreen(pos3(s, s.phase, s.boost));
        if (p.behind) return;
        const evading = clock < s.boostUntil;
        if (s.threat && evading) {
          const tp = toScreen(s.threat);
          ctx.strokeStyle = "rgba(255,77,79,0.7)";
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(tp.x, tp.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = C.red;
          ctx.beginPath();
          ctx.moveTo(tp.x - 5, tp.y - 5);
          ctx.lineTo(tp.x + 5, tp.y + 5);
          ctx.moveTo(tp.x + 5, tp.y - 5);
          ctx.lineTo(tp.x - 5, tp.y + 5);
          ctx.stroke();
          ctx.fillStyle = C.red;
          ctx.textAlign = "left";
          ctx.fillText("CONJUNCTION", tp.x + 8, tp.y - 6);
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        const col = evading ? C.accent : C.fg;
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = evading ? 14 : 6;
        ctx.fillRect(-3, -3, 6, 6);
        ctx.shadowBlur = 0;
        ctx.fillStyle = evading ? "rgba(255,106,43,0.8)" : "rgba(124,196,255,0.8)";
        ctx.fillRect(-11, -1.5, 6, 3);
        ctx.fillRect(5, -1.5, 6, 3);
        if (evading) {
          ctx.strokeStyle = "rgba(255,106,43,0.6)";
          ctx.beginPath();
          ctx.arc(0, 0, 10 + Math.sin(clock * 10) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = evading ? C.accent : C.faint;
        ctx.textAlign = "left";
        ctx.fillText(evading ? `${s.name} ▲ RAISING ORBIT` : s.name, 14, 3);
        ctx.restore();
      });

      drawStats(ctx, w, [
        ["TRACKED", String(sats.length + debris.length)],
        ["AVOIDED", String(avoided), C.ok],
        ["Δv USED", `${dv.toFixed(1)} m/s`, C.accent],
      ]);
      ctx.font = `10px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillStyle = C.faint;
      ctx.fillText("collisions: 0 · look-ahead 3.0s", 16, h - 16);
    });

    return stop;
  }, []);

  return <canvas ref={ref} className="h-full w-full" />;
}
