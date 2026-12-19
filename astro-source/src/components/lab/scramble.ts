import type { DemoCtx } from './boot';

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=?';

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const live = stage.querySelector<HTMLElement>('.sc-live')!;
  const btn = stage.querySelector<HTMLButtonElement>('.sc-again')!;
  const final = live.textContent ?? '';
  if (ctx.reduced) { btn.hidden = true; return; }

  let raf = 0;
  const run = () => {
    cancelAnimationFrame(raf);
    const start = performance.now();
    // each character settles at its own moment, left to right with a little randomness
    const settle = [...final].map((_, i) => 250 + i * 45 + Math.random() * 250);
    let lastSwap = 0;
    let noise = [...final].map(() => GLYPHS[(Math.random() * GLYPHS.length) | 0]);
    const tick = (now: number) => {
      const t = now - start;
      if (now - lastSwap > 50) { noise = noise.map(() => GLYPHS[(Math.random() * GLYPHS.length) | 0]); lastSwap = now; }
      let html = '';
      let done = true;
      [...final].forEach((ch, i) => {
        if (ch === ' ' || ch === ',' || t >= settle[i]) html += ch === ' ' ? ' ' : ch;
        else { html += `<span class="sc-noise">${noise[i]}</span>`; done = false; }
      });
      live.innerHTML = html;
      if (!done) raf = requestAnimationFrame(tick);
      else live.textContent = final;
    };
    raf = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { run(); io.disconnect(); }
  }, { threshold: 0.6 });
  io.observe(live);
  btn.addEventListener('click', run);
}
