"use client";

/* Simulation state is mutated inside three.js's per-frame loop (useFrame), which runs outside
   React rendering – the React-compiler purity/immutability rules don't apply to it. */
/* eslint-disable react-hooks/immutability, react-hooks/purity */

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ACCENT, KinematicArm, Part, STEEL, Stage, makeArmCtl } from "./kit";

/**
 * River cleanup: a floating platform with an arm pulls plastic out of a
 * flowing river and drops it into an onboard bin.
 */

type Trash = { kind: 0 | 1 | 2; p: THREE.Vector3; rot: THREE.Euler; spin: number; state: "float" | "held" | "drop" | "gone"; vy: number };
const N = 14;
const FLOW = 0.42;
const PLATFORM = new THREE.Vector3(0, 0, 0);
const ARM_SCALE = 0.7;
const BIN = new THREE.Vector3(-0.8, 0.55, 0.5);

export type RiverHud = { status: string; removed: number; kg: number };

/** trash floats in lanes either side of the platform (|z| 1.2–1.65, inside the arm's reach) */
function laneZ() {
  return (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 0.45);
}

function waveY(x: number, z: number, t: number) {
  return Math.sin(x * 0.9 + t * 1.6) * 0.045 + Math.cos(z * 1.4 + t * 1.1) * 0.035;
}

function World({ onHud, onDone, light }: { onHud: (h: RiverHud) => void; onDone?: () => void; light: boolean }) {
  const ctl = useRef(makeArmCtl([1.2, 1, 1]));
  const water = useRef<THREE.Mesh>(null);
  const platform = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Group | null)[]>([]);
  const fill = useRef<THREE.Mesh>(null);
  const scan = useRef<THREE.Mesh>(null);

  const waterGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(34, 11, 150, 50);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const base = useMemo(() => Float32Array.from(waterGeo.attributes.position.array as Float32Array), [waterGeo]);

  const trash = useMemo<Trash[]>(
    () =>
      Array.from({ length: N }, (_, i) => ({
        kind: (i % 3) as 0 | 1 | 2,
        p: new THREE.Vector3(-8 + i * 1.3, 0, laneZ()),
        rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3),
        spin: (Math.random() - 0.5) * 0.8,
        state: "float",
        vy: 0,
      })),
    [],
  );

  const st = useRef({ phase: "scan" as "scan" | "approach" | "descend" | "grip" | "lift" | "carry" | "release", target: -1, timer: 0, removed: 0, kg: 0 });

  const respawn = (t: Trash) => {
    t.p.set(-9 - Math.random() * 3, 0, laneZ());
    t.state = "float";
  };

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const c = ctl.current;
    const S = st.current;

    // water waves
    if (water.current) {
      const pos = waterGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        const z = base[i * 3 + 2];
        pos.setY(i, waveY(x, z, t));
      }
      pos.needsUpdate = true;
      waterGeo.computeVertexNormals();
    }
    if (platform.current) {
      platform.current.position.y = waveY(0, 0, t) * 0.6;
      platform.current.rotation.z = Math.sin(t * 1.3) * 0.02;
      platform.current.rotation.x = Math.cos(t * 1.1) * 0.015;
    }

    // trash drifting downstream
    trash.forEach((tr, i) => {
      if (tr.state === "float") {
        tr.p.x += FLOW * dt;
        tr.p.y = waveY(tr.p.x, tr.p.z, t) + 0.03;
        tr.rot.y += tr.spin * dt;
        if (tr.p.x > 10) respawn(tr);
      } else if (tr.state === "held") {
        tr.p.copy(c.tcp).add(new THREE.Vector3(0, -0.06, 0));
      } else if (tr.state === "drop") {
        tr.vy -= 9 * dt;
        tr.p.y += tr.vy * dt;
        // fall into the bin mouth
        const k = 1 - Math.exp(-dt * 10);
        tr.p.x += (BIN.x - tr.p.x) * k;
        tr.p.z += (BIN.z - tr.p.z) * k;
        if (tr.p.y < BIN.y - 0.1) {
          tr.state = "gone";
          S.removed++;
          if (S.removed === 3) onDone?.();
          S.kg += [0.03, 0.015, 0.02][tr.kind];
          respawn(tr);
        }
      }
      const m = meshes.current[i];
      if (m) {
        m.visible = tr.state !== "gone";
        m.position.copy(tr.p);
        m.rotation.copy(tr.rot);
      }
    });

    // pick-and-place controller
    const reach = (p: THREE.Vector3) => {
      const d = Math.hypot(p.x - PLATFORM.x, p.z - PLATFORM.z);
      return d > 0.9 && d < 1.75;
    };
    switch (S.phase) {
      case "scan": {
        c.grip = 0;
        // choose the closest upstream item entering the reach zone
        let best = -1;
        let bd = Infinity;
        trash.forEach((tr, i) => {
          if (tr.state !== "float") return;
          const d = Math.hypot(tr.p.x + 0.4, tr.p.z);
          if (reach(tr.p) && tr.p.x < 0.9 && d < bd) {
            bd = d;
            best = i;
          }
        });
        c.target.set(0.6 + Math.sin(t) * 0.4, 1.4, 1.1);
        if (best >= 0) {
          S.target = best;
          S.phase = "approach";
          S.timer = 0;
        }
        break;
      }
      case "approach": {
        const tr = trash[S.target];
        S.timer += dt;
        if (!reach(tr.p) || tr.state !== "float" || S.timer > 3) {
          S.phase = "scan";
          break;
        }
        c.speed = 5;
        c.target.set(tr.p.x + FLOW / c.speed, tr.p.y + 0.45, tr.p.z);
        if (Math.hypot(c.tcp.x - tr.p.x, c.tcp.z - tr.p.z) < 0.08) {
          S.phase = "descend";
          S.timer = 0;
        }
        break;
      }
      case "descend": {
        const tr = trash[S.target];
        S.timer += dt;
        c.speed = 7;
        c.target.set(tr.p.x + FLOW / c.speed, tr.p.y + 0.02, tr.p.z);
        if (c.tcp.distanceTo(tr.p) < 0.09) {
          S.phase = "grip";
          S.timer = 0;
        } else if (S.timer > 2) S.phase = "scan";
        break;
      }
      case "grip": {
        const tr = trash[S.target];
        c.target.set(tr.p.x + FLOW / c.speed, tr.p.y + 0.02, tr.p.z);
        c.grip = 1;
        S.timer += dt;
        if (S.timer > 0.25) {
          tr.state = "held";
          S.phase = "lift";
          S.timer = 0;
        }
        break;
      }
      case "lift":
        c.speed = 4;
        c.target.set(c.tcp.x, 1.3, c.tcp.z);
        S.timer += dt;
        // `reached` is stale for a frame after a target change, so also wait a beat
        if (S.timer > 0.35 && (c.reached || S.timer > 2)) {
          S.phase = "carry";
          S.timer = 0;
        }
        break;
      case "carry": {
        c.target.set(BIN.x, BIN.y + 0.55, BIN.z);
        S.timer += dt;
        const overBin = Math.hypot(c.tcp.x - BIN.x, c.tcp.z - BIN.z) < 0.1;
        if ((S.timer > 0.35 && overBin && c.reached) || S.timer > 5) {
          S.phase = "release";
          S.timer = 0;
        }
        break;
      }
      case "release": {
        const tr = trash[S.target];
        c.grip = 0;
        if (tr.state === "held") {
          tr.state = "drop";
          tr.vy = 0;
        }
        // let the fingers open before swinging away
        S.timer += dt;
        if (S.timer > 0.35) {
          S.phase = "scan";
          S.timer = 0;
        }
        break;
      }
    }

    if (fill.current) fill.current.scale.y = 0.1 + Math.min(0.9, (S.removed % 40) / 40);
    if (scan.current) {
      scan.current.rotation.z = t * 1.2;
      (scan.current.material as THREE.MeshBasicMaterial).opacity = S.phase === "scan" ? 0.28 : 0.08;
    }

    const label = ["BOTTLE", "CAN", "BAG"][trash[S.target]?.kind ?? 0];
    onHud({
      status:
        S.phase === "scan"
          ? "SCANNING WATER"
          : S.phase === "carry" || S.phase === "release"
            ? "DEPOSITING"
            : `PICKING ${label}`,
      removed: S.removed,
      kg: S.kg,
    });
  });

  const deckGeo = useMemo(() => new THREE.BoxGeometry(2.2, 0.12, 2.1), []);
  const trashGeo = useMemo(
    () => [
      new THREE.CylinderGeometry(0.07, 0.07, 0.32, 16),
      new THREE.CylinderGeometry(0.065, 0.065, 0.17, 16),
      new THREE.IcosahedronGeometry(0.13, 0),
    ],
    [],
  );
  const trashMat = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: "#4fb3ff", transparent: true, opacity: 0.8, roughness: 0.1, metalness: 0.1 }),
      new THREE.MeshStandardMaterial({ color: "#e0453a", roughness: 0.3, metalness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: "#e9e7e1", roughness: 0.9, flatShading: true }),
    ],
    [],
  );

  return (
    <group>
      {/* water */}
      <mesh ref={water} geometry={waterGeo} receiveShadow>
        <meshStandardMaterial color={light ? "#5f9fbe" : "#0b2635"} metalness={0.05} roughness={light ? 0.45 : 0.55} />
      </mesh>
      {/* banks */}
      {[-1, 1].map((sgn) => (
        <group key={sgn} position={[0, 0, sgn * 6.2]}>
          <mesh position={[0, 0.1, 0]} receiveShadow>
            <boxGeometry args={[34, 0.5, 2]} />
            <meshStandardMaterial color={light ? "#d9dccb" : "#1b2419"} roughness={1} />
          </mesh>
          {Array.from({ length: 26 }, (_, i) => (
            <mesh key={i} position={[-15 + i * 1.2 + (i % 3) * 0.2, 0.55, -sgn * 0.7 + ((i * 7) % 5) * 0.08]}>
              <coneGeometry args={[0.06, 0.6 + ((i * 13) % 7) * 0.08, 5]} />
              <meshStandardMaterial color={light ? "#7fa36c" : "#2f4a2a"} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}

      {/* floating platform */}
      <group ref={platform} position={[PLATFORM.x, 0, PLATFORM.z]}>
        {[-0.75, 0.75].map((x) => (
          <mesh key={x} position={[x, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.22, 1.7, 8, 16]} />
            <meshStandardMaterial color="#e9e7e1" roughness={0.5} />
          </mesh>
        ))}
        <Part geometry={deckGeo} position={[0, 0.32, 0]} color={STEEL} edge={0.25} />
        <mesh position={[0, 0.385, 1.06]}>
          <boxGeometry args={[2.2, 0.03, 0.03]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
        {/* bin */}
        <group position={[BIN.x, 0.38, BIN.z]}>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.6, 0.4, 0.6]} />
            <meshStandardMaterial color="#2a2e35" metalness={0.4} roughness={0.5} transparent opacity={0.85} />
          </mesh>
          <mesh ref={fill} position={[0, 0.02, 0]} scale={[1, 0.1, 1]}>
            <boxGeometry args={[0.54, 0.36, 0.54]} />
            <meshStandardMaterial color="#4fb3ff" emissive="#1c5a85" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, 0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.36, 0.4, 4, 1, Math.PI / 4]} />
            <meshBasicMaterial color={ACCENT} toneMapped={false} />
          </mesh>
        </group>
        {/* scanner disc */}
        <mesh ref={scan} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.25, 1.75, 64, 1, 0, Math.PI / 3]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.4} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
        </mesh>
        <group position={[0, 0.38, 0]} scale={ARM_SCALE}>
          <KinematicArm ctl={ctl} />
        </group>
      </group>

      {/* trash */}
      {trash.map((tr, i) => (
        <group key={i} ref={(el) => void (meshes.current[i] = el)}>
          <mesh geometry={trashGeo[tr.kind]} material={trashMat[tr.kind]} castShadow scale={tr.kind === 2 ? [1.5, 0.7, 1.5] : 1.5} />
        </group>
      ))}
    </group>
  );
}

export function RiverCleanup({ onHud, onDone, light = false }: { onHud: (h: RiverHud) => void; onDone?: () => void; light?: boolean }) {
  return (
    <Stage camera={[3.8, 3.4, 5.2]} lookAt={[0, 0.3, 0.3]} fog={light ? "#f2f0eb" : "#0b0c0e"} light={light}>
      <World onHud={onHud} onDone={onDone} light={light} />
    </Stage>
  );
}
