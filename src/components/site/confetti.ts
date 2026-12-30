import gsap from "gsap";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  tilt: number;
  vt: number;
  sway: number;
  phase: number;
  color: string;
  round: boolean;
};

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Peek confetti burst, ported from the reference `peek-confetti` canvas effect.
 * Fixed full-screen canvas appended to body, removed when the particles finish.
 */
export function firePeekConfetti(x: number, y: number): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const r = window.innerWidth;
  const s = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.className = "peek-confetti";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = r * dpr;
  canvas.height = s * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const palette = (() => {
    const [er, eg, eb] = getComputedStyle(document.documentElement)
      .getPropertyValue("--orange-rgb")
      .split(",")
      .map((v) => parseInt(v, 10));
    if ([er, eg, eb].some((v) => Number.isNaN(v))) return ["#ffffff"];
    const mix = (ratio: number, target: number) =>
      [er, eg, eb].map((v) => Math.round(v + (target - v) * ratio)).join(",");
    const base = `rgb(${er},${eg},${eb})`;
    return [base, base, base, `rgb(${mix(0.4, 255)})`, `rgb(${mix(0.7, 255)})`, `rgb(${mix(0.3, 0)})`, "#ffffff"];
  })();

  const small = r < 700;
  const make = (px: number, py: number, vx: number, vy: number): Particle => ({
    x: px,
    y: py,
    vx,
    vy,
    w: rnd(7, 12),
    h: rnd(10, 18),
    rot: rnd(0, 2 * Math.PI),
    vr: rnd(-6, 6),
    tilt: rnd(0, 2 * Math.PI),
    vt: rnd(4, 10),
    sway: rnd(20, 60),
    phase: rnd(0, 2 * Math.PI),
    color: palette[Math.floor(Math.random() * palette.length)],
    round: Math.random() < 0.18,
  });

  const parts: Particle[] = [];
  for (let i = 0, count = small ? 80 : 120; i < count; i++) {
    const angle = -Math.PI / 2 + rnd(-1.25, 1.25);
    const speed = rnd(small ? 650 : 800, small ? 1300 : 1700);
    parts.push(make(x + rnd(-30, 30), y + rnd(-10, 10), Math.cos(angle) * speed, Math.sin(angle) * speed));
  }
  for (let i = 0, count = small ? 60 : 110; i < count; i++) {
    parts.push(make(rnd(0, r), rnd(-(0.35 * s), -20), rnd(-60, 60), rnd(120, 260)));
  }

  let last = performance.now();
  let elapsed = 0;
  const tick = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    ctx.clearRect(0, 0, r, s);
    let alive = 0;
    const alpha = elapsed > 3.7 ? Math.max(0, (4.5 - elapsed) / 0.8) : 1;
    for (const p of parts) {
      if (p.y > s + 40) continue;
      alive++;
      const drag = Math.exp(-2.2 * dt);
      p.vx *= drag;
      p.vy = p.vy < 0 ? p.vy * drag + 1500 * dt : Math.min(p.vy + 1500 * dt, 320);
      p.phase += 3 * dt;
      p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.tilt += p.vt * dt;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.tilt));
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, 2 * Math.PI);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (!alive || elapsed > 4.5) {
      gsap.ticker.remove(tick);
      canvas.remove();
    }
  };
  gsap.ticker.add(tick);
}
