import { gsap, ScrollTrigger } from '../../scripts/smooth';
import type { DemoCtx } from './boot';
import { onVisible } from './boot';

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const btn = stage.querySelector<HTMLButtonElement>('.mq-pause')!;
  if (ctx.reduced) { btn.hidden = true; return; }
  const rows = Array.from(stage.querySelectorAll<HTMLElement>('.mq-row')).map((row) => {
    const track = row.querySelector<HTMLElement>('.mq-track')!;
    const copy = row.querySelector<HTMLElement>('.mq-copy')!;
    return { row, track, copy, dir: Number(row.dataset.dir) || 1, x: 0, w: copy.offsetWidth };
  });
  const measure = () => rows.forEach((r) => (r.w = r.copy.offsetWidth));
  new ResizeObserver(measure).observe(stage);
  if (rows[1]) rows[1].x = -rows[1].w / 2;

  let paused = false, visible = true, boost = 0, flip = 1;
  const BASE = 70; // px per second
  ScrollTrigger.create({
    trigger: stage,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      const v = self.getVelocity();
      boost = Math.min(18, Math.abs(v) / 120);
      flip = v < 0 ? -1 : 1;
    },
  });
  const skew = rows.map((r) => gsap.quickTo(r.row, 'skewX', { duration: 0.5, ease: 'power3' }));
  const tick = (_t: number, dt: number) => {
    if (paused || !visible) return;
    boost *= 0.94;
    rows.forEach((r, i) => {
      const speed = (BASE * (1 + boost)) * (dt / 1000) * r.dir * flip;
      r.x += speed;
      if (r.x <= -r.w) r.x += r.w;
      if (r.x > 0) r.x -= r.w;
      r.track.style.transform = `translate3d(${r.x}px,0,0)`;
      skew[i](-boost * 0.7 * r.dir * flip);
    });
  };
  gsap.ticker.add(tick);
  onVisible(stage, (v) => (visible = v));
  btn.addEventListener('click', () => {
    paused = !paused;
    btn.textContent = paused ? 'Play the motion' : 'Pause the motion';
    if (paused) skew.forEach((s) => s(0));
  });
}
