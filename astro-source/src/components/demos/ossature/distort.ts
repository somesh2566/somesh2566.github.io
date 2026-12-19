// Lazy loader for the WebGL drawing distortion. Only for mouse users without reduced motion; the SVG stays as the fallback.
export function initDistort() {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || reduce) return;
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    import('./distort-gl').then(({ createDistorter }) => {
      const d = createDistorter();
      if (!d) return;
      document.querySelectorAll<HTMLElement>('[data-distort]').forEach((el) => d.attach(el));
    });
  };
  // load when the browser is idle, or on the first hover, whichever comes first
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(start, { timeout: 2500 });
  else window.setTimeout(start, 1500);
  const over = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest?.('[data-distort]')) {
      start();
      document.removeEventListener('pointerover', over);
    }
  };
  document.addEventListener('pointerover', over);
}
