/** Shared canvas loop: DPR-aware resize, pauses when offscreen, capped dt. */
export type Frame = (ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number) => void;

export function runCanvas(canvas: HTMLCanvasElement, frame: Frame) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  let w = 0;
  let h = 0;
  let raf = 0;
  let last = performance.now();
  let visible = true;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (w > 0 && h > 0) frame(ctx, w, h, dt, now / 1000);
    raf = requestAnimationFrame(loop);
  };

  const io = new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!visible) cancelAnimationFrame(raf);
  });
  io.observe(canvas);
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
  };
}

export const C = {
  bg: "#0b0c0e",
  panel: "#15171b",
  line: "rgba(255,255,255,0.08)",
  lineStrong: "rgba(255,255,255,0.18)",
  fg: "#f4f3ef",
  muted: "#c4c8cf",
  faint: "#8e939c",
  accent: "#ff6a2b",
  blue: "#7cc4ff",
  ok: "#4ade80",
  red: "#ff4d4f",
};

export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** HUD stats: one row of label/value columns along the top-right edge. */
export function drawStats(ctx: CanvasRenderingContext2D, w: number, rows: [string, string, string?][]) {
  ctx.save();
  ctx.textAlign = "right";
  const colW = Math.min(104, (w - 24) / rows.length);
  [...rows].reverse().forEach(([k, v, color], i) => {
    const x = w - 16 - i * colW;
    ctx.font = `9px ${MONO}`;
    ctx.fillStyle = C.faint;
    ctx.fillText(k, x, 18);
    ctx.font = `600 14px ${MONO}`;
    ctx.fillStyle = color ?? C.fg;
    ctx.fillText(v, x, 35);
  });
  ctx.restore();
}

/** Seeded RNG so layouts are stable between renders. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
