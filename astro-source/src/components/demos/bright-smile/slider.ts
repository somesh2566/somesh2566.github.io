// Before / after comparison: pointer drag anywhere on the picture, arrow keys on the handle.
// No animation library: the handle and the clip of the "after" photo follow one CSS variable, so nothing shifts layout.
export function initSlider() {
  const root = document.querySelector<HTMLElement>('[data-compare]');
  if (!root) return;
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const knob = root.querySelector<HTMLElement>('[data-knob]')!;
  let value = 50;

  function text(v: number) {
    if (v <= 2) return 'All after';
    if (v >= 98) return 'All before';
    return `${Math.round(v)}% before, ${Math.round(100 - v)}% after`;
  }

  function set(v: number, announce = true) {
    value = Math.min(100, Math.max(0, v));
    stage.style.setProperty('--p', value.toFixed(2));
    if (announce) {
      knob.setAttribute('aria-valuenow', String(Math.round(value)));
      knob.setAttribute('aria-valuetext', text(value));
    }
  }

  const fromEvent = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * 100;
  };

  let dragging = false;
  let nudge = 0; // rAF id of the intro nudge
  const takeOver = () => {
    cancelAnimationFrame(nudge);
    nudge = 0;
  };

  stage.addEventListener('pointerdown', (e) => {
    takeOver();
    dragging = true;
    stage.setPointerCapture(e.pointerId);
    set(fromEvent(e));
    knob.focus({ preventScroll: true });
  });
  stage.addEventListener('pointermove', (e) => dragging && set(fromEvent(e)));
  const stop = () => (dragging = false);
  stage.addEventListener('pointerup', stop);
  stage.addEventListener('pointercancel', stop);

  knob.addEventListener('focus', takeOver);
  knob.addEventListener('keydown', (e) => {
    takeOver();
    const step: Record<string, number> = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -20, PageUp: 20 };
    if (e.key in step) set(value + step[e.key]);
    else if (e.key === 'Home') set(0);
    else if (e.key === 'End') set(100);
    else return;
    e.preventDefault();
  });

  // one gentle nudge (50 -> 64 -> 50) the first time it is on screen, so people see it moves
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  new IntersectionObserver(
    (entries, io) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const start = performance.now() + 500;
      const dur = 1500;
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / dur));
        set(50 + 14 * Math.sin(Math.PI * ease(t)), false);
        if (t < 1) nudge = requestAnimationFrame(tick);
        else set(50);
      };
      nudge = requestAnimationFrame(tick);
    },
    { threshold: 0.6 },
  ).observe(stage);
}
