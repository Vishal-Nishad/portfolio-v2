"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * A procedural 6-axis robotic arm that tracks the visitor's cursor with
 * analytic inverse kinematics. Idles through a figure-8 when the cursor is
 * away; click to make the gripper grab. No external models: geometry only.
 */

const ACCENT = new THREE.Color("#ff6a2b");
const STEEL = "#4a505a";
const STEEL_LIGHT = "#6b7280";

const SHOULDER_Y = 1.05;
// horizontal "screen-right" direction for the default camera (4.6, 3, 5.4) → (0.2, 1.35, 0.4)
const SCREEN_RIGHT = new THREE.Vector3(0.75, 0, -0.66).normalize();
const L1 = 1.55; // upper arm
const L2 = 1.35; // forearm

export type Telemetry = { j1: number; j2: number; j3: number; reach: number; mode: "TRACK" | "IDLE"; grip: boolean };

/* ───────── shared pointer state (window-level, so text doesn't block it) ───────── */
const pointer = { x: 0, y: 0, lastMove: -1e9, grab: 0 };

function useGlobalPointer() {
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointer.lastMove = performance.now();
    };
    const down = () => (pointer.grab = performance.now());
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
    };
  }, []);
}

/* ───────── building blocks ───────── */

function Edges({ geometry, opacity = 0.35 }: { geometry: THREE.BufferGeometry; opacity?: number }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry, 25), [geometry]);
  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial color={ACCENT} transparent opacity={opacity} />
    </lineSegments>
  );
}

function Part({
  geometry,
  color = STEEL,
  position,
  rotation,
  edge = 0.3,
}: {
  geometry: THREE.BufferGeometry;
  color?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  edge?: number;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial color={color} metalness={0.55} roughness={0.36} />
      </mesh>
      {edge > 0 && <Edges geometry={geometry} opacity={edge} />}
    </group>
  );
}

function JointRing({ radius = 0.2 }: { radius?: number }) {
  return (
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[radius, 0.018, 12, 48]} />
      <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2.2} toneMapped={false} />
    </mesh>
  );
}

/* ───────── the arm ───────── */

function Arm({ onTelemetry }: { onTelemetry: (t: Telemetry) => void }) {
  const yaw = useRef<THREE.Group>(null);
  const shoulder = useRef<THREE.Group>(null);
  const elbow = useRef<THREE.Group>(null);
  const wrist = useRef<THREE.Group>(null);
  const fingerL = useRef<THREE.Group>(null);
  const fingerR = useRef<THREE.Group>(null);
  const target = useRef<THREE.Mesh>(null);
  const targetLight = useRef<THREE.PointLight>(null);
  const beam = useRef<THREE.Mesh>(null);

  const goal = useMemo(() => new THREE.Vector3(0.6, 1.2, 1.6), []);
  const cur = useMemo(() => new THREE.Vector3(0.6, 1.2, 1.6), []);
  const lastEmit = useRef(0);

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

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const now = performance.now();
    const tracking = now - pointer.lastMove < 2500;

    if (tracking) {
      // map the cursor onto a plane facing the camera, so "right" on screen is right for the arm
      const sx = pointer.x * 1.7;
      goal.set(
        0.55 + SCREEN_RIGHT.x * sx,
        THREE.MathUtils.clamp(1.45 + pointer.y * 1.3, 0.2, 2.9),
        0.85 + SCREEN_RIGHT.z * sx,
      );
    } else {
      goal.set(Math.sin(t * 0.55) * 1.6 + 0.2, 1.3 + Math.sin(t * 1.1) * 0.7, 1.5 + Math.cos(t * 0.55) * 0.5);
    }
    cur.lerp(goal, 1 - Math.exp(-dt * (tracking ? 5 : 2.2)));

    // ── inverse kinematics (yaw + planar 2-link, elbow up) ──
    const j1 = Math.atan2(cur.x, cur.z);
    const r = Math.hypot(cur.x, cur.z) - 0.05;
    const y = cur.y - SHOULDER_Y;
    const d = THREE.MathUtils.clamp(Math.hypot(r, y), 0.35, L1 + L2 - 0.02);
    const gamma = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const beta = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const alpha = Math.atan2(y, r) + beta;
    const th1 = Math.PI / 2 - alpha;
    const th2 = Math.PI - gamma;
    // keep the gripper pointing forward and slightly down (absolute tilt from vertical)
    const th3 = Math.PI / 2 + 0.35 - (th1 + th2);

    if (yaw.current) yaw.current.rotation.y = j1;
    if (shoulder.current) shoulder.current.rotation.x = th1;
    if (elbow.current) elbow.current.rotation.x = th2;
    if (wrist.current) wrist.current.rotation.x = THREE.MathUtils.clamp(th3, -1.6, 1.6);

    // gripper: closes briefly after a click
    const sinceGrab = (now - pointer.grab) / 1000;
    const grip = sinceGrab < 0.6;
    const open = grip ? 0.02 : 0.11 + Math.sin(t * 2) * 0.015;
    if (fingerL.current) fingerL.current.position.x = THREE.MathUtils.lerp(fingerL.current.position.x, -open, 0.25);
    if (fingerR.current) fingerR.current.position.x = THREE.MathUtils.lerp(fingerR.current.position.x, open, 0.25);

    // target orb + light
    if (target.current) {
      target.current.position.copy(cur);
      const s = 1 + Math.sin(t * 4) * 0.12 + (grip ? 0.5 * (1 - sinceGrab / 0.6) : 0);
      target.current.scale.setScalar(s);
    }
    if (targetLight.current) targetLight.current.position.copy(cur);
    if (beam.current) {
      beam.current.position.set(cur.x, cur.y / 2, cur.z);
      beam.current.scale.y = Math.max(cur.y, 0.01);
    }

    if (now - lastEmit.current > 110) {
      lastEmit.current = now;
      onTelemetry({
        j1: THREE.MathUtils.radToDeg(j1),
        j2: THREE.MathUtils.radToDeg(th1),
        j3: THREE.MathUtils.radToDeg(th2),
        reach: d / (L1 + L2),
        mode: tracking ? "TRACK" : "IDLE",
        grip,
      });
    }
  });

  return (
    <group>
      {/* base */}
      <Part geometry={geo.base} position={[0, 0.14, 0]} color={STEEL_LIGHT} />
      <mesh position={[0, 0.285, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.56, 64]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>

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
          {/* accent stripe */}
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
              <group ref={fingerL} position={[-0.11, 0.3, 0]}>
                <Part geometry={geo.finger} edge={0.6} />
              </group>
              <group ref={fingerR} position={[0.11, 0.3, 0]}>
                <Part geometry={geo.finger} edge={0.6} />
              </group>
              {/* tool-center-point laser */}
              <mesh position={[0, 0.48, 0]}>
                <sphereGeometry args={[0.03, 16, 16]} />
                <meshBasicMaterial color={ACCENT} toneMapped={false} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* target */}
      <mesh ref={target}>
        <icosahedronGeometry args={[0.09, 1]} />
        <meshBasicMaterial color={ACCENT} wireframe toneMapped={false} />
      </mesh>
      <mesh ref={beam}>
        <cylinderGeometry args={[0.004, 0.004, 1, 6]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.35} />
      </mesh>
      <pointLight ref={targetLight} color={ACCENT} intensity={6} distance={3.5} decay={2} />
    </group>
  );
}

/* ───────── environment ───────── */

function Floor({ light }: { light: boolean }) {
  const pulse = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (!pulse.current) return;
    const k = (s.clock.elapsedTime * 0.45) % 1;
    pulse.current.scale.setScalar(0.6 + k * 5);
    (pulse.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.5;
  });
  return (
    <group>
      <gridHelper key={String(light)} args={[14, 28, light ? "#bdb7aa" : "#3a3f47", light ? "#d6d1c6" : "#23262c"]} position={[0, 0.001, 0]} />
      <mesh ref={pulse} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.95, 1, 96]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.4} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[7, 64]} />
        <shadowMaterial opacity={0.35} />
      </mesh>
    </group>
  );
}

function Dust() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const a = new Float32Array(260 * 3);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      a[i * 3] = (rnd() - 0.5) * 9;
      a[i * 3 + 1] = rnd() * 4;
      a[i * 3 + 2] = (rnd() - 0.5) * 9;
    }
    return a;
  }, []);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.03;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.025} color="#9aa3ad" transparent opacity={0.55} sizeAttenuation />
    </points>
  );
}

function CameraRig() {
  useFrame((s) => {
    const cx = 4.6 + pointer.x * 0.35;
    const cy = 3.0 + pointer.y * 0.25;
    s.camera.position.x += (cx - s.camera.position.x) * 0.04;
    s.camera.position.y += (cy - s.camera.position.y) * 0.04;
    s.camera.lookAt(0.2, 1.35, 0.4);
  });
  return null;
}

/* ───────── public component ───────── */

export default function RobotScene({ onTelemetry, light = false }: { onTelemetry: (t: Telemetry) => void; light?: boolean }) {
  useGlobalPointer();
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
        camera={{ position: [4.6, 3.0, 5.4], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[4, 7, 3]}
          intensity={2.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-5, 3, -4]} intensity={1.6} color="#7cc4ff" />
        <directionalLight position={[0, 2, 6]} intensity={0.8} />
        <hemisphereLight args={["#c9d4ff", "#0b0c0e", 0.4]} />
        <Arm onTelemetry={onTelemetry} />
        <Floor light={light} />
        <Dust />
        <CameraRig />
      </Canvas>
    </div>
  );
}
