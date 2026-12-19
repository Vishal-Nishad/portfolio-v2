"use client";

/* Simulation state is mutated inside three.js's per-frame loop (useFrame), which runs outside
   React rendering – the React-compiler purity/immutability rules don't apply to it. */
/* eslint-disable react-hooks/immutability */

import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* Shared building blocks for the "useful robot" scenes: same look as the hero arm. */

export const ACCENT = new THREE.Color("#ff6a2b");
export const STEEL = "#4a505a";
export const STEEL_LIGHT = "#6b7280";

export function Edges({ geometry, opacity = 0.35 }: { geometry: THREE.BufferGeometry; opacity?: number }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry, 25), [geometry]);
  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial color={ACCENT} transparent opacity={opacity} />
    </lineSegments>
  );
}

export function Part({
  geometry,
  color = STEEL,
  position,
  rotation,
  edge = 0.3,
  metal = 0.55,
}: {
  geometry: THREE.BufferGeometry;
  color?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  edge?: number;
  metal?: number;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={color} metalness={metal} roughness={0.36} />
      </mesh>
      {edge > 0 && <Edges geometry={geometry} opacity={edge} />}
    </group>
  );
}

export function JointRing({ radius = 0.2 }: { radius?: number }) {
  return (
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[radius, 0.018, 12, 48]} />
      <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2.2} toneMapped={false} />
    </mesh>
  );
}

/* ───────── kinematic arm with a pick-and-place controller interface ───────── */

const SHOULDER_Y = 1.05;
const L1 = 1.55;
const L2 = 1.35;
/** distance from the wrist joint to the fingertip grasp point when pointing down */
const TCP = 0.46;

export type ArmCtl = {
  /** where the fingertips should go, in WORLD space */
  target: THREE.Vector3;
  /** 0 = open, 1 = closed */
  grip: number;
  /** follow speed */
  speed: number;
  /** written by the arm: has it reached the target? */
  reached: boolean;
  /** written by the arm: current fingertip position in WORLD space */
  tcp: THREE.Vector3;
};

export function makeArmCtl(target: [number, number, number]): ArmCtl {
  return { target: new THREE.Vector3(...target), grip: 0, speed: 3.2, reached: false, tcp: new THREE.Vector3(...target) };
}

export function KinematicArm({ ctl, base = true }: { ctl: MutableRefObject<ArmCtl>; base?: boolean }) {
  const root = useRef<THREE.Group>(null);
  const yaw = useRef<THREE.Group>(null);
  const shoulder = useRef<THREE.Group>(null);
  const elbow = useRef<THREE.Group>(null);
  const wrist = useRef<THREE.Group>(null);
  const fingerL = useRef<THREE.Group>(null);
  const fingerR = useRef<THREE.Group>(null);
  const cur = useMemo(() => new THREE.Vector3(0.5, 1.8, 1.2), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const geo = useMemo(
    () => ({
      base: new THREE.CylinderGeometry(0.62, 0.78, 0.28, 48),
      turret: new THREE.CylinderGeometry(0.38, 0.46, 0.55, 32),
      shoulderHub: new THREE.CylinderGeometry(0.26, 0.26, 0.62, 32),
      upper: new THREE.BoxGeometry(0.3, L1, 0.34),
      elbowHub: new THREE.CylinderGeometry(0.21, 0.21, 0.5, 32),
      fore: new THREE.BoxGeometry(0.24, L2, 0.26),
      wristHub: new THREE.CylinderGeometry(0.15, 0.15, 0.36, 24),
      palm: new THREE.BoxGeometry(0.34, 0.16, 0.2),
      finger: new THREE.BoxGeometry(0.06, 0.3, 0.12),
    }),
    [],
  );

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const c = ctl.current;
    g.updateWorldMatrix(true, false);
    // world target → arm-local wrist goal (fingertips point straight down)
    tmp.copy(c.target);
    g.worldToLocal(tmp);
    tmp.y += TCP;
    // keep inside the reachable shell
    const flat = Math.hypot(tmp.x, tmp.z);
    if (flat < 0.55) {
      const k = 0.55 / (flat || 1);
      tmp.x *= k;
      tmp.z *= k;
    }
    cur.lerp(tmp, 1 - Math.exp(-dt * c.speed));
    c.reached = cur.distanceTo(tmp) < 0.04;

    const j1 = Math.atan2(cur.x, cur.z);
    const r = Math.hypot(cur.x, cur.z) - 0.05;
    const y = cur.y - SHOULDER_Y;
    const d = THREE.MathUtils.clamp(Math.hypot(r, y), 0.35, L1 + L2 - 0.02);
    const gamma = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const beta = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const alpha = Math.atan2(y, r) + beta;
    const th1 = Math.PI / 2 - alpha;
    const th2 = Math.PI - gamma;
    const th3 = Math.PI - (th1 + th2); // absolute: pointing down

    if (yaw.current) yaw.current.rotation.y = j1;
    if (shoulder.current) shoulder.current.rotation.x = th1;
    if (elbow.current) elbow.current.rotation.x = th2;
    if (wrist.current) wrist.current.rotation.x = THREE.MathUtils.clamp(th3, -2.8, 2.8);

    const open = 0.12 - c.grip * 0.075;
    if (fingerL.current) fingerL.current.position.x += (-open - fingerL.current.position.x) * 0.3;
    if (fingerR.current) fingerR.current.position.x += (open - fingerR.current.position.x) * 0.3;

    // report fingertip position in world space
    c.tcp.set(cur.x, cur.y - TCP, cur.z);
    g.localToWorld(c.tcp);
  });

  return (
    <group ref={root}>
      {base && (
        <>
          <Part geometry={geo.base} position={[0, 0.14, 0]} color={STEEL_LIGHT} />
          <mesh position={[0, 0.285, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.5, 0.56, 64]} />
            <meshBasicMaterial color={ACCENT} toneMapped={false} />
          </mesh>
        </>
      )}
      <group ref={yaw} position={[0, 0.28, 0]}>
        <Part geometry={geo.turret} position={[0, 0.27, 0]} />
        <group ref={shoulder} position={[0, SHOULDER_Y - 0.28, 0]}>
          <Part geometry={geo.shoulderHub} rotation={[0, 0, Math.PI / 2]} color={STEEL_LIGHT} />
          <group position={[0.34, 0, 0]}>
            <JointRing radius={0.2} />
          </group>
          <group position={[-0.34, 0, 0]}>
            <JointRing radius={0.2} />
          </group>
          <Part geometry={geo.upper} position={[0, L1 / 2, 0]} />
          <mesh position={[0, L1 / 2, 0.175]}>
            <boxGeometry args={[0.05, L1 * 0.7, 0.01]} />
            <meshBasicMaterial color={ACCENT} toneMapped={false} />
          </mesh>
          <group ref={elbow} position={[0, L1, 0]}>
            <Part geometry={geo.elbowHub} rotation={[0, 0, Math.PI / 2]} color={STEEL_LIGHT} />
            <group position={[0.27, 0, 0]}>
              <JointRing radius={0.16} />
            </group>
            <Part geometry={geo.fore} position={[0, L2 / 2, 0]} />
            <mesh position={[0, L2 / 2, 0.135]}>
              <boxGeometry args={[0.04, L2 * 0.6, 0.01]} />
              <meshBasicMaterial color={ACCENT} toneMapped={false} />
            </mesh>
            <group ref={wrist} position={[0, L2, 0]}>
              <Part geometry={geo.wristHub} rotation={[0, 0, Math.PI / 2]} color={STEEL_LIGHT} />
              <Part geometry={geo.palm} position={[0, 0.12, 0]} />
              <group ref={fingerL} position={[-0.12, 0.3, 0]}>
                <Part geometry={geo.finger} edge={0.6} />
              </group>
              <group ref={fingerR} position={[0.12, 0.3, 0]}>
                <Part geometry={geo.finger} edge={0.6} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

/* ───────── stage: canvas + lights + visibility pause ───────── */

export function Stage({
  camera,
  lookAt,
  children,
  fog = "#0b0c0e",
  light = false,
}: {
  camera: [number, number, number];
  lookAt: [number, number, number];
  children: ReactNode;
  fog?: string;
  /** site is in light theme: brighter, warmer fill so the scene sits on paper */
  light?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas
        shadows
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: camera, fov: 38 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ camera: cam }) => cam.lookAt(...lookAt)}
      >
        <fog attach="fog" args={[fog, 9, 22]} />
        <ambientLight intensity={light ? 1.05 : 0.55} />
        <directionalLight position={[4, 8, 3]} intensity={2.2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0004} shadow-normalBias={0.03}>
          <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -8, 0.1, 30]} />
        </directionalLight>
        <directionalLight position={[-5, 3, -4]} intensity={1.4} color="#7cc4ff" />
        <hemisphereLight args={light ? ["#ffffff", "#e8e2d6", 0.8] : ["#c9d4ff", "#0b0c0e", 0.4]} />
        <CameraSway base={camera} lookAt={lookAt} />
        {children}
      </Canvas>
    </div>
  );
}

function CameraSway({ base, lookAt }: { base: [number, number, number]; lookAt: [number, number, number] }) {
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    s.camera.position.set(base[0] + Math.sin(t * 0.15) * 0.35, base[1] + Math.sin(t * 0.21) * 0.1, base[2]);
    s.camera.lookAt(...lookAt);
  });
  return null;
}

/** Throttled telemetry → React state for the HTML HUD. */
export function useHud<T>(initial: T) {
  const [hud, setHud] = useState(initial);
  const last = useRef(0);
  const push = (v: T) => {
    const now = performance.now();
    if (now - last.current > 150) {
      last.current = now;
      setHud(v);
    }
  };
  return [hud, push] as const;
}

/** Move `cur` toward `to` at constant speed; returns true when arrived. */
export function stepToward(cur: THREE.Vector3, to: THREE.Vector3, speed: number, dt: number) {
  const d = cur.distanceTo(to);
  if (d < 1e-3) return true;
  const s = Math.min(1, (speed * dt) / d);
  cur.lerp(to, s);
  return s >= 1;
}
