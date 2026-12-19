// Springy hover / press for anything marked [data-spring]; cans in the shop wobble on tile hover.
import { gsap } from '../../../scripts/smooth';

export function initSprings() {
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-spring]'));
    const hover = window.matchMedia('(hover: hover)').matches;
    const cleanups: (() => void)[] = [];
    els.forEach((el) => {
      const on = (type: string, fn: () => void) => { el.addEventListener(type, fn); cleanups.push(() => el.removeEventListener(type, fn)); };
      if (hover) {
        on('pointerenter', () => gsap.to(el, { scale: 1.07, rotate: gsap.utils.random(-3, 3), duration: 0.7, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' }));
        on('pointerleave', () => gsap.to(el, { scale: 1, rotate: 0, duration: 0.8, ease: 'elastic.out(1, 0.3)', overwrite: 'auto' }));
      }
      on('pointerdown', () => gsap.to(el, { scale: 0.9, duration: 0.12, ease: 'power2.out', overwrite: 'auto' }));
      on('pointerup', () => gsap.to(el, { scale: hover ? 1.07 : 1, duration: 0.8, ease: 'elastic.out(1.2, 0.3)', overwrite: 'auto' }));
    });
    document.querySelectorAll<HTMLElement>('.tile').forEach((tile) => {
      const can = tile.querySelector('[data-spring-can]');
      if (!can || !hover) return;
      const enter = () => gsap.fromTo(can, { y: 0 }, { y: -18, rotate: '+=6', duration: 0.9, ease: 'elastic.out(1.1, 0.3)', overwrite: 'auto' });
      const leave = () => gsap.to(can, { y: 0, rotate: 0, duration: 0.9, ease: 'elastic.out(1.1, 0.3)', overwrite: 'auto' });
      tile.addEventListener('pointerenter', enter); tile.addEventListener('pointerleave', leave);
      cleanups.push(() => { tile.removeEventListener('pointerenter', enter); tile.removeEventListener('pointerleave', leave); });
    });
    return () => cleanups.forEach((c) => c());
  });
}
