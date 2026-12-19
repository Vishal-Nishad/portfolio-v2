"use client";

import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, extend, useFrame, useThree, type ThreeElement } from "@react-three/fiber";
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useRopeJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from "@react-three/rapier";
import { MeshLineGeometry, MeshLineMaterial } from "meshline";
import { PROFILE } from "@/data/portfolio";

extend({ MeshLineGeometry, MeshLineMaterial });
declare module "@react-three/fiber" {
  interface ThreeElements {
    meshLineGeometry: ThreeElement<typeof MeshLineGeometry>;
    meshLineMaterial: ThreeElement<typeof MeshLineMaterial>;
  }
}

/** Drop a photo at public/images/vishal.jpg and it is printed on the card; until then, initials. */
const PHOTO = "/images/vishal.jpg";

const CARD_W = 1.6;
const CARD_H = 2.25;
const ACCENT = "#ff6a2b";

/* ───────────── textures drawn in code ───────────── */

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Front of the card: dark, angular orange shards, role, name, photo window and an ID strip. */
function drawFront(photo: HTMLImageElement | null) {
  const W = 640;
  const H = 900;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;

  g.fillStyle = "#0e1013";
  g.fillRect(0, 0, W, H);

  // faint grid
  g.strokeStyle = "rgba(255,255,255,0.05)";
  g.lineWidth = 1;
  for (let x = 0; x <= W; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y <= H; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }

  // angular shards (top-right)
  const shards: [number, number][][] = [
    [[W * 0.52, 0], [W, 0], [W, H * 0.2], [W * 0.7, H * 0.12]],
    [[W * 0.78, H * 0.16], [W, H * 0.26], [W, H * 0.42]],
    [[W * 0.6, H * 0.24], [W * 0.74, H * 0.2], [W * 0.66, H * 0.36]],
  ];
  shards.forEach((pts, i) => {
    g.fillStyle = i === 0 ? ACCENT : i === 1 ? "rgba(255,106,43,0.55)" : "rgba(255,255,255,0.12)";
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  });

  // lanyard slot
  g.fillStyle = "#000";
  roundRect(g, W / 2 - 60, 34, 120, 22, 11);
  g.fill();

  // role
  g.fillStyle = "#f4f3ef";
  g.font = "700 64px 'Space Grotesk Variable', 'Space Grotesk', system-ui, sans-serif";
  g.textBaseline = "top";
  g.fillText("BACKEND", 48, 120);
  g.fillText("ENGINEER", 48, 188);
  g.fillStyle = ACCENT;
  g.fillRect(48, 272, 64, 6);

  // photo window
  const px = W - 48 - 250;
  const py = 380;
  g.save();
  roundRect(g, px, py, 250, 300, 22);
  g.clip();
  g.fillStyle = "#1b1e23";
  g.fillRect(px, py, 250, 300);
  if (photo) {
    const s = Math.max(250 / photo.width, 300 / photo.height);
    const w = photo.width * s;
    const h = photo.height * s;
    g.drawImage(photo, px + (250 - w) / 2, py + (300 - h) / 2, w, h);
  } else {
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.font = "700 110px 'Space Grotesk Variable', system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(
      PROFILE.name
        .split(" ")
        .map((w) => w[0])
        .join(""),
      px + 125,
      py + 150,
    );
    g.textAlign = "left";
  }
  g.restore();
  g.strokeStyle = ACCENT;
  g.lineWidth = 4;
  roundRect(g, px, py, 250, 300, 22);
  g.stroke();

  // name
  const [first, ...rest] = PROFILE.name.toUpperCase().split(" ");
  g.fillStyle = "#f4f3ef";
  g.textBaseline = "top";
  g.font = "700 58px 'Space Grotesk Variable', system-ui, sans-serif";
  g.fillText(first, 48, 560);
  g.fillText(rest.join(" "), 48, 622);
  g.fillStyle = "rgba(244,243,239,0.55)";
  g.font = "500 22px ui-monospace, 'Geist Mono', monospace";
  g.fillText(`@ ${PROFILE.company.toUpperCase()}`, 48, 700);

  // ID strip
  g.fillStyle = ACCENT;
  g.fillRect(0, H - 92, W, 92);
  g.fillStyle = "#111";
  g.font = "700 26px ui-monospace, 'Geist Mono', monospace";
  g.textBaseline = "middle";
  g.fillText("●  PORTFOLIO PASS", 48, H - 46);
  g.textAlign = "right";
  g.fillText(String(new Date().getFullYear()), W - 48, H - 46);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Back of the card: plain, with the name small, so it never shows mirrored text. */
function drawBack() {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 450;
  const g = c.getContext("2d")!;
  g.fillStyle = "#16181c";
  g.fillRect(0, 0, 320, 450);
  g.fillStyle = ACCENT;
  g.fillRect(0, 404, 320, 46);
  g.fillStyle = "rgba(255,255,255,0.5)";
  g.font = "600 20px ui-monospace, monospace";
  g.textAlign = "center";
  g.fillText(PROFILE.name.toUpperCase(), 160, 230);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Strap: orange with the name repeated along it. */
function drawStrap() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = ACCENT;
  g.fillRect(0, 0, 1024, 64);
  g.fillStyle = "rgba(0,0,0,0.18)";
  g.fillRect(0, 0, 1024, 5);
  g.fillRect(0, 59, 1024, 5);
  g.fillStyle = "#111";
  g.font = "700 26px ui-monospace, monospace";
  g.textBaseline = "middle";
  g.fillText(`${PROFILE.name.toUpperCase()}   ·   ${PROFILE.name.toUpperCase()}   ·`, 20, 33);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Rounded-rectangle outline, centred on the origin. */
function cardShape() {
  const s = new THREE.Shape();
  const w = CARD_W / 2;
  const h = CARD_H / 2;
  const r = 0.09;
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  return s;
}

/** ShapeGeometry UVs are in shape units; remap them to 0..1 so a texture covers the face exactly. */
function faceGeometry(shape: THREE.Shape) {
  const geo = new THREE.ShapeGeometry(shape, 8);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / CARD_W + 0.5, uv.getY(i) / CARD_H + 0.5);
  }
  return geo;
}

/* ───────────── the lanyard ───────────── */

type Body = RapierRigidBody & { lerped?: THREE.Vector3 };

function Lanyard() {
  const band = useRef<THREE.Mesh<MeshLineGeometry, MeshLineMaterial>>(null);
  const fixed = useRef<Body>(null!);
  const j1 = useRef<Body>(null!);
  const j2 = useRef<Body>(null!);
  const j3 = useRef<Body>(null!);
  const card = useRef<Body>(null!);

  const { width, height } = useThree((s) => s.size);
  const [dragged, setDragged] = useState<THREE.Vector3 | false>(false);
  const [hovered, setHovered] = useState(false);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setPhoto(img);
    img.src = PHOTO;
  }, []);

  const shape = useMemo(() => cardShape(), []);
  const face = useMemo(() => faceGeometry(shape), [shape]);
  const body = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false }), [shape]);
  const front = useMemo(() => drawFront(photo), [photo]);
  const back = useMemo(() => drawBack(), []);
  const strap = useMemo(() => drawStrap(), []);

  const v = useMemo(() => new THREE.Vector3(), []);
  const ang = useMemo(() => new THREE.Vector3(), []);
  const rot = useMemo(() => new THREE.Euler(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const curve = useMemo(
    () =>
      Object.assign(
        new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]),
        { curveType: "chordal" as const },
      ),
    [],
  );

  const seg = { type: "dynamic" as const, canSleep: true, colliders: false as const, angularDamping: 2, linearDamping: 2 };

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 0.55]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 0.55]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 0.55]);
  useSphericalJoint(j3, card, [
    [0, 0, 0],
    [0, CARD_H / 2 + 0.12, 0],
  ]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = dragged ? "grabbing" : "grab";
    return () => void (document.body.style.cursor = "auto");
  }, [hovered, dragged]);

  useFrame((state, delta) => {
    if (dragged && card.current) {
      v.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      dir.copy(v).sub(state.camera.position).normalize();
      v.add(dir.multiplyScalar(state.camera.position.length()));
      [card, j1, j2, j3, fixed].forEach((r) => r.current?.wakeUp());
      card.current.setNextKinematicTranslation({ x: v.x - dragged.x, y: v.y - dragged.y, z: v.z - dragged.z });
    }
    if (!fixed.current || !j1.current || !j2.current || !j3.current || !card.current || !band.current) return;

    // smooth the two middle joints so the strap doesn't jitter
    [j1, j2].forEach((r) => {
      const b = r.current!;
      const p = b.translation();
      if (!b.lerped) b.lerped = new THREE.Vector3(p.x, p.y, p.z);
      const d = Math.max(0.1, Math.min(1, b.lerped.distanceTo(p as THREE.Vector3)));
      b.lerped.lerp(p as THREE.Vector3, Math.min(1, delta * (10 + d * 40)));
    });
    curve.points[0].copy(j3.current.translation() as THREE.Vector3);
    curve.points[1].copy(j2.current.lerped!);
    curve.points[2].copy(j1.current.lerped!);
    curve.points[3].copy(fixed.current.translation() as THREE.Vector3);
    band.current.geometry.setPoints(curve.getPoints(32));

    // after a throw, cap the speed so the card swings instead of flying off-screen
    if (!dragged) {
      const lv = card.current.linvel();
      const sp = Math.hypot(lv.x, lv.y, lv.z);
      const MAX = 9;
      if (sp > MAX) card.current.setLinvel({ x: (lv.x / sp) * MAX, y: (lv.y / sp) * MAX, z: (lv.z / sp) * MAX }, true);
    }

    // keep the card turning back to face the viewer
    const av = card.current.angvel();
    const q = card.current.rotation();
    rot.setFromQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
    ang.set(av.x, av.y, av.z);
    card.current.setAngvel({ x: ang.x, y: ang.y - rot.y * 0.25, z: ang.z }, true);
  });

  return (
    <>
      <group position={[0, 4.2, 0]}>
        <RigidBody ref={fixed} {...seg} type="fixed" />
        <RigidBody position={[0.3, 0, 0]} ref={j1} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[0.6, 0, 0]} ref={j2} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[0.9, 0, 0]} ref={j3} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.2, 0, 0]} ref={card} {...seg} type={dragged ? "kinematicPosition" : "dynamic"}>
          <CuboidCollider args={[CARD_W / 2, CARD_H / 2, 0.01]} />
          <group
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onPointerUp={(e) => {
              (e.target as Element).releasePointerCapture(e.pointerId);
              setDragged(false);
            }}
            onPointerDown={(e) => {
              e.nativeEvent.preventDefault(); // no text selection while dragging over the page
              (e.target as Element).setPointerCapture(e.pointerId);
              const t = card.current!.translation();
              setDragged(new THREE.Vector3().copy(e.point).sub(new THREE.Vector3(t.x, t.y, t.z)));
            }}
          >
            {/* card body */}
            <mesh geometry={body} position={[0, 0, -0.01]}>
              <meshStandardMaterial color="#1a1c20" roughness={0.6} metalness={0.2} />
            </mesh>
            <mesh geometry={face} position={[0, 0, 0.0105]}>
              <meshPhysicalMaterial map={front} clearcoat={1} clearcoatRoughness={0.15} roughness={0.35} metalness={0.15} />
            </mesh>
            <mesh geometry={face} position={[0, 0, -0.0105]} rotation={[0, Math.PI, 0]}>
              <meshStandardMaterial map={back} roughness={0.5} />
            </mesh>
            {/* clip */}
            <mesh position={[0, CARD_H / 2 + 0.02, 0]}>
              <boxGeometry args={[0.28, 0.12, 0.05]} />
              <meshStandardMaterial color="#c9ccd1" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, CARD_H / 2 + 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.06, 0.018, 8, 20]} />
              <meshStandardMaterial color="#c9ccd1" metalness={0.9} roughness={0.25} />
            </mesh>
          </group>
        </RigidBody>
      </group>
      <mesh ref={band}>
        <meshLineGeometry />
        <meshLineMaterial
          args={[{ resolution: new THREE.Vector2(width, height) }]}
          color="white"
          depthTest={false}
          resolution={new THREE.Vector2(width, height)}
          useMap={1}
          map={strap}
          repeat={new THREE.Vector2(-3, 1)}
          lineWidth={1}
        />
      </mesh>
    </>
  );
}

/** Transparent canvas with the physics lanyard. Drag the card; it swings back. */
export default function LanyardScene() {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // pause physics + rendering when scrolled out of view
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="pointer-events-none h-full w-full">
      <Canvas
        // The canvas lets clicks through to the page; pointer events are read from the whole
        // page instead, so only a press that actually lands on the card grabs it.
        eventSource={document.body}
        onCreated={(state) =>
          // Pointer position relative to this canvas, wherever it sits on the page.
          state.setEvents({
            compute: (event, st) => {
              const r = st.gl.domElement.getBoundingClientRect();
              st.pointer.set(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1);
              st.raycaster.setFromCamera(st.pointer, st.camera);
            },
          })
        }
        camera={{ position: [0, 0, 18], fov: 25 }}
        gl={{ alpha: true, antialias: true }}
        dpr={[1, 2]}
        frameloop={visible ? "always" : "never"}
        style={{ pointerEvents: "none" }}
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 5, 6]} intensity={2.2} />
        <directionalLight position={[-4, -2, 4]} intensity={0.6} color="#7cc4ff" />
        <Physics gravity={[0, -40, 0]} timeStep={1 / 60} paused={!visible}>
          <Lanyard />
        </Physics>
      </Canvas>
    </div>
  );
}
