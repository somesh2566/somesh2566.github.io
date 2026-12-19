// "A room you can walk around": a hotel-lounge corner as Gaussian splats, drawn by Spark (three.js).
// init() only wires the poster and the "Step inside" button. three.js, Spark (~1 MB) and the scene file load on
// that click, with real byte progress. Then a slow camera move settles on the room (skipped with reduced motion).
// Controls: drag to orbit, wheel (after clicking in) / ctrl+wheel / pinch to move closer, double-click to walk to
// a spot, arrow keys and Page Up/Down when the canvas has focus. Rendering stops when the camera is still, when the
// stage is off-screen and when the tab is hidden.
import { onVisible, type DemoCtx } from './boot';

const SCENE_URL = '/lab/splat/lounge.spz';

// Plan of the room (metres, y up). Keeps the camera on the open side of the two walls.
const WALL_X = -2.3; // left wall
const WALL_Z = -1.55; // back wall
const HOME = { az: 0.24, pol: 1.3, r: 3.95, tx: 0.15, ty: 0.98, tz: -0.55 };
const START = { az: 0.95, pol: 1.16, r: 4.55, tx: 0.3, ty: 0.85, tz: -0.4 };
const LIM = { az: [-0.5, 1.32], pol: [1.02, 1.52], r: [1.15, 4.6], tx: [-1.7, 1.8], ty: [0.3, 1.3], tz: [-1.15, 0.9] } as const;
type Pose = typeof HOME;
type Key = keyof Pose;
const KEYS = Object.keys(HOME) as Key[];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function init(stage: HTMLElement, ctx: DemoCtx) {
  const root = stage.querySelector<HTMLElement>('.sp');
  const canvas = stage.querySelector<HTMLCanvasElement>('.sp-canvas');
  const btn = stage.querySelector<HTMLButtonElement>('.sp-go');
  const gate = stage.querySelector<HTMLElement>('.sp-gate');
  const load = stage.querySelector<HTMLElement>('.sp-load');
  const loadText = stage.querySelector<HTMLElement>('.sp-load-text');
  const track = stage.querySelector<HTMLElement>('.sp-track');
  const hint = stage.querySelector<HTMLElement>('.sp-hint');
  const fallback = stage.querySelector<HTMLElement>('.sp-fallback');
  if (!root || !canvas || !btn || !gate || !load || !loadText || !track || !hint || !fallback) return;

  // 'none': no WebGL2. 'soft': WebGL2 drawn on the CPU (SwiftShader, llvmpipe, Basic Render Driver),
  // far too slow for half a million splats. Both keep the poster.
  const gl = (() => {
    try {
      const c = document.createElement('canvas').getContext('webgl2');
      if (!c) return 'none';
      const info = c.getExtension('WEBGL_debug_renderer_info');
      const name = String(info ? c.getParameter(info.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER));
      c.getExtension('WEBGL_lose_context')?.loseContext();
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) ? 'soft' : 'gpu';
    } catch {
      return 'none';
    }
  })();
  if (gl !== 'gpu') {
    gate.hidden = true;
    if (gl === 'soft') fallback.textContent = 'This browser is drawing without a graphics card, so here is a still of the room.';
    fallback.hidden = false;
    return;
  }

  gate.hidden = false;

  const setProgress = (p: number, text: string) => {
    track.style.setProperty('--p', String(clamp(p, 0, 1)));
    track.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    loadText.textContent = text;
  };

  const fail = (err: unknown) => {
    console.warn('[lab] splat could not start', err);
    load.hidden = true;
    root.classList.remove('sp-live');
    canvas.hidden = true;
    fallback.textContent = 'The 3D room could not load here, so here is a still of it.';
    fallback.hidden = false;
  };

  btn.addEventListener(
    'click',
    () => {
      const hadFocus = document.activeElement === btn;
      gate.hidden = true;
      load.hidden = false;
      setProgress(0.02, 'Loading the room');
      start(hadFocus).catch(fail);
    },
    { once: true },
  );

  async function fetchScene(onProgress: (p: number) => void): Promise<Uint8Array> {
    const res = await fetch(SCENE_URL);
    if (!res.ok || !res.body) throw new Error(`scene ${res.status}`);
    const total = +(res.headers.get('content-length') || 0) || +(root!.dataset.bytes || 0);
    const reader = res.body.getReader();
    const parts: Uint8Array[] = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      if (total) onProgress(Math.min(1, got / total));
    }
    const out = new Uint8Array(got);
    let o = 0;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }

  async function start(hadFocus: boolean) {
    let engineReady = false;
    let fileP = 0;
    const report = () => {
      const p = 0.04 + fileP * 0.86 + (engineReady ? 0.04 : 0);
      setProgress(p, `Loading the room, ${Math.round(p * 100)}%`);
    };
    const [THREE, SPARK, bytes] = await Promise.all([
      import('three'),
      import('@sparkjsdev/spark').then((m) => {
        engineReady = true;
        report();
        return m;
      }),
      fetchScene((p) => {
        fileP = p;
        report();
      }),
    ]);
    setProgress(0.94, 'Setting up the room');

    // ---------- renderer and scene ----------
    canvas!.hidden = false;
    const renderer = new THREE.WebGLRenderer({ canvas: canvas!, antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.debug.checkShaderErrors = false; // Spark's shaders are known-good; skip the slow per-program check
    const maxDpr = ctx.coarse ? 1.5 : 2;
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    if ((navigator.hardwareConcurrency || 8) <= 4) dpr = Math.min(dpr, 1.25);
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1.5, 0.05, 60);
    let raf = 0;
    let ready = false;
    let visible = true;
    const kick = () => {
      if (ready && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const spark = new SPARK.SparkRenderer({ renderer, onDirty: () => kick() });
    scene.add(spark);
    const mesh = new SPARK.SplatMesh({ fileBytes: bytes, fileName: 'lounge.spz', raycastable: true });
    await mesh.initialized;
    scene.add(mesh);

    // ---------- camera rig ----------
    const cur: Pose = { ...(ctx.reduced ? HOME : START) };
    const goal: Pose = { ...HOME };
    let intro: { t0: number; dur: number } | null = ctx.reduced ? null : { t0: performance.now() + 250, dur: 4600 };
    let touched = false;
    let portraitBoost = 1;

    const place = (p: Pose) => {
      const s = Math.sin(p.pol);
      let r = p.r * portraitBoost;
      // Stay in front of the walls: shorten the arm if it would poke through one.
      for (let i = 0; i < 12; i++) {
        const x = p.tx + r * s * Math.sin(p.az);
        const z = p.tz + r * s * Math.cos(p.az);
        if (x > WALL_X + 0.35 && z > WALL_Z + 0.5) break;
        r *= 0.9;
      }
      camera.position.set(p.tx + r * s * Math.sin(p.az), p.ty + r * Math.cos(p.pol), p.tz + r * s * Math.cos(p.az));
      camera.lookAt(p.tx, p.ty, p.tz);
    };
    const clampGoal = () => {
      for (const k of KEYS) goal[k] = clamp(goal[k], LIM[k][0], LIM[k][1]);
    };
    const interact = () => {
      if (intro) {
        intro = null;
        Object.assign(goal, cur);
      }
      if (!touched) {
        touched = true;
        hint!.classList.add('quiet');
      }
      kick();
    };

    // ---------- sizing ----------
    const resize = () => {
      const w = canvas!.clientWidth, h = canvas!.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      // Keep roughly a 70 degree horizontal view; on tall phone stages cap the vertical angle and step back.
      const vfov = (2 * Math.atan(Math.tan((70 * Math.PI) / 360) / aspect) * 180) / Math.PI;
      camera.fov = clamp(vfov, 44, 64);
      portraitBoost = aspect < 1 ? 1.18 : 1;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      kick();
    };
    new ResizeObserver(resize).observe(canvas!);

    // ---------- input ----------
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    let engaged = false;
    canvas!.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas!.setPointerCapture(e.pointerId);
      canvas!.classList.add('dragging');
      engaged = true;
      interact();
    });
    canvas!.addEventListener('pointermove', (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pointers.size === 1) {
        const k = 3.2 / Math.max(320, canvas!.clientWidth);
        goal.az -= dx * k;
        goal.pol -= dy * k * 0.7;
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) goal.r *= pinch / d;
        pinch = d;
      }
      clampGoal();
      kick();
    });
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = 0;
      if (!pointers.size) canvas!.classList.remove('dragging');
    };
    canvas!.addEventListener('pointerup', up);
    canvas!.addEventListener('pointercancel', up);
    canvas!.addEventListener('pointerleave', () => {
      if (!pointers.size) engaged = false;
    });
    canvas!.addEventListener('blur', () => (engaged = false));
    // The page keeps scrolling over the room until the visitor clicks into it (or pinches / ctrl+scrolls).
    canvas!.addEventListener(
      'wheel',
      (e) => {
        if (!engaged && !e.ctrlKey) return;
        e.preventDefault();
        e.stopPropagation(); // keep the page's smooth scroller out of it
        goal.r *= Math.exp(clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.01 : 0.0016));
        clampGoal();
        interact();
      },
      { passive: false },
    );

    const raycaster = new THREE.Raycaster();
    canvas!.addEventListener('dblclick', (e) => {
      const rect = canvas!.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObject(mesh, false)[0];
      if (!hit) return;
      interact();
      goal.tx = hit.point.x;
      goal.ty = clamp(hit.point.y, 0.45, 1.15);
      goal.tz = hit.point.z;
      goal.r = Math.max(LIM.r[0], goal.r * 0.62);
      clampGoal();
    });

    canvas!.addEventListener('keydown', (e) => {
      let used = true;
      switch (e.key) {
        case 'ArrowLeft': goal.az -= 0.13; break;
        case 'ArrowRight': goal.az += 0.13; break;
        case 'ArrowUp': case '+': case '=': goal.r *= 0.86; break;
        case 'ArrowDown': case '-': goal.r *= 1.16; break;
        case 'PageUp': goal.pol -= 0.07; break;
        case 'PageDown': goal.pol += 0.07; break;
        case 'Home': Object.assign(goal, HOME); break;
        default: used = false;
      }
      if (!used) return;
      e.preventDefault();
      interact();
      clampGoal();
    });

    // ---------- loop ----------
    let last = performance.now();
    let still = 0;
    let slow = 0;
    let frames = 0;
    let fpsT0 = performance.now();
    const prev = { ...cur };
    let drawn = 0; // total frames drawn, read by the test script
    function frame(now: number) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (intro) {
        const t = clamp((now - intro.t0) / intro.dur, 0, 1);
        const e = ease(t);
        for (const k of KEYS) cur[k] = START[k] + (HOME[k] - START[k]) * e;
        if (t >= 1) {
          intro = null;
          Object.assign(goal, HOME);
        }
      } else {
        const a = 1 - Math.exp(-dt * 7.5);
        for (const k of KEYS) cur[k] += (goal[k] - cur[k]) * a;
      }
      let moved = 0;
      for (const k of KEYS) {
        moved = Math.max(moved, Math.abs(cur[k] - prev[k]));
        prev[k] = cur[k];
      }
      place(cur);
      renderer.render(scene, camera);
      frames++;
      drawn++;
      // Adaptive resolution: step the pixel ratio down while moving if frames run long.
      if (moved > 1e-4 && dt > 1 / 42) slow++;
      else slow = Math.max(0, slow - 1);
      if (slow > 40 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25);
        renderer.setPixelRatio(dpr);
        resize();
        slow = 0;
      }
      if (now - fpsT0 > 1000) {
        stage.dataset.fps = String(Math.round((frames * 1000) / (now - fpsT0)));
        stage.dataset.dpr = String(dpr);
        stage.dataset.drawn = String(drawn);
        frames = 0;
        fpsT0 = now;
      }
      still = moved > 1e-5 || intro ? 0 : still + 1;
      // Keep drawing a little after the camera settles so Spark's depth sort catches up.
      if (still < 75) kick();
    }

    onVisible(stage, (v) => {
      visible = v;
      if (v) {
        last = performance.now();
        kick();
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!document.hidden) {
        last = performance.now();
        kick();
      }
    });

    resize();
    place(cur);
    renderer.render(scene, camera);
    // Reveal once Spark has had a few frames to sort the splats.
    await new Promise((r) => setTimeout(r, 160));
    setProgress(1, 'Ready');
    root!.classList.add('sp-live');
    load.hidden = true;
    hint!.hidden = false;
    if (hadFocus) canvas!.focus({ preventScroll: true });
    last = performance.now();
    ready = true;
    kick();
  }
}
