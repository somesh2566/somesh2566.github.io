// A triangular optical solid in object space. Project both ends and all
// three walls so the far facets remain visible through the near ones.
const host = document.querySelector('[data-prism-host]');
import { createGlass } from './optics.js';
const spectrum = ['#ff3b3b', '#ff8a1f', '#ffd23f', '#3ddc84', '#2fd5ff', '#7a6bff', '#c86bff'];
let canvas = host.querySelector('canvas');
let glass = null,
  ctx = null;
const useFallback = () => {
  const replacement = canvas.cloneNode(false);
  canvas.replaceWith(replacement);
  canvas = replacement;
  ctx = canvas.getContext('2d', { alpha: true });
  glass = null;
  host.dataset.renderer = 'canvas';
};
try {
  glass = createGlass(canvas, spectrum);
} catch (error) {
  console.warn('Using lightweight glass renderer', error);
}
if (!glass) useFallback();
else {
  host.dataset.renderer = 'webgl';
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      useFallback();
      draw();
    },
    { once: true },
  );
}
const pad = document.querySelector('.spin-pad');
const pause = document.querySelector('.spin-pause');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const still = new URLSearchParams(location.search).has('prism-still');
const { sin, cos, min } = Math;
let width, height, radius, density;
let active = true,
  paused = motion.matches || still,
  frame = 0,
  previous = 0;
let time = 0,
  yaw = 0,
  pitch = 0,
  tx = 0,
  ty = 0,
  mx = 0,
  my = 0,
  dragging;
const ring = [
  [0, -1.06],
  [1, 0.67],
  [-1, 0.67],
];
const vertices = [-0.51, 0.51].flatMap((z) => ring.map(([x, y]) => [x, y, z]));
const facets = [
  [0, 2, 1],
  [3, 4, 5],
  [0, 1, 4, 3],
  [1, 2, 5, 4],
  [2, 0, 3, 5],
];
const mix = (a, b, k) => a.map((n, i) => n + (b[i] - n) * k);
const center = (points) =>
  [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length);
function path(points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
function fill(points, color) {
  path(points);
  ctx.fillStyle = color;
  ctx.fill();
}
function line(a, b, color, size) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.stroke();
}
function gradient(a, b, stops) {
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}
function glow([x, y], r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function highlight(p, scale) {
  const [x, y] = p;
  glow(p, 0.17 * scale, '#9edcff91');
  glow(p, 0.044 * scale, '#fffffffb');
  for (const [dx, dy] of [
    [0.12, -0.02],
    [0.01, 0.056],
  ]) {
    const a = [x - dx * scale, y - dy * scale],
      b = [x + dx * scale, y + dy * scale];
    line(
      a,
      b,
      gradient(a, b, [
        [0, '#ffffff00'],
        [0.5, '#ffffff'],
        [1, '#ffffff00'],
      ]),
      0.005,
    );
  }
}
// Depth-sorted translucent faces, with a travelling studio reflection
// and narrow bevels interpolated between each edge and its inset.
function facetGlass(points, face, angle) {
  const c = center(points);
  const wall = face >= 2;
  const a = angle + face * 1.71;
  const t = 0.5 + 0.29 * sin(a);
  const g = gradient(
    [c[0] - 0.6, c[1] - 0.63],
    [c[0] + 0.62, c[1] + 0.68],
    wall
      ? [
          [0, '#eefeffd4'],
          [0.19, '#8dd7ff9a'],
          [t - 0.01, '#1727abb2'],
          [t, '#9fb8ffcf'],
          [t + 0.04, '#f5eaffa6'],
          [0.91, '#515bfa99'],
          [1, '#c1ffffba'],
        ]
      : [
          [0, '#e3fbffb0'],
          [0.18, '#899ff591'],
          [0.47, '#1926a555'],
          [0.82, '#3950ca40'],
          [1, '#adc9ff83'],
        ],
  );
  fill(points, g);
  ctx.save();
  path(points);
  ctx.clip();
  const offset = 0.63 * sin(a * 0.86);
  ctx.translate(c[0], c[1]);
  ctx.rotate(-0.5 + 0.28 * sin(a));
  ctx.fillStyle = gradient(
    [offset - 0.42, 0],
    [offset + 0.42, 0],
    [
      [0, '#bdf9ff00'],
      [0.48, '#e4fdff35'],
      [0.5, '#ffffff50'],
      [0.51, '#fffaff0a'],
      [1, '#e4fdff00'],
    ],
  );
  ctx.fillRect(-2, -2, 4, 4);
  ctx.restore();
  const inside = points.map((p) => mix(p, c, wall ? 0.052 : 0.034));
  points.forEach((p, i) => {
    const j = (i + 1) % points.length,
      q = points[j];
    const shine = (sin(a + i * 2.1) + 1) * 0.5;
    const edge = gradient(p, q, [
      [0, '#fafffffa'],
      [0.16, '#7ebeffb3'],
      [0.32 + shine * 0.33, '#f8fdffef'],
      [0.69, '#5b6fff6b'],
      [0.91, '#a9efffa1'],
      [1, '#fff8fffa'],
    ]);
    fill([p, q, inside[j], inside[i]], edge);
    line(p, q, '#def7ffdb', 0.0045);
    line(inside[i], inside[j], i % 2 ? '#ffbcfaab' : '#7ffaffb0', 0.004);
    line(mix(p, c, 0.075), mix(q, c, 0.075), '#e4faff33', 0.003);
  });
}
function draw() {
  const u = -0.49 + 0.15 * sin(time * 0.34) + yaw + mx * 0.125;
  const v = -0.135 + 0.085 * sin(time * 0.4) + pitch + my * 0.11;
  const roll = 0.04 + 0.048 * sin(time * 0.32) + mx * 0.025;
  function project([x, y, z]) {
    const X = x * cos(u) + z * sin(u),
      depth = z * cos(u) - x * sin(u);
    const Y = y * cos(v) - depth * sin(v),
      Z = y * sin(v) + depth * cos(v);
    const k = 5.7 / (5.7 - Z);
    return [k * (X * cos(roll) - Y * sin(roll)), k * (X * sin(roll) + Y * cos(roll)), Z];
  }
  const pts = vertices.map(project);
  const faces = facets.map((indices, i) => {
    const points = indices.map((n) => pts[n]);
    const [a, b, c] = points;
    const front = (b[0] - a[0]) * (c[1] - a[1]) > (c[0] - a[0]) * (b[1] - a[1]);
    return { points, i, front };
  });
  const scale = density * radius;
  // Intersect the beam with the silhouette, including when the solid flips.
  const hits = [];
  const side = ([x, y]) => y - (0.052 + 0.04 * my) * x - 0.01;
  for (const { points } of faces) {
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      if (side(a) < 0 !== side(b) < 0) hits.push(mix(a, b, side(a) / (side(a) - side(b))));
    });
  }
  hits.sort((a, b) => a[0] - b[0]);
  const p = hits[0],
    q = hits[hits.length - 1];
  if (glass) return glass(scale, p, q, project, time, my);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    canvas.width * 0.5,
    canvas.height * 0.55 + scale * 0.04 * sin(time * 0.75),
  );
  ctx.lineJoin = 'round';
  const source = [-2.5, p[1] + 0.28 + my * 0.14];
  for (const [size, color] of [
    [0.13, '#839bff12'],
    [0.047, '#acc5ff40'],
    [0.009, '#ffffff'],
  ]) {
    line(
      source,
      p,
      gradient(source, p, [
        [0, '#ffffff00'],
        [0.45, '#ffffff00'],
        [0.95, color],
        [1, color],
      ]),
      size,
    );
  }
  const spread = 0.102 + 0.007 * sin(time * 0.73) + 0.02 * my;
  const end = (i) => [4, q[1] + (4 - q[0]) * (0.028 + (i - 3) * spread + my * 0.16)];
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 7; i++) {
    const col = spectrum[i];
    const beam = gradient(q, end(i), [
      [0, '#ffffff'],
      [0.11, col],
      [0.6, col + 'bb'],
      [1, col + '00'],
    ]);
    ctx.globalAlpha = 0.29;
    fill([q, end(i - 0.71), end(i + 0.71)], beam);
    ctx.globalAlpha = 0.87;
    fill([q, end(i - 0.19), end(i + 0.19)], beam);
    line(q, end(i), col, 0.008);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const angle = u * 2 + v + time * 0.14;
  for (const f of faces) if (!f.front) facetGlass(f.points, f.i, angle);
  glow(p, 0.46, '#76ecff75');
  glow(q, 0.57, '#ffb4ed85');
  for (let i = 0; i < 7; i++) {
    const edge = mix(p, q, 0.74);
    edge[1] += (i - 3) * 0.023;
    line(p, edge, spectrum[i] + 'dd', 0.013);
    line(edge, q, spectrum[i] + 'dd', 0.013);
  }
  for (const f of faces) if (f.front) facetGlass(f.points, f.i, angle);
  ctx.globalCompositeOperation = 'screen';
  glow(q, 0.22, '#f1e6ff79');
  highlight(q, 1.13);
  highlight(p, 0.67);
  highlight(mix(pts[3], pts[5], 0.38 + 0.32 * sin(angle)), 0.78);
  ctx.globalCompositeOperation = 'source-over';
}
function update(now) {
  frame = 0;
  const dt = previous ? min(0.05, (now - previous) / 1000) : 1 / 60;
  previous = now;
  if (!paused && !dragging) time += dt;
  const k = 1 - Math.exp(-dt * (dragging ? 18 : 4));
  if (!paused) {
    mx += (tx - mx) * k;
    my += (ty - my) * k;
  }
  draw();
  if (!paused) request();
}
function request() {
  if (active && !document.hidden && !frame) frame = requestAnimationFrame(update);
}
function sync() {
  cancelAnimationFrame(frame);
  frame = previous = 0;
  if (!paused) request();
  pause.setAttribute('aria-label', paused ? 'Play prism animation' : 'Pause prism animation');
  pause.classList.toggle('paused', paused);
}
function resize() {
  const w = host.clientWidth,
    h = host.clientHeight;
  if (!w || !h) return;
  const ratio = min(devicePixelRatio || 1, 2, Math.sqrt(1050000 / (w * h)));
  if (width === w && height === h && density === ratio) return;
  width = w;
  height = h;
  radius = min(width * 0.264, height * 0.315);
  density = ratio;
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  draw();
}
if (ctx || glass) {
  resize();
  host.classList.add('prism-ready');
  pad.hidden = pause.hidden = false;
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    sync();
  }).observe(host);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => {
    paused = motion.matches || still;
    sync();
  });
  pause.addEventListener('click', () => {
    paused = !paused;
    sync();
  });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (dragging && e.pointerId === dragging.id) {
        yaw = dragging.yaw + ((e.clientX - dragging.x) * 3) / radius;
        pitch = dragging.pitch + ((e.clientY - dragging.y) * 1.6) / radius;
        request();
      } else if (!dragging && e.pointerType === 'mouse') {
        tx = (e.clientX / innerWidth) * 2 - 1;
        ty = (e.clientY / innerHeight) * 2 - 1;
      }
    },
    { passive: true },
  );
  pad.addEventListener('pointerdown', (e) => {
    if (e.button || dragging) return;
    pad.setPointerCapture(e.pointerId);
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
  });
  pad.addEventListener('lostpointercapture', () => {
    dragging = null;
  });
  pad.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Home') yaw = pitch = 0;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      yaw += e.key === 'ArrowRight' ? 0.28 : -0.28;
    else pitch += e.key === 'ArrowUp' ? -0.22 : 0.22;
    request();
  });
  sync();
  if (still) window.__prismStill = true;
  if (navigator.connection?.saveData && !paused) {
    paused = true;
    sync();
  }
}
