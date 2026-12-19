"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ACCENT, KinematicArm, Stage, makeArmCtl } from "./kit";

/**
 * Elder-care home robot: at medication time it drives to the kitchen, picks up
 * a glass of water with the medicine, brings it to the person in the armchair,
 * hands it over, waits while they drink, takes the empty glass back to the
 * counter where it found it, and returns to its dock.
 */

export type CareHud = { step: number; status: string };

const CHAIR = new THREE.Vector3(1.6, 0, -0.5);
const COUNTER = new THREE.Vector3(-2.5, 0, -2.05);
const CUP_HOME = new THREE.Vector3(-2.3, 1.02, -1.78);
const HOME = { p: new THREE.Vector3(-0.7, 0, 1.4), yaw: Math.PI * 0.85 };
const AT_COUNTER = { p: new THREE.Vector3(-2.35, 0, -0.95), yaw: Math.PI };
const AT_CHAIR = { p: new THREE.Vector3(0.3, 0, 0.05), yaw: Math.PI / 2 };
const HAND = CHAIR.clone().add(new THREE.Vector3(-0.34, 0.7, 0.3));
/* person's right arm (chair-local): shoulder, bone lengths and hand targets for a 2-bone IK */
const SHOULDER = new THREE.Vector3(-0.32, 0.96, -0.08);
const UPPER_L = 0.3;
const FORE_L = 0.36;
const HOLD = new THREE.Vector3(-0.2, 0.92, 0.28); // glass held in front of the chest
const SIP = new THREE.Vector3(-0.08, 1.19, 0.1); // glass at the lips
const POLE = new THREE.Vector3(-0.6, -1, -0.15).normalize(); // elbow points down and out
const CUP_IN_HAND = new THREE.Vector3(0.05, 0.05, 0.02);
const DOWN = new THREE.Vector3(0, -1, 0);
const FWD = new THREE.Vector3(0, 0, 1);
const IDENT = new THREE.Quaternion();
const smooth = (x: number) => {
  const k = THREE.MathUtils.clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};
const MOUNT = new THREE.Vector3(0.22, 0.68, 0.08);
const ARM_SCALE = 0.36;

const WHITE = "#e9e7e1";
const SHELL = { color: WHITE, roughness: 0.35, metalness: 0.1 };

type Phase =
  | "remind"
  | "toCounter"
  | "faceCounter"
  | "reach"
  | "grab"
  | "lift"
  | "toChair"
  | "faceChair"
  | "offer"
  | "handover"
  | "drink"
  | "retrieve"
  | "regrab"
  | "relift"
  | "toCounterBack"
  | "faceCounterBack"
  | "place"
  | "letGo"
  | "toHome"
  | "faceHome"
  | "rest";

function angleDiff(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const DARK_ROOM = {
  floor: "#1d1a17",
  rug: "#2b2521",
  wall: "#1b1d21",
  frame: "#2a2d33",
  glass: "#ffcf9a",
  cabinet: "#2a2d33",
  top: "#c9c4ba",
  fabric: "#5a4a3f",
  arms: "#4e4037",
  lamp: 9,
};
/* warm "paper" room for the light site theme */
const LIGHT_ROOM = {
  floor: "#c9b9a0",
  rug: "#e8e1d4",
  wall: "#ddd5c8",
  frame: "#9d9282",
  glass: "#fff1d6",
  cabinet: "#a89a87",
  top: "#f7f4ee",
  fabric: "#9a7b61",
  arms: "#84685a",
  lamp: 3,
};

function World({ onHud, onDone, light }: { onHud: (h: CareHud) => void; onDone?: () => void; light: boolean }) {
  const R = light ? LIGHT_ROOM : DARK_ROOM;
  const ctl = useRef(makeArmCtl([-0.3, 1.2, 1.6]));
  const robot = useRef<THREE.Group>(null);
  const cup = useRef<THREE.Group>(null);
  const forearm = useRef<THREE.Group>(null);
  const upperArm = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Mesh>(null);
  const ik = useMemo(
    () => ({ t: new THREE.Vector3(), e: new THREE.Vector3(), d: new THREE.Vector3(), p: new THREE.Vector3(), qU: new THREE.Quaternion(), qF: new THREE.Quaternion(), hw: new THREE.Vector3() }),
    [],
  );
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const heart = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const water = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const S = useRef({
    phase: "remind" as Phase,
    t: 0,
    pos: HOME.p.clone(),
    yaw: HOME.yaw,
    cupPos: CUP_HOME.clone(),
    cupState: "counter" as "counter" | "held" | "toHand" | "person" | "drinking",
    level: 1,
    drink: 0,
    heartT: -1,
    lift: 0,
  });

  const drive = (to: THREE.Vector3, dt: number) => {
    const s = S.current;
    tmp.subVectors(to, s.pos);
    const dist = tmp.length();
    if (dist < 0.03) return true;
    const want = Math.atan2(tmp.x, tmp.z);
    const d = angleDiff(s.yaw, want);
    s.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 3.2);
    if (Math.abs(d) < 0.35) s.pos.addScaledVector(tmp.normalize(), Math.min(dist, dt * 1.1));
    return false;
  };
  const face = (yaw: number, dt: number) => {
    const s = S.current;
    const d = angleDiff(s.yaw, yaw);
    s.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 3.2);
    return Math.abs(d) < 0.02;
  };
  const carryPose = () => {
    // cup held in front of the robot's chest while driving
    tmp.set(0.05, 1.0, 0.55);
    robot.current?.localToWorld(tmp);
    return tmp;
  };

  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    const s = S.current;
    const c = ctl.current;
    s.t += dt;
    const next = (p: Phase) => {
      s.phase = p;
      s.t = 0;
    };

    switch (s.phase) {
      case "remind":
        c.grip = 0;
        c.target.copy(carryPose()).y -= 0.15;
        if (s.t > 1.6) next("toCounter");
        break;
      case "toCounter":
        c.target.copy(carryPose()).y -= 0.15;
        if (drive(AT_COUNTER.p, dt)) next("faceCounter");
        break;
      case "faceCounter":
        if (face(AT_COUNTER.yaw, dt)) next("reach");
        break;
      case "reach":
        c.speed = 4;
        c.target.copy(s.cupPos).y += 0.25;
        if (c.reached && s.t > 0.4) next("grab");
        break;
      case "grab":
        c.target.copy(s.cupPos).y += 0.11;
        if (s.t > 0.35) c.grip = 1;
        if (s.t > 0.6) {
          s.cupState = "held";
          next("lift");
        }
        break;
      case "lift":
        c.target.copy(carryPose());
        if (c.reached || s.t > 1) next("toChair");
        break;
      case "toChair":
        c.speed = 6;
        c.target.copy(carryPose());
        if (drive(AT_CHAIR.p, dt)) next("faceChair");
        break;
      case "faceChair":
        c.target.copy(carryPose());
        if (face(AT_CHAIR.yaw, dt)) next("offer");
        break;
      case "offer":
        c.speed = 2.5;
        c.target.copy(HAND).y += 0.2;
        if ((c.reached && s.t > 0.6) || s.t > 2) {
          c.grip = 0;
          s.cupState = "toHand";
          s.heartT = t;
          next("handover");
        }
        break;
      case "handover":
        // step back a little and let them take it
        c.speed = 2.5;
        c.target.copy(HAND).y += 0.45;
        if (s.t > 1.2 && s.cupState === "person") {
          s.cupState = "drinking";
          next("drink");
        }
        break;
      case "drink":
        // pull the arm back out of the way while they drink
        c.target.copy(carryPose());
        // raise the glass to the lips, sip, lower it again
        s.drink = s.t < 1 ? smooth(s.t / 1) : s.t < 2.3 ? 1 : smooth(1 - (s.t - 2.3) / 1);
        if (s.t > 3.4) {
          s.drink = 0;
          s.cupState = "person";
          next("retrieve");
        }
        break;
      case "retrieve":
        c.target.copy(s.cupPos).y += 0.25;
        if (s.cupState === "person" && c.reached && s.t > 0.6) next("regrab");
        break;
      case "regrab":
        c.target.copy(s.cupPos).y += 0.11;
        if (s.t > 0.35) c.grip = 1;
        if (s.t > 0.6) {
          s.cupState = "held";
          next("relift");
        }
        break;
      case "relift":
        c.speed = 4;
        c.target.copy(carryPose());
        if (s.t > 0.4 && (c.reached || s.t > 1.2)) next("toCounterBack");
        break;
      case "toCounterBack":
        c.speed = 6;
        c.target.copy(carryPose());
        if (drive(AT_COUNTER.p, dt)) next("faceCounterBack");
        break;
      case "faceCounterBack":
        c.target.copy(carryPose());
        if (face(AT_COUNTER.yaw, dt)) next("place");
        break;
      case "place":
        // set it down exactly where it was picked up
        c.speed = 3;
        c.target.copy(CUP_HOME).y += 0.11;
        if (s.t > 0.5 && (c.reached || s.t > 2)) {
          c.grip = 0;
          s.cupState = "counter";
          s.cupPos.copy(CUP_HOME);
          next("letGo");
        }
        break;
      case "letGo":
        c.target.copy(CUP_HOME).y += 0.35;
        if (s.t > 0.6) next("toHome");
        break;
      case "toHome":
        c.speed = 4;
        c.target.copy(carryPose()).y -= 0.15;
        if (drive(HOME.p, dt)) next("faceHome");
        break;
      case "faceHome":
        c.target.copy(carryPose()).y -= 0.15;
        if (face(HOME.yaw, dt)) next("rest");
        break;
      case "rest":
        c.target.copy(carryPose()).y -= 0.15;
        if (s.t > 1.6) {
          onDone?.();
          s.level = 1; // glass refilled for next time
          next("remind");
        }
        break;
    }

    // robot transform
    if (robot.current) {
      robot.current.position.copy(s.pos);
      robot.current.rotation.y = s.yaw;
    }
    // head looks around a little; eyes blink
    if (head.current) head.current.rotation.y = Math.sin(t * 0.7) * 0.15;
    if (eyes.current) eyes.current.scale.y = t % 3.2 < 0.12 ? 0.15 : 1;
    if (pulse.current) {
      const k = (t * 0.8) % 1;
      pulse.current.scale.setScalar(1 + k * 1.6);
      (pulse.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.6;
    }

    // cup
    if (s.cupState === "held") s.cupPos.copy(c.tcp).y -= 0.11;
    // person's arm: 2-bone IK toward the hand target, blended in while they hold the glass
    const holding = s.cupState === "toHand" || s.cupState === "person" || s.cupState === "drinking";
    s.lift += ((holding ? 1 : 0) - s.lift) * Math.min(1, dt * 3);
    if (upperArm.current && forearm.current) {
      const { t: T, e: E, d: D, p: P, qU, qF } = ik;
      T.copy(HOLD).lerp(SIP, s.drink);
      D.subVectors(T, SHOULDER);
      const dist = Math.min(D.length(), UPPER_L + FORE_L - 0.01);
      D.normalize();
      const along = (UPPER_L * UPPER_L - FORE_L * FORE_L + dist * dist) / (2 * dist);
      const h = Math.sqrt(Math.max(0, UPPER_L * UPPER_L - along * along));
      P.copy(POLE).addScaledVector(D, -POLE.dot(D)).normalize();
      E.copy(SHOULDER).addScaledVector(D, along).addScaledVector(P, h);
      qU.setFromUnitVectors(DOWN, P.subVectors(E, SHOULDER).normalize());
      qF.setFromUnitVectors(FWD, P.copy(SHOULDER).addScaledVector(D, dist).sub(E).normalize());
      qF.premultiply(qU.clone().invert());
      upperArm.current.quaternion.copy(IDENT).slerp(qU, s.lift);
      forearm.current.quaternion.copy(IDENT).slerp(qF, s.lift);
    }
    // the glass lives in the hand while the person has it
    let tilt = 0;
    if (holding && hand.current) {
      hand.current.getWorldPosition(ik.hw).add(CUP_IN_HAND);
      if (s.cupState === "toHand") {
        s.cupPos.lerp(ik.hw, 1 - Math.exp(-dt * 4));
        if (s.cupPos.distanceTo(ik.hw) < 0.015) s.cupState = "person";
      } else {
        s.cupPos.copy(ik.hw);
      }
      if (s.cupState === "drinking") {
        tilt = -1.0 * smooth((s.drink - 0.6) / 0.4);
        if (s.drink > 0.95) s.level = Math.max(0.15, s.level - dt * 0.55);
      }
    }
    if (cup.current) {
      cup.current.position.copy(s.cupPos);
      cup.current.rotation.x += (tilt - cup.current.rotation.x) * Math.min(1, dt * 5);
    }
    if (water.current) {
      water.current.scale.y = s.level;
      water.current.position.y = -0.07 + 0.06 * s.level;
    }
    // heart
    if (heart.current) {
      const k = s.heartT < 0 ? 1 : (t - s.heartT) / 2;
      heart.current.visible = k < 1;
      heart.current.position.set(CHAIR.x, 1.75 + k * 0.6, CHAIR.z);
      heart.current.scale.setScalar(0.6 + Math.min(k * 4, 1) * 0.4);
    }

    const step =
      s.phase === "remind"
        ? 0
        : ["toCounter", "faceCounter", "reach", "grab", "lift"].includes(s.phase)
          ? 1
          : ["toChair", "faceChair", "offer"].includes(s.phase)
            ? 2
            : ["handover", "drink"].includes(s.phase)
              ? 3
              : 4;
    const status = [
      "08:00 · MEDICATION REMINDER",
      "FETCHING WATER + MEDICINE",
      "DELIVERING TO ARMCHAIR",
      "TAKEN ✓ · FAMILY NOTIFIED",
      ["toHome", "faceHome", "rest"].includes(s.phase) ? "ALL DONE · BACK TO DOCK" : "RETURNING GLASS TO KITCHEN",
    ][step];
    onHud({ step, status });
  });

  const fabric = R.fabric;
  return (
    <group>
      {/* warm room */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 12]} />
        <meshStandardMaterial color={R.floor} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.2, 0.005, 0]} receiveShadow>
        <circleGeometry args={[1.7, 64]} />
        <meshStandardMaterial color={R.rug} roughness={1} />
      </mesh>
      <mesh position={[0, 1.6, -2.6]} receiveShadow>
        <boxGeometry args={[14, 3.2, 0.1]} />
        <meshStandardMaterial color={R.wall} roughness={0.95} />
      </mesh>
      {/* window with morning light */}
      <group position={[0.9, 1.75, -2.54]}>
        <mesh>
          <planeGeometry args={[1.6, 1.1]} />
          <meshBasicMaterial color={R.glass} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[0.04, 1.1, 0.02]} />
          <meshStandardMaterial color={R.frame} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[1.6, 0.04, 0.02]} />
          <meshStandardMaterial color={R.frame} />
        </mesh>
      </group>
      <pointLight position={[0.9, 1.8, -1.6]} color="#ffb877" intensity={R.lamp} distance={7} decay={1.6} />

      {/* kitchen counter */}
      <group position={[COUNTER.x, 0, COUNTER.z]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.7, 0.9, 0.75]} />
          <meshStandardMaterial color={R.cabinet} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.915, 0.02]} receiveShadow>
          <boxGeometry args={[1.78, 0.04, 0.82]} />
          <meshStandardMaterial color={R.top} roughness={0.4} />
        </mesh>
        <mesh position={[0.55, 1.0, 0.0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.13, 16]} />
          <meshStandardMaterial color={ACCENT} roughness={0.4} />
        </mesh>
        <mesh position={[-0.45, 1.06, -0.1]} castShadow>
          <cylinderGeometry args={[0.12, 0.1, 0.26, 20]} />
          <meshStandardMaterial color="#3b6b4a" roughness={0.8} />
        </mesh>
      </group>

      {/* armchair */}
      <group position={[CHAIR.x, 0, CHAIR.z]}>
        <mesh position={[0, 0.24, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.48, 0.95]} />
          <meshStandardMaterial color={fabric} roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.78, -0.4]} castShadow>
          <boxGeometry args={[1.05, 1.1, 0.2]} />
          <meshStandardMaterial color={fabric} roughness={0.95} />
        </mesh>
        {[-0.58, 0.58].map((x) => (
          <mesh key={x} position={[x, 0.42, 0.05]} castShadow>
            <boxGeometry args={[0.16, 0.42, 0.95]} />
            <meshStandardMaterial color={R.arms} roughness={0.95} />
          </mesh>
        ))}
        {/* person */}
        <group>
          <mesh position={[0, 0.85, -0.12]} rotation={[-0.12, 0, 0]} castShadow>
            <capsuleGeometry args={[0.21, 0.42, 8, 16]} />
            <meshStandardMaterial color="#7a8aa0" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.36, -0.1]} castShadow>
            <sphereGeometry args={[0.15, 24, 24]} />
            <meshStandardMaterial color="#d7a98a" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.41, -0.13]} scale={[1.05, 0.8, 1.05]}>
            <sphereGeometry args={[0.152, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#e8e6e1" roughness={1} />
          </mesh>
          {[-0.11, 0.11].map((x) => (
            <group key={x}>
              <mesh position={[x, 0.56, 0.22]} castShadow>
                <boxGeometry args={[0.17, 0.15, 0.64]} />
                <meshStandardMaterial color="#3b3f46" roughness={0.9} />
              </mesh>
              <mesh position={[x, 0.3, 0.62]} castShadow>
                <boxGeometry args={[0.14, 0.45, 0.15]} />
                <meshStandardMaterial color="#3b3f46" roughness={0.9} />
              </mesh>
            </group>
          ))}
          {/* right arm (screen-left) – lifts to hold the glass */}
          <group ref={upperArm} position={[SHOULDER.x, SHOULDER.y, SHOULDER.z]}>
            <mesh position={[0, -0.16, 0]} castShadow>
              <capsuleGeometry args={[0.065, 0.24, 6, 12]} />
              <meshStandardMaterial color="#7a8aa0" roughness={0.9} />
            </mesh>
            <group ref={forearm} position={[0, -UPPER_L, 0]}>
              <mesh position={[0, 0, 0.17]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <capsuleGeometry args={[0.055, 0.26, 6, 12]} />
                <meshStandardMaterial color="#7a8aa0" roughness={0.9} />
              </mesh>
              <mesh ref={hand} position={[0, 0, FORE_L]}>
                <sphereGeometry args={[0.055, 16, 16]} />
                <meshStandardMaterial color="#d7a98a" roughness={0.7} />
              </mesh>
            </group>
          </group>
          {/* left arm resting */}
          <group position={[0.32, 0.66, 0.1]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.055, 0.3, 6, 12]} />
              <meshStandardMaterial color="#7a8aa0" roughness={0.9} />
            </mesh>
          </group>
        </group>
      </group>

      {/* glass of water */}
      <group ref={cup}>
        <mesh castShadow>
          <cylinderGeometry args={[0.065, 0.055, 0.17, 20]} />
          <meshStandardMaterial color="#dfe9f2" transparent opacity={0.55} roughness={0.05} />
        </mesh>
        <mesh ref={water} position={[0, -0.01, 0]}>
          <cylinderGeometry args={[0.058, 0.05, 0.12, 20]} />
          <meshStandardMaterial color="#4fb3ff" transparent opacity={0.7} emissive="#1c5a85" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* heart pop */}
      <group ref={heart} visible={false}>
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} position={[x, 0.05, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshBasicMaterial color="#ff4d6d" toneMapped={false} />
          </mesh>
        ))}
        <mesh position={[0, -0.06, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.155, 0.2, 24]} />
          <meshBasicMaterial color="#ff4d6d" toneMapped={false} />
        </mesh>
      </group>

      {/* home robot */}
      <group ref={robot}>
        <mesh ref={pulse} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[0.45, 0.48, 64]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.5} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.4, 0.24, 40]} />
          <meshStandardMaterial {...SHELL} />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.37, 0.012, 8, 64]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.66, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.5, 8, 24]} />
          <meshStandardMaterial {...SHELL} />
        </mesh>
        <mesh position={[0, 0.74, 0.2]}>
          <boxGeometry args={[0.18, 0.18, 0.02]} />
          <meshBasicMaterial color="#1b1d21" />
        </mesh>
        <mesh position={[0, 0.74, 0.212]}>
          <planeGeometry args={[0.07, 0.07]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
        <group ref={head} position={[0, 1.27, 0]}>
          <mesh castShadow scale={[1.15, 0.85, 1]}>
            <sphereGeometry args={[0.22, 32, 32]} />
            <meshStandardMaterial {...SHELL} />
          </mesh>
          <mesh position={[0, 0, 0.16]} scale={[1, 0.62, 1]}>
            <circleGeometry args={[0.16, 40]} />
            <meshBasicMaterial color="#0e1014" />
          </mesh>
          <group ref={eyes} position={[0, 0.01, 0.165]}>
            {[-0.06, 0.06].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <capsuleGeometry args={[0.018, 0.035, 4, 12]} />
                <meshBasicMaterial color="#7cc4ff" toneMapped={false} />
              </mesh>
            ))}
          </group>
        </group>
        <group position={[MOUNT.x, MOUNT.y, MOUNT.z]} scale={ARM_SCALE}>
          <KinematicArm ctl={ctl} base={false} />
        </group>
      </group>
    </group>
  );
}

export function ElderCare({ onHud, onDone, light = false }: { onHud: (h: CareHud) => void; onDone?: () => void; light?: boolean }) {
  return (
    <Stage camera={[3.6, 3.3, 6.2]} lookAt={[-0.3, 0.75, -0.4]} fog={light ? "#f2f0eb" : "#0b0c0e"} light={light}>
      <World onHud={onHud} onDone={onDone} light={light} />
    </Stage>
  );
}
