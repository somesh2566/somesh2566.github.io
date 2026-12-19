import { gsap, ScrollTrigger } from '../../scripts/smooth';
import type { DemoCtx } from './boot';

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const word = stage.querySelector<HTMLElement>('.vf-word')!;
  const w = stage.querySelector<HTMLInputElement>('.vf-w')!;
  const g = stage.querySelector<HTMLInputElement>('.vf-g')!;
  const outW = stage.querySelector<HTMLElement>('.vf-out-w')!;
  const outG = stage.querySelector<HTMLElement>('.vf-out-g')!;
  const state = { w: 88, g: 560 };

  const render = () => {
    word.style.setProperty('--w', state.w.toFixed(1));
    word.style.setProperty('--g', state.g.toFixed(0));
    const rw = Math.round(state.w), rg = Math.round(state.g / 10) * 10;
    outW.textContent = String(rw);
    outG.textContent = String(rg);
    if (document.activeElement !== w) w.value = String(rw);
    if (document.activeElement !== g) g.value = String(rg);
  };

  // Manual control always works (also with reduced motion: it is the user's own action).
  // After a manual change, scroll and pointer leave the word alone for a few seconds.
  let manualUntil = 0;
  const manual = () => { manualUntil = performance.now() + 4000; gsap.killTweensOf(state); };
  w.addEventListener('input', () => { manual(); state.w = +w.value; render(); });
  g.addEventListener('input', () => { manual(); state.g = +g.value; render(); });

  if (ctx.reduced) { render(); return; }

  const to = (nw: number, ng: number, d = 0.6) =>
    performance.now() < manualUntil ? null : gsap.to(state, { w: nw, g: ng, duration: d, ease: 'power3.out', overwrite: true, onUpdate: render });

  let hovering = false;
  word.addEventListener('pointerenter', () => (hovering = true));
  word.addEventListener('pointerleave', () => (hovering = false));
  word.addEventListener('pointermove', (e) => {
    const r = word.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    to(75 + px * 25, 800 - py * 600, 0.5);
  });

  ScrollTrigger.create({
    trigger: stage,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      if (hovering) return;
      // condense and thicken as it travels up the screen
      const p = self.progress;
      to(100 - p * 25, 260 + p * 540, 0.4);
    },
  });
}
