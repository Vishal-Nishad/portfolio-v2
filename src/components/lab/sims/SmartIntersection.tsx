"use client";

import { useEffect, useRef } from "react";
import { C, MONO, drawStats, runCanvas } from "./canvas";

/**
 * Smart intersection with no traffic lights: every autonomous car asks a
 * reservation server for the intersection cells on its path. Cars only enter
 * once their cells are granted – so traffic flows with zero collisions.
 */

type Dir = "N" | "S" | "E" | "W";
type Cell = "NE" | "NW" | "SE" | "SW";
type Car = { id: number; dir: Dir; p: number; v: number; reserved: boolean; requestedAt: number; waited: number; hue: number };

const PATH: Record<Dir, Cell[]> = { N: ["SE", "NE"], S: ["NW", "SW"], E: ["SW", "SE"], W: ["NE", "NW"] };
const DIRS: Dir[] = ["N", "S", "E", "W"];

export function SmartIntersection() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const cars: Car[] = [];
    const held: Partial<Record<Cell, number>> = {};
    const nextSpawn: Record<Dir, number> = { N: 0.2, S: 0.9, E: 0.5, W: 1.3 };
    let id = 0;
    let clock = 0;
    let passed = 0;
    let waitSum = 0;
    let grants: { car: number; at: number }[] = [];

    const stop = runCanvas(canvas, (ctx, w, h, dt) => {
      clock += dt;
      const s = Math.min(w, h);
      const cx = w / 2;
      const cy = h / 2 + 10;
      const lane = s * 0.065;
      const L = lane; // half-size of the intersection box
      const carL = s * 0.075;
      const carW = s * 0.04;
      const vmax = s * 0.28;
      const D = Math.max(w, h) / 2 + carL;
      const stopLine = -L - carL / 2 - 4;
      const exitAt = L + carL / 2;

      /* ── spawn ── */
      for (const dir of DIRS) {
        nextSpawn[dir] -= dt;
        if (nextSpawn[dir] > 0) continue;
        const last = cars.filter((c) => c.dir === dir).reduce((m, c) => Math.min(m, c.p), Infinity);
        if (last > -D + carL * 1.8) {
          cars.push({ id: ++id, dir, p: -D, v: vmax, reserved: false, requestedAt: 0, waited: 0, hue: Math.random() });
          nextSpawn[dir] = 0.9 + Math.random() * 1.6;
        }
      }

      /* ── reservation server (first come, first served; atomic grant of all cells) ── */
      const requesting = cars
        .filter((c) => !c.reserved && c.p > stopLine - carL * 2.5 && c.p < exitAt)
        .map((c) => {
          if (!c.requestedAt) c.requestedAt = clock;
          return c;
        })
        .sort((a, b) => a.requestedAt - b.requestedAt);
      for (const c of requesting) {
        const cells = PATH[c.dir];
        if (cells.every((cell) => held[cell] === undefined)) {
          cells.forEach((cell) => (held[cell] = c.id));
          c.reserved = true;
          grants.push({ car: c.id, at: clock });
        }
      }
      grants = grants.filter((g) => clock - g.at < 0.5);

      /* ── motion ── */
      for (const c of cars) {
        let limit = Infinity;
        const ahead = cars.filter((o) => o.dir === c.dir && o.p > c.p).reduce((m, o) => Math.min(m, o.p), Infinity);
        if (ahead < Infinity) limit = ahead - carL * 1.5;
        if (!c.reserved && c.p <= stopLine) limit = Math.min(limit, stopLine);
        const want = c.p + vmax * dt;
        const np = Math.min(want, limit);
        // smooth decel
        const target = Math.max(0, (np - c.p) / dt);
        c.v += (target - c.v) * Math.min(1, dt * 8);
        c.p += Math.min(c.v * dt, Math.max(0, limit - c.p));
        if (c.v < vmax * 0.2) c.waited += dt;
        if (c.reserved && c.p > exitAt) {
          PATH[c.dir].forEach((cell) => held[cell] === c.id && delete held[cell]);
          c.reserved = false;
          c.requestedAt = -1; // done
        }
      }
      for (let i = cars.length - 1; i >= 0; i--) {
        if (cars[i].p > D) {
          passed++;
          waitSum += cars[i].waited;
          cars.splice(i, 1);
        }
      }

      /* ── render ── */
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, w, h);
      // roads
      ctx.fillStyle = "#16181c";
      ctx.fillRect(cx - L, 0, L * 2, h);
      ctx.fillRect(0, cy - L, w, L * 2);
      // lane markings
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, cy - L);
      ctx.moveTo(cx, cy + L);
      ctx.lineTo(cx, h);
      ctx.moveTo(0, cy);
      ctx.lineTo(cx - L, cy);
      ctx.moveTo(cx + L, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      // stop lines
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy + L + 3);
      ctx.lineTo(cx + L, cy + L + 3);
      ctx.moveTo(cx - L, cy - L - 3);
      ctx.lineTo(cx, cy - L - 3);
      ctx.moveTo(cx - L - 3, cy);
      ctx.lineTo(cx - L - 3, cy + L);
      ctx.moveTo(cx + L + 3, cy - L);
      ctx.lineTo(cx + L + 3, cy);
      ctx.stroke();
      ctx.lineWidth = 1;

      // reservation cells
      const cellRect: Record<Cell, [number, number]> = { NW: [cx - L, cy - L], NE: [cx, cy - L], SW: [cx - L, cy], SE: [cx, cy] };
      (Object.keys(cellRect) as Cell[]).forEach((cell) => {
        const [x, y] = cellRect[cell];
        const owner = held[cell];
        ctx.fillStyle = owner !== undefined ? "rgba(255,106,43,0.22)" : "rgba(255,255,255,0.02)";
        ctx.fillRect(x + 1, y + 1, L - 2, L - 2);
        ctx.strokeStyle = owner !== undefined ? C.accent : "rgba(255,255,255,0.1)";
        ctx.strokeRect(x + 1, y + 1, L - 2, L - 2);
      });

      // reservation server chip
      const sx = 18;
      const sy = h - 58;
      ctx.fillStyle = C.panel;
      ctx.strokeStyle = C.lineStrong;
      ctx.beginPath();
      ctx.roundRect(sx, sy, 168, 40, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = `600 10px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillStyle = C.fg;
      ctx.fillText("RESERVATION SERVER", sx + 12, sy + 17);
      ctx.fillStyle = C.ok;
      ctx.font = `9px ${MONO}`;
      ctx.fillText(`● online · ${Object.keys(held).length}/4 cells held`, sx + 12, sy + 31);

      // cars
      const carPos = (c: Car) => {
        switch (c.dir) {
          case "N":
            return { x: cx + lane / 2, y: cy - c.p, a: -Math.PI / 2 };
          case "S":
            return { x: cx - lane / 2, y: cy + c.p, a: Math.PI / 2 };
          case "E":
            return { x: cx + c.p, y: cy + lane / 2, a: 0 };
          default:
            return { x: cx - c.p, y: cy - lane / 2, a: Math.PI };
        }
      };
      for (const c of cars) {
        const { x, y, a } = carPos(c);
        const waiting = !c.reserved && c.v < vmax * 0.5 && c.p < 0;
        // grant beam
        const g = grants.find((gr) => gr.car === c.id);
        if (g) {
          ctx.strokeStyle = `rgba(255,106,43,${1 - (clock - g.at) / 0.5})`;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(sx + 168, sy + 20);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        // headlight cone
        const grad = ctx.createLinearGradient(carL / 2, 0, carL * 2, 0);
        grad.addColorStop(0, "rgba(255,240,200,0.22)");
        grad.addColorStop(1, "rgba(255,240,200,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(carL / 2, -carW / 3);
        ctx.lineTo(carL * 2, -carW);
        ctx.lineTo(carL * 2, carW);
        ctx.lineTo(carL / 2, carW / 3);
        ctx.fill();
        // body
        ctx.fillStyle = c.reserved ? "#e9e7e1" : "#9aa0a8";
        ctx.beginPath();
        ctx.roundRect(-carL / 2, -carW / 2, carL, carW, 4);
        ctx.fill();
        ctx.fillStyle = "rgba(11,12,14,0.75)";
        ctx.fillRect(carL * 0.05, -carW / 2 + 2, carL * 0.22, carW - 4);
        // brake lights
        ctx.fillStyle = waiting ? C.red : "rgba(255,77,79,0.35)";
        if (waiting) {
          ctx.shadowColor = C.red;
          ctx.shadowBlur = 8;
        }
        ctx.fillRect(-carL / 2, -carW / 2 + 1, 2, 4);
        ctx.fillRect(-carL / 2, carW / 2 - 5, 2, 4);
        ctx.restore();
      }

      drawStats(ctx, w, [
        ["CARS PASSED", String(passed), C.ok],
        ["AVG WAIT", passed ? `${(waitSum / passed).toFixed(1)}s` : "–", C.accent],
        ["COLLISIONS", "0"],
      ]);
      ctx.font = `10px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillStyle = C.faint;
      ctx.fillText("traffic lights: none", w - 16, h - 16);
    });

    return stop;
  }, []);

  return <canvas ref={ref} className="h-full w-full" />;
}
