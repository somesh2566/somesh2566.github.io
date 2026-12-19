import { gsap, ScrollTrigger } from '../../scripts/smooth';
import type { DemoCtx } from './boot';

// Each line widens, darkens and settles as it travels up the lower part of the screen, scrubbed to the scroll.
// Driven by ScrollTrigger (already on the page for Lenis), so it behaves the same in every browser.
// An earlier pure-CSS version (animation-timeline: view()) was silently dropped by the production CSS minifier,
// which folded the timeline into the `animation` shorthand, where browsers reject it.
export function init(stage: HTMLElement, ctx: DemoCtx) {
  if (ctx.reduced) return; // lines stay fully shown
  const lines = Array.from(stage.querySelectorAll<HTMLElement>('.rv-line'));
  if (!lines.length) return;

  lines.forEach((line) => {
    gsap.fromTo(
      line,
      { opacity: 0.14, '--rw': 75, y: '0.3em' },
      {
        opacity: 1,
        '--rw': 100,
        y: 0,
        ease: 'none',
        scrollTrigger: { trigger: line, start: 'top 94%', end: 'top 60%', scrub: 0.4 },
      },
    );
  });

  // Keep trigger positions true when anything above changes height (lazy demos, fonts, the menu exhibit opening).
  let t = 0;
  const refresh = () => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 200); };
  new ResizeObserver(refresh).observe(document.body);
  document.fonts?.ready.then(refresh);
}
