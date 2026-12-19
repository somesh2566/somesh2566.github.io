// Headlines that breathe: as a headline crosses the viewport, a wave of weight (300 -> 640 -> 300)
// passes through its letters, scrubbed to scroll. Reduced motion: headlines stay at their set weight.
import { gsap } from '../../../scripts/smooth';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

export function breathe() {
  const els = document.querySelectorAll<HTMLElement>('.av .av-breathe');
  els.forEach((el) => {
    // SplitText's aria "auto" puts aria-label on the element, which is only allowed on roles like headings.
    // Non-heading targets (the pull quote) are aria-hidden in markup with a screen-reader copy beside them.
    const heading = /^H[1-6]$/.test(el.tagName);
    SplitText.create(el, {
      type: 'words,chars',
      aria: heading ? 'auto' : 'none',
      autoSplit: true,
      onSplit(self) {
        const base = parseFloat(getComputedStyle(el).fontWeight) || 300;
        return gsap.timeline({
          scrollTrigger: { trigger: el, start: 'top 92%', end: 'bottom 8%', scrub: 0.6 },
        }).fromTo(
          self.chars,
          { fontWeight: base },
          { fontWeight: base + 340, ease: 'sine.inOut', duration: 1, stagger: { each: 0.08, yoyo: true, repeat: 1 } },
        );
      },
    });
  });
}
