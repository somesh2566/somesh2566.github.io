import type { DemoCtx } from './boot';

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const lens = stage.querySelector<HTMLElement>('.lens');
  if (!lens) return;
  // Position in percent of the frame
  const pos = { x: 62, y: 46 };
  const target = { x: 62, y: 46 };
  let raf = 0;

  const apply = () => {
    lens.style.setProperty('--x', `${pos.x}%`);
    lens.style.setProperty('--y', `${pos.y}%`);
  };
  const tick = () => {
    pos.x += (target.x - pos.x) * 0.18;
    pos.y += (target.y - pos.y) * 0.18;
    apply();
    if (Math.abs(target.x - pos.x) > 0.05 || Math.abs(target.y - pos.y) > 0.05) raf = requestAnimationFrame(tick);
    else raf = 0;
  };
  const moveTo = (x: number, y: number) => {
    target.x = Math.min(100, Math.max(0, x));
    target.y = Math.min(100, Math.max(0, y));
    if (ctx.reduced) { pos.x = target.x; pos.y = target.y; apply(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  };

  lens.addEventListener('pointermove', (e) => {
    const r = lens.getBoundingClientRect();
    moveTo(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  });
  lens.addEventListener('pointerdown', (e) => {
    const r = lens.getBoundingClientRect();
    moveTo(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  });
  lens.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 12 : 4;
    const map: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    if (e.key === 'Home') { e.preventDefault(); moveTo(50, 50); return; }
    const d = map[e.key];
    if (!d) return;
    e.preventDefault();
    moveTo(target.x + d[0], target.y + d[1]);
  });
}
