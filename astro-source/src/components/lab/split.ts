import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { DemoCtx } from './boot';

gsap.registerPlugin(SplitText);

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  const head = stage.querySelector<HTMLElement>('.sp-head')!;
  const btn = stage.querySelector<HTMLButtonElement>('.sp-replay')!;
  if (ctx.reduced) { btn.hidden = true; return; }
  try { await document.fonts.ready; } catch { /* split with whatever font is there */ }

  let tl: gsap.core.Tween | null = null;
  SplitText.create(head, {
    type: 'lines,words',
    mask: 'lines',
    autoSplit: true,
    onSplit(self) {
      tl = gsap.from(self.words, { yPercent: 115, duration: 0.9, ease: 'expo.out', stagger: 0.045, paused: true });
      return tl;
    },
  });
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { tl?.play(0); io.disconnect(); }
  }, { threshold: 0.6 });
  io.observe(head);
  btn.addEventListener('click', () => tl?.play(0));
}
