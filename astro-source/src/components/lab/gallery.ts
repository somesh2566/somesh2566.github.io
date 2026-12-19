import type { DemoCtx } from './boot';
import { onVisible } from './boot';

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const view = stage.querySelector<HTMLElement>('.gal-view')!;
  const track = stage.querySelector<HTMLElement>('.gal-track')!;
  const items = Array.from(stage.querySelectorAll<HTMLElement>('.gal-item'));
  const status = stage.querySelector<HTMLElement>('.gal-status')!;
  const n = items.length;
  // The rail is near the screen: let the off-screen photos load now so nothing pops in mid-drag.
  stage.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => (img.loading = 'eager'));

  let step = 0, total = 0;
  const measure = () => {
    const a = items[0].getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(track).columnGap) || 20;
    step = a.width + gap;
    total = step * n;
  };

  let pos = 0, vel = 0, target: number | null = null, dragging = false;
  let lastX = 0, lastT = 0, raf = 0, visible = true;

  const wrap = (v: number, min: number, max: number) => {
    const r = max - min;
    return ((((v - min) % r) + r) % r) + min;
  };
  const render = () => {
    items.forEach((el, i) => {
      // each item lives somewhere on a loop of length `total`; place it in [-step, total - step)
      const x = wrap(i * step + pos, -step, total - step) - i * step;
      el.style.transform = `translate3d(${x}px,0,0)`;
    });
  };
  const indexAt = (p: number) => ((Math.round(-p / step) % n) + n) % n;
  const announce = (p: number) => {
    const el = items[indexAt(p)];
    status.textContent = el.getAttribute('aria-label') ?? '';
  };

  const loop = () => {
    if (!dragging) {
      if (target !== null) {
        pos += (target - pos) * 0.14;
        if (Math.abs(target - pos) < 0.4) { pos = target; target = null; }
      } else if (Math.abs(vel) > 0.3) {
        pos += vel;
        vel *= 0.94;
      } else if (vel !== 0) {
        vel = 0;
        target = Math.round(pos / step) * step; // settle on the nearest piece
      }
    }
    render();
    const moving = dragging || target !== null || vel !== 0;
    raf = moving && visible ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  const go = (dir: number) => {
    vel = 0;
    const base = target ?? Math.round(pos / step) * step;
    const next = base - dir * step;
    if (ctx.reduced) { pos = next; target = null; render(); }
    else { target = next; kick(); }
    announce(next);
  };

  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true; target = null; vel = 0;
    lastX = e.clientX; lastT = performance.now();
    view.setPointerCapture(e.pointerId);
    kick();
  });
  view.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const t = performance.now();
    pos += dx;
    vel = (dx / Math.max(1, t - lastT)) * 16;
    lastX = e.clientX; lastT = t;
    render();
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    if (ctx.reduced) { vel = 0; target = null; pos = Math.round(pos / step) * step; render(); }
    kick();
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  view.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  stage.querySelectorAll<HTMLButtonElement>('.gal-btn').forEach((b) =>
    b.addEventListener('click', () => go(Number(b.dataset.dir))),
  );

  measure();
  new ResizeObserver(() => { const idx = Math.round(pos / (step || 1)); measure(); pos = idx * step; target = null; render(); }).observe(view);
  onVisible(view, (v) => { visible = v; if (v && (dragging || target !== null || vel)) kick(); });
  render();
}
