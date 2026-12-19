// Photographs drift a few percent inside their frames as they cross the viewport, like a page lifting.
// Transform only (no layout, no clip-path), scrubbed to scroll. Not run with reduced motion.
import { gsap } from '../../../scripts/smooth';

export function drift() {
  document.querySelectorAll<HTMLElement>('.av [data-drift] .ph-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img) return;
    gsap.fromTo(
      img,
      { yPercent: -4, scale: 1.1 },
      { yPercent: 4, scale: 1.1, ease: 'none', force3D: true, scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.4 } },
    );
  });
}
