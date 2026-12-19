// Maison Lumen: the day passing with scroll. One continuous position f in [0, 4) (dawn, noon, dusk, night)
// drives the palette and either the four photographs (cross-faded, when all four are supplied) or the drawn
// fallback scene (sun, moon, reflection and the fourteen lamps). Reduced motion: chapters stay stacked and static.
import { PALETTES, TIMES, COLOR_KEYS, NUM_KEYS, cssVarName, mixHex, sunAt, moonAt, glintAt, boatAt } from './palette';
import { initSmoothScroll } from '../../../scripts/smooth';

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

export function initScene(root: HTMLElement) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const day = root.querySelector<HTMLElement>('[data-day]');
  const chapters = [...root.querySelectorAll<HTMLElement>('[data-chapter]')];
  const mast = root.querySelector<HTMLElement>('[data-mast]');
  const toggle = root.querySelector<HTMLButtonElement>('[data-daynight]');
  const toggleLabel = root.querySelector<HTMLElement>('[data-daynight-label]');
  const navLinks = [...root.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
  if (!day || chapters.length !== 4) return;

  const lenis = initSmoothScroll();
  const cinematic = !reduce;

  const svg = root.querySelector<SVGSVGElement>('[data-scene]');
  const sun = svg?.querySelector<SVGGElement>('[data-sun]');
  const moon = svg?.querySelector<SVGGElement>('[data-moon]');
  const glint = svg?.querySelector<SVGGElement>('[data-glint]');
  const boat = svg?.querySelector<SVGGElement>('[data-boat]');
  const lamps = svg ? [...svg.querySelectorAll<SVGElement>('.lamps > rect, .lamps > circle:not(.lantern-halo)')] : [];
  // Photo mode: four stacked frames; frame k+1 fades in over frame k
  const frames = [...root.querySelectorAll<HTMLElement>('.scene-live [data-frame]')];

  // Layout cache
  let tops: number[] = [];
  let heights: number[] = [];
  let dayBottom = 0;
  let photoBottom = 0;
  const arrival = root.querySelector<HTMLElement>('[data-arrival]');
  const measure = () => {
    tops = chapters.map((c) => c.getBoundingClientRect().top + window.scrollY);
    heights = chapters.map((c) => c.offsetHeight);
    dayBottom = day.getBoundingClientRect().bottom + window.scrollY;
    photoBottom = arrival ? arrival.getBoundingClientRect().bottom + window.scrollY : 0;
  };

  const targetF = () => {
    const ref = window.scrollY + window.innerHeight * 0.4;
    if (ref < tops[0]) return 0;
    for (let i = 3; i >= 0; i--) {
      if (ref >= tops[i]) return Math.min(i + (ref - tops[i]) / heights[i], 3.999);
    }
    return 0;
  };

  let current = -1;
  const setCurrent = (k: number, u: number) => {
    const idx = cinematic && u > 0.8 && k < 3 ? -1 : k;
    if (idx !== current) {
      current = idx;
      chapters.forEach((c, i) => c.classList.toggle('is-current', i === idx));
    }
    navLinks.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    const night = k === 3;
    toggle?.classList.toggle('is-night', night);
    toggle?.setAttribute('aria-label', night ? 'Jump to day' : 'Jump to night');
    if (toggleLabel) toggleLabel.textContent = night ? 'Day' : 'Night';
  };

  const paint = (f: number) => {
    const k = Math.min(Math.floor(f), 3);
    const u = f - k;
    const t = k < 3 ? smooth(0.5, 1, u) : 0;
    const A = PALETTES[TIMES[k]], B = PALETTES[TIMES[Math.min(k + 1, 3)]];
    const s = root.style;
    for (const key of COLOR_KEYS) s.setProperty(cssVarName(key), t === 0 ? A[key] : mixHex(A[key], B[key], t));
    for (const key of NUM_KEYS) {
      let v = A[key] + (B[key] - A[key]) * t;
      if (key === 'lamps' && k === 3) v = 1;
      s.setProperty(cssVarName(key), v.toFixed(3));
    }
    if (frames.length === 4) {
      frames.forEach((el, i) => (el.style.opacity = i <= k ? '1' : i === k + 1 ? t.toFixed(3) : '0'));
      setCurrent(k, u);
      return;
    }
    const [sx, sy] = sunAt(f), [mx, my] = moonAt(f), [gx, gv] = glintAt(f), [bx] = boatAt(f);
    sun?.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    moon?.setAttribute('transform', `translate(${mx.toFixed(1)} ${my.toFixed(1)})`);
    glint?.setAttribute('transform', `translate(${gx.toFixed(1)} 0)`);
    if (glint) glint.style.opacity = gv.toFixed(3);
    boat?.setAttribute('transform', `translate(${bx.toFixed(1)} 604)`);
    // Late in the night the fourteen lamps go out one by one
    const lit = Math.round(lamps.length * (1 - smooth(3.45, 3.95, f)));
    lamps.forEach((el, i) => (el.style.opacity = i < lit ? '' : '0'));
    setCurrent(k, u);
  };

  // Masthead: clear with light type over the landing photo (the default, so nothing changes at first paint),
  // clear with the scene's ink over the moving day, solid linen everywhere else.
  const updateMast = () => {
    const y = window.scrollY;
    const overPhoto = y < photoBottom - 64;
    const inScene = cinematic && !overPhoto && y < dayBottom - 64;
    mast?.classList.toggle('past-hero', !overPhoto);
    mast?.classList.toggle('in-scene', inScene);
    mast?.classList.toggle('is-solid', !overPhoto && !inScene);
  };

  // Slow follow: the scene settles over about a second after the scroll stops
  let shown = 0, target = 0, raf = 0;
  const tick = () => {
    shown += (target - shown) * 0.06;
    if (Math.abs(target - shown) < 0.0008) shown = target;
    paint(shown);
    raf = shown === target ? 0 : requestAnimationFrame(tick);
  };
  const onScroll = () => {
    updateMast();
    target = targetF();
    if (!cinematic) {
      const k = Math.min(Math.floor(target), 3);
      setCurrent(k, target - k);
      return;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };

  if (cinematic) {
    if (window.scrollY < 50) chapters[0].classList.add('is-current');
    root.classList.add('is-cinematic');
  }
  measure();
  shown = target = targetF();
  if (cinematic) {
    // Mark the first chapter current before its fade styles apply, so the h1 never waits on a transition
    paint(shown);
  } else onScroll();
  updateMast();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { measure(); onScroll(); });
  window.addEventListener('load', () => { measure(); onScroll(); });

  // Day / night jump (keyboard friendly; also the quickest way to see the scene change)
  toggle?.addEventListener('click', () => {
    const toNight = current !== 3 && !toggle.classList.contains('is-night');
    const el = chapters[toNight ? 3 : 1];
    measure();
    const y = tops[toNight ? 3 : 1];
    if (lenis) lenis.scrollTo(y, { duration: 2.6 });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
  });

  if (cinematic) intro(root);
}

/** The one orchestrated moment: the first screen arrives slowly, and the booking card last.
 *  Plain CSS transitions with inline styles that are removed afterwards (no lingering animation layers). */
function intro(root: HTMLElement) {
  const ease = 'cubic-bezier(0.22, 0.61, 0.36, 1)';
  const reveal = (el: HTMLElement | null, delay: number, rise: boolean) => {
    if (!el) return;
    el.style.opacity = '0';
    if (rise) el.style.transform = 'translateY(16px)';
    setTimeout(() => {
      el.style.transition = `opacity 1.6s ${ease}, transform 1.6s ${ease}`;
      el.style.opacity = '';
      el.style.transform = '';
      setTimeout(() => (el.style.transition = ''), 1700);
    }, delay);
  };
  // The title and line (the LCP text) are never hidden: only the hour, the scroll cue and the chrome arrive slowly
  const delays = [150, 300, 900, 1300, 1800];
  root.querySelectorAll<HTMLElement>('[data-intro]').forEach((el) => reveal(el, delays[Number(el.dataset.intro)] ?? 0, true));
  // Force the hidden state to paint before the delayed transitions start
  void root.offsetHeight;
  [root.querySelector<HTMLElement>('.booking .b-form'), root.querySelector<HTMLElement>('.times'), root.querySelector<HTMLElement>('[data-daynight]')]
    .forEach((el, i) => reveal(el, 1600 + i * 200, false));
}
