// Lazy boot for the lab: each [data-demo] stage loads its own module only when it nears the viewport.
// Every module exports init(stage, ctx). Modules are split into separate chunks by Vite.

// still: the visitor pressed "Pause motion"; exhibits stop anything that moves on its own (input still works).
export type DemoCtx = { reduced: boolean; coarse: boolean; still: boolean; onStill: (fn: (still: boolean) => void) => void };
type Loader = () => Promise<{ init: (el: HTMLElement, ctx: DemoCtx) => void | Promise<void> }>;

const loaders: Record<string, Loader> = {
  magnetic: () => import('./magnetic'),
  varfont: () => import('./varfont'),
  liquid: () => import('./liquid'),
  gallery: () => import('./gallery'),
  morph: () => import('./morph'),
  reveal: () => import('./reveal'),
  compare: () => import('./compare'),
  quiz: () => import('./quiz'),
  // New in the lab: each is heavy, so each lives in its own chunk and loads only near the viewport.
  splat: () => import('./splat'),
  hand: () => import('./hand'),
  particles: () => import('./particles'),
  cloth: () => import('./cloth'),
  depth: () => import('./depth'),
  mood: () => import('./mood'),
  ar: () => import('./ar'),
  // scrub boots itself from ScrubDemo.astro with a wider lazy margin (its stage is data-demo="scrub").
};

export function bootLab() {
  const stillFns: ((still: boolean) => void)[] = [];
  let saved = false;
  try { saved = localStorage.getItem('lab-still') === '1'; } catch {}
  const ctx: DemoCtx = {
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    coarse: window.matchMedia('(pointer: coarse)').matches,
    still: saved,
    onStill: (fn) => { stillFns.push(fn); },
  };
  document.documentElement.classList.add('lab-js');

  // "Pause motion" buttons (hero and side index). With reduced motion nothing moves on its own, so they stay hidden.
  const toggles = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]'));
  const syncToggles = () => toggles.forEach((b) => b.setAttribute('aria-pressed', String(ctx.still)));
  if (!ctx.reduced) {
    toggles.forEach((b) => {
      b.hidden = false;
      b.addEventListener('click', () => {
        ctx.still = !ctx.still;
        try { localStorage.setItem('lab-still', ctx.still ? '1' : '0'); } catch {}
        syncToggles();
        stillFns.forEach((fn) => fn(ctx.still));
      });
    });
    syncToggles();
  }

  const start = (el: HTMLElement) => {
    const key = el.dataset.demo;
    if (!key || el.dataset.booted) return;
    el.dataset.booted = '1';
    const load = loaders[key];
    if (!load) return;
    load()
      .then((m) => m.init(el, ctx))
      .catch((err) => {
        // Leave the static fallback in place; report quietly for debugging.
        console.warn(`[lab] ${key} could not start`, err);
      });
  };

  const stages = Array.from(document.querySelectorAll<HTMLElement>('[data-demo]'));
  stages.forEach((s) => s.closest('.exhibit')?.addEventListener('focusin', () => start(s), { once: true }));
  if (!('IntersectionObserver' in window)) {
    stages.forEach(start);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          io.unobserve(e.target);
          start(e.target as HTMLElement);
        }
      });
    },
    { rootMargin: '60% 0px 60% 0px' },
  );
  stages.forEach((s) => io.observe(s));

  // Deep links: start the targeted demo straight away
  const hash = location.hash.slice(1);
  if (hash) {
    const target = document.getElementById(hash)?.querySelector<HTMLElement>('[data-demo]');
    if (target) start(target);
  }
}

// Helper: run fn when element is visible, stop when not (for render loops)
export function onVisible(el: Element, fn: (visible: boolean) => void) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => fn(e.isIntersecting)));
  io.observe(el);
  return io;
}
