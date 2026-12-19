// One orchestrated page-load sequence for the landing. The logo, the line, the CTA and the cover photograph (the
// LCP candidates) are never hidden: the name settles letter by letter and the cover lifts into place, transforms
// only. Only the small lines around them (the [data-intro] ones) start hidden, via html.av-intro from a head script.
import { gsap } from '../../../scripts/smooth';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

export async function playIntro() {
  const html = document.documentElement;
  const cover = document.querySelector<HTMLElement>('.av-cover');
  if (!cover || !html.classList.contains('av-intro')) return;

  const word = cover.querySelector<HTMLElement>('.brand-logo .av-logo-w');
  const sail = cover.querySelector<SVGElement>('.brand-logo .av-sail');
  const mag = cover.querySelector<HTMLElement>('[data-art]');
  const rest = cover.querySelectorAll<HTMLElement>('[data-intro]');

  gsap.set(rest, { opacity: 0, y: 12 });
  html.classList.remove('av-intro');

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  if (mag) tl.from(mag, { y: 48, rotate: 1.2, duration: 1.5, ease: 'expo.out', force3D: true, clearProps: 'transform' }, 0);
  if (sail) tl.from(sail, { yPercent: 18, rotate: -8, transformOrigin: '20% 100%', duration: 1.4 }, 0.1);
  tl.to(rest, { opacity: 1, y: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out', clearProps: 'all' }, 0.6);

  if (!word) return;
  // the name settles letter by letter once the display face is in (never waits more than 400 ms)
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
  const split = SplitText.create(word, { type: 'chars', aria: 'none' });
  gsap.from(split.chars, { yPercent: 14, duration: 1.1, ease: 'expo.out', stagger: 0.035, force3D: true, onComplete: () => split.revert() });
}
