"use client";

import { useEffect, useRef } from "react";
import { C, MONO, drawStats, roundRect, runCanvas } from "./canvas";

/**
 * Self-healing infrastructure: requests flow gateway → api → queue → worker → db.
 * A node fails (every few seconds, or when clicked); in-flight requests to it drop,
 * the health checker detects it, traffic reroutes, and a replacement boots.
 */

type NodeState = "ok" | "down" | "healing";
type SNode = { id: string; layer: number; y: number; state: NodeState; since: number; detected: boolean };
type Packet = { path: number[]; seg: number; t: number; dropped: number; x: number; y: number };
type Log = { text: string; color: string; at: number };

const LAYERS = [
  ["gateway"],
  ["api-1", "api-2", "api-3"],
  ["queue-1", "queue-2", "queue-3"],
  ["worker-1", "worker-2", "worker-3"],
  ["db-primary", "db-replica"],
];

export function SelfHealing() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const nodes: SNode[] = LAYERS.flatMap((ids, layer) =>
      ids.map((id, i) => ({ id, layer, y: (i + 1) / (ids.length + 1), state: "ok" as NodeState, since: 0, detected: false })),
    );
    const byLayer = LAYERS.map((_, l) => nodes.map((n, i) => (n.layer === l ? i : -1)).filter((i) => i >= 0));
    const packets: Packet[] = [];
    const logs: Log[] = [];
    let spawnAcc = 0;
    let nextFail = 3;
    let clock = 0;
    let total = 6000; // warm start: traffic served before the page opened
    let dropped = 0;
    let rerouted = 0;
    let lastMttr = 0;
    let W = 0;
    let H = 0;

    const pos = (i: number) => {
      const n = nodes[i];
      const padX = 70;
      const x = padX + (n.layer / (LAYERS.length - 1)) * (W - padX * 2);
      const y = 96 + n.y * (H - 200);
      return { x, y };
    };
    const stamp = () => {
      const s = Math.floor(clock);
      return `${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    };
    const log = (text: string, color: string) => {
      logs.push({ text: `[${stamp()}] ${text}`, color, at: clock });
      if (logs.length > 4) logs.shift();
    };
    const fail = (i: number) => {
      const n = nodes[i];
      if (n.state !== "ok" || n.layer === 0) return;
      // keep at least one healthy node per layer
      if (byLayer[n.layer].filter((j) => nodes[j].state === "ok").length < 2) return;
      n.state = "down";
      n.since = clock;
      n.detected = false;
      log(`${n.id} unhealthy – health check failed`, C.red);
    };
    const pickNext = (layer: number) => {
      const cands = byLayer[layer].filter((j) => nodes[j].state === "ok" || (nodes[j].state === "down" && !nodes[j].detected));
      return cands[Math.floor(Math.random() * cands.length)];
    };

    const onClick = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      let best = -1;
      let bd = 40;
      nodes.forEach((_, i) => {
        const p = pos(i);
        const d = Math.hypot(p.x - mx, p.y - my);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0) fail(best);
    };
    canvas.addEventListener("click", onClick);

    const stop = runCanvas(canvas, (ctx, w, h, dt) => {
      W = w;
      H = h;
      clock += dt;

      /* ── simulation ── */
      nextFail -= dt;
      if (nextFail <= 0) {
        const cands = nodes.map((n, i) => (n.layer > 0 && n.layer < 4 && n.state === "ok" ? i : -1)).filter((i) => i >= 0);
        fail(cands[Math.floor(Math.random() * cands.length)]);
        nextFail = 5 + Math.random() * 2;
      }
      nodes.forEach((n) => {
        const age = clock - n.since;
        if (n.state === "down" && !n.detected && age > 0.9) {
          n.detected = true;
          log(`rerouting traffic away from ${n.id}`, C.accent);
        }
        if (n.state === "down" && age > 2.4) {
          n.state = "healing";
          n.since = clock;
          log(`booting replacement for ${n.id}…`, C.blue);
        }
        if (n.state === "healing" && clock - n.since > 1.2) {
          lastMttr = 2.4 + 1.2;
          n.state = "ok";
          log(`${n.id} healthy · recovered in ${lastMttr.toFixed(1)}s`, C.ok);
        }
      });

      spawnAcc += dt;
      while (spawnAcc > 0.07) {
        spawnAcc -= 0.07;
        const p0 = pos(0);
        packets.push({ path: [0, pickNext(1)], seg: 0, t: 0, dropped: 0, x: p0.x, y: p0.y });
        total++;
      }
      for (let k = packets.length - 1; k >= 0; k--) {
        const p = packets[k];
        if (p.dropped) {
          p.dropped += dt;
          if (p.dropped > 0.6) packets.splice(k, 1);
          continue;
        }
        p.t += dt * 1.6;
        const a = pos(p.path[p.seg]);
        const b = pos(p.path[p.seg + 1]);
        const tt = Math.min(1, p.t);
        p.x = a.x + (b.x - a.x) * tt;
        p.y = a.y + (b.y - a.y) * tt;
        if (p.t >= 1) {
          const arrived = nodes[p.path[p.seg + 1]];
          if (arrived.state === "down") {
            p.dropped = 0.001;
            dropped++;
            continue;
          }
          if (arrived.layer === LAYERS.length - 1) {
            packets.splice(k, 1);
            continue;
          }
          const nxt = pickNext(arrived.layer + 1);
          if (byLayer[arrived.layer + 1].some((j) => nodes[j].state === "down" && nodes[j].detected)) rerouted++;
          p.path.push(nxt);
          p.seg++;
          p.t = 0;
        }
      }

      /* ── render ── */
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, w, h);
      // dot grid
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let x = 12; x < w; x += 22) for (let y = 12; y < h; y += 22) ctx.fillRect(x, y, 1, 1);

      // edges
      for (let l = 0; l < LAYERS.length - 1; l++) {
        for (const i of byLayer[l]) {
          for (const j of byLayer[l + 1]) {
            const a = pos(i);
            const b = pos(j);
            const dead = nodes[i].state !== "ok" || nodes[j].state !== "ok";
            ctx.strokeStyle = dead ? "rgba(255,77,79,0.12)" : C.line;
            ctx.setLineDash(dead ? [3, 5] : []);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.setLineDash([]);

      // packets
      for (const p of packets) {
        if (p.dropped) {
          const r = 3 + p.dropped * 18;
          ctx.strokeStyle = `rgba(255,77,79,${1 - p.dropped / 0.6})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = C.accent;
        ctx.shadowColor = C.accent;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // nodes
      ctx.font = `600 10px ${MONO}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      nodes.forEach((n, i) => {
        const { x, y } = pos(i);
        const nw = Math.min(86, w / 7);
        const nh = 26;
        const age = clock - n.since;
        let stroke: string = C.lineStrong;
        if (n.state === "down") stroke = C.red;
        if (n.state === "healing") stroke = C.ok;
        if (n.state === "down") {
          ctx.shadowColor = C.red;
          ctx.shadowBlur = 14 + Math.sin(clock * 12) * 8;
        }
        roundRect(ctx, x - nw / 2, y - nh / 2, nw, nh, 7);
        ctx.fillStyle = n.state === "down" ? "#2a1112" : C.panel;
        ctx.fill();
        ctx.lineWidth = n.state === "ok" ? 1 : 1.5;
        ctx.strokeStyle = stroke;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1;
        if (n.state === "healing") {
          ctx.strokeStyle = `rgba(74,222,128,${1 - age / 1.2})`;
          ctx.beginPath();
          ctx.arc(x, y, 14 + age * 40, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = n.state === "down" ? C.red : n.state === "healing" ? C.ok : C.ok;
        ctx.beginPath();
        ctx.arc(x - nw / 2 + 9, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = n.state === "down" ? "#ffb3b3" : C.fg;
        ctx.fillText(n.id, x + 4, y + 0.5);
      });
      ctx.textBaseline = "alphabetic";

      // layer captions
      ctx.font = `9px ${MONO}`;
      ctx.fillStyle = C.faint;
      ["INGRESS", "API", "QUEUE", "WORKERS", "STORAGE"].forEach((label, l) => {
        const x = 70 + (l / (LAYERS.length - 1)) * (w - 140);
        ctx.fillText(label, x, 76);
      });

      // logs
      ctx.textAlign = "left";
      ctx.font = `10.5px ${MONO}`;
      const baseY = h - 18 - (logs.length - 1) * 16;
      logs.forEach((l, i) => {
        const fresh = Math.min(1, (clock - l.at) * 4);
        ctx.globalAlpha = 0.35 + 0.65 * (i === logs.length - 1 ? fresh : 0.75);
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, 16, baseY + i * 16);
      });
      ctx.globalAlpha = 1;

      const uptime = total ? (1 - dropped / total) * 100 : 100;
      drawStats(ctx, w, [
        ["UPTIME", `${uptime.toFixed(2)}%`, C.ok],
        ["REROUTED", String(rerouted), C.accent],
        ["MTTR", lastMttr ? `${lastMttr.toFixed(1)}s` : "–"],
      ]);
    });

    return () => {
      stop();
      canvas.removeEventListener("click", onClick);
    };
  }, []);

  return <canvas ref={ref} className="h-full w-full cursor-crosshair" />;
}
