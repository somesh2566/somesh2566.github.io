// Sticker pit: a tiny hand-written 2D physics loop (gravity, bounce, walls, circle collisions, drag and fling).
// Reduced motion: no simulation, the static pile from the HTML stays; "Shake" reshuffles it instantly.
import { gsap, prefersReducedMotion } from '../../../scripts/smooth';

type Body = {
  el: HTMLElement; inner: HTMLElement;
  x: number; y: number; vx: number; vy: number; a: number; va: number;
  w: number; h: number; r: number; drag: boolean; entered: boolean; x0: number; y0: number;
};

const G = 2200; // px/s^2
const BOUNCE = 0.42;
const MAX_V = 3200;

export function initStickerPit(root: HTMLElement) {
  const pit = root.querySelector<HTMLElement>('[data-pit]');
  const shake = root.querySelector<HTMLButtonElement>('[data-shake]');
  if (!pit || !shake) return;
  const els = Array.from(pit.querySelectorAll<HTMLElement>('[data-sticker]'));

  if (prefersReducedMotion()) {
    shake.addEventListener('click', () => {
      els.forEach((el) => {
        el.style.left = `${4 + Math.random() * 66}%`;
        el.style.top = `${30 + Math.random() * 50}%`;
        el.style.rotate = `${Math.round(Math.random() * 60 - 30)}deg`;
      });
    });
    return;
  }

  let W = pit.clientWidth, H = pit.clientHeight;
  const bodies: Body[] = els.map((el, i) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    // keep the authored left/top (changing them would be a layout shift); move with transforms only
    el.style.rotate = '0deg';
    return {
      el, inner: el.firstElementChild as HTMLElement,
      x: w / 2 + Math.random() * Math.max(1, W - w), y: -h - i * 70 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 200, vy: 0, a: Math.random() * 60 - 30, va: (Math.random() - 0.5) * 120,
      w, h, r: ((w + h) / 4) * 0.8, drag: false, entered: false, x0: el.offsetLeft, y0: el.offsetTop,
    };
  });

  let raf = 0, last = 0, still = 0, visible = true, z = 10;
  const render = (b: Body) => { b.el.style.transform = `translate3d(${b.x - b.w / 2 - b.x0}px, ${b.y - b.h / 2 - b.y0}px, 0) rotate(${b.a}deg)`; };
  bodies.forEach((b) => { render(b); b.el.style.visibility = 'visible'; });

  function step(dt: number) {
    for (const b of bodies) {
      if (b.drag) continue;
      b.vy += G * dt;
      b.vx *= 0.999; b.va *= 0.995;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      if (!b.entered && b.y - b.r > 0) b.entered = true;
      // walls
      if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx) * BOUNCE; }
      if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * BOUNCE; }
      if (b.entered && b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy) * BOUNCE; }
      if (b.y + b.r > H) {
        b.y = H - b.r;
        b.vy = Math.abs(b.vy) > 120 ? -Math.abs(b.vy) * BOUNCE : 0;
        b.vx *= 0.9; // floor friction
        b.va += ((b.vx / b.r) * 57.3 - b.va) * 0.25; // roll
      }
    }
    // circle-circle collisions, a few passes for stable piles
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const p = bodies[i], q = bodies[j];
          const dx = q.x - p.x, dy = q.y - p.y;
          const min = p.r + q.r, d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, overlap = min - d - 0.5;
          if (overlap <= 0) continue;
          const wp = p.drag ? 0 : q.drag ? 1 : 0.5, wq = 1 - wp;
          p.x -= nx * overlap * wp; p.y -= ny * overlap * wp;
          q.x += nx * overlap * wq; q.y += ny * overlap * wq;
          if (pass > 0) continue;
          const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          if (vn >= 0) continue;
          const e = vn < -80 ? BOUNCE : 0;
          const imp = -(1 + e) * vn;
          if (!p.drag) { p.vx -= nx * imp * wp; p.vy -= ny * imp * wp; p.va -= (nx * imp * wp) * 0.15; }
          if (!q.drag) { q.vx += nx * imp * wq; q.vy += ny * imp * wq; q.va += (nx * imp * wq) * 0.15; }
        }
      }
    }
  }

  function frame(t: number) {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    step(dt / 2); step(dt / 2);
    let moving = false;
    for (const b of bodies) {
      render(b);
      if (b.drag || !b.entered || Math.abs(b.vx) > 14 || Math.abs(b.vy) > 14) moving = true;
    }
    still = moving ? 0 : still + 1;
    if (still > 40 || !visible) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
  }
  function wake() {
    still = 0;
    if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  // drag and fling
  bodies.forEach((b) => {
    let ox = 0, oy = 0, lx = 0, ly = 0, lt = 0, svx = 0, svy = 0;
    b.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const rect = pit.getBoundingClientRect();
      b.el.setPointerCapture(e.pointerId);
      b.drag = true; b.entered = true; b.vx = b.vy = svx = svy = 0;
      ox = e.clientX - rect.left - b.x; oy = e.clientY - rect.top - b.y;
      lx = b.x; ly = b.y; lt = performance.now();
      b.el.style.zIndex = String(++z);
      b.el.classList.add('is-held');
      gsap.to(b.inner, { scale: 1.12, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      wake();
    });
    b.el.addEventListener('pointermove', (e) => {
      if (!b.drag) return;
      const rect = pit.getBoundingClientRect();
      b.x = Math.min(W - b.r * 0.5, Math.max(b.r * 0.5, e.clientX - rect.left - ox));
      b.y = Math.min(H - b.r * 0.5, Math.max(b.r * 0.5, e.clientY - rect.top - oy));
      const now = performance.now(), dt = Math.max(8, now - lt) / 1000;
      svx = svx * 0.4 + ((b.x - lx) / dt) * 0.6; svy = svy * 0.4 + ((b.y - ly) / dt) * 0.6;
      lx = b.x; ly = b.y; lt = now;
      wake();
    });
    const release = () => {
      if (!b.drag) return;
      b.drag = false;
      const fresh = performance.now() - lt < 80;
      b.vx = fresh ? Math.max(-MAX_V, Math.min(MAX_V, svx)) : 0;
      b.vy = fresh ? Math.max(-MAX_V, Math.min(MAX_V, svy)) : 0;
      b.va = b.vx * 0.12;
      b.el.classList.remove('is-held');
      gsap.to(b.inner, { scale: 1, duration: 0.8, ease: 'elastic.out(1.2, 0.35)' });
      wake();
    };
    b.el.addEventListener('pointerup', release);
    b.el.addEventListener('pointercancel', release);
  });

  shake.addEventListener('click', () => {
    bodies.forEach((b) => {
      b.entered = true;
      b.vy = -(900 + Math.random() * 900);
      b.vx = (Math.random() - 0.5) * 1100;
      b.va = (Math.random() - 0.5) * 720;
    });
    gsap.fromTo(pit, { x: -6 }, { x: 0, duration: 0.6, ease: 'elastic.out(1.4, 0.2)' });
    wake();
  });

  new ResizeObserver(() => {
    W = pit.clientWidth; H = pit.clientHeight;
    bodies.forEach((b) => { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; b.r = ((b.w + b.h) / 4) * 0.8; b.x0 = b.el.offsetLeft; b.y0 = b.el.offsetTop; });
    wake();
  }).observe(pit);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }).observe(pit);
}
