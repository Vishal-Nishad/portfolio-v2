"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { IdCard, X } from "lucide-react";
import { PROFILE } from "@/data/portfolio";

/** Drop a square photo at public/images/vishal.jpg and it shows on the badge; until then, initials. */
const PHOTO = "/images/vishal.jpg";

/** vCard: scanning the QR on a phone offers "Add to contacts" with all of this filled in. */
const VCARD = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  `N:${PROFILE.name.split(" ").slice(1).join(" ")};${PROFILE.firstName};;;`,
  `FN:${PROFILE.name}`,
  `TITLE:${PROFILE.role}`,
  `ORG:${PROFILE.company}`,
  `EMAIL;TYPE=INTERNET:${PROFILE.email}`,
  `TEL;TYPE=CELL:${PROFILE.phone.replace(/[^+\d]/g, "")}`,
  `URL:${PROFILE.linkedin}`,
  "END:VCARD",
].join("\n");

function Photo() {
  // Check for the photo after mount: an <img> that fails before hydration never reports it.
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setOk(true);
    img.src = PHOTO;
  }, []);
  return (
    <div className="relative h-28 w-28 overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a2d33] to-[#14161a] ring-2 ring-[#ff6a2b]/70">
      {ok ? (
        // eslint-disable-next-line @next/next/no-img-element -- optional local file, checked above
        <img src={PHOTO} alt={PROFILE.name} className="h-full w-full object-cover" />
      ) : (
        <span className="grid h-full w-full place-items-center font-display text-4xl font-bold text-white/85">
          {PROFILE.name
            .split(" ")
            .map((w) => w[0])
            .join("")}
        </span>
      )}
      {/* scan line over the photo, like a security pass */}
      <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#ff6a2b]/60 shadow-[0_0_8px_#ff6a2b]" />
    </div>
  );
}

/** The card itself. Tilts toward the cursor; the holographic sheen follows it. */
function Badge() {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [10, -10]), { stiffness: 150, damping: 15 });
  const ry = useSpring(useTransform(mx, [0, 1], [-12, 12]), { stiffness: 150, damping: 15 });
  const sheen = useTransform(
    [mx, my] as never,
    ([x, y]: number[]) =>
      `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,0.18), transparent 45%), conic-gradient(from ${x * 360}deg at 50% 50%, rgba(255,106,43,0.0), rgba(124,196,255,0.16), rgba(255,106,43,0.18), rgba(167,139,250,0.14), rgba(74,222,128,0.12), rgba(255,106,43,0.0))`,
  );

  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        mx.set(0.5);
        my.set(0.5);
      }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      className="relative w-[300px] rounded-[22px] p-[2px] text-left"
    >
      {/* iridescent border */}
      <div
        aria-hidden
        className="absolute inset-0 rounded-[22px]"
        style={{
          background:
            "linear-gradient(135deg, #ff6a2b, #ffb38a 20%, #7cc4ff 40%, #a78bfa 60%, #4ade80 78%, #ff6a2b)",
        }}
      />
      <div className="relative overflow-hidden rounded-[20px] bg-[#0e1013] text-white">
        {/* holo sheen */}
        <motion.div aria-hidden style={{ background: sheen }} className="pointer-events-none absolute inset-0 z-10 mix-blend-screen" />
        {/* faint grid */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />

        {/* slot punched for the lanyard clip */}
        <div className="relative flex justify-center pt-3">
          <span className="h-2.5 w-14 rounded-full bg-black/80 ring-1 ring-white/15" />
        </div>

        {/* header */}
        <div className="relative flex items-center justify-between px-5 pt-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.25em] text-[#ff6a2b]">
            ● Portfolio pass
          </span>
          {/* contact chip */}
          <span className="grid h-7 w-9 grid-cols-3 gap-px overflow-hidden rounded-md bg-gradient-to-br from-[#e9c46a] to-[#b8860b] p-1 opacity-90">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="rounded-[1px] border border-black/25" />
            ))}
          </span>
        </div>

        {/* photo + name */}
        <div className="relative flex flex-col items-center px-5 pt-5 text-center">
          <Photo />
          <p className="mt-4 font-display text-2xl font-bold tracking-tight">{PROFILE.name}</p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-white/60">
            {PROFILE.role} @ {PROFILE.company}
          </p>
        </div>

        {/* details + QR */}
        <div className="relative mt-5 flex items-end justify-between gap-3 border-t border-dashed border-white/15 px-5 py-4">
          <dl className="space-y-1.5 font-mono text-[10px] uppercase tracking-wider">
            <div>
              <dt className="text-white/40">ID</dt>
              <dd className="text-white">VN-BE-2026</dd>
            </div>
            <div>
              <dt className="text-white/40">Base</dt>
              <dd className="text-white">India</dd>
            </div>
            <div>
              <dt className="text-white/40">Scan to</dt>
              <dd className="text-[#ff6a2b]">save contact →</dd>
            </div>
          </dl>
          <div className="rounded-lg bg-white p-1.5">
            <QRCodeSVG value={VCARD} size={92} level="L" bgColor="#ffffff" fgColor="#0e1013" />
          </div>
        </div>

        {/* clearance strip */}
        <div className="relative flex items-center justify-between bg-[#ff6a2b] px-5 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#111]">
          <span>Clearance</span>
          <span>Open to hire</span>
        </div>
      </div>
    </motion.div>
  );
}

/** Lanyard strap + clip from the top of the screen, with the badge hanging from it. */
function Lanyard({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex justify-center bg-black/55 backdrop-blur-[3px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="flex flex-col items-center"
        style={{ transformOrigin: "50% 0%" }}
        initial={{ y: "-110%", rotate: 0 }}
        animate={{ y: 0, rotate: [0, 6, -4, 2.5, -1.2, 0] }}
        exit={{ y: "-115%", transition: { duration: 0.45, ease: [0.6, 0, 0.8, 0.4] } }}
        transition={{
          y: { type: "spring", stiffness: 120, damping: 13, mass: 1 },
          rotate: { duration: 2.2, ease: "easeOut", delay: 0.35 },
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* strap */}
        <div
          className="relative h-[18vh] min-h-24 w-7 overflow-hidden bg-[#ff6a2b] shadow-[0_0_20px_rgba(255,106,43,0.35)]"
          style={{ clipPath: "polygon(0 0, 100% 0, 85% 100%, 15% 100%)" }}
        >
          <span className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-[#111] [writing-mode:vertical-rl]">
            vishal nishad · vishal nishad · vishal nishad
          </span>
        </div>
        {/* metal clip */}
        <div className="-mt-0.5 h-5 w-10 rounded-b-md bg-gradient-to-b from-[#d4d4d8] to-[#71717a] shadow-md" />
        <div className="-mt-1 h-4 w-3 rounded-full border-2 border-[#a1a1aa]" />
        <div className="-mt-1.5">
          <Badge />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-white/80 transition hover:border-[#ff6a2b] hover:text-[#ff6a2b]"
        >
          <X className="h-3.5 w-3.5" /> Put it away
        </button>
      </motion.div>
    </motion.div>
  );
}

export function BadgeLab({ autoOpen = false }: { autoOpen?: boolean }) {
  const [open, setOpen] = useState(autoOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-4 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">Preview · ID badge</p>
      <h1 className="font-display text-3xl font-semibold text-fg">Click the button: the badge drops in from the top</h1>
      <p className="max-w-lg text-muted">
        On the real site this button could sit in the navbar or the contact section. Move your mouse over the badge
        to tilt it; scan the QR with your phone to test &quot;save contact&quot;. Press Esc or click outside to put it away.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-ink shadow-[0_8px_30px_-8px_rgba(255,106,43,0.7)] transition hover:-translate-y-0.5"
      >
        <IdCard className="h-4 w-4" /> Show my ID
      </button>
      <AnimatePresence>{open && <Lanyard onClose={() => setOpen(false)} />}</AnimatePresence>
    </main>
  );
}
