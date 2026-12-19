// Lab exhibit: scroll-scrubbed video. Scroll progress through a tall track sets video.currentTime.
// Same contract as the other lab modules: init(stage, ctx). It boots itself from ScrubDemo.astro
// (with its own, wider lazy margin), and can also be registered in boot.ts as `scrub: () => import('./scrub')`.
import type { DemoCtx } from './boot';

const FPS = 20;

type NetInfo = { saveData?: boolean };

export function init(stage: HTMLElement, ctx: DemoCtx) {
  if (stage.dataset.scrubBooted) return;
  stage.dataset.scrubBooted = '1';
  const root = stage.querySelector<HTMLElement>('.scrub')!;
  const video = stage.querySelector<HTMLVideoElement>('video[data-scrub]')!;
  // Optional readouts: the lab shows only the progress bar, but a frame count or time can be added back.
  const count = stage.querySelector<HTMLElement>('.scrub-count');
  const time = stage.querySelector<HTMLElement>('.scrub-time');
  const fill = stage.querySelector<HTMLElement>('.scrub-fill');
  const saveData = (navigator as Navigator & { connection?: NetInfo }).connection?.saveData === true;
  if (ctx.reduced || saveData) {
    root.classList.add('is-still'); // poster only: no pin, no download
    return;
  }

  let duration = Number(video.dataset.duration) || 12;
  const frames = () => Math.round(duration * FPS);
  let target = 0, shown = 0, raf = 0, ready = false, lastFrame = -1;

  const progress = () => {
    const r = root.getBoundingClientRect();
    const top = 88; // the sticky frame sits under the studio header
    const run = r.height - (window.innerHeight - top);
    return run > 0 ? Math.min(1, Math.max(0, (top - r.top) / run)) : 0;
  };

  const readout = (t: number) => {
    const f = Math.min(frames(), Math.floor(t * FPS) + 1);
    if (f === lastFrame) return;
    lastFrame = f;
    if (count) count.textContent = `Frame ${f} of ${frames()}`;
    if (time) time.textContent = `${t.toFixed(2)} s`;
    if (fill) fill.style.transform = `scaleX(${((f - 1) / (frames() - 1)).toFixed(4)})`;
  };

  const tick = () => {
    raf = 0;
    target = progress() * (duration - 1 / FPS);
    if (!ready) { readout(target); return; }
    const diff = target - shown;
    shown = Math.abs(diff) < 0.5 / FPS ? target : shown + diff * 0.22;
    // eased seek, at most one per frame, never on top of an unfinished seek
    if (!video.seeking && Math.abs(video.currentTime - shown) > 0.25 / FPS) video.currentTime = shown;
    readout(shown);
    if (shown !== target || video.seeking) raf = requestAnimationFrame(tick);
  };
  const request = () => { if (!raf) raf = requestAnimationFrame(tick); };

  const load = () => {
    video.src = window.innerWidth > 760 ? video.dataset.src1280! : video.dataset.src720!;
    video.preload = 'auto';
    video.load();
    video.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(video.duration) && video.duration > 0) duration = video.duration;
    }, { once: true });
    video.addEventListener('loadeddata', () => {
      // iOS Safari only paints seeked frames after the video has played once: a muted play-then-pause primes it.
      video.play().then(() => video.pause()).catch(() => {});
      ready = true;
      shown = video.currentTime;
      root.classList.add('has-video');
      request();
    }, { once: true });
    video.addEventListener('seeked', request);
  };

  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '150% 0px 150% 0px' });
  io.observe(root);

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  request();
}
