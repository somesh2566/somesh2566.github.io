import { ScrollTrigger } from '../../scripts/smooth';
import type { DemoCtx } from './boot';

const FRAMES = 60;
const W = 800, H = 600;
type V = [number, number, number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const phase = (f: number, a: number, b: number) => ease(clamp01((f - a) / (b - a)));
const hex = (h: string): V => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb = (c: V, k: number) => `rgb(${c.map((v) => Math.round(Math.min(255, v * k))).join(',')})`;
const mix = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const KLEIN = hex('#1b2bd6'), DEEP = hex('#0b1366'), PAPER = hex('#eef0f4'), SIGNAL = hex('#ffd23f'), NIGHT = hex('#060b40');

// Draw one frame of the "lamp in a box" sequence: turn (0-.45), lid opens (.4-.68), lamp rises and lights (.6-1)
function drawFrame(g: CanvasRenderingContext2D, f: number) {
  const yaw = lerp(-0.75, 0.55, phase(f, 0, 0.45)) + 0.2 * phase(f, 0.6, 1);
  const lidA = lerp(0, -1.95, phase(f, 0.4, 0.68));
  const rise = phase(f, 0.58, 0.95);
  const glow = phase(f, 0.7, 1);
  const pitch = 0.42;
  const S = 880;
  const bg = mix(KLEIN, NIGHT, glow * 0.85);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, rgb(mix(bg, NIGHT, 0.35), 1));
  grad.addColorStop(1, rgb(bg, 1));
  g.fillStyle = grad; g.fillRect(0, 0, W, H);

  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const tf = (p: V): V => {
    const x = p[0] * cy + p[2] * sy, z0 = -p[0] * sy + p[2] * cy;
    const y = p[1] * cp - z0 * sp, z = p[1] * sp + z0 * cp;
    return [x, y, z];
  };
  const proj = (p: V): [number, number] => {
    const d = 7 - p[2];
    return [W / 2 + (p[0] * S) / d, H * 0.66 - (p[1] * S) / d];
  };
  const LIGHT: V = [-0.45, 0.75, 0.5];
  const shade = (n: V) => 0.78 + 0.27 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  const normal = (a: V, b: V, c: V): V => {
    const u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    return [n[0] / l, n[1] / l, n[2] / l];
  };

  // floor shadow
  const sh = proj(tf([0, -0.72, 0]));
  g.fillStyle = 'rgba(0,0,20,0.28)';
  g.beginPath(); g.ellipse(sh[0], sh[1] + 10, S * 0.36, S * 0.08, 0, 0, Math.PI * 2); g.fill();

  const X = 1, Y = 0.7, Z = 1;
  type Face = { pts: V[]; color: V; band?: boolean };
  const faces: Face[] = [
    { pts: [[-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z]], color: PAPER, band: true }, // front
    { pts: [[X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z]], color: PAPER }, // back
    { pts: [[X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z]], color: PAPER }, // right
    { pts: [[-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z]], color: PAPER }, // left
    { pts: [[-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z]], color: PAPER }, // bottom
  ];
  // lid hinged on the back top edge
  const hinge = (p: V): V => {
    const dy = p[1] - Y, dz = p[2] + Z;
    const c = Math.cos(lidA), s = Math.sin(lidA);
    return [p[0], Y + dy * c - dz * s, -Z + dy * s + dz * c];
  };
  const lid: Face = { pts: [[-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z]].map((p) => hinge(p as V)), color: KLEIN };

  const camFaces = [...faces, lid].map((fc) => {
    const t = fc.pts.map(tf);
    const n = normal(t[0], t[1], t[2]);
    const depth = t.reduce((s, p) => s + p[2], 0) / t.length;
    return { ...fc, t, n, depth, facing: n[2] > 0 };
  });
  const paint = (fc: (typeof camFaces)[number]) => {
    const pts = fc.t.map(proj);
    const inside = !fc.facing;
    const col = inside ? mix(DEEP, SIGNAL, glow * 0.35) : fc.color;
    const k = inside ? 0.9 + glow * 0.4 : shade(fc.n);
    g.fillStyle = rgb(col, k);
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(16,19,74,0.35)'; g.lineWidth = 1.5; g.stroke();
    if (fc.band && fc.facing) {
      // a klein label band across the front
      const q = (u: number, v: number) => {
        const a = fc.t[0], b = fc.t[1], d = fc.t[3];
        return proj([a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v, a[2] + (b[2] - a[2]) * u + (d[2] - a[2]) * v]);
      };
      const band = [q(0, 0.3), q(1, 0.3), q(1, 0.52), q(0, 0.52)];
      g.fillStyle = rgb(KLEIN, k);
      g.beginPath(); band.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
    }
  };

  const lampC = tf([0, lerp(-0.15, 1.25, rise), 0]);
  const drawLamp = () => {
    const [px, py] = proj(lampC);
    const r = (0.52 * S) / (7 - lampC[2]);
    if (glow > 0) {
      const halo = g.createRadialGradient(px, py, r * 0.6, px, py, r * 4.2);
      halo.addColorStop(0, `rgba(255,210,63,${0.55 * glow})`);
      halo.addColorStop(1, 'rgba(255,210,63,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(px, py, r * 4.2, 0, Math.PI * 2); g.fill();
    }
    const body = g.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r);
    body.addColorStop(0, rgb(mix(PAPER, [255, 255, 255], glow), 1));
    body.addColorStop(1, rgb(mix(hex('#c9ccd8'), SIGNAL, glow), 1));
    g.fillStyle = body; g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
    // stem
    g.strokeStyle = rgb(DEEP, 1); g.lineWidth = 5;
    const base = proj(tf([0, lerp(-0.15, 1.25, rise) - 0.95, 0]));
    g.beginPath(); g.moveTo(px, py + r); g.lineTo(base[0], base[1]); g.stroke();
  };

  const lidFace = camFaces[camFaces.length - 1];
  const box = camFaces.slice(0, -1);
  box.filter((f2) => !f2.facing).sort((a, b) => a.depth - b.depth).forEach(paint);
  const lidBehind = lidA < -1.0;
  if (lidBehind) paint(lidFace);
  drawLamp();
  box.filter((f2) => f2.facing).sort((a, b) => a.depth - b.depth).forEach(paint);
  if (!lidBehind) paint(lidFace);
}

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  const frame = stage.querySelector<HTMLElement>('.seq-frame')!;
  const canvas = stage.querySelector<HTMLCanvasElement>('.seq-canvas')!;
  const g = canvas.getContext('2d')!;

  if (ctx.reduced) {
    // Static film strip of five key frames instead of scrubbing
    const strip = stage.querySelector<HTMLElement>('.seq-strip')!;
    [0, 0.3, 0.55, 0.78, 1].forEach((f) => {
      const c = document.createElement('canvas');
      c.width = 400; c.height = 300;
      const cg = c.getContext('2d')!;
      cg.scale(0.5, 0.5);
      drawFrame(cg, f);
      strip.append(c);
    });
    frame.classList.add('strip');
    return;
  }

  const count = stage.querySelector<HTMLElement>('.seq-count')!;
  const fill = stage.querySelector<HTMLElement>('.seq-fill')!;
  drawFrame(g, 0);

  // Bake the sequence into real image frames (webp blobs), like a shipped image sequence
  const images: (HTMLImageElement | ImageBitmap | null)[] = new Array(FRAMES).fill(null);
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const og = off.getContext('2d')!;
  let current = 0;
  const show = (i: number) => {
    current = i;
    // nearest frame that is ready
    for (let d = 0; d < FRAMES; d++) {
      const a = images[i - d] ?? images[i + d];
      if (a) { g.drawImage(a, 0, 0, W, H); break; }
      if (d === FRAMES - 1) drawFrame(g, i / (FRAMES - 1));
    }
    count.textContent = `Frame ${i + 1} of ${FRAMES}`;
    fill.style.transform = `scaleX(${i / (FRAMES - 1)})`;
  };
  const bake = async () => {
    for (let i = 0; i < FRAMES; i++) {
      drawFrame(og, i / (FRAMES - 1));
      try {
        const blob = await new Promise<Blob>((res, rej) => off.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/webp', 0.82));
        const img = new Image();
        img.src = URL.createObjectURL(blob);
        await img.decode();
        images[i] = img;
      } catch {
        images[i] = await createImageBitmap(off);
      }
      if (i === current) show(current);
      if (i % 6 === 5) await new Promise((r) => setTimeout(r, 0));
    }
  };
  void bake();

  ScrollTrigger.create({
    trigger: stage.querySelector('.seq')!,
    start: 'top 88px',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const i = Math.round(self.progress * (FRAMES - 1));
      if (i !== current) show(i);
    },
  });
}
