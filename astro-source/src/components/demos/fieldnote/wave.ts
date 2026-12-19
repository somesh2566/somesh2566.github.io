// Live waveform tile: canvas bars for a sample call, a moving playhead, captions that follow, click/arrow-key seeking.
type Caption = { t: number; who: string; text: string };

export function initWave(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-wave-canvas]')!;
  const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
  const timeEl = root.querySelector<HTMLElement>('[data-time]')!;
  const capEl = root.querySelector<HTMLElement>('[data-caption]')!;
  const caps: Caption[] = JSON.parse(root.dataset.captions || '[]');
  const duration = Number(root.dataset.duration || 30);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // deterministic amplitudes: speech-like bursts with pauses between speakers
  let N = 160;
  let amps: number[] = [];
  const build = () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  amps = Array.from({ length: N }, (_, i) => {
    const t = (i / N) * duration;
    const c = caps.findIndex((x, j) => t >= x.t && (j === caps.length - 1 || t < caps[j + 1].t));
    const start = caps[c]?.t ?? 0;
    const gap = t - start < 0.6 ? 0.15 : 1; // brief silence at each turn
    const env = 0.45 + 0.55 * Math.abs(Math.sin(i * 0.37) * Math.cos(i * 0.11));
    return Math.max(0.06, gap * env * (0.55 + rnd() * 0.45));
  });
  };
  const speakerAt = (i: number) => {
    const t = (i / N) * duration;
    let who = caps[0]?.who;
    caps.forEach((x) => { if (t >= x.t) who = x.who; });
    return who;
  };

  let t = 0;
  let playing = false;
  let last = 0;
  let visible = false;
  let raf = 0;
  let capIndex = -1;
  // reuse the server-rendered speaker span's class so scoped styles still apply
  const whoClass = capEl.querySelector('span')?.className || '';
  let w = 0, h = 0, dpr = 1;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const n = Math.max(60, Math.min(160, Math.floor(w / 4.5)));
    if (n !== N || !amps.length) { N = n; build(); }
    draw();
  }

  function draw() {
    if (!ctx || !w) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const step = w / N;
    const bw = Math.max(1.5, step * 0.55);
    const mid = h / 2;
    const p = t / duration;
    for (let i = 0; i < N; i++) {
      const x = i * step + (step - bw) / 2;
      const a = amps[i] * (h * 0.46);
      const played = i / N <= p;
      const you = speakerAt(i) === 'You';
      ctx.fillStyle = played ? (you ? '#aab1ff' : '#6f79ff') : you ? 'rgba(233,236,248,0.22)' : 'rgba(233,236,248,0.42)';
      ctx.fillRect(x, mid - a, bw, a * 2);
    }
    // playhead
    const px = p * w;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.min(px, w - 2), 4, 2, h - 8);
    ctx.beginPath(); ctx.arc(Math.min(px, w - 2) + 1, 6, 4, 0, Math.PI * 2); ctx.fill();
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function sync() {
    timeEl.textContent = `${fmt(t)} / ${fmt(duration)}`;
    canvas.setAttribute('aria-valuenow', String(Math.round(t)));
    canvas.setAttribute('aria-valuetext', `${Math.round(t)} seconds`);
    let idx = 0;
    caps.forEach((c, i) => { if (t >= c.t) idx = i; });
    if (idx !== capIndex) {
      capIndex = idx;
      const c = caps[idx];
      capEl.innerHTML = '';
      const who = document.createElement('span');
      who.className = whoClass;
      who.textContent = c.who;
      capEl.append(who, document.createTextNode(` ${c.text}`));
    }
    draw();
  }

  function loop(now: number) {
    if (!playing || !visible) { raf = 0; return; }
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    t = (t + dt) % duration;
    sync();
    raf = requestAnimationFrame(loop);
  }
  function kick() {
    if (playing && visible && !raf) { last = 0; raf = requestAnimationFrame(loop); }
  }
  function setPlaying(on: boolean) {
    playing = on;
    play.setAttribute('aria-pressed', String(on));
    play.setAttribute('aria-label', on ? 'Pause sample call' : 'Play sample call');
    kick();
  }
  function seek(s: number) {
    t = Math.max(0, Math.min(duration - 0.01, s));
    sync();
  }

  play.setAttribute('aria-pressed', 'false');
  play.addEventListener('click', () => setPlaying(!playing));
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    seek(((e.clientX - r.left) / r.width) * duration);
  });
  canvas.addEventListener('keydown', (e) => {
    const map: Record<string, number> = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2 };
    if (e.key in map) { e.preventDefault(); seek(t + map[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); seek(0); }
    else if (e.key === 'End') { e.preventDefault(); seek(duration); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setPlaying(!playing); }
  });

  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }, { threshold: 0.2 }).observe(canvas);
  size();
  sync();
  if (!reduce) setPlaying(true); // gentle autoplay; pause button always available
}
