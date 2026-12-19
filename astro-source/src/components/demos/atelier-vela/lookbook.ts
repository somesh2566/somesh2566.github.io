// The lookbook. Desktop with motion: the section pins and the spreads slide sideways with scroll, like turning pages.
// Otherwise (mobile, reduced motion, no JS): a native scroll-snap row. Prev/next buttons work in both modes.
import { gsap, ScrollTrigger, initSmoothScroll } from '../../../scripts/smooth';

export function lookbook() {
  const section = document.querySelector<HTMLElement>('[data-lookbook]');
  if (!section) return;
  const viewport = section.querySelector<HTMLElement>('[data-lb-viewport]')!;
  const track = section.querySelector<HTMLElement>('[data-lb-track]')!;
  const spreads = Array.from(section.querySelectorAll<HTMLElement>('[data-lb-spread]'));
  const prev = section.querySelector<HTMLButtonElement>('[data-lb-prev]')!;
  const next = section.querySelector<HTMLButtonElement>('[data-lb-next]')!;
  const count = section.querySelector<HTMLElement>('[data-lb-count]')!;
  const bar = section.querySelector<HTMLElement>('[data-lb-bar]')!;
  const n = spreads.length;
  let current = 0;
  let pinST: ScrollTrigger | null = null;

  const setCurrent = (i: number) => {
    i = Math.max(0, Math.min(n - 1, i));
    if (i === current && count.textContent) { /* still refresh the buttons */ }
    current = i;
    count.textContent = `Look ${String(i + 1).padStart(2, '0')}`;
    bar.style.transform = `scaleX(${(i + 1) / n})`;
    prev.disabled = i === 0;
    next.disabled = i === n - 1;
  };
  setCurrent(0);

  // Native row: index from scroll position
  const nearestInRow = () => {
    const x = viewport.scrollLeft + viewport.clientWidth * 0.35;
    let best = 0;
    spreads.forEach((s, i) => { if (s.offsetLeft <= x) best = i; });
    return best;
  };
  let raf = 0;
  viewport.addEventListener('scroll', () => {
    if (pinST) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => setCurrent(nearestInRow()));
  }, { passive: true });

  // Pinned: page scroll position that brings spread i to the left edge of the viewport
  const pinnedY = (i: number) => {
    if (!pinST) return 0;
    const dist = track.scrollWidth - window.innerWidth;
    // offsetLeft is measured from the section (the nearest positioned ancestor) and ignores the track's transform
    const x = Math.min(dist, Math.max(0, spreads[i].offsetLeft - (window.innerWidth - spreads[i].offsetWidth) / 2));
    return pinST.start + (x / dist) * (pinST.end - pinST.start);
  };

  const go = (i: number) => {
    i = Math.max(0, Math.min(n - 1, i));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (pinST) {
      const y = pinnedY(i);
      const lenis = initSmoothScroll();
      if (lenis) lenis.scrollTo(y, { duration: 1.1 });
      else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      setCurrent(i);
    } else {
      viewport.scrollTo({ left: spreads[i].offsetLeft - parseFloat(getComputedStyle(track).paddingLeft), behavior: reduce ? 'auto' : 'smooth' });
    }
  };
  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));

  // Keyboard: focusing a link inside an off-screen spread brings that spread into view
  spreads.forEach((s, i) => s.addEventListener('focusin', () => { if (pinST) go(i); }));

  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
    const intro = section.querySelector<HTMLElement>('[data-lb-intro]');
    if (intro) track.prepend(intro);
    section.classList.add('is-pinned');
    viewport.scrollLeft = 0;
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      // runs every scrub frame: the spread nearest the centre of the screen is the current look
      onUpdate: () => {
        const cx = -(gsap.getProperty(track, 'x') as number) + window.innerWidth / 2;
        let best = 0;
        spreads.forEach((s, i) => { if (s.offsetLeft <= cx) best = i; });
        if (best !== current) setCurrent(best);
      },
      scrollTrigger: {
        trigger: section,
        pin: true,
        // Pin with a transform, not position: fixed. Chrome counts the switch to fixed as a full-screen layout shift (CLS 1.0).
        pinType: 'transform',
        anticipatePin: 1,
        start: 'top top',
        end: () => '+=' + dist(),
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
    pinST = tween.scrollTrigger!;

    // Each plate's photograph drifts a little inside its page, and the spread settles flat as it reaches the centre
    spreads.forEach((s) => {
      const fig = s.querySelector('[data-lb-fig]');
      gsap.fromTo(fig, { xPercent: 4, scale: 1.1 }, {
        xPercent: -4, scale: 1.1, ease: 'none',
        scrollTrigger: { trigger: s, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.fromTo(s, { rotateY: -9, transformPerspective: 1600, transformOrigin: '0% 50%' }, {
        rotateY: 0, ease: 'power2.out',
        scrollTrigger: { trigger: s, containerAnimation: tween, start: 'left right', end: 'left 40%', scrub: true },
      });
    });

    return () => {
      section.classList.remove('is-pinned');
      if (intro) section.prepend(intro);
      pinST = null;
      gsap.set(track, { clearProps: 'transform' });
      setCurrent(nearestInRow());
    };
  });
}
