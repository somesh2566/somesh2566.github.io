// Loaded on demand. Visitors without WebGL keep the still rendered from the same scene.
const tour = document.querySelector('.tour');
const surface = tour.querySelector('canvas');
const gate = tour.querySelector('.tour-start');
const controls = tour.querySelector('.tour-controls');
const expand = tour.querySelector('[data-turn="expand"]');
const dialog = document.querySelector('.tour-dialog');
const origin = tour.parentNode;
const reduce = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.body.classList.contains('lab-paused');

const limit = (x, a, b) => Math.max(a, Math.min(b, x));
let yaw = 0,
  pitch = -0.095,
  fov = 62;
let x = yaw,
  y = pitch,
  view = fov,
  frame = 0,
  room,
  active = false;
const fingers = new Map();

function request() {
  if (frame || !active) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const k = reduce() ? 1 : fingers.size ? 0.76 : 0.27;
    yaw += (x - yaw) * k;
    pitch += (y - pitch) * k;
    fov += (view - fov) * k;
    const ratio = Math.min(devicePixelRatio, 1.75, 1920 / surface.clientWidth);
    const w = Math.round(surface.clientWidth * ratio),
      h = Math.round(surface.clientHeight * ratio);
    if (!w || !h) return;
    if (surface.width !== w || surface.height !== h) {
      surface.width = w;
      surface.height = h;
    }
    const walking = room.paint(w, h, yaw, pitch, fov, k);
    tour.querySelector('.tour-compass').style.transform = 'rotate(' + -yaw + 'rad)';
    if (walking || Math.abs(x - yaw) + Math.abs(y - pitch) + Math.abs(view - fov) > 0.0005)
      request();
  });
}
function change(dx, dy, zoom = 0) {
  x += dx;
  y = limit(y + dy, -Math.PI / 2, Math.PI / 2);
  view = limit(view + zoom, 36, 92);
  request();
}
function reset() {
  room.home();
  x += Math.atan2(Math.sin(-x), Math.cos(-x));
  y = -0.095;
  view = 62;
  request();
}
gate.hidden = false;
gate.addEventListener('click', async () => {
  gate.disabled = true;
  gate.textContent = 'Opening lounge…';
  try {
    if (
      !surface.getContext('webgl2', {
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    ) {
      gate.textContent = '3D needs WebGL 2';
      return;
    }
    const { setup } = await import('./alder.js?v=2');
    room = await setup(tour, surface, (e) => {
      if (e.total)
        gate.textContent = 'Opening lounge · ' + Math.round((100 * e.loaded) / e.total) + '%';
    });
    active = true;
    gate.hidden = true;
    controls.hidden = surface.hidden = false;
    surface.focus({ preventScroll: true });
    request();
  } catch (err) {
    console.warn('Room could not open', err);
    gate.disabled = false;
    gate.textContent = 'Retry 3D lounge';
  }
});
surface.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  active = false;
  surface.hidden = controls.hidden = true;
  gate.hidden = false;
  gate.disabled = true;
  gate.textContent = 'Restoring view…';
});
surface.addEventListener('webglcontextrestored', () => {
  gate.disabled = false;
  gate.click();
});
new ResizeObserver(request).observe(surface);
function distance() {
  const [a, b] = fingers.values();
  return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
let down;
surface.addEventListener('pointerup', (e) => {
  if (e.button === 0 && down && Math.hypot(e.x - down.x, e.y - down.y) < 5) {
    room.pick(e);
    request();
  }
  down = null;
});
surface.addEventListener('pointerdown', (e) => {
  down = fingers.size ? null : e;
  if (e.button !== 0) return;
  surface.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
  surface.focus({ preventScroll: true });
});
surface.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId));
surface.addEventListener('pointermove', (e) => {
  const last = fingers.get(e.pointerId);
  if (!last) return;
  const d = distance();
  fingers.set(e.pointerId, e);
  const k = ((Math.PI / 180) * view) / Math.max(surface.clientHeight, surface.clientWidth / 1.6);
  if (d) change(0, 0, (d - distance()) * 0.18);
  else change((last.x - e.x) * k, (e.y - last.y) * k);
});
surface.addEventListener(
  'wheel',
  (e) => {
    if (!dialog.open || e.ctrlKey) return;
    e.preventDefault();
    change(0, 0, limit(e.deltaY * 0.07, -6, 6));
  },
  { passive: false },
);
const actions = {
  ArrowRight: () => change(0.38, 0),
  ArrowLeft: () => change(-0.38, 0),
  ArrowUp: () => change(0, 0.25),
  ArrowDown: () => change(0, -0.25),
  '+': () => change(0, 0, -10),
  '-': () => change(0, 0, 10),
  Home: reset,
  light: () => {
    room.light();
    request();
  },
  music: () => room.music(),
  w: () => {
    room.move(0, 0.52);
    request();
  },
  a: () => {
    room.move(-0.48, 0);
    request();
  },
  s: () => {
    room.move(0, -0.52);
    request();
  },
  d: () => {
    room.move(0.48, 0);
    request();
  },
  expand: () => {
    if (dialog.open) return dialog.close();
    origin.style.minHeight = tour.offsetHeight + 'px';
    dialog.append(tour);
    dialog.showModal();
    expand.textContent = 'Exit';
    surface.focus({ preventScroll: true });
  },
};
dialog.addEventListener('close', () => {
  origin.style.minHeight = '';
  origin.prepend(tour);
  expand.textContent = 'Full screen';
  expand.focus({ preventScroll: true });
});
controls.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (btn) actions[btn.dataset.turn]();
});
tour.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (Object.hasOwn(actions, key)) {
    e.preventDefault();
    actions[key]();
  }
});
