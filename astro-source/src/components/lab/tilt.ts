import type { DemoCtx } from './boot';

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const wrap = stage.querySelector<HTMLElement>('.tl-wrap')!;
  const card = stage.querySelector<HTMLElement>('.tl-card')!;
  if (ctx.reduced) return;
  const MAX = 16;
  const cur = { rx: 0, ry: 0, gx: 30, gy: 20, go: 0.25 };
  const tgt = { ...cur };
  let raf = 0;
  const tick = () => {
    let moving = false;
    (Object.keys(cur) as (keyof typeof cur)[]).forEach((k) => {
      cur[k] += (tgt[k] - cur[k]) * 0.12;
      if (Math.abs(tgt[k] - cur[k]) > 0.01) moving = true;
    });
    card.style.setProperty('--rx', `${cur.rx}deg`);
    card.style.setProperty('--ry', `${cur.ry}deg`);
    card.style.setProperty('--gx', `${cur.gx}%`);
    card.style.setProperty('--gy', `${cur.gy}%`);
    card.style.setProperty('--go', `${cur.go}`);
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  // nx, ny in -1..1
  const aim = (nx: number, ny: number, glare = 0.7) => {
    tgt.ry = nx * MAX; tgt.rx = -ny * MAX;
    tgt.gx = 50 + nx * 50; tgt.gy = 50 + ny * 50; tgt.go = glare;
    kick();
  };
  const rest = () => { tgt.rx = 0; tgt.ry = 0; tgt.gx = 30; tgt.gy = 20; tgt.go = 0.25; kick(); };

  wrap.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const r = card.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    aim(nx, ny);
  });
  wrap.addEventListener('pointerleave', rest);
  const k = { x: 0, y: 0 };
  card.addEventListener('keydown', (e) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] };
    if (e.key === 'Escape' || e.key === 'Home') { k.x = 0; k.y = 0; rest(); return; }
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    k.x = Math.max(-1, Math.min(1, k.x + v[0]));
    k.y = Math.max(-1, Math.min(1, k.y + v[1]));
    aim(k.x, k.y);
  });
  card.addEventListener('blur', () => { k.x = 0; k.y = 0; rest(); });
}
