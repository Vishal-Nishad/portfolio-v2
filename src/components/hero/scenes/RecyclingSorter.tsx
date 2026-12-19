"use client";

/* Simulation state is mutated inside three.js's per-frame loop (useFrame), which runs outside
   React rendering – the React-compiler purity/immutability rules don't apply to it. */
/* eslint-disable react-hooks/immutability, react-hooks/purity */

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ACCENT, KinematicArm, Part, STEEL, STEEL_LIGHT, Stage, makeArmCtl } from "./kit";

/**
 * Recycling sorter: mixed waste rides a conveyor through a scanner gate; the
 * arm picks each item and drops it into the right bin (plastic / metal / paper).
 */

export type SortHud = { status: string; counts: [number, number, number]; accuracy: number };

const KINDS = [
  { name: "PLASTIC", color: "#4fb3ff" },
  { name: "METAL", color: "#c4c8cf" },
  { name: "PAPER", color: "#d9a35b" },
] as const;

const BELT_Z = 1.25;
const BELT_Y = 0.62;
const SPEED = 0.55;
const BINS = [new THREE.Vector3(-1.25, 0, -1.15), new THREE.Vector3(0, 0, -1.35), new THREE.Vector3(1.25, 0, -1.15)];
const GATE_X = -1.9;

type Item = { kind: 0 | 1 | 2; p: THREE.Vector3; rot: number; state: "belt" | "held" | "drop" | "gone"; vy: number; scanned: boolean };

function World({ onHud, onDone, light }: { onHud: (h: SortHud) => void; onDone?: () => void; light: boolean }) {
  const ctl = useRef(makeArmCtl([0.5, 1.4, 0.8]));
  const meshes = useRef<(THREE.Group | null)[]>([]);
  const chevrons = useRef<THREE.Group>(null);
  const gateLight = useRef<THREE.Mesh>(null);
  const binGlow = useRef<(THREE.Mesh | null)[]>([]);
  const items = useMemo<Item[]>(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        kind: (i % 3) as 0 | 1 | 2,
        p: new THREE.Vector3(-2.6 - i * 2.2, BELT_Y, BELT_Z),
        rot: Math.random() * 3,
        state: "belt",
        vy: 0,
        scanned: false,
      })),
    [],
  );
  const S = useRef({ phase: "wait" as "wait" | "approach" | "descend" | "grip" | "lift" | "carry" | "release", target: -1, timer: 0, counts: [0, 0, 0] as [number, number, number], flash: -1, flashT: 0, glow: [0, 0, 0] });

  const geos = useMemo(
    () => ({
      bottle: new THREE.CylinderGeometry(0.08, 0.08, 0.34, 18),
      can: new THREE.CylinderGeometry(0.075, 0.075, 0.2, 18),
      box: new THREE.BoxGeometry(0.26, 0.16, 0.2),
      belt: new THREE.BoxGeometry(12, 0.1, 0.8),
      frame: new THREE.BoxGeometry(12, 0.25, 0.95),
      chevron: new THREE.BoxGeometry(0.05, 0.012, 0.7),
      binBody: new THREE.BoxGeometry(0.8, 0.55, 0.8),
    }),
    [],
  );
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: KINDS[0].color, transparent: true, opacity: 0.85, roughness: 0.1 }),
      new THREE.MeshStandardMaterial({ color: KINDS[1].color, metalness: 0.9, roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: KINDS[2].color, roughness: 0.9 }),
    ],
    [],
  );

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const c = ctl.current;
    const st = S.current;

    // belt motion
    if (chevrons.current) chevrons.current.children.forEach((ch) => {
      ch.position.x += SPEED * dt;
      if (ch.position.x > 6) ch.position.x -= 12;
    });

    items.forEach((it, i) => {
      if (it.state === "belt") {
        it.p.x += SPEED * dt;
        it.p.y = BELT_Y + (it.kind === 2 ? 0.08 : it.kind === 0 ? 0.17 : 0.1);
        if (!it.scanned && it.p.x > GATE_X) {
          it.scanned = true;
          st.flash = it.kind;
          st.flashT = t;
        }
        if (it.p.x > 6.2) {
          // missed item loops back
          it.p.x = -6 - Math.random() * 2;
          it.scanned = false;
        }
      } else if (it.state === "held") {
        it.p.copy(c.tcp).add(new THREE.Vector3(0, -0.08, 0));
      } else if (it.state === "drop") {
        it.vy -= 9 * dt;
        it.p.y += it.vy * dt;
        // fall into the bin mouth
        const b = BINS[it.kind];
        const k = 1 - Math.exp(-dt * 10);
        it.p.x += (b.x - it.p.x) * k;
        it.p.z += (b.z - it.p.z) * k;
        if (it.p.y < 0.25) {
          it.state = "gone";
          st.counts[it.kind]++;
          if (st.counts[0] + st.counts[1] + st.counts[2] === 4) onDone?.();
          st.glow[it.kind] = 1;
          // re-enter upstream, keeping spacing from the last item on the belt
          const minX = Math.min(-6, ...items.filter((o) => o.state === "belt").map((o) => o.p.x - 2.2));
          it.p.set(minX, BELT_Y, BELT_Z);
          it.kind = Math.floor(Math.random() * 3) as 0 | 1 | 2;
          it.scanned = false;
          it.state = "belt";
        }
      }
      const m = meshes.current[i];
      if (m) {
        m.position.copy(it.p);
        m.rotation.set(it.kind === 0 ? Math.PI / 2 : 0, it.rot, 0);
        m.children.forEach((ch, k) => (ch.visible = k === it.kind));
      }
    });

    switch (st.phase) {
      case "wait": {
        c.grip = 0;
        c.speed = 3;
        c.target.set(-0.4, 1.25, BELT_Z - 0.1);
        const idx = items.findIndex((it) => it.state === "belt" && it.scanned && it.p.x > -1.3 && it.p.x < -0.2);
        if (idx >= 0) {
          st.target = idx;
          st.phase = "approach";
          st.timer = 0;
        }
        break;
      }
      case "approach": {
        const it = items[st.target];
        st.timer += dt;
        c.speed = 7;
        // lead the moving item by v/speed so the arm doesn't trail behind it
        c.target.set(it.p.x + SPEED / c.speed, it.p.y + 0.35, it.p.z);
        if (Math.hypot(c.tcp.x - it.p.x, c.tcp.z - it.p.z) < 0.08) {
          st.phase = "descend";
          st.timer = 0;
        } else if (st.timer > 3 || it.p.x > 1.2) {
          st.phase = "wait";
          st.timer = 0;
        }
        break;
      }
      case "descend": {
        const it = items[st.target];
        st.timer += dt;
        c.speed = 9;
        c.target.set(it.p.x + SPEED / c.speed, it.p.y + 0.02, it.p.z);
        if (c.tcp.distanceTo(it.p) < 0.08) {
          st.phase = "grip";
          st.timer = 0;
        } else if (st.timer > 2) {
          st.phase = "wait";
          st.timer = 0;
        }
        break;
      }
      case "grip": {
        const it = items[st.target];
        c.target.set(it.p.x + SPEED / c.speed, it.p.y + 0.02, it.p.z);
        c.grip = 1;
        st.timer += dt;
        if (st.timer > 0.18) {
          it.state = "held";
          st.phase = "lift";
          st.timer = 0;
        }
        break;
      }
      case "lift":
        c.speed = 5;
        c.target.set(c.tcp.x, 1.3, c.tcp.z);
        st.timer += dt;
        // `reached` is stale for a frame after a target change, so also wait a beat
        if (st.timer > 0.3 && (c.reached || st.timer > 2)) {
          st.phase = "carry";
          st.timer = 0;
        }
        break;
      case "carry": {
        const b = BINS[items[st.target].kind];
        c.target.set(b.x, 1.15, b.z);
        st.timer += dt;
        const overBin = Math.hypot(c.tcp.x - b.x, c.tcp.z - b.z) < 0.1;
        if ((st.timer > 0.3 && overBin && c.reached) || st.timer > 5) {
          st.phase = "release";
          st.timer = 0;
        }
        break;
      }
      case "release": {
        const it = items[st.target];
        c.grip = 0;
        if (it.state === "held") {
          it.state = "drop";
          it.vy = 0;
        }
        st.timer += dt;
        if (st.timer > 0.3) {
          st.phase = "wait";
          st.timer = 0;
        }
        break;
      }
    }

    // scanner + bin glow
    if (gateLight.current) {
      const k = Math.max(0, 1 - (t - st.flashT) / 0.6);
      const mat = gateLight.current.material as THREE.MeshBasicMaterial;
      mat.color.set(st.flash >= 0 ? KINDS[st.flash].color : "#ff6a2b");
      mat.opacity = 0.15 + k * 0.6;
    }
    st.glow = st.glow.map((g) => Math.max(0, g - dt * 1.5));
    binGlow.current.forEach((m, k) => {
      if (m) (m.material as THREE.MeshBasicMaterial).opacity = 0.35 + st.glow[k] * 0.65;
    });

    const total = st.counts[0] + st.counts[1] + st.counts[2];
    const heldKind = items[st.target]?.kind ?? 0;
    onHud({
      status:
        st.phase === "wait"
          ? "WAITING FOR NEXT ITEM"
          : st.phase === "carry" || st.phase === "release"
            ? `SORTING → ${KINDS[heldKind].name} BIN`
            : `PICKING ${KINDS[heldKind].name}`,
      counts: [...st.counts] as [number, number, number],
      accuracy: total ? 100 : 0,
    });
  });

  return (
    <group>
      {/* floor */}
      <gridHelper key={String(light)} args={[16, 32, light ? "#bdb7aa" : "#3a3f47", light ? "#d6d1c6" : "#1e2126"]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[9, 64]} />
        <shadowMaterial opacity={0.35} />
      </mesh>

      {/* conveyor */}
      <group position={[0, 0, BELT_Z]}>
        <Part geometry={geos.frame} position={[0, BELT_Y - 0.17, 0]} color={STEEL_LIGHT} edge={0.15} />
        <mesh geometry={geos.belt} position={[0, BELT_Y - 0.02, 0]} receiveShadow>
          <meshStandardMaterial color="#17191d" roughness={0.9} />
        </mesh>
        <group ref={chevrons} position={[0, BELT_Y + 0.035, 0]}>
          {Array.from({ length: 30 }, (_, i) => (
            <mesh key={i} geometry={geos.chevron} position={[-6 + i * 0.4, 0, 0]}>
              <meshBasicMaterial color="#3a3f47" />
            </mesh>
          ))}
        </group>
        {[-5, -2.5, 0, 2.5, 5].map((x) => (
          <mesh key={x} position={[x, (BELT_Y - 0.3) / 2, 0]}>
            <boxGeometry args={[0.08, BELT_Y - 0.3, 0.7]} />
            <meshStandardMaterial color={STEEL} metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        {/* scanner gate */}
        <group position={[GATE_X, BELT_Y, 0]}>
          {[-0.5, 0.5].map((z) => (
            <mesh key={z} position={[0, 0.35, z]}>
              <boxGeometry args={[0.12, 0.7, 0.08]} />
              <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, 0.72, 0]}>
            <boxGeometry args={[0.16, 0.08, 1.08]} />
            <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh ref={gateLight} position={[0, 0.35, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.95, 0.7]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.2} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* bins */}
      {BINS.map((b, k) => (
        <group key={k} position={[b.x, 0, b.z]}>
          <mesh geometry={geos.binBody} position={[0, 0.275, 0]} castShadow>
            <meshStandardMaterial color="#22252b" metalness={0.3} roughness={0.6} />
          </mesh>
          <mesh ref={(el) => void (binGlow.current[k] = el)} position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.47, 0.56, 4, 1, Math.PI / 4]} />
            <meshBasicMaterial color={KINDS[k].color} transparent opacity={0.4} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.3, 0.405]}>
            <planeGeometry args={[0.5, 0.08]} />
            <meshBasicMaterial color={KINDS[k].color} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* arm */}
      <KinematicArm ctl={ctl} />

      {/* items (each group holds all 3 shapes; only the right one is visible) */}
      {items.map((_, i) => (
        <group key={i} ref={(el) => void (meshes.current[i] = el)}>
          <mesh geometry={geos.bottle} material={mats[0]} castShadow />
          <mesh geometry={geos.can} material={mats[1]} castShadow />
          <mesh geometry={geos.box} material={mats[2]} castShadow />
        </group>
      ))}
    </group>
  );
}

export function RecyclingSorter({ onHud, onDone, light = false }: { onHud: (h: SortHud) => void; onDone?: () => void; light?: boolean }) {
  return (
    <Stage camera={[4.2, 5.2, 8.2]} lookAt={[0, 0.5, -0.2]} fog={light ? "#f2f0eb" : "#0b0c0e"} light={light}>
      <World onHud={onHud} onDone={onDone} light={light} />
    </Stage>
  );
}
