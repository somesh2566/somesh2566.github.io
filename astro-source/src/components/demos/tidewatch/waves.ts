// Calm generative sea surface: rows of foam lines in perspective, swelling slowly.
// waveRows() is shared with the server so the static SVG fallback matches the canvas.

export const ROWS = 38;

export function waveY(x: number, row: number, t: number, W: number, H: number) {
  const depth = row / (ROWS - 1); // 0 = horizon, 1 = near
  const horizon = H * 0.5;
  const base = horizon + Math.pow(depth, 1.85) * (H - horizon) * 1.02;
  const amp = 2 + depth * depth * 26;
  const k = (x / W) * Math.PI * 2;
  const swell =
    Math.sin(k * (1.4 + (1 - depth) * 3) + t * 0.32 + row * 0.55) * 0.55 +
    Math.sin(k * 3.1 - t * 0.21 + row * 0.9) * 0.3 +
    Math.sin(k * 7.3 + t * 0.5 + row * 1.7) * 0.15 * depth;
  return base + swell * amp;
}

export function waveRowsSVG(W: number, H: number, t = 0) {
  const out: { d: string; o: number; w: number }[] = [];
  for (let r = 0; r < ROWS; r++) {
    const depth = r / (ROWS - 1);
    let d = '';
    for (let x = 0; x <= W; x += 24) d += `${x ? 'L' : 'M'}${x} ${waveY(x, r, t, W, H).toFixed(1)}`;
    out.push({ d, o: 0.12 + depth * 0.5, w: 0.6 + depth * 1.1 });
  }
  return out;
}

export function initWaves(canvas: HTMLCanvasElement, reduce: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let W = 0, H = 0, raf = 0, visible = true;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now() / 1000);
  };
  function draw(t: number) {
    ctx!.clearRect(0, 0, W, H);
    const step = W < 600 ? 10 : 14;
    for (let r = 0; r < ROWS; r++) {
      const depth = r / (ROWS - 1);
      ctx!.beginPath();
      for (let x = 0; x <= W + step; x += step) {
        const y = waveY(x, r, t, W, H);
        if (x === 0) ctx!.moveTo(x, y); else ctx!.lineTo(x, y);
      }
      ctx!.strokeStyle = `rgba(230, 244, 241, ${0.12 + depth * 0.5})`;
      ctx!.lineWidth = 0.6 + depth * 1.1;
      ctx!.stroke();
    }
    // a thin warm sun glint travelling along one near row
    const gr = ROWS - 9, gx = ((t * 40) % (W + 400)) - 200;
    const grad = ctx!.createLinearGradient(gx - 160, 0, gx + 160, 0);
    grad.addColorStop(0, 'rgba(233, 196, 106, 0)'); grad.addColorStop(0.5, 'rgba(255, 214, 140, 0.95)'); grad.addColorStop(1, 'rgba(233, 196, 106, 0)');
    ctx!.beginPath();
    for (let x = Math.max(0, gx - 160); x <= Math.min(W, gx + 160); x += 6) {
      const y = waveY(x, gr, t, W, H);
      if (x <= Math.max(0, gx - 160)) ctx!.moveTo(x, y); else ctx!.lineTo(x, y);
    }
    ctx!.strokeStyle = grad; ctx!.lineWidth = 2; ctx!.stroke();
  }
  const loop = (ms: number) => { draw(ms / 1000); raf = visible ? requestAnimationFrame(loop) : 0; };
  new ResizeObserver(resize).observe(canvas);
  canvas.dataset.live = 'true';
  if (reduce) return;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (visible && !raf) raf = requestAnimationFrame(loop);
  });
}
