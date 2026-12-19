// Vessel: decides whether, and when, to load the real-time bottle.
// The SVG bottle (which follows every choice) stays for reduced motion, no WebGL, low-end devices or data saver.
// Three.js mounts only after the load event AND either a first interaction or ~3.5 s of idle time,
// so its shader compile never lands in the page's busiest moment.
import { subscribe, type ShapeId } from './config';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function lowEnd() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory ?? 8) <= 2 || !!nav.connection?.saveData;
}

const loaded = () =>
  new Promise<void>((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', () => r(), { once: true })));

const interactionOrIdle = () =>
  new Promise<void>((resolve) => {
    let done = false;
    const events = ['pointerdown', 'scroll', 'touchstart', 'keydown', 'wheel'] as const;
    const go = () => {
      if (done) return;
      done = true;
      events.forEach((e) => window.removeEventListener(e, go));
      resolve();
    };
    events.forEach((e) => window.addEventListener(e, go, { passive: true }));
    setTimeout(() => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 1500 });
      else go();
    }, 3500);
  });

export function initLoader(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]');
  const host = root.querySelector<HTMLElement>('[data-canvas-host]');
  const tools = root.querySelector<HTMLElement>('[data-tools]');
  if (!stage || !host) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || lowEnd()) return;

  (async () => {
    await loaded();
    await interactionOrIdle();
    if (!hasWebGL()) return;
    try {
      const { mountBottle } = await import('./bottle3d');
      const shapes = (root.dataset.shapes || 'ribbed').split(',') as ShapeId[];
      const api = await mountBottle(host, subscribe, { shapes });
      stage.classList.add('is-3d');
      // Typing an engraving turns the label to face you and moves in close enough to read it.
      // "Read the label" does the same on demand.
      const engraving = root.querySelector<HTMLInputElement>('#engraving');
      const closeup = root.querySelector<HTMLButtonElement>('[data-closeup]');
      let away = 0;
      const focus = (on: boolean) => {
        api.focusLabel(on);
        closeup?.setAttribute('aria-pressed', String(on));
      };
      const near = () => { clearTimeout(away); if (engraving?.value) focus(true); };
      engraving?.addEventListener('input', near);
      engraving?.addEventListener('focus', near);
      engraving?.addEventListener('blur', () => { away = window.setTimeout(() => focus(false), 900); });
      if (engraving && document.activeElement === engraving) near();
      if (closeup) {
        closeup.hidden = false;
        closeup.addEventListener('click', () => { clearTimeout(away); focus(closeup.getAttribute('aria-pressed') !== 'true'); });
      }
      if (tools) tools.hidden = false;
      tools?.querySelectorAll<HTMLButtonElement>('[data-turn]').forEach((b) =>
        b.addEventListener('click', () => { focus(false); api.turn(Number(b.dataset.turn)); }),
      );
    } catch (err) {
      // Keep the SVG bottle; the configurator works without 3D
      console.warn('Vessel: 3D bottle unavailable, showing the illustrated bottle.', err);
    }
  })();
}
