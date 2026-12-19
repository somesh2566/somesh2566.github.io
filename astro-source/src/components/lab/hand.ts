// "Turn it with your hand" (lab key `hand`, exhibit #hand-control).
// The Vessel bottle in a klein-blue studio. Without a camera it turns by drag and arrow keys. "Turn on the camera"
// loads MediaPipe hand tracking (self-hosted, about 12 MB, once) and the open hand turns and tilts it; a pinch that
// spreads zooms in. The camera turns off with its button, when the exhibit scrolls out of view or the tab is hidden.
import type { DemoCtx } from './boot';
import { onVisible } from './boot';
import { HandControl, type Mode, type Targets } from './hand/gesture';
import type { Tracker } from './hand/tracker';

const DOWNLOAD = 'about 12 MB';

function hasWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}
const lowEnd = () => {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
};

/** A slightly underdamped spring: moves like something with weight, settles without a wobble you notice. */
class Spring {
  v = 0;
  constructor(public x: number, private w = 5, private z = 0.88) {}
  step(target: number, dt: number) {
    const a = this.w * this.w * (target - this.x) - 2 * this.z * this.w * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  const root = stage.querySelector<HTMLElement>('[data-hand]');
  const view = root?.querySelector<HTMLElement>('[data-view]');
  if (!root || !view) return;
  const statusText = root.querySelector<HTMLElement>('[data-status-text]')!;
  const camBtn = root.querySelector<HTMLButtonElement>('[data-cam]')!;
  const noteText = root.querySelector<HTMLElement>('[data-note-text]')!;
  const preview = root.querySelector<HTMLElement>('[data-preview]')!;
  const overlay = root.querySelector<HTMLCanvasElement>('[data-overlay]')!;
  const help = root.querySelector<HTMLElement>('[data-help]')!;

  const idleText = ctx.coarse ? 'Drag to turn it, or use the camera.' : 'Drag the bottle or use the arrow keys, or turn on the camera.';
  const setStatus = (text: string, mode = '') => {
    if (statusText.textContent !== text) statusText.textContent = text;
    root.dataset.mode = mode;
  };
  const camNote = () => (noteText.textContent = `Loads ${DOWNLOAD} the first time. The camera picture stays on this device and is never recorded or sent.`);

  if (!hasWebGL2()) {
    setStatus('This browser can’t show 3D, so here is a still of the bottle.');
    noteText.textContent = '';
    return;
  }

  const { createBottleScene } = await import('./hand/scene');
  let scene: Awaited<ReturnType<typeof createBottleScene>>;
  try {
    scene = await createBottleScene(view, { maxDpr: lowEnd() ? 1.5 : 2 });
  } catch (err) {
    console.warn('[lab] hand: 3D unavailable, keeping the poster.', err);
    setStatus('The 3D bottle could not start, so here is a still of it.');
    return;
  }
  scene.canvas.classList.add('hand-gl');
  view.prepend(scene.canvas);
  new ResizeObserver(() => scene.resize()).observe(view);
  scene.resize();
  requestAnimationFrame(() => view.classList.add('is-live'));
  setStatus(idleText);
  camNote();
  camBtn.hidden = false;

  // Pose: targets the springs chase
  const START_YAW = 0.5;
  const t: Targets = { yaw: START_YAW, tilt: 0, zoom: 0 };
  const yaw = new Spring(START_YAW, 4.2), tilt = new Spring(0, 4.6), zoom = new Spring(0, 3.6, 1);
  let vel = 0; // drag inertia, radians per frame
  let lastInteract = performance.now();
  const control = new HandControl();
  let tracker: Tracker | null = null;
  let starting = false;
  let mode: Mode | 'searching' = 'none';

  // Drag to turn (and tilt with a mouse; touch keeps vertical moves for scrolling the page)
  let drag: { id: number; x: number; y: number; type: string } | null = null;
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('[data-preview]')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType };
    vel = 0;
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = (e.clientX - drag.x) * 0.0105;
    const dy = (e.clientY - drag.y) * 0.006;
    drag.x = e.clientX;
    drag.y = e.clientY;
    t.yaw += dx;
    vel = dx;
    if (drag.type === 'mouse') t.tilt = Math.max(-0.55, Math.min(0.55, t.tilt + dy));
    lastInteract = performance.now();
  });
  const release = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    lastInteract = performance.now();
  };
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);

  view.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? Math.PI / 4 : Math.PI / 10;
    let used = true;
    if (e.key === 'ArrowLeft') t.yaw -= step;
    else if (e.key === 'ArrowRight') t.yaw += step;
    else if (e.key === 'ArrowUp') t.tilt = Math.max(-0.55, t.tilt - 0.15);
    else if (e.key === 'ArrowDown') t.tilt = Math.min(0.55, t.tilt + 0.15);
    else if (e.key === '+' || e.key === '=') t.zoom = Math.min(1, t.zoom + 0.25);
    else if (e.key === '-' || e.key === '_') t.zoom = Math.max(0, t.zoom - 0.25);
    else if (e.key === 'Home') { t.yaw = Math.round((t.yaw - START_YAW) / (Math.PI * 2)) * Math.PI * 2 + START_YAW; t.tilt = 0; t.zoom = 0; }
    else used = false;
    if (used) {
      e.preventDefault();
      vel = 0;
      lastInteract = performance.now();
    }
  });

  // Camera preview: the tracked hand as a few fine lines and dots over a quiet grey picture
  const octx = overlay.getContext('2d')!;
  let CONN: [number, number][] = [];
  const drawHand = (lm: { x: number; y: number }[] | null, zooming: boolean) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(overlay.clientWidth * dpr), h = Math.round(overlay.clientHeight * dpr);
    if (overlay.width !== w || overlay.height !== h) { overlay.width = w; overlay.height = h; }
    octx.clearRect(0, 0, w, h);
    if (!lm || !tracker) return;
    // Match the video's object-fit: cover, mirrored
    const vw = tracker.video.videoWidth || 4, vh = tracker.video.videoHeight || 3;
    const s = Math.max(w / vw, h / vh);
    const ox = (w - vw * s) / 2, oy = (h - vh * s) / 2;
    const P = (i: number) => [w - (ox + lm[i].x * vw * s), oy + lm[i].y * vh * s] as const;
    octx.lineCap = 'round';
    octx.lineWidth = 1.2 * dpr;
    octx.strokeStyle = 'rgba(238,240,244,0.78)';
    octx.beginPath();
    for (const [a, b] of CONN) {
      const [x1, y1] = P(a), [x2, y2] = P(b);
      octx.moveTo(x1, y1);
      octx.lineTo(x2, y2);
    }
    octx.stroke();
    for (let i = 0; i < lm.length; i++) {
      const tip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      const [x, y] = P(i);
      octx.fillStyle = zooming && (i === 4 || i === 8) ? '#ffd23f' : '#eef0f4';
      octx.beginPath();
      octx.arc(x, y, (tip ? 2.6 : 1.5) * dpr, 0, Math.PI * 2);
      octx.fill();
    }
    if (zooming) {
      const [x1, y1] = P(4), [x2, y2] = P(8);
      octx.strokeStyle = '#ffd23f';
      octx.lineWidth = 1.6 * dpr;
      octx.beginPath();
      octx.moveTo(x1, y1);
      octx.lineTo(x2, y2);
      octx.stroke();
    }
  };

  const showMode = (m: Mode | 'searching') => {
    if (m === mode) return;
    mode = m;
    if (m === 'turn') setStatus('Hand found', 'turn');
    else if (m === 'zoom') setStatus('Pinch found. Spread your fingers to zoom', 'zoom');
    else if (m === 'searching' || m === 'none') setStatus('Show your open hand to the camera', 'searching');
  };

  const stopCamera = (why: 'button' | 'away' | 'hidden') => {
    if (!tracker) return;
    tracker.stop();
    tracker.video.remove();
    tracker = null;
    control.reset();
    t.tilt = 0;
    preview.hidden = true;
    help.hidden = true;
    root.classList.remove('has-preview');
    drawHand(null, false);
    mode = 'none';
    camBtn.textContent = 'Turn on the camera';
    camBtn.classList.replace('btn-ghost', 'btn-primary');
    camBtn.setAttribute('aria-pressed', 'false');
    setStatus(why === 'button' ? 'Camera off. ' + idleText : 'The camera turned off when you left. Turn it on again any time.');
    noteText.textContent = 'The camera picture stayed on this device. Nothing was recorded or sent.';
    lastInteract = performance.now();
  };

  const startCamera = async () => {
    if (tracker || starting) return;
    starting = true;
    camBtn.setAttribute('aria-busy', 'true');
    camBtn.textContent = 'Starting the camera…';
    setStatus('Allow the camera when your browser asks', 'searching');
    try {
      const mod = await import('./hand/tracker');
      CONN = mod.CONNECTIONS;
      const tr = await mod.startTracker((step) => {
        if (step === 'camera') setStatus('Loading the hand tracker…', 'searching');
      });
      // The visitor may have scrolled away while it loaded
      if (!onScreen || document.hidden) {
        tr.stop();
        throw Object.assign(new Error('left'), { reason: 'left' });
      }
      tracker = tr;
      preview.prepend(tr.video);
      preview.hidden = false;
      help.hidden = false;
      root.classList.add('has-preview');
      camBtn.textContent = 'Turn off the camera';
      camBtn.classList.replace('btn-primary', 'btn-ghost');
      camBtn.setAttribute('aria-pressed', 'true');
      noteText.textContent = 'The camera picture stays on this device. It is never recorded or sent anywhere.';
      mode = 'none';
      showMode('searching');
      vel = 0;
    } catch (err) {
      const reason = (err as { reason?: string }).reason;
      camBtn.textContent = 'Turn on the camera';
      if (reason === 'left') setStatus(idleText);
      else {
        const msg =
          reason === 'denied' ? 'The camera is blocked, so drag the bottle or use the arrow keys to turn it.'
          : reason === 'missing' ? 'No camera found, so drag the bottle or use the arrow keys to turn it.'
          : reason === 'busy' ? 'Another app is using the camera. Close it and try again, or drag the bottle.'
          : reason === 'model' ? 'The hand tracker could not load. Drag the bottle or use the arrow keys instead.'
          : 'The camera could not start here. Drag the bottle or use the arrow keys instead.';
        setStatus(msg, 'error');
        if (reason !== 'denied' && reason !== 'missing') console.warn('[lab] hand: camera unavailable', err);
      }
    } finally {
      starting = false;
      camBtn.removeAttribute('aria-busy');
    }
  };
  camBtn.addEventListener('click', () => (tracker ? stopCamera('button') : void startCamera()));

  // Render loop: only while the exhibit is on screen and the tab is visible
  let raf = 0, last = performance.now(), onScreen = true;
  let frames = 0, fpsFrom = 0, dprLowered = false;
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    if (tracker) {
      const res = tracker.detect(now);
      if (res) {
        const m = control.update(res.gesture, now, t);
        showMode(m === 'none' ? 'searching' : m);
        drawHand(res.landmarks, m === 'zoom');
        if (m !== 'none') lastInteract = now;
      }
    } else if (!drag) {
      t.yaw += vel;
      vel *= 0.93;
      if (Math.abs(vel) < 1e-4) vel = 0;
      // Slow idle turn after a pause, never with reduced motion; the tilt settles back as it starts
      if (!ctx.reduced && !ctx.still && now - lastInteract > 3200) {
        t.yaw += 0.22 * dt;
        t.tilt *= 1 - Math.min(1, dt * 0.8);
      }
    }
    const lift = ctx.reduced || ctx.still ? 0 : Math.sin(now / 1000 * (Math.PI * 2 / 6.5)) * 0.035;
    scene.render({ yaw: yaw.step(t.yaw, dt), tilt: tilt.step(t.tilt, dt), zoom: Math.max(0, Math.min(1, zoom.step(t.zoom, dt))), lift });
    // Weak GPU: if the first two seconds run under 45 fps, draw fewer pixels
    if (!dprLowered) {
      if (!fpsFrom) fpsFrom = now;
      frames++;
      if (now - fpsFrom > 2000) {
        dprLowered = true;
        if ((frames * 1000) / (now - fpsFrom) < 45) scene.setDpr(1.25);
      }
    }
    view.dataset.yaw = yaw.x.toFixed(3);
    view.dataset.zoom = zoom.x.toFixed(3);
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    const should = onScreen && !document.hidden;
    if (should && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!should && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  onVisible(view, (v) => {
    onScreen = v;
    if (!v) stopCamera('away');
    run();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopCamera('hidden');
    run();
  });
  run();
}
