// Hand-drawn motion: the signature writes itself once as it comes into view, the day's timeline line is inked as you read, and the lines "boil" slightly while you scroll.
// Performance: every stroke has pathLength="1" (nothing is measured), the hero text is never hidden, and each
// scroll drawing is only set up when it comes near the viewport, so almost nothing runs on load.
import { gsap } from '../../../scripts/smooth';

const inkPaths = (root: Element) => Array.from(root.querySelectorAll<SVGPathElement>('.sk-ink path, path[pathLength]'));
// presentation attributes stay unitless, so pathLength="1" scales the dash (GSAP would add px to the CSS props)
// offset slightly past 1 so round caps don't leave a zero-length dot at each path's start
const hide = (paths: Element[]) => gsap.set(paths, { attr: { 'stroke-dasharray': '1 2', 'stroke-dashoffset': 1.02 } });
const ink = { attr: { 'stroke-dashoffset': 0 } };

/** Runs setup(el) once, the first time el comes within ~half a screen of the viewport. */
function whenNear(els: Element[], setup: (el: Element) => void) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      setup(e.target);
    });
  }, { rootMargin: '50% 0px 50% 0px' });
  els.forEach((el) => io.observe(el));
}

export const onIdle = (fn: () => void) =>
  'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300);

// One page-load moment: the hero photo settles from a slight zoom while the handwritten note beside it is written.
// The headline, copy, CTA and the photo itself (LCP) are visible from the first paint.
export function heroIntro() {
  const html = document.documentElement;
  const hero = document.querySelector<HTMLElement>('.gg .hero');
  if (!hero || !html.classList.contains('gg-intro')) return;
  const img = hero.querySelector('.hero-photo img');
  const note = hero.querySelector('.hero-note');
  html.classList.remove('gg-intro');
  const tl = gsap.timeline();
  if (img) tl.fromTo(img, { scale: 1.06 }, { scale: 1, duration: 1.6, ease: 'power2.out' }, 0);
  if (note) tl.fromTo(note, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.7);
}

export function drawOnScroll() {
  // The signature inks itself as it rises through the viewport
  const sketches = Array.from(document.querySelectorAll<SVGSVGElement>('.gg .sk'));
  whenNear(sketches, (svg) => {
    const paths = inkPaths(svg);
    hide(paths);
    // written once as it comes into view, then it stays (not scrubbed back when you scroll up)
    const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: 'top 85%', once: true } });
    tl.to(paths, { ...ink, ease: 'power1.inOut', duration: 0.9, stagger: 0.55 }, 0);
  });

  // The day's line is inked from 4:00 to 18:00 as you read; the stops light up as it reaches them
  const body = document.querySelector('.gg .day-body');
  if (body) whenNear([body], () => {
    const line = body.querySelector<SVGPathElement>('.day-line path');
    if (!line) return;
    hide([line]);
    gsap.to(line, { ...ink, ease: 'none', scrollTrigger: { trigger: body, start: 'top 65%', end: 'bottom 65%', scrub: 0.4 } });
    body.querySelectorAll<HTMLElement>('.stop .dot').forEach((dot) => {
      gsap.fromTo(dot, { backgroundColor: '#F4EFE6' }, {
        backgroundColor: '#2F4F3E', duration: 0.3,
        scrollTrigger: { trigger: dot, start: 'top 65%', toggleActions: 'play none none reverse' },
      });
    });
  });

  // "sold out by 11" circles get drawn round once, when they come into view
  whenNear(Array.from(document.querySelectorAll('.gg .sold path')), (p) => {
    hide([p]);
    gsap.to(p, { ...ink, duration: 0.7, ease: 'power2.inOut', scrollTrigger: { trigger: p, start: 'top 85%' } });
  });
}

// Line boil: while the page is scrolling, re-seed the roughening filter a few times a second,
// so the ink looks redrawn frame by frame like a hand-made animation. Still when you stop.
export function boil() {
  const turb = document.querySelector('[data-boil]');
  if (!turb) return;
  let last = 0;
  let seed = 3;
  window.addEventListener('scroll', () => {
    const now = performance.now();
    if (now - last < 160) return;
    last = now;
    seed = (seed % 5) + 1;
    turb.setAttribute('seed', String(seed));
  }, { passive: true });
}
