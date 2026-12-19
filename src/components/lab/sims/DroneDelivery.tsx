"use client";

import { useEffect, useRef } from "react";
import { C, MONO, drawStats, rng, runCanvas } from "./canvas";

/**
 * Autonomous drone delivery: a hospital hub dispatches drones to incoming
 * requests. Drones steer around no-fly zones and a storm cell that follows
 * the cursor, deliver, and return to the hub.
 */

type V = { x: number; y: number };
type Drone = { p: V; v: V; state: "idle" | "out" | "back"; target: number; trail: V[]; startedAt: number };
type Req = { p: V; state: "pending" | "assigned" | "done"; at: number };

export function DroneDelivery() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const R = rng(7);

    // city blocks in normalised coords
    const blocks: { x: number; y: number; w: number; h: number; shade: number }[] = [];
    // irregular city: big blocks split into small buildings
    for (let gx = 0; gx < 8; gx++) {
      for (let gy = 0; gy < 6; gy++) {
        if (R() < 0.12) continue; // parks / plazas
        const bx = gx / 8 + 0.012;
        const by = gy / 6 + 0.018;
        const bw = 1 / 8 - 0.024;
        const bh = 1 / 6 - 0.036;
        const cols = 1 + Math.floor(R() * 3);
        const rows = 1 + Math.floor(R() * 2);
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < rows; j++)
            blocks.push({
              x: bx + (i * bw) / cols + 0.003,
              y: by + (j * bh) / rows + 0.004,
              w: bw / cols - 0.006,
              h: bh / rows - 0.008,
              shade: 0.018 + R() * 0.03,
            });
      }
    }
    const zones = [
      { x: 0.27, y: 0.32, r: 0.09 },
      { x: 0.73, y: 0.68, r: 0.1 },
    ];
    const hub = { x: 0.5, y: 0.52 };
    const drones: Drone[] = Array.from({ length: 7 }, () => ({
      p: { ...hub },
      v: { x: 0, y: 0 },
      state: "idle",
      target: -1,
      trail: [],
      startedAt: 0,
    }));
    const reqs: Req[] = [];
    const pointer = { x: -1, y: -1, on: false };
    let clock = 0;
    let nextReq = 0.4;
    let delivered = 0;
    let etaSum = 0;
    let rerouteCount = 0;

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - r.left) / r.width;
      pointer.y = (e.clientY - r.top) / r.height;
      pointer.on = true;
    };
    const onLeave = () => (pointer.on = false);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    const obstacles = () => {
      const list = [...zones];
      if (pointer.on) list.push({ x: pointer.x, y: pointer.y, r: 0.11 });
      return list;
    };

    const stop = runCanvas(canvas, (ctx, w, h, dt) => {
      clock += dt;
      const ar = w / h;

      /* ── requests ── */
      nextReq -= dt;
      if (nextReq <= 0 && reqs.filter((r) => r.state !== "done").length < 6) {
        let p: V;
        let tries = 0;
        do {
          p = { x: 0.08 + Math.random() * 0.84, y: 0.14 + Math.random() * 0.76 };
          tries++;
        } while (
          tries < 20 &&
          (Math.hypot((p.x - hub.x) * ar, p.y - hub.y) < 0.25 || zones.some((z) => Math.hypot((p.x - z.x) * ar, p.y - z.y) < z.r + 0.04))
        );
        reqs.push({ p, state: "pending", at: clock });
        nextReq = 0.9 + Math.random() * 1.1;
      }
      for (const d of drones) {
        if (d.state !== "idle") continue;
        const ri = reqs.findIndex((r) => r.state === "pending");
        if (ri < 0) break;
        reqs[ri].state = "assigned";
        d.state = "out";
        d.target = ri;
        d.startedAt = clock;
      }

      /* ── drone steering (normalised space with aspect correction) ── */
      const obs = obstacles();
      for (const d of drones) {
        if (d.state === "idle") {
          d.p.x += (hub.x - d.p.x) * 0.2;
          d.p.y += (hub.y - d.p.y) * 0.2;
          d.trail = [];
          continue;
        }
        const goal = d.state === "out" ? reqs[d.target].p : hub;
        let dx = (goal.x - d.p.x) * ar;
        let dy = goal.y - d.p.y;
        const dist = Math.hypot(dx, dy);
        const speed = 0.32;
        dx = (dx / (dist || 1)) * speed;
        dy = (dy / (dist || 1)) * speed;
        let avoiding = false;
        for (const o of obs) {
          const ox = (d.p.x - o.x) * ar;
          const oy = d.p.y - o.y;
          const od = Math.hypot(ox, oy);
          const reach = o.r + 0.06;
          if (od < reach) {
            avoiding = true;
            const k = ((reach - od) / reach) * 1.4;
            // push out + slide tangentially (pick the side closer to the goal)
            const nx = ox / (od || 1);
            const ny = oy / (od || 1);
            const side = nx * dy - ny * dx > 0 ? 1 : -1;
            dx += (nx * 0.5 + -ny * side) * speed * k;
            dy += (ny * 0.5 + nx * side) * speed * k;
          }
        }
        if (avoiding && Math.random() < dt * 0.6) rerouteCount++;
        d.v.x += (dx - d.v.x) * Math.min(1, dt * 5);
        d.v.y += (dy - d.v.y) * Math.min(1, dt * 5);
        d.p.x += (d.v.x / ar) * dt;
        d.p.y += d.v.y * dt;
        d.trail.push({ ...d.p });
        if (d.trail.length > 26) d.trail.shift();
        if (dist < 0.02) {
          if (d.state === "out") {
            reqs[d.target].state = "done";
            reqs[d.target].at = clock;
            delivered++;
            etaSum += clock - d.startedAt;
            d.state = "back";
          } else {
            d.state = "idle";
          }
        }
      }
      for (let i = reqs.length - 1; i >= 0; i--) {
        if (reqs[i].state === "done" && clock - reqs[i].at > 1.2) {
          // keep indices valid for drones still pointing at later requests
          drones.forEach((d) => d.target > i && d.target--);
          reqs.splice(i, 1);
        }
      }

      /* ── render ── */
      const X = (x: number) => x * w;
      const Y = (y: number) => y * h;
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, w, h);
      for (const b of blocks) {
        ctx.fillStyle = `rgba(255,255,255,${b.shade})`;
        ctx.fillRect(X(b.x), Y(b.y), b.w * w, b.h * h);
        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        ctx.strokeRect(X(b.x) + 0.5, Y(b.y) + 0.5, b.w * w - 1, b.h * h - 1);
      }

      // no-fly zones
      const hatch = (x: number, y: number, r: number, color: string, label: string, alpha = 1) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.ellipse(X(x), Y(y), r * h, r * h, 0, 0, Math.PI * 2);
        ctx.fillStyle = color.replace("1)", "0.08)");
        ctx.fill();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = `600 9px ${MONO}`;
        ctx.textAlign = "center";
        ctx.fillStyle = color;
        ctx.fillText(label, X(x), Y(y) + 3);
        ctx.restore();
      };
      zones.forEach((z) => hatch(z.x, z.y, z.r, "rgba(255,77,79,1)", "NO-FLY"));
      if (pointer.on) hatch(pointer.x, pointer.y, 0.11, "rgba(124,196,255,1)", "STORM CELL", 0.9);

      // requests
      reqs.forEach((r) => {
        const x = X(r.p.x);
        const y = Y(r.p.y);
        if (r.state === "done") {
          const a = clock - r.at;
          ctx.strokeStyle = `rgba(74,222,128,${1 - a / 1.2})`;
          ctx.beginPath();
          ctx.arc(x, y, 6 + a * 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = C.ok;
          ctx.font = `700 12px ${MONO}`;
          ctx.textAlign = "center";
          ctx.fillText("✓", x, y + 4);
          return;
        }
        const pulse = 4 + Math.sin(clock * 5 + r.at) * 1.5;
        ctx.fillStyle = r.state === "pending" ? C.blue : C.accent;
        ctx.beginPath();
        ctx.arc(x, y, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = r.state === "pending" ? "rgba(124,196,255,0.4)" : "rgba(255,106,43,0.4)";
        ctx.beginPath();
        ctx.arc(x, y, pulse + 6, 0, Math.PI * 2);
        ctx.stroke();
      });

      // hub
      ctx.save();
      ctx.translate(X(hub.x), Y(hub.y));
      ctx.fillStyle = C.panel;
      ctx.strokeStyle = C.fg;
      ctx.beginPath();
      ctx.roundRect(-16, -16, 32, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = C.red;
      ctx.fillRect(-2.5, -9, 5, 18);
      ctx.fillRect(-9, -2.5, 18, 5);
      ctx.font = `600 9px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillStyle = C.faint;
      ctx.fillText("MED HUB", 0, 30);
      ctx.restore();

      // drones
      for (const d of drones) {
        if (d.state === "idle") continue;
        if (d.trail.length > 1) {
          ctx.beginPath();
          d.trail.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
          ctx.strokeStyle = d.state === "out" ? "rgba(255,106,43,0.45)" : "rgba(255,255,255,0.2)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        const ang = Math.atan2(d.v.y, d.v.x / (w / h));
        ctx.save();
        ctx.translate(X(d.p.x), Y(d.p.y));
        ctx.rotate(ang);
        ctx.fillStyle = d.state === "out" ? C.accent : C.fg;
        ctx.shadowColor = C.accent;
        ctx.shadowBlur = d.state === "out" ? 10 : 0;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-6, -5);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        if (d.state === "out") {
          const g = reqs[d.target]?.p;
          if (g) {
            ctx.setLineDash([2, 6]);
            ctx.strokeStyle = "rgba(255,106,43,0.25)";
            ctx.beginPath();
            ctx.moveTo(X(d.p.x), Y(d.p.y));
            ctx.lineTo(X(g.x), Y(g.y));
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      const inFlight = drones.filter((d) => d.state !== "idle").length;
      drawStats(ctx, w, [
        ["DELIVERED", String(delivered), C.ok],
        ["IN FLIGHT", `${inFlight}/${drones.length}`, C.accent],
        ["AVG ETA", delivered ? `${(etaSum / delivered).toFixed(1)}s` : "–"],
      ]);
      ctx.font = `10px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillStyle = C.faint;
      ctx.fillText(`reroutes around hazards: ${rerouteCount}`, 16, h - 16);
    });

    return () => {
      stop();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="h-full w-full cursor-none" />;
}
