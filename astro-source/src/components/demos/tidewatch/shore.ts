// Scroll-scrubbed shoreline: scroll position drives video.currentTime inside a pinned (sticky) section.
// - The video is never in the initial load: preload="none", no src, and a poster <img> is the visible element.
//   The src (1280 or 720) is set when the section is within ~1.5 viewports and the reader has scrolled, then load().
// - The seek is eased: currentTime moves toward the target a little each frame and is set at most once per frame,
//   never while a previous seek is still running.
// - Reduced motion or Save-Data: nothing loads, no pin (html.tw-scrub is never set by the head script).

const FPS = 20;

export function initShore(section: HTMLElement) {
  const html = document.documentElement;
  if (!html.classList.contains('tw-scrub')) return; // poster only
  const video = section.querySelector<HTMLVideoElement>('video[data-scrub]');
  if (!video) return;
  const lines = Array.from(section.querySelectorAll<HTMLElement>('[data-at]'));
  const meter = section.querySelector<HTMLElement>('[data-tide]');

  let duration = Number(video.dataset.duration) || 12;
  let target = 0;
  let shown = 0;
  let raf = 0;
  let ready = false;

  const progress = () => {
    const r = section.getBoundingClientRect();
    const run = r.height - window.innerHeight;
    return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
  };

  const paintText = (p: number) => {
    lines.forEach((el) => {
      const [a, b] = el.dataset.at!.split('-').map(Number);
      el.classList.toggle('is-on', p >= a && p < b);
    });
    if (meter) meter.style.transform = `scaleY(${p.toFixed(4)})`;
  };

  const tick = () => {
    raf = 0;
    const p = progress();
    paintText(p);
    target = p * (duration - 1 / FPS);
    if (!ready) return;
    const diff = target - shown;
    shown = Math.abs(diff) < 0.5 / FPS ? target : shown + diff * 0.22;
    // One seek per frame at most, and only once the last one has landed
    if (!video.seeking && Math.abs(video.currentTime - shown) > 0.25 / FPS) video.currentTime = shown;
    if (shown !== target || video.seeking) raf = requestAnimationFrame(tick);
  };
  const request = () => { if (!raf) raf = requestAnimationFrame(tick); };

  const load = () => {
    const wide = window.innerWidth > 760;
    video.src = wide ? video.dataset.src1280! : video.dataset.src720!;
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
      section.classList.add('has-video');
      request();
    }, { once: true });
    video.addEventListener('seeked', request);
  };

  // Load once the section is within ~1.5 viewports AND the reader has started scrolling. The section sits right
  // under the hero, so proximity alone would put 2-6 MB of video into the initial load.
  let near = false, moved = window.scrollY > 0, started = false;
  const maybeLoad = () => {
    if (started || !near || !moved) return;
    started = true;
    load();
  };
  const io = new IntersectionObserver((entries) => {
    near = entries.some((e) => e.isIntersecting);
    if (near) maybeLoad();
  }, { rootMargin: '150% 0px 150% 0px' });
  io.observe(section);
  const onFirstScroll = () => {
    if (window.scrollY <= 0) return;
    moved = true;
    window.removeEventListener('scroll', onFirstScroll);
    maybeLoad();
  };
  if (!moved) window.addEventListener('scroll', onFirstScroll, { passive: true });

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  paintText(progress());
}
