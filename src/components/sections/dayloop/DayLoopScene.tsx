"use client";

/* Scene state is mutated inside three.js's per-frame loop (useFrame), which runs outside
   React rendering – the React-compiler purity/immutability rules don't apply to it. */
/* eslint-disable react-hooks/immutability, react-hooks/purity */

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * "A day on the 84th floor": a developer in a glass tower loops through
 * think (holographic system design) → build (three-monitor desk) → eat → gym → repeat.
 * Transparent canvas, no frame – it sits directly on the page.
 */

export type LoopHud = { label: string; sub: string; clock: string; idx: number };

const ACCENT = "#ff6a2b";
const SKY = "#7cc4ff";
const HOODIE = "#2b2f36";
const PANTS = "#1c2028";
const SKIN = "#d7a98a";

/* ───────── layout ───────── */
const SEAT = new THREE.Vector2(-0.2, 0.0);
const BESIDE_SEAT = new THREE.Vector2(0.45, 0.05);
const KITCHEN = new THREE.Vector2(1.3, 0.7);
const GYM = new THREE.Vector2(-1.65, 0.85);
const VIA = new THREE.Vector2(0.45, 0.85);
const BOARD = new THREE.Vector3(1.65, 1.6, -0.75);
const BOARD_YAW = -0.62; // angled toward the viewer
const THINK_SPOT = new THREE.Vector2(BOARD.x + Math.sin(BOARD_YAW) * 0.85, BOARD.z + Math.cos(BOARD_YAW) * 0.85);
const THINK_YAW = Math.atan2(BOARD.x - THINK_SPOT.x, BOARD.z - THINK_SPOT.y);

/* ───────── pose rig ───────── */
type Pose = {
  hipY: number;
  lean: number;
  head: number;
  sL: number;
  sR: number;
  aL: number;
  aR: number;
  eL: number;
  eR: number;
  hL: number;
  hR: number;
  kL: number;
  kR: number;
};
const KEYS = Object.keys({ hipY: 0, lean: 0, head: 0, sL: 0, sR: 0, aL: 0, aR: 0, eL: 0, eR: 0, hL: 0, hR: 0, kL: 0, kR: 0 }) as (keyof Pose)[];
const STAND: Pose = { hipY: 0.9, lean: 0, head: 0, sL: 0.05, sR: 0.05, aL: 0.08, aR: 0.08, eL: 0.15, eR: 0.15, hL: 0, hR: 0, kL: 0, kR: 0 };

function sitPose(t: number, typing: boolean): Pose {
  const tap = typing ? 0.07 : 0;
  return {
    hipY: 0.5,
    lean: 0.16,
    head: 0.22 + Math.sin(t * 0.6) * 0.03,
    sL: 0.55,
    sR: 0.55,
    aL: -0.08,
    aR: -0.08,
    eL: 1.05 + Math.max(0, Math.sin(t * 17)) * tap,
    eR: 1.05 + Math.max(0, Math.sin(t * 19 + 1.3)) * tap,
    hL: 1.5,
    hR: 1.5,
    kL: 1.45,
    kR: 1.45,
  };
}
function walkPose(p: number): Pose {
  const s = Math.sin(p);
  return {
    hipY: 0.9 - Math.abs(Math.cos(p)) * 0.025,
    lean: 0.06,
    head: 0,
    sL: -s * 0.42,
    sR: s * 0.42,
    aL: 0.08,
    aR: 0.08,
    eL: 0.35,
    eR: 0.35,
    hL: s * 0.45,
    hR: -s * 0.45,
    kL: 0.08 + Math.max(0, -Math.sin(p + 0.5)) * 0.75,
    kR: 0.08 + Math.max(0, Math.sin(p + 0.5)) * 0.75,
  };
}
function eatPose(t: number): Pose {
  // spoon: bowl → mouth → bowl
  const u = (1 - Math.cos((t / 2.3) * Math.PI * 2)) / 2;
  return {
    ...STAND,
    lean: 0.08,
    head: 0.18 - u * 0.15,
    sL: 0.62,
    eL: 0.62,
    aL: 0.02,
    sR: 0.72 + u * 0.3,
    eR: 0.55 + u * 1.85,
    aR: -0.05 - u * 0.25,
  };
}
function thinkPose(t: number): Pose {
  if (t < 3.2) {
    // hand on chin, other arm across the body
    return { ...STAND, head: -0.16, sR: 0.55, eR: 2.4, aR: -0.32, sL: 0.3, eL: 1.55, aL: -0.42 };
  }
  // pointing at the diagram, tracing the flow
  return {
    ...STAND,
    head: -0.2,
    lean: 0.03,
    sR: 1.35 + Math.sin(t * 2.1) * 0.12,
    eR: 0.18,
    aR: -0.1 + Math.sin(t * 1.4) * 0.28,
    sL: 0.1,
    eL: 0.35,
  };
}
function curlPose(t: number): Pose {
  const u = (k: number) => (1 - Math.cos(((t + k) / 1.7) * Math.PI * 2)) / 2;
  return {
    ...STAND,
    hipY: 0.88,
    lean: -0.04,
    head: -0.05,
    sL: 0.08,
    sR: 0.08,
    aL: 0.14,
    aR: 0.14,
    eL: 0.12 + u(0) * 2.1,
    eR: 0.12 + u(0.85) * 2.1,
    kL: 0.06,
    kR: 0.06,
  };
}

/* ───────── schedule ───────── */
type Action =
  | { k: "think"; dur: number }
  | { k: "work"; dur: number }
  | { k: "rise"; dur: number }
  | { k: "walk"; to: THREE.Vector2 }
  | { k: "face"; yaw: number }
  | { k: "eat"; dur: number }
  | { k: "grab"; dur: number }
  | { k: "curl"; dur: number }
  | { k: "drop"; dur: number }
  | { k: "sit"; dur: number };

const PLAN: { a: Action; hud: number }[] = [
  { a: { k: "think", dur: 7.5 }, hud: 0 },
  { a: { k: "walk", to: BESIDE_SEAT }, hud: 1 },
  { a: { k: "face", yaw: Math.PI }, hud: 1 },
  { a: { k: "sit", dur: 0.9 }, hud: 1 },
  { a: { k: "work", dur: 9 }, hud: 1 },
  { a: { k: "rise", dur: 0.8 }, hud: 2 },
  { a: { k: "walk", to: KITCHEN }, hud: 2 },
  { a: { k: "face", yaw: Math.PI / 2 }, hud: 2 },
  { a: { k: "eat", dur: 6.9 }, hud: 2 },
  { a: { k: "walk", to: GYM }, hud: 3 },
  { a: { k: "face", yaw: 0 }, hud: 3 },
  { a: { k: "grab", dur: 0.5 }, hud: 3 },
  { a: { k: "curl", dur: 8.5 }, hud: 3 },
  { a: { k: "drop", dur: 0.5 }, hud: 3 },
  { a: { k: "walk", to: VIA }, hud: 4 },
  { a: { k: "walk", to: THINK_SPOT }, hud: 4 },
  { a: { k: "face", yaw: THINK_YAW }, hud: 4 },
];

const HUDS = [
  { label: "THINK", sub: "designing the system", from: 9 * 60, to: 9 * 60 + 45, span: 7.5 },
  { label: "BUILD", sub: "shipping code", from: 9 * 60 + 45, to: 13 * 60, span: 13 },
  { label: "EAT", sub: "refuel", from: 13 * 60, to: 13 * 60 + 40, span: 10 },
  { label: "GYM", sub: "reps > excuses", from: 18 * 60 + 30, to: 19 * 60 + 30, span: 12 },
  { label: "REPEAT", sub: "next idea", from: 21 * 60, to: 21 * 60 + 20, span: 6 },
];

function angleDiff(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/* ───────── screen textures ───────── */
function makeScreen() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 300;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { c, ctx: c.getContext("2d")!, tex };
}
const TOKENS = ["#ff6a2b", "#7cc4ff", "#c4c8cf", "#4ade80", "#d9a35b", "#8e939c"];
type CodeLine = { indent: number; parts: { w: number; c: string }[] };
function randomLine(): CodeLine {
  const n = 1 + Math.floor(Math.random() * 4);
  return {
    indent: Math.floor(Math.random() * 3),
    parts: Array.from({ length: n }, () => ({ w: 20 + Math.random() * 90, c: TOKENS[Math.floor(Math.random() * TOKENS.length)] })),
  };
}
const LOGS = [
  ["✓", "tests passed", "#4ade80"],
  ["→", "deploy api-service", "#7cc4ff"],
  ["✓", "lambda warm", "#4ade80"],
  ["→", "queue drained", "#c4c8cf"],
  ["●", "PR review requested", "#ff6a2b"],
  ["✓", "build green", "#4ade80"],
  ["→", "migrations applied", "#c4c8cf"],
  ["✓", "health check ok", "#4ade80"],
] as const;

/* ───────── world ───────── */
function World({ onHud }: { onHud: (h: LoopHud) => void }) {
  const root = useRef<THREE.Group>(null);
  const hips = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const shL = useRef<THREE.Group>(null);
  const shR = useRef<THREE.Group>(null);
  const elL = useRef<THREE.Group>(null);
  const elR = useRef<THREE.Group>(null);
  const hpL = useRef<THREE.Group>(null);
  const hpR = useRef<THREE.Group>(null);
  const knL = useRef<THREE.Group>(null);
  const knR = useRef<THREE.Group>(null);
  const dbL = useRef<THREE.Group>(null);
  const dbR = useRef<THREE.Group>(null);
  const rackBells = useRef<THREE.Group>(null);
  const spoon = useRef<THREE.Group>(null);
  const phones = useRef<THREE.Mesh>(null);
  const floorRing = useRef<THREE.Mesh>(null);

  const screens = useMemo(() => [makeScreen(), makeScreen(), makeScreen()], []);
  const board = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 320;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { c, ctx: c.getContext("2d")!, tex };
  }, []);
  const boardMat = useRef<THREE.MeshBasicMaterial>(null);
  const code = useMemo(() => Array.from({ length: 40 }, randomLine), []);

  const S = useRef({
    i: 0,
    t: 0,
    pos: THINK_SPOT.clone(),
    yaw: THINK_YAW,
    walk: 0,
    pose: { ...STAND } as Pose,
    idea: 0,
    scroll: 0,
    logs: 0,
    graph: Array.from({ length: 60 }, (_, k) => 0.5 + Math.sin(k * 0.3) * 0.15),
    lastDraw: 0,
    typed: 0,
    hud: 0,
    hudT: 0,
  });

  // skyline: towers outside the glass
  const towers = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; d: number; lit: boolean }[] = [];
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (1.3 + (k / 8) * 0.32);
      const r = 4.0 + Math.random() * 1.6;
      out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 0.4 + Math.random() * 0.45, h: 2.2 + Math.random() * 2.4, d: 0.4 + Math.random() * 0.45, lit: Math.random() > 0.35 });
    }
    return out;
  }, []);
  const windowTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#14171c";
    ctx.fillRect(0, 0, 32, 128);
    for (let y = 4; y < 128; y += 8)
      for (let x = 3; x < 32; x += 7) {
        const r = Math.random();
        ctx.fillStyle = r > 0.8 ? "#ffcf9a" : r > 0.7 ? "#7cc4ff" : "#1d2128";
        ctx.fillRect(x, y, 4, 4);
      }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }, []);

  useEffect(() => () => screens.forEach((s) => s.tex.dispose()), [screens]);
  useEffect(() => () => board.tex.dispose(), [board]);

  const drawBoard = (progress: number) => {
    const { ctx, tex } = board;
    ctx.clearRect(0, 0, 512, 320);
    ctx.strokeStyle = "rgba(124,196,255,0.9)";
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 506, 314);
    ctx.fillStyle = "rgba(124,196,255,0.14)";
    ctx.fillRect(3, 3, 506, 314);
    ctx.font = "15px monospace";
    ctx.fillStyle = "rgba(196,200,207,0.9)";
    ctx.fillText("system design · v2", 18, 28);
    const nodes = [
      { x: 30, y: 140, l: "client" },
      { x: 140, y: 140, l: "API" },
      { x: 250, y: 80, l: "queue" },
      { x: 250, y: 200, l: "cache" },
      { x: 360, y: 80, l: "worker" },
      { x: 400, y: 220, l: "DB" },
    ];
    const edges = [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 4],
      [4, 5],
      [3, 5],
    ];
    const shown = progress * (nodes.length + edges.length);
    edges.forEach(([a, b], k) => {
      const f = THREE.MathUtils.clamp(shown - (k + 1.2), 0, 1);
      if (f <= 0) return;
      const A = nodes[a];
      const B = nodes[b];
      ctx.strokeStyle = "#ff6a2b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(A.x + 80, A.y + 18);
      ctx.lineTo(A.x + 80 + (B.x - A.x - 80) * f, A.y + 18 + (B.y - A.y) * f);
      ctx.stroke();
    });
    nodes.forEach((n, k) => {
      const f = THREE.MathUtils.clamp(shown - k * 1.05, 0, 1);
      if (f <= 0) return;
      ctx.globalAlpha = f;
      ctx.strokeStyle = SKY;
      ctx.lineWidth = 2;
      ctx.strokeRect(n.x, n.y, 80, 36);
      ctx.fillStyle = "rgba(124,196,255,0.12)";
      ctx.fillRect(n.x, n.y, 80, 36);
      ctx.fillStyle = "#e8eef7";
      ctx.font = "15px monospace";
      ctx.fillText(n.l, n.x + 10, n.y + 23);
      ctx.globalAlpha = 1;
    });
    tex.needsUpdate = true;
  };

  const drawScreens = (t: number, typing: boolean) => {
    const s = S.current;
    // centre: code editor
    {
      const { ctx, tex } = screens[1];
      ctx.fillStyle = "#0d0f13";
      ctx.fillRect(0, 0, 512, 300);
      ctx.fillStyle = "#15181e";
      ctx.fillRect(0, 0, 512, 22);
      ["#ff5f57", "#febc2e", "#28c840"].forEach((c, k) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(14 + k * 16, 11, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#8e939c";
      ctx.font = "12px monospace";
      ctx.fillText("handler.py", 70, 15);
      const lh = 17;
      const first = Math.floor(s.scroll);
      for (let k = 0; k < 16; k++) {
        const n = first + k;
        const ln = code[n % code.length];
        const y = 32 + k * lh - (s.scroll % 1) * lh;
        ctx.fillStyle = "#3a3f48";
        ctx.fillText(String(n + 1).padStart(3, " "), 6, y + 11);
        let x = 40 + ln.indent * 22;
        const isLast = k === 12;
        ln.parts.forEach((p, j) => {
          const w = isLast ? Math.min(p.w, Math.max(0, s.typed * 300 - j * 60)) : p.w;
          ctx.fillStyle = p.c;
          ctx.globalAlpha = 0.85;
          ctx.fillRect(x, y + 3, w, 8);
          x += p.w + 8;
        });
        ctx.globalAlpha = 1;
        if (isLast && typing && Math.floor(t * 3) % 2 === 0) {
          ctx.fillStyle = ACCENT;
          ctx.fillRect(Math.min(x, 40 + ln.indent * 22 + s.typed * 300), y + 1, 3, 13);
        }
      }
      tex.needsUpdate = true;
    }
    // left: terminal
    {
      const { ctx, tex } = screens[0];
      ctx.fillStyle = "#0b0d10";
      ctx.fillRect(0, 0, 512, 300);
      ctx.font = "15px monospace";
      ctx.fillStyle = "#8e939c";
      ctx.fillText("$ ci --watch", 14, 26);
      const first = Math.floor(s.logs);
      for (let k = 0; k < 10; k++) {
        const [ic, msg, col] = LOGS[(first + k) % LOGS.length];
        const y = 54 + k * 24;
        ctx.fillStyle = col;
        ctx.fillText(ic, 14, y);
        ctx.fillStyle = "#c4c8cf";
        ctx.fillText(msg, 36, y);
      }
      tex.needsUpdate = true;
    }
    // right: live metrics
    {
      const { ctx, tex } = screens[2];
      ctx.fillStyle = "#0b0d10";
      ctx.fillRect(0, 0, 512, 300);
      ctx.strokeStyle = "#1d2128";
      ctx.lineWidth = 1;
      for (let y = 60; y < 300; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      ctx.font = "14px monospace";
      ctx.fillStyle = "#8e939c";
      ctx.fillText("requests / s", 14, 26);
      ctx.fillStyle = "#4ade80";
      ctx.fillText("● live", 420, 26);
      const g = s.graph;
      ctx.beginPath();
      g.forEach((v, k) => {
        const x = (k / (g.length - 1)) * 512;
        const y = 280 - v * 200;
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.strokeStyle = SKY;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineTo(512, 300);
      ctx.lineTo(0, 300);
      ctx.fillStyle = "rgba(124,196,255,0.12)";
      ctx.fill();
      tex.needsUpdate = true;
    }
  };

  useFrame((st, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = st.clock.elapsedTime;
    const s = S.current;
    const step = PLAN[s.i];
    const a = step.a;
    s.t += dt;
    let target: Pose = STAND;
    let done = false;
    let typing = false;

    switch (a.k) {
      case "think":
        target = thinkPose(s.t);
        s.idea = Math.min(1, s.t / 5.5);
        done = s.t > a.dur;
        break;
      case "work":
        typing = true;
        target = sitPose(t, true);
        done = s.t > a.dur;
        break;
      case "rise":
        target = STAND;
        s.pos.lerp(BESIDE_SEAT, 1 - Math.exp(-dt * 5));
        done = s.t > a.dur;
        break;
      case "walk": {
        const d = new THREE.Vector2().subVectors(a.to, s.pos);
        const dist = d.length();
        const want = Math.atan2(d.x, d.y);
        const turn = angleDiff(s.yaw, want);
        s.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * 6);
        if (Math.abs(turn) < 0.6) s.pos.addScaledVector(d.normalize(), Math.min(dist, dt * 1.15));
        s.walk += dt * 7.5;
        target = walkPose(s.walk);
        done = dist < 0.02;
        break;
      }
      case "face": {
        const turn = angleDiff(s.yaw, a.yaw);
        s.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * 4);
        target = STAND;
        done = Math.abs(turn) < 0.02;
        break;
      }
      case "eat":
        target = eatPose(s.t);
        done = s.t > a.dur;
        break;
      case "grab":
      case "drop":
        target = { ...STAND, lean: 0.25, sL: 0.3, sR: 0.3, kL: 0.3, kR: 0.3, hL: 0.2, hR: 0.2, hipY: 0.86 };
        done = s.t > a.dur;
        break;
      case "curl":
        target = curlPose(s.t);
        done = s.t > a.dur;
        break;
      case "sit":
        target = sitPose(t, false);
        s.pos.lerp(SEAT, 1 - Math.exp(-dt * 6));
        done = s.t > a.dur;
        break;
    }

    // smooth all joints toward the target pose
    const k = 1 - Math.exp(-dt * (a.k === "walk" ? 14 : 7));
    for (const key of KEYS) s.pose[key] += (target[key] - s.pose[key]) * k;

    if (done) {
      if (a.k === "walk") s.walk = 0;
      s.i = (s.i + 1) % PLAN.length;
      s.t = 0;
    }

    // props held?
    const holding = a.k === "curl" || (a.k === "grab" && s.t > 0.25) || (a.k === "drop" && s.t < 0.25);
    if (dbL.current) dbL.current.visible = holding;
    if (dbR.current) dbR.current.visible = holding;
    if (rackBells.current) rackBells.current.visible = !holding;
    if (spoon.current) spoon.current.visible = a.k === "eat";

    // apply rig
    const p = s.pose;
    root.current?.position.set(s.pos.x, 0, s.pos.y);
    if (root.current) root.current.rotation.y = s.yaw;
    if (hips.current) hips.current.position.y = p.hipY;
    if (torso.current) torso.current.rotation.x = p.lean;
    if (head.current) head.current.rotation.x = p.head;
    if (shL.current) shL.current.rotation.set(-p.sL, 0, p.aL);
    if (shR.current) shR.current.rotation.set(-p.sR, 0, -p.aR);
    if (elL.current) elL.current.rotation.x = -p.eL;
    if (elR.current) elR.current.rotation.x = -p.eR;
    if (hpL.current) hpL.current.rotation.x = -p.hL;
    if (hpR.current) hpR.current.rotation.x = -p.hR;
    if (knL.current) knL.current.rotation.x = p.kL;
    if (knR.current) knR.current.rotation.x = p.kR;
    if (phones.current) (phones.current.material as THREE.MeshBasicMaterial).color.set(typing ? ACCENT : "#3a3f48");
    if (boardMat.current) boardMat.current.opacity += ((a.k === "think" ? 1 : 0.55) - boardMat.current.opacity) * Math.min(1, dt * 3);
    if (floorRing.current) (floorRing.current.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(t * 1.4) * 0.15;

    // screens (throttled)
    if (typing) {
      s.typed += dt * 0.55;
      if (s.typed > 1) {
        s.typed = 0;
        s.scroll += 1;
      }
    }
    s.logs += dt * 0.45;
    if (t - s.lastDraw > 0.09) {
      s.lastDraw = t;
      s.graph.shift();
      const last = s.graph[s.graph.length - 1];
      s.graph.push(THREE.MathUtils.clamp(last + (Math.random() - 0.5) * 0.12 + (0.55 - last) * 0.08, 0.15, 0.95));
      drawScreens(t, typing);
      drawBoard(s.idea);
    }

    // HUD: accelerated "day clock"
    if (step.hud !== s.hud) {
      s.hud = step.hud;
      s.hudT = 0;
    }
    s.hudT += dt;
    const h = HUDS[step.hud];
    const prog = Math.min(1, s.hudT / h.span);
    const mins = Math.floor(h.from + (h.to - h.from) * prog);
    const clock = `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
    onHud({ label: h.label, sub: h.sub, clock, idx: step.hud });
  });

  const glass = { color: "#bcd7ff", transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false };

  return (
    <group>
      {/* floating floor slab of the tower */}
      <mesh position={[0, -0.09, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.8, 2.66, 0.18, 72]} />
        <meshStandardMaterial color="#16191e" roughness={0.75} metalness={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <circleGeometry args={[2.8, 72]} />
        <meshStandardMaterial color="#1b1f25" roughness={0.85} metalness={0.15} />
      </mesh>
      <polarGridHelper args={[2.8, 12, 7, 72, "#272c34", "#22262d"]} position={[0, 0.004, 0]} />
      <mesh ref={floorRing} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[2.73, 2.8, 96]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.55} toneMapped={false} />
      </mesh>

      {/* curved glass façade behind */}
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[2.76, 2.76, 2.6, 72, 1, true, Math.PI * 0.62, Math.PI * 0.76]} />
        <meshStandardMaterial {...glass} />
      </mesh>
      {Array.from({ length: 9 }, (_, k) => {
        const a = Math.PI * 0.62 + (k / 8) * Math.PI * 0.76;
        // cylinder theta 0 is +z; x = sin, z = cos
        return (
          <mesh key={k} position={[Math.sin(a) * 2.76, 1.3, Math.cos(a) * 2.76]}>
            <boxGeometry args={[0.03, 2.6, 0.03]} />
            <meshStandardMaterial color="#2a2f37" metalness={0.6} roughness={0.4} />
          </mesh>
        );
      })}
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[2.77, 2.77, 0.025, 72, 1, true, Math.PI * 0.62, Math.PI * 0.76]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.7} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>

      {/* skyline beyond the glass */}
      {towers.map((tw, k) => (
        <group key={k} position={[tw.x, tw.h / 2 - 1.6, tw.z]}>
          <mesh>
            <boxGeometry args={[tw.w, tw.h, tw.d]} />
            <meshStandardMaterial color="#14171c" map={tw.lit ? windowTex : undefined} emissive="#ffffff" emissiveMap={tw.lit ? windowTex : undefined} emissiveIntensity={tw.lit ? 0.55 : 0} roughness={0.8} transparent opacity={0.85} />
          </mesh>
          {k % 3 === 0 && (
            <mesh position={[0, tw.h / 2 + 0.05, 0]}>
              <sphereGeometry args={[0.03, 8, 8]} />
              <meshBasicMaterial color={ACCENT} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}

      {/* desk + three monitors */}
      <group position={[SEAT.x, 0, -0.85]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.05, 0.72]} />
          <meshStandardMaterial color="#23272e" roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.745, 0.36]}>
          <boxGeometry args={[2.0, 0.008, 0.01]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
        {[-0.92, 0.92].map((x) => (
          <mesh key={x} position={[x, 0.36, 0]} castShadow>
            <boxGeometry args={[0.05, 0.72, 0.62]} />
            <meshStandardMaterial color="#1a1d22" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        {/* keyboard + mug */}
        <mesh position={[0, 0.755, 0.24]}>
          <boxGeometry args={[0.5, 0.02, 0.16]} />
          <meshStandardMaterial color="#111318" emissive={ACCENT} emissiveIntensity={0.15} />
        </mesh>
        <mesh position={[0.55, 0.8, 0.18]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 16]} />
          <meshStandardMaterial color="#e9e7e1" roughness={0.4} />
        </mesh>
        {[
          { x: -0.8, ry: 0.5, z: 0.06 },
          { x: 0, ry: 0, z: -0.12 },
          { x: 0.8, ry: -0.5, z: 0.06 },
        ].map((m, k) => (
          <group key={k} position={[m.x, 1.17, m.z]} rotation={[0, m.ry, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.8, 0.49, 0.03]} />
              <meshStandardMaterial color="#0e1014" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.017]}>
              <planeGeometry args={[0.76, 0.45]} />
              <meshBasicMaterial map={screens[k].tex} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.33, -0.03]}>
              <boxGeometry args={[0.04, 0.2, 0.04]} />
              <meshStandardMaterial color="#2a2f37" metalness={0.6} />
            </mesh>
          </group>
        ))}
        <pointLight position={[0, 1.2, 0.5]} color={SKY} intensity={2.4} distance={2.6} decay={1.5} />
      </group>

      {/* chair */}
      <group position={[SEAT.x, 0, SEAT.y + 0.04]}>
        <mesh position={[0, 0.43, 0]} castShadow>
          <boxGeometry args={[0.5, 0.06, 0.48]} />
          <meshStandardMaterial color="#20242b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.72, 0.25]} castShadow>
          <boxGeometry args={[0.46, 0.55, 0.05]} />
          <meshStandardMaterial color="#20242b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.72, 0.28]}>
          <boxGeometry args={[0.03, 0.45, 0.01]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.4, 10]} />
          <meshStandardMaterial color="#3a3f48" metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.03, 5]} />
          <meshStandardMaterial color="#3a3f48" metalness={0.7} />
        </mesh>
      </group>

      {/* kitchen bar */}
      <group position={[KITCHEN.x + 0.46, 0, KITCHEN.y]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.12, 1.0, 16]} />
          <meshStandardMaterial color="#2a2f37" metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.04, 40]} />
          <meshStandardMaterial color="#c9c4ba" roughness={0.4} />
        </mesh>
        <mesh position={[-0.12, 1.06, 0]} rotation={[Math.PI, 0, 0]} castShadow>
          <sphereGeometry args={[0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#e9e7e1" roughness={0.3} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-0.12, 1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.085, 20]} />
          <meshStandardMaterial color="#d9a35b" roughness={0.8} />
        </mesh>
        <mesh position={[0.14, 1.09, 0.12]}>
          <cylinderGeometry args={[0.04, 0.035, 0.14, 16]} />
          <meshStandardMaterial color="#dfe9f2" transparent opacity={0.5} />
        </mesh>
      </group>

      {/* gym corner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GYM.x, 0.008, GYM.y - 0.1]}>
        <planeGeometry args={[0.9, 1.1]} />
        <meshStandardMaterial color="#25211f" roughness={1} />
      </mesh>
      <group position={[GYM.x, 0, GYM.y - 0.72]}>
        {[-0.35, 0.35].map((x) => (
          <mesh key={x} position={[x, 0.42, 0]} castShadow>
            <boxGeometry args={[0.04, 0.84, 0.04]} />
            <meshStandardMaterial color="#2a2f37" metalness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[0.74, 0.03, 0.22]} />
          <meshStandardMaterial color="#2a2f37" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[0.74, 0.03, 0.22]} />
          <meshStandardMaterial color="#2a2f37" metalness={0.6} />
        </mesh>
        <group ref={rackBells}>
          {[-0.17, 0.17].map((x) => (
            <group key={x} position={[x, 0.68, 0]}>
              <Dumbbell />
            </group>
          ))}
        </group>
        {[-0.2, 0, 0.2].map((x) => (
          <group key={x} position={[x, 0.36, 0]} scale={1.15}>
            <Dumbbell />
          </group>
        ))}
      </group>

      {/* the developer */}
      <group ref={root}>
        <group ref={hips}>
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.3, 0.16, 0.2]} />
            <meshStandardMaterial color={PANTS} roughness={0.9} />
          </mesh>
          <group ref={torso} position={[0, 0.05, 0]}>
            <mesh position={[0, 0.27, 0]} scale={[1, 1, 0.78]} castShadow>
              <capsuleGeometry args={[0.17, 0.26, 8, 16]} />
              <meshStandardMaterial color={HOODIE} roughness={0.85} />
            </mesh>
            <mesh position={[0.07, 0.36, 0.13]}>
              <boxGeometry args={[0.06, 0.06, 0.01]} />
              <meshBasicMaterial color={ACCENT} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.05, 0.055, 0.08, 12]} />
              <meshStandardMaterial color={SKIN} roughness={0.7} />
            </mesh>
            <group ref={head} position={[0, 0.62, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.12, 24, 24]} />
                <meshStandardMaterial color={SKIN} roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.03, -0.01]} scale={[1.04, 0.9, 1.06]}>
                <sphereGeometry args={[0.122, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#17181b" roughness={0.9} />
              </mesh>
              {/* headphones */}
              <mesh rotation={[0, 0, 0]} position={[0, 0.01, 0]}>
                <torusGeometry args={[0.135, 0.012, 8, 32, Math.PI]} />
                <meshStandardMaterial color="#2a2f37" metalness={0.6} />
              </mesh>
              {[-0.13, 0.13].map((x) => (
                <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.045, 0.045, 0.035, 16]} />
                  <meshStandardMaterial color="#2a2f37" metalness={0.6} />
                </mesh>
              ))}
              <mesh ref={phones} position={[0.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.025, 0.025, 0.005, 16]} />
                <meshBasicMaterial color={ACCENT} toneMapped={false} />
              </mesh>
            </group>
            {/* arms */}
            {(
              [
                [shL, elL, dbL, 1],
                [shR, elR, dbR, -1],
              ] as const
            ).map(([sh, el, db, side], k) => (
              <group key={k} ref={sh} position={[0.22 * side, 0.45, 0]}>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.055, 0.18, 6, 12]} />
                  <meshStandardMaterial color={HOODIE} roughness={0.85} />
                </mesh>
                <group ref={el} position={[0, -0.29, 0]}>
                  <mesh position={[0, -0.13, 0]} castShadow>
                    <capsuleGeometry args={[0.048, 0.17, 6, 12]} />
                    <meshStandardMaterial color={HOODIE} roughness={0.85} />
                  </mesh>
                  <mesh position={[0, -0.27, 0]}>
                    <sphereGeometry args={[0.047, 12, 12]} />
                    <meshStandardMaterial color={SKIN} roughness={0.7} />
                  </mesh>
                  <group ref={db} position={[0, -0.27, 0]} visible={false}>
                    <Dumbbell />
                  </group>
                  {k === 1 && (
                    <group ref={spoon} position={[0, -0.28, 0.04]} rotation={[0.9, 0, 0]} visible={false}>
                      <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.006, 0.006, 0.16, 6]} />
                        <meshStandardMaterial color="#c4c8cf" metalness={0.8} roughness={0.2} />
                      </mesh>
                    </group>
                  )}
                </group>
              </group>
            ))}
          </group>
          {/* legs */}
          {(
            [
              [hpL, knL, 1],
              [hpR, knR, -1],
            ] as const
          ).map(([hp, kn, side], k) => (
            <group key={k} ref={hp} position={[0.09 * side, -0.02, 0]}>
              <mesh position={[0, -0.21, 0]} castShadow>
                <capsuleGeometry args={[0.075, 0.28, 6, 12]} />
                <meshStandardMaterial color={PANTS} roughness={0.9} />
              </mesh>
              <group ref={kn} position={[0, -0.43, 0]}>
                <mesh position={[0, -0.2, 0]} castShadow>
                  <capsuleGeometry args={[0.06, 0.28, 6, 12]} />
                  <meshStandardMaterial color={PANTS} roughness={0.9} />
                </mesh>
                <mesh position={[0, -0.42, 0.05]} castShadow>
                  <boxGeometry args={[0.1, 0.06, 0.24]} />
                  <meshStandardMaterial color="#e9e7e1" roughness={0.5} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>

      {/* holographic whiteboard */}
      <group position={[BOARD.x, 0, BOARD.z]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.18, 0.22, 0.06, 32]} />
          <meshStandardMaterial color="#1a1d22" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.12, 0.15, 40]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
        <mesh position={[0, BOARD.y / 2 + 0.03, 0]}>
          <cylinderGeometry args={[0.012, 0.012, BOARD.y - 0.3, 8]} />
          <meshBasicMaterial color={SKY} transparent opacity={0.35} toneMapped={false} />
        </mesh>
        <mesh position={[0, BOARD.y, 0]} rotation={[0, BOARD_YAW, 0]}>
          <planeGeometry args={[1.45, 0.9]} />
          <meshBasicMaterial ref={boardMat} map={board.tex} transparent opacity={0.95} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* plant by the glass */}
      <group position={[-1.75, 0, -1.35]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.12, 0.4, 20]} />
          <meshStandardMaterial color="#2a2f37" />
        </mesh>
        {[0, 1, 2, 3, 4].map((k) => (
          <mesh key={k} position={[Math.cos(k * 1.3) * 0.08, 0.62 + k * 0.05, Math.sin(k * 1.3) * 0.08]} rotation={[Math.cos(k) * 0.4, k, Math.sin(k) * 0.4]} castShadow>
            <coneGeometry args={[0.09, 0.5, 6]} />
            <meshStandardMaterial color="#3b6b4a" roughness={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Dumbbell() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[0.014, 0.014, 0.24, 8]} />
        <meshStandardMaterial color="#c4c8cf" metalness={0.8} roughness={0.3} />
      </mesh>
      {[-0.09, 0.09].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.05, 16]} />
          <meshStandardMaterial color="#1a1d22" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      {[-0.118, 0.118].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.056, 0.056, 0.006, 16]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function DayLoopScene({ onHud }: { onHud: (h: LoopHud) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const cam: [number, number, number] = [5.3, 4.0, 7.2];
  const look: [number, number, number] = [0.25, 0.75, -0.2];
  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas
        shadows
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: cam, fov: 36 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ camera }) => camera.lookAt(...look)}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 8, 5]} intensity={2.1} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}>
          <orthographicCamera attach="shadow-camera" args={[-5, 5, 5, -5, 0.1, 25]} />
        </directionalLight>
        <directionalLight position={[-5, 3, -4]} intensity={1.2} color={SKY} />
        <hemisphereLight args={["#c9d4ff", "#0b0c0e", 0.45]} />
        <Sway base={cam} look={look} />
        <World onHud={onHud} />
      </Canvas>
    </div>
  );
}

function Sway({ base, look }: { base: [number, number, number]; look: [number, number, number] }) {
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    s.camera.position.set(base[0] + Math.sin(t * 0.12) * 0.5, base[1] + Math.sin(t * 0.17) * 0.12, base[2] + Math.cos(t * 0.12) * 0.2);
    s.camera.lookAt(...look);
  });
  return null;
}
