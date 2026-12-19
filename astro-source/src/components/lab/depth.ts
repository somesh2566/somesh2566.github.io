// "A photo with real depth" (key: depth, exhibit #depth-photo).
// A flat photograph plus an offline depth map (scripts/depth-build.mjs) rendered in raw WebGL2: every pixel ray-marches
// through the depth field (parallax occlusion), so near things slide over far things with correct overlap. Where the
// view opens a gap behind an edge, the shader shows a "back" layer that the build painted in from the far side, instead
// of stretching the edge like rubber. Subtle depth of field follows the pointer; a gentle drift runs when idle.
import type { DemoCtx } from './boot';
import { onVisible } from './boot';

type Shot = { name: string; caption: string; alt: string; author: string };
type Look = {
  pivot: number; // depth that stays still while the view moves (0 far .. 1 near)
  focus: number; // resting depth-of-field focus
  cx: number; // horizontal centre of the view when the stage is narrower than the photo (phones)
  haze: [number, number, number]; // atmospheric tint for the far distance (sRGB)
  hazeAmt: number;
  strength: number;
};
const LOOKS: Record<string, Look> = {
  'terrace-lanterns': { pivot: 0.32, focus: 0.45, cx: 0.55, haze: [0.86, 0.92, 0.98], hazeAmt: 0.07, strength: 1 },
  'room-wine-view': { pivot: 0.42, focus: 0.75, cx: 0.4, haze: [0.9, 0.92, 0.94], hazeAmt: 0.06, strength: 0.95 },
  'terrace-sea-tables': { pivot: 0.4, focus: 0.7, cx: 0.5, haze: [0.9, 0.93, 0.97], hazeAmt: 0.06, strength: 0.9 },
};
const DEFAULT_LOOK: Look = { pivot: 0.4, focus: 0.6, cx: 0.5, haze: [0.9, 0.92, 0.95], hazeAmt: 0.05, strength: 0.9 };

const IMG_ASPECT = 1.5; // every photo is built at exactly 3:2
const DEPTH_W = 1200;
const DEPTH_H = 800;
const MAX_SHIFT = 0.03; // nearest vs farthest travel at full tilt, as a fraction of photo width: a window, not a wobble
const Y_SHARE = 0.6; // vertical range relative to horizontal
const ZOOM_MAX = 0.02; // gentle dolly used by the idle drift
const IDLE_MS = 2600;
const DOF = 0.8; // mip levels of blur per unit of depth away from focus (capped in the shader)

const VERT = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = P[gl_VertexID];
  vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uF0, uB0, uD0, uF1, uB1, uD1;
uniform vec2 uC0, uC1;       // view centre in photo uv, per scene
uniform vec2 uHalf;          // half of the visible photo, in uv
uniform vec2 uOff;           // parallax offset (photo uv per unit of depth)
uniform float uZoom;
uniform vec2 uPiv;           // pivot depth, scene 0 / 1
uniform vec2 uFocus;         // resting depth-of-field focus, scene 0 / 1
uniform vec2 uFocusUv;       // where the pointer is (screen 0..1); focus pulls to the depth there
uniform float uFocusMix;     // 0 = resting focus, 1 = focus under the pointer
uniform int uSteps;
uniform float uDof;
uniform float uBaseLod;
uniform float uBackLod;      // log2(front width / back width)
uniform vec4 uHaze0, uHaze1; // linear rgb + amount
uniform float uMix;          // 1 = only scene 0
uniform float uDepthView;
uniform vec2 uTexel;

// The source point that lands on screen point p when it sits at depth t.
vec2 srcAt(vec2 p, vec2 c, float piv, float t) {
  float k = t - piv;
  return (p - uOff * k + c * (uZoom * k)) / (1.0 + uZoom * k);
}

vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }

vec4 scene(sampler2D F, sampler2D B, sampler2D D, vec2 c, float piv, float rest, vec4 haze) {
  vec2 p = c + (vUv - 0.5) * 2.0 * uHalf;
  // A blurred depth sample (mip 4) under the pointer gives a calm focus pull without any CPU read-back.
  float focus = mix(rest, textureLod(D, c + (uFocusUv - 0.5) * 2.0 * uHalf, 4.0).r, uFocusMix);
  // March from the nearest possible depth to the farthest; the first surface met wins (correct occlusion).
  float t = 1.0;
  float tPrev = 1.0;
  float d = textureLod(D, srcAt(p, c, piv, t), 0.0).r;
  if (d < t) {
    float dt = 1.0 / float(uSteps);
    for (int i = 1; i <= 64; i++) {
      tPrev = t;
      t = max(0.0, 1.0 - float(i) * dt);
      d = textureLod(D, srcAt(p, c, piv, t), 0.0).r;
      if (d >= t || i >= uSteps) break;
    }
    float lo = t, hi = tPrev;
    for (int j = 0; j < 6; j++) {
      float m = 0.5 * (lo + hi);
      if (textureLod(D, srcAt(p, c, piv, m), 0.0).r >= m) lo = m; else hi = m;
    }
    t = lo;
  }
  vec2 x = srcAt(p, c, piv, t);
  float df = textureLod(D, x, 0.0).r;

  // How much this spot is being stretched: det(I + disp * grad(depth)). Above ~1.3 we are looking into a gap.
  vec2 e = uTexel * 1.5;
  vec2 g = vec2(
    textureLod(D, x + vec2(e.x, 0.0), 0.0).r - textureLod(D, x - vec2(e.x, 0.0), 0.0).r,
    textureLod(D, x + vec2(0.0, e.y), 0.0).r - textureLod(D, x - vec2(0.0, e.y), 0.0).r
  ) / (2.0 * e);
  vec2 disp = uOff + (x - c) * uZoom;
  float w = smoothstep(1.5, 2.5, 1.0 + dot(disp, g));

  vec3 col = toLin(textureLod(F, x, uBaseLod + min(abs(df - focus) * uDof, 0.6)).rgb);
  float dOut = df;
  if (w > 0.001) {
    // Fill the gap with the painted-in background layer, placed at its own (far) depth.
    vec2 xb = x;
    float db = df;
    for (int k = 0; k < 4; k++) { db = textureLod(D, xb, 0.0).g; xb = srcAt(p, c, piv, db); }
    vec3 cb = toLin(textureLod(B, xb, max(0.0, uBaseLod - uBackLod) + min(abs(db - focus) * uDof, 0.6)).rgb);
    col = mix(col, cb, w);
    dOut = mix(df, db, w);
  }
  float far = 1.0 - dOut;
  col = mix(col, haze.rgb, haze.a * far * far * far);
  return vec4(col, dOut);
}

vec3 toSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec4 a = scene(uF0, uB0, uD0, uC0, uPiv.x, uFocus.x, uHaze0);
  if (uMix < 0.999) {
    vec4 b = scene(uF1, uB1, uD1, uC1, uPiv.y, uFocus.y, uHaze1);
    a = mix(b, a, uMix);
  }
  vec3 photo = toSrgb(a.rgb);
  vec3 depthMap = vec3(pow(a.a, 0.85));
  outColor = vec4(mix(photo, depthMap, uDepthView), 1.0);
}`;

type Scene = {
  i: number;
  look: Look;
  front: WebGLTexture;
  back: WebGLTexture;
  depth: WebGLTexture;
  frontW: number;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const damp = (cur: number, target: number, lambda: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  const fig = stage.querySelector<HTMLElement>('.dp');
  const box = stage.querySelector<HTMLElement>('.dp-stage');
  const canvas = stage.querySelector<HTMLCanvasElement>('.dp-canvas');
  const poster = stage.querySelector<HTMLImageElement>('.dp-poster');
  if (!fig || !box || !canvas || !poster) return;
  const note = stage.querySelector<HTMLElement>('.dp-note');
  const title = stage.querySelector<HTMLElement>('.dp-title');
  const author = stage.querySelector<HTMLElement>('.dp-author');
  const hint = stage.querySelector<HTMLElement>('.dp-hint');
  const thumbs = Array.from(stage.querySelectorAll<HTMLButtonElement>('.dp-thumb'));
  const toggle = stage.querySelector<HTMLButtonElement>('.dp-toggle');
  const tiltBtn = stage.querySelector<HTMLButtonElement>('.dp-tilt');
  const shots: Shot[] = JSON.parse(fig.dataset.shots || '[]');
  if (!shots.length) return;

  const say = (t: string) => { if (hint) hint.textContent = t; };
  const fail = () => {
    canvas.classList.remove('is-live');
    canvas.tabIndex = -1;
    poster?.removeAttribute('aria-hidden');
    if (note) note.hidden = false;
    fig.classList.add('is-flat'); // controls hide: the poster photograph and caption stay
    say('');
  };

  // preserveDrawingBuffer keeps the last frame for screenshots, print and the compositor while the loop is paused.
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) { fail(); return; }

  // ---------- quality ----------
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  const nav = navigator as Navigator & { deviceMemory?: number };
  // A software renderer (no GPU) draws at half resolution and only when the visitor moves it: no idle drift.
  const weak = software || (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
  const dprCap = software ? 1 : weak || ctx.coarse ? 1.5 : 2;
  let quality = software ? 0.5 : 1; // scales the drawing buffer; lowered if frames run long

  // ---------- program ----------
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const prog = gl.createProgram()!;
  try {
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  } catch (err) {
    console.warn('[lab] depth shader', err);
    fail();
    return;
  }
  gl.useProgram(prog);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const U: Record<string, WebGLUniformLocation | null> = {};
  for (const n of ['uF0', 'uB0', 'uD0', 'uF1', 'uB1', 'uD1', 'uC0', 'uC1', 'uHalf', 'uOff', 'uZoom', 'uPiv', 'uFocus', 'uFocusUv', 'uFocusMix', 'uSteps', 'uDof', 'uBaseLod', 'uBackLod', 'uHaze0', 'uHaze1', 'uMix', 'uDepthView', 'uTexel'])
    U[n] = gl.getUniformLocation(prog, n);
  ['uF0', 'uB0', 'uD0', 'uF1', 'uB1', 'uD1'].forEach((n, i) => gl.uniform1i(U[n], i));
  gl.uniform2f(U.uTexel, 1 / DEPTH_W, 1 / DEPTH_H);
  gl.uniform1f(U.uDof, DOF);

  // ---------- textures ----------
  const bitmap = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  };
  // Plain RGBA8 for every texture (colour is linearised in the shader): an SRGB8 target makes some drivers
  // copy the bitmap back through the CPU.
  const upload = (bmp: ImageBitmap, mips: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mips && !software) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  };
  const urls = (i: number) => {
    const name = shots[i].name;
    // Small screens get the 900 px photo only when the drawing buffer is small enough not to need more.
    const r = box.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const big = Math.max(r.width, r.height * IMG_ASPECT) * dpr > 1000 || !r.width;
    // Reuse whichever size the poster already downloaded for this photo, so nothing is fetched twice.
    const had = poster.currentSrc.match(new RegExp(`/lab/depth/${name}-(900|1800)\\.webp`));
    const size = had ? had[1] : big ? 1800 : 900;
    return [`/lab/depth/${name}-${size}.webp`, `/lab/depth/${name}-back.webp`, `/lab/depth/${name}-depth.webp`];
  };
  // Hovering or focusing a thumbnail warms the HTTP cache only; textures are made when a photo is chosen.
  const warmed = new Set<number>();
  const prefetch = (i: number) => {
    if (warmed.has(i)) return;
    warmed.add(i);
    urls(i).forEach((u) => fetch(u).then((r) => r.blob()).catch(() => warmed.delete(i)));
  };
  const cache = new Map<number, Promise<Scene>>();
  const dispose = (sc: Scene) => {
    gl.deleteTexture(sc.front);
    gl.deleteTexture(sc.back);
    gl.deleteTexture(sc.depth);
    cache.delete(sc.i);
  };
  const load = (i: number) => {
    let p = cache.get(i);
    if (!p) {
      const name = shots[i].name;
      p = Promise.all(urls(i).map(bitmap)).then(([f, b, d]) => {
        const sc: Scene = {
          i,
          look: LOOKS[name] ?? DEFAULT_LOOK,
          front: upload(f, true),
          back: upload(b, true),
          depth: upload(d, true),
          frontW: f.width,
        };
        f.close(); b.close(); d.close();
        return sc;
      });
      p.catch(() => cache.delete(i));
      cache.set(i, p);
    }
    return p;
  };

  // ---------- state ----------
  let cur: Scene | null = null;
  let prev: Scene | null = null;
  let mix = 1;
  let depthView = 0;
  let depthTarget = 0;
  const target = { x: 0, y: 0 };
  const pos = { x: 0, y: 0 };
  let zoom = 0;
  const focusUv = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let focusMix = 0;
  let lastInput = -1e9; // performance.now() of the last visitor input
  let pointerFocus = false;
  let driftT = 0;
  let visible = false;
  let raf = 0;
  let last = 0;
  let frames = 0;
  let warm = 0; // frames since the loop (re)started; timing is ignored while warming up
  let avgMs = 16.7;
  let disposed = false;

  const view = { hw: 0.5, hh: 0.5, c0x: 0.5, c0y: 0.5, c1x: 0.5, c1y: 0.5, baseLod: 0 };
  const centreFor = (look: Look, hw: number, hh: number, mx: number, my: number) => ({
    x: clamp(look.cx, hw + mx, 1 - hw - mx),
    y: clamp(0.5, hh + my, 1 - hh - my),
  });
  const layout = () => {
    const w = canvas.width || 1;
    const h = canvas.height || 1;
    const a = w / h;
    let fw = 1, fh = 1;
    if (a > IMG_ASPECT) fh = IMG_ASPECT / a;
    else fw = a / IMG_ASPECT;
    const look = cur?.look ?? DEFAULT_LOOK;
    const k = Math.max(look.pivot, 1 - look.pivot);
    const mx = (MAX_SHIFT * look.strength + ZOOM_MAX * 0.5) * k + 0.002;
    const my = (MAX_SHIFT * Y_SHARE * IMG_ASPECT * look.strength + ZOOM_MAX * 0.5) * k + 0.002;
    const s = Math.min((1 - 2 * mx) / fw, (1 - 2 * my) / fh, 1);
    const fw0 = fw;
    fw *= s;
    fh *= s;
    view.hw = fw / 2;
    view.hh = fh / 2;
    const c0 = centreFor(look, view.hw, view.hh, mx, my);
    view.c0x = c0.x; view.c0y = c0.y;
    if (prev) {
      const c1 = centreFor(prev.look, view.hw, view.hh, mx, my);
      view.c1x = c1.x; view.c1y = c1.y;
    }
    const texW = cur?.frontW ?? 1800;
    view.baseLod = Math.max(0, Math.log2((texW * fw) / w) - 0.4); // slight sharpening bias, like the browser's own downscale
    // Match the no-JS poster to the canvas framing so the hand-over is seamless.
    poster.style.objectPosition = fw0 < 0.999 ? `${(((c0.x - fw0 / 2) / (1 - fw0)) * 100).toFixed(2)}% 50%` : '50% 50%';
    poster.style.transform = `scale(${(1 / s).toFixed(4)})`;
  };

  const resize = () => {
    const r = box.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap) * quality;
    const w = Math.max(2, Math.round(r.width * dpr));
    const h = Math.max(2, Math.round(r.height * dpr));
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    layout();
    kick();
  };

  const bindScene = (sc: Scene, unit: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, sc.front);
    gl.activeTexture(gl.TEXTURE0 + unit + 1);
    gl.bindTexture(gl.TEXTURE_2D, sc.back);
    gl.activeTexture(gl.TEXTURE0 + unit + 2);
    gl.bindTexture(gl.TEXTURE_2D, sc.depth);
  };
  const haze = (l: Look): [number, number, number, number] => [toLinear(l.haze[0]), toLinear(l.haze[1]), toLinear(l.haze[2]), l.hazeAmt];

  const draw = () => {
    if (!cur) return;
    const look = cur.look;
    const ox = -pos.x * MAX_SHIFT * look.strength;
    const oy = -pos.y * MAX_SHIFT * Y_SHARE * IMG_ASPECT * look.strength;
    const travel = Math.hypot(ox, oy / IMG_ASPECT) * DEPTH_W + zoom * DEPTH_W * 0.5;
    const steps = clamp(Math.ceil(travel * 0.6) + 4, 6, software ? 18 : 40);
    bindScene(cur, 0);
    bindScene(prev ?? cur, 3);
    gl.uniform2f(U.uC0, view.c0x, view.c0y);
    gl.uniform2f(U.uC1, prev ? view.c1x : view.c0x, prev ? view.c1y : view.c0y);
    gl.uniform2f(U.uHalf, view.hw, view.hh);
    gl.uniform2f(U.uOff, ox, oy);
    gl.uniform1f(U.uZoom, zoom);
    gl.uniform2f(U.uPiv, look.pivot, (prev ?? cur).look.pivot);
    gl.uniform2f(U.uFocus, look.focus, (prev ?? cur).look.focus);
    gl.uniform2f(U.uFocusUv, focusUv.x, focusUv.y);
    gl.uniform1f(U.uFocusMix, focusMix);
    gl.uniform1i(U.uSteps, steps);
    gl.uniform1f(U.uBaseLod, view.baseLod);
    gl.uniform1f(U.uBackLod, Math.log2(cur.frontW / DEPTH_W));
    gl.uniform4f(U.uHaze0, ...haze(look));
    gl.uniform4f(U.uHaze1, ...haze((prev ?? cur).look));
    const e = mix * mix * (3 - 2 * mix);
    gl.uniform1f(U.uMix, prev ? e : 1);
    gl.uniform1f(U.uDepthView, depthView * depthView * (3 - 2 * depthView));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---------- input ----------
  const tilt = { on: false, x: 0, y: 0, bx: 0, by: 0, has: false };
  let hovering = false; // a resting mouse keeps its view; the drift only runs when nobody is steering
  const idle = (now: number) => !ctx.reduced && !ctx.still && !software && !tilt.on && !dragging && !hovering && now - lastInput > IDLE_MS;
  const setFocusFromScreen = (sx: number, sy: number) => {
    focusUv.tx = sx;
    focusUv.ty = sy;
    pointerFocus = true;
  };

  let dragging = false;
  let dragId = -1;
  const dragStart = { x: 0, y: 0, tx: 0, ty: 0 };
  const rel = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, w: r.width, h: r.height };
  };
  const hoverMode = !ctx.coarse && !ctx.reduced;
  if (!hoverMode) canvas.classList.add('is-drag');

  canvas.addEventListener('pointerdown', (e) => {
    if (hoverMode && e.pointerType === 'mouse') return;
    dragging = true;
    dragId = e.pointerId;
    dragStart.x = e.clientX;
    dragStart.y = e.clientY;
    dragStart.tx = target.x;
    dragStart.ty = target.y;
    if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
    lastInput = performance.now();
    kick();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = rel(e);
    if (dragging && e.pointerId === dragId) {
      // Drag to turn the view: dragging right swings the near things right.
      target.x = clamp(dragStart.tx - (e.clientX - dragStart.x) / (p.w * 0.4), -1, 1);
      target.y = clamp(dragStart.ty - (e.clientY - dragStart.y) / (p.h * 0.4), -1, 1);
      lastInput = performance.now();
      kick();
    } else if (hoverMode && e.pointerType !== 'touch') {
      hovering = true;
      target.x = clamp(p.x * 2 - 1, -1, 1);
      target.y = clamp(p.y * 2 - 1, -1, 1);
      setFocusFromScreen(p.x, p.y);
      lastInput = performance.now();
      kick();
    }
  });
  const endDrag = (e: PointerEvent) => {
    if (e.pointerId !== dragId) return;
    dragging = false;
    dragId = -1;
    lastInput = performance.now();
    kick();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', (e) => {
    if (!hoverMode || e.pointerType === 'touch' || dragging) return;
    hovering = false;
    target.x = 0;
    target.y = 0;
    pointerFocus = false;
    lastInput = performance.now();
    kick();
  });
  canvas.addEventListener('keydown', (e) => {
    const step = 0.25;
    let used = true;
    if (e.key === 'ArrowLeft') target.x = clamp(target.x - step, -1, 1);
    else if (e.key === 'ArrowRight') target.x = clamp(target.x + step, -1, 1);
    else if (e.key === 'ArrowUp') target.y = clamp(target.y - step, -1, 1);
    else if (e.key === 'ArrowDown') target.y = clamp(target.y + step, -1, 1);
    else if (e.key === 'Home' || e.key === 'Escape') { target.x = 0; target.y = 0; }
    else used = false;
    if (!used) return;
    e.preventDefault();
    lastInput = performance.now() + 4000; // keep a keyboard pose a little longer before the drift returns
    kick();
  });

  // Phone tilt. iOS asks permission (needs a tap); Android sends events straight away.
  const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
  const needsPermission = !!DOE && typeof DOE.requestPermission === 'function';
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.beta == null || e.gamma == null) return;
    const ang = (screen.orientation?.angle ?? 0) % 360;
    let x = e.gamma;
    let y = e.beta;
    if (ang === 90) { x = e.beta; y = -e.gamma; }
    else if (ang === 270 || ang === -90) { x = -e.beta; y = e.gamma; }
    else if (ang === 180) { x = -x; y = -y; }
    if (!tilt.has) { tilt.bx = x; tilt.by = y; tilt.has = true; }
    tilt.x = x;
    tilt.y = y;
    if (!tilt.on) {
      tilt.on = true;
      say('Tilt your phone to look around, or drag across the photo.');
      if (tiltBtn) tiltBtn.hidden = true;
    }
    kick();
  };
  const startTilt = () => window.addEventListener('deviceorientation', onOrient);
  if (ctx.coarse && DOE) {
    // Android sends orientation events straight away; iOS needs a tap on "Use phone tilt" first. Listening is
    // harmless where no events come, and the button hides itself as soon as tilt is working.
    if (!ctx.reduced) startTilt();
    if (needsPermission || ctx.reduced) {
      // With reduced motion tilt is opt-in only.
      if (tiltBtn) {
        tiltBtn.hidden = false;
        tiltBtn.addEventListener('click', async () => {
          try {
            const res = needsPermission ? await DOE.requestPermission!() : 'granted';
            if (res === 'granted') { startTilt(); tiltBtn.hidden = true; say('Tilt your phone to look around, or drag across the photo.'); }
            else say('Phone tilt is off, so drag across the photo instead.');
          } catch {
            say('Phone tilt is not available here, so drag across the photo instead.');
          }
        });
      }
    }
  }

  say(
    ctx.coarse
      ? needsPermission || ctx.reduced ? 'Drag across the photo to look around, or turn on phone tilt.' : 'Drag across the photo to look around.'
      : ctx.reduced
        ? 'Drag across the photo, or focus it and use the arrow keys, to look around.'
        : 'Move your pointer across the photo, or focus it and use the arrow keys.',
  );

  // ---------- photo switcher + depth map ----------
  let showing = 0;
  const select = async (i: number) => {
    if (i === showing && cur) return;
    showing = i;
    thumbs.forEach((b, j) => b.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
    const s = shots[i];
    if (title) title.textContent = `${s.caption}.`;
    if (author) author.textContent = s.author;
    canvas.setAttribute('aria-label', `${s.caption}, shown in 3D. Move the pointer over it, drag it, or use the arrow keys to look around.`);
    poster.alt = s.alt;
    let sc: Scene;
    try {
      sc = await load(i);
    } catch (err) {
      console.warn('[lab] depth photo', err);
      return;
    }
    if (disposed || showing !== i) return;
    if (cur && cur !== sc) {
      if (prev && prev !== sc && prev !== cur) dispose(prev); // switched again mid-fade
      prev = cur;
      mix = 0;
      // Keep the poster (only seen if WebGL is lost) on the same photo, reusing the file already downloaded.
      poster.removeAttribute('srcset');
      poster.src = `/lab/depth/${shots[i].name}-${sc.frontW >= 1800 ? 1800 : 900}.webp`;
    }
    cur = sc;
    layout();
    kick();
  };
  thumbs.forEach((b, i) => {
    b.addEventListener('click', () => select(i));
    b.addEventListener('pointerenter', () => prefetch(i));
    b.addEventListener('focus', () => prefetch(i));
  });
  toggle?.addEventListener('click', () => {
    depthTarget = depthTarget ? 0 : 1;
    toggle.setAttribute('aria-pressed', depthTarget ? 'true' : 'false');
    toggle.textContent = depthTarget ? 'Show the photograph' : 'Show the depth map';
    kick();
  });

  // ---------- loop ----------
  const update = (dt: number, now: number) => {
    if (tilt.on) {
      // Slowly re-centre on however the phone is being held.
      tilt.bx = damp(tilt.bx, tilt.x, 0.25, dt);
      tilt.by = damp(tilt.by, tilt.y, 0.25, dt);
      target.x = clamp(-(tilt.x - tilt.bx) / 16, -1, 1);
      target.y = clamp((tilt.y - tilt.by) / 16, -1, 1);
    }
    let lambda = 5;
    let zTarget = 0;
    if (idle(now)) {
      driftT += dt;
      target.x = 0.62 * Math.sin(driftT * 0.31);
      target.y = 0.38 * Math.sin(driftT * 0.19 + 1.1);
      zTarget = ZOOM_MAX * (0.5 + 0.5 * Math.sin(driftT * 0.13 - 1.2));
      lambda = 1.6;
      pointerFocus = false;
    }
    pos.x = damp(pos.x, target.x, lambda, dt);
    pos.y = damp(pos.y, target.y, lambda, dt);
    zoom = damp(zoom, zTarget, 1.2, dt);
    focusUv.x = damp(focusUv.x, focusUv.tx, 3, dt);
    focusUv.y = damp(focusUv.y, focusUv.ty, 3, dt);
    focusMix = damp(focusMix, pointerFocus ? 1 : 0, 2, dt);
    depthView = ctx.reduced ? depthTarget : clamp(depthView + Math.sign(depthTarget - depthView) * dt / 0.7, 0, 1);
    if (prev) {
      mix = clamp(mix + dt / (ctx.reduced ? 0.25 : 0.8), 0, 1);
      if (mix >= 1) {
        // The faded-out photo's textures are freed; choosing it again re-decodes from the HTTP cache.
        if (prev !== cur) dispose(prev);
        prev = null;
        layout();
      }
    }
  };
  const settled = (now: number) =>
    !idle(now) && !tilt.on && Math.abs(pos.x - target.x) < 1e-4 && Math.abs(pos.y - target.y) < 1e-4 && zoom < 1e-4 &&
    Math.abs(focusUv.x - focusUv.tx) < 1e-3 && Math.abs(focusUv.y - focusUv.ty) < 1e-3 && Math.abs(focusMix - (pointerFocus ? 1 : 0)) < 1e-3 &&
    depthView === depthTarget && !prev;

  const frame = (now: number) => {
    raf = 0;
    if (!visible || document.hidden || disposed) return;
    const dt = Math.min(0.2, last ? (now - last) / 1000 : 1 / 60);
    // Adaptive resolution: if frames keep running long (after a warm-up), draw fewer pixels.
    if (last && cur && !prev) {
      if (++warm > 45) avgMs += (Math.min(now - last, 40) - avgMs) * 0.05;
      if (warm > 120 && avgMs > 26 && quality > 0.55) { quality *= 0.8; warm = 0; avgMs = 16.7; resize(); }
    } else warm = 0;
    last = now;
    update(dt, now);
    draw();
    if (cur && !canvas.classList.contains('is-live')) {
      canvas.classList.add('is-live');
      canvas.tabIndex = 0;
      poster?.setAttribute('aria-hidden', 'true'); // the live canvas now carries the description
    }
    frames++;
    if (settled(now)) last = 0;
    else if (!raf) raf = requestAnimationFrame(frame);
  };
  function kick() {
    if (!raf && visible && !document.hidden && !disposed) raf = requestAnimationFrame(frame);
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    disposed = true;
    fail();
  });
  document.addEventListener('visibilitychange', () => { last = 0; kick(); });
  new ResizeObserver(resize).observe(box);
  onVisible(box, (v) => {
    visible = v;
    last = 0;
    if (v) kick();
  });
  (canvas as HTMLCanvasElement & { __depthFrames?: () => number }).__depthFrames = () => frames;

  resize();
  // Let the poster finish first (it is what the visitor sees until the 3D view fades in), then reuse its file.
  if (!(poster.complete && poster.currentSrc)) {
    poster.loading = 'eager';
    await new Promise<void>((res) => {
      poster.addEventListener('load', () => res(), { once: true });
      poster.addEventListener('error', () => res(), { once: true });
      setTimeout(res, 2500);
    });
  }
  await select(0);
}
