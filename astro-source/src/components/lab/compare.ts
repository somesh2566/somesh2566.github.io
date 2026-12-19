import type { DemoCtx } from './boot';

export function init(stage: HTMLElement, _ctx: DemoCtx) {
  const box = stage.querySelector<HTMLElement>('.cmp')!;
  const handle = stage.querySelector<HTMLElement>('.cmp-handle')!;
  let pos = 50;
  const set = (v: number) => {
    pos = Math.max(0, Math.min(100, v));
    box.style.setProperty('--pos', `${pos}%`);
    const r = Math.round(pos);
    handle.setAttribute('aria-valuenow', String(r));
    handle.setAttribute('aria-valuetext', r === 0 ? 'All after' : r === 100 ? 'All before' : `${r}% before, ${100 - r}% after`);
  };
  const fromEvent = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  let dragging = false;
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    box.setPointerCapture(e.pointerId);
    fromEvent(e);
  });
  box.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
  const end = () => { dragging = false; };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  handle.addEventListener('keydown', (e) => {
    const big = 10, small = e.shiftKey ? 10 : 2;
    const map: Record<string, number> = {
      ArrowLeft: pos - small, ArrowDown: pos - small, ArrowRight: pos + small, ArrowUp: pos + small,
      PageDown: pos - big, PageUp: pos + big, Home: 0, End: 100,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    set(map[e.key]);
  });
  set(50);
}
