import { gsap } from 'gsap';
import type { DemoCtx } from './boot';

// A quiet pull: each button leans toward the pointer by at most MAX px (times its data-strength),
// its label a little further, and settles back with a soft spring. The cap is what keeps
// neighbouring buttons from ever drifting into each other.
const MAX = 7;
const LABEL = 2.5;
const REACH = 90; // px beyond the button edge where the pull starts

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const status = stage.querySelector<HTMLElement>('.mag-status');
  const buttons = Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-magnetic]'));

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (status) status.textContent = `"${btn.textContent?.trim()}" pressed. On a live site this opens the booking straight away.`;
    });
  });

  if (ctx.reduced || ctx.coarse) {
    if (status && ctx.coarse && !ctx.reduced) status.textContent = 'On a phone there is no pointer to lean toward, so the buttons simply sit ready. Tap one.';
    return;
  }

  const field = stage.querySelector<HTMLElement>('.mag-field') ?? stage;
  const movers = buttons.map((btn) => {
    const text = btn.querySelector<HTMLElement>('.mag-text')!;
    const opts = { duration: 0.7, ease: 'power3.out' };
    return {
      btn,
      strength: Number(btn.dataset.strength) || 1,
      x: gsap.quickTo(btn, 'x', opts),
      y: gsap.quickTo(btn, 'y', opts),
      tx: gsap.quickTo(text, 'x', opts),
      ty: gsap.quickTo(text, 'y', opts),
    };
  });

  const settle = (m: (typeof movers)[number]) => { m.x(0); m.y(0); m.tx(0); m.ty(0); };

  field.addEventListener('pointermove', (e) => {
    movers.forEach((m) => {
      // measure the button's resting box (minus its current offset) so the pull never feeds on itself
      const r = m.btn.getBoundingClientRect();
      const ox = Number(gsap.getProperty(m.btn, 'x')) || 0;
      const oy = Number(gsap.getProperty(m.btn, 'y')) || 0;
      const cx = r.left - ox + r.width / 2;
      const cy = r.top - oy + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      // distance from the button's edge, not its centre: wide buttons react as fairly as small ones
      const ex = Math.max(0, Math.abs(dx) - r.width / 2);
      const ey = Math.max(0, Math.abs(dy) - r.height / 2);
      const edge = Math.hypot(ex, ey);
      if (edge > REACH) { settle(m); return; }
      const pull = 1 - edge / REACH; // 0 at the edge of reach, 1 on the button
      const k = pull * pull * (3 - 2 * pull); // smoothstep
      const nx = Math.max(-1, Math.min(1, dx / (r.width / 2 + REACH)));
      const ny = Math.max(-1, Math.min(1, dy / (r.height / 2 + REACH)));
      m.x(nx * MAX * m.strength * k);
      m.y(ny * MAX * m.strength * k);
      m.tx(nx * LABEL * m.strength * k);
      m.ty(ny * LABEL * m.strength * k);
    });
  });
  field.addEventListener('pointerleave', () => movers.forEach(settle));
}
