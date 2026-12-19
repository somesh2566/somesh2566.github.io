import type { DemoCtx } from './boot';
import { onVisible } from './boot';
import {
  Renderer, WebGPUBackend, WebGLBackend, BasicNodeLibrary, PerspectiveCamera, Scene, Sprite, PointsNodeMaterial,
  AdditiveBlending, Vector3, Color,
} from 'three/webgpu';
import {
  Fn, instancedArray, instanceIndex, uniform, float, vec3, vec4, hash, sin, cos, mix, smoothstep, exp, dot,
  normalize, abs, fract, floor, step, sqrt, pow, max, min, clamp, uv, varying, modelViewMatrix, select,
} from 'three/tsl';

// "A million points of light": the Vessel Ember Tea bottle builds itself out of ~1M glowing points as the stage scrolls
// into view, and the points scatter where the pointer passes, then settle back. The simulation runs on the graphics
// chip in a TSL compute shader (WebGPU, or WebGL 2 through three's fallback backend). The bottle's triangles come from
// public/lab/particles/bottle.bin (baked by scripts/particles-sample.mjs) and are sampled here, weighted by area.

const FULL = 1 << 20; // 1,048,576
const BIN = '/lab/particles/bottle.bin';

type Sampled = { target: Float32Array; normal: Float32Array };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any; // TSL node (the typings for Fn parameters are loose)

/** WebGPURenderer without the standard node library: this exhibit only uses one node material, so the mesh
 *  materials and lights that WebGPURenderer registers would be dead weight in the chunk. Same WebGL 2 fallback. */
type RendererParams = ConstructorParameters<typeof WebGPUBackend>[0] & { forceWebGL?: boolean; getFallback?: () => unknown };
class LeanRenderer extends Renderer {
  constructor(params: RendererParams) {
    let backend;
    if (params.forceWebGL) backend = new WebGLBackend(params);
    else {
      params.getFallback = () => new WebGLBackend(params);
      backend = new WebGPUBackend(params);
    }
    super(backend, params);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (this as any).library = new BasicNodeLibrary();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (this as any).isWebGPURenderer = true;
  }
}

const fmt = (n: number) => n.toLocaleString('en-GB');

/** Area-weighted samples on the bottle's surface. Sample order is a Weyl sequence over the area CDF, so any prefix
 *  of the buffers is itself an even sample: lowering the count later just draws fewer of them. */
async function sampleBottle(buf: ArrayBuffer, count: number): Promise<Sampled> {
  const dv = new DataView(buf);
  const nV = dv.getUint32(0, true), nT = dv.getUint32(4, true);
  const lo = [0, 1, 2].map((a) => dv.getFloat32(8 + a * 4, true));
  const hi = [0, 1, 2].map((a) => dv.getFloat32(20 + a * 4, true));
  const posBytes = nV * 6, pad = (4 - (posBytes % 4)) % 4;
  const q = new Int16Array(buf, 32, nV * 3);
  const idx = new Uint16Array(buf, 32 + posBytes + pad, nT * 3);
  const part = new Uint8Array(buf, 32 + posBytes + pad + nT * 6, nT);

  // Normalise: bottle 2 units tall, centred on the origin.
  const s = 2 / (hi[1] - lo[1]);
  const ctr = [0, 1, 2].map((a) => (lo[a] + hi[a]) / 2);
  const v = new Float32Array(nV * 3);
  for (let i = 0; i < nV * 3; i++) {
    const a = i % 3;
    v[i] = (lo[a] + ((q[i] + 32767) / 65534) * (hi[a] - lo[a]) - ctr[a]) * s;
  }
  // Area per triangle; inner parts weigh a little less so the outer glass carries the silhouette.
  const weight = [1, 0.55, 1.5, 0.6, 2.2]; // glass, liquid, cap, tube, label
  const cdf = new Float64Array(nT);
  let total = 0;
  for (let t = 0; t < nT; t++) {
    const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2];
    const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    total += 0.5 * Math.hypot(nx, ny, nz) * weight[part[t]];
    cdf[t] = total;
  }
  const target = new Float32Array(count * 4);
  const normal = new Float32Array(count * 4);
  let seed = 0x9e3779b9;
  const rnd = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const PHI = 0.6180339887498949;
  const CHUNK = 1 << 17;
  for (let start = 0; start < count; start += CHUNK) {
    const end = Math.min(count, start + CHUNK);
    for (let i = start; i < end; i++) {
      const u = ((0.5 + i * PHI) % 1) * total;
      let l = 0, r = nT - 1;
      while (l < r) { const m = (l + r) >> 1; if (cdf[m] < u) l = m + 1; else r = m; }
      const t = l;
      const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
      let r1 = rnd(), r2 = rnd();
      if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
      const o = i * 4;
      for (let k = 0; k < 3; k++) target[o + k] = v[a + k] + (v[b + k] - v[a + k]) * r1 + (v[c + k] - v[a + k]) * r2;
      const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2];
      const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const p = part[t];
      target[o + 3] = p + rnd() * 0.999; // part id, plus a per-point random in the fraction
      normal[o] = nx; normal[o + 1] = ny; normal[o + 2] = nz;
      // Build order: the glass rises from the base, the liquid fills it, the label and cap land last.
      const y01 = (target[o + 1] + 1) / 2;
      const jitter = rnd();
      normal[o + 3] = p === 2 ? 0.56 + jitter * 0.12
        : p === 4 ? 0.42 + jitter * 0.14
        : p === 1 ? 0.1 + y01 * 0.32 + jitter * 0.12
        : y01 * 0.48 + jitter * 0.16;
    }
    // Let the page breathe between chunks.
    await new Promise((res) => setTimeout(res, 0));
  }
  return { target, normal };
}

const softwareGPU = (text: string) => /swiftshader|llvmpipe|software|basic render/i.test(text);

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  const root = stage.querySelector<HTMLElement>('.pp');
  if (!root) return;
  const box = root.querySelector<HTMLElement>('.pp-stage')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.pp-canvas')!;
  const meter = root.querySelector<HTMLElement>('.pp-meter')!;
  const replay = root.querySelector<HTMLButtonElement>('.pp-replay');
  const hint = root.querySelector<HTMLElement>('.pp-hint');

  const forceGL = new URLSearchParams(location.search).get('particles') === 'webgl';

  // Probe WebGPU ourselves so a software adapter starts small.
  let soft = false;
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  if (gpu && !forceGL) {
    try {
      const ad = (await gpu.requestAdapter()) as { info?: { description?: string; vendor?: string; architecture?: string; type?: string; isFallbackAdapter?: boolean } } | null;
      const info = ad?.info;
      if (info) soft = !!info.isFallbackAdapter || info.type === 'cpu' || softwareGPU(`${info.description} ${info.vendor} ${info.architecture}`);
    } catch { /* WebGL will be used */ }
  }

  let renderer: LeanRenderer;
  try {
    renderer = new LeanRenderer({ canvas, antialias: false, alpha: false, forceWebGL: forceGL });
    await renderer.init();
  } catch (err) {
    console.warn('[lab] particles: no WebGPU or WebGL', err);
    meter.textContent = 'Your browser cannot draw this live, so this is a still picture.';
    return;
  }
  const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean; gl?: WebGL2RenderingContext };
  const isGPU = !!backend.isWebGPUBackend;
  if (!isGPU && backend.gl) {
    const gl = backend.gl;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    soft = softwareGPU(String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  }

  const small = Math.min(innerWidth, innerHeight) < 600 || ctx.coarse;
  let count = isGPU ? (small ? FULL / 2 : FULL) : FULL / 4;
  if (soft) count = FULL / 8;
  const capacity = count;

  // Geometry: fetch the baked triangles (242 KB) and sample them.
  let sampled: Sampled;
  try {
    const res = await fetch(BIN);
    if (!res.ok) throw new Error(`bottle.bin ${res.status}`);
    sampled = await sampleBottle(await res.arrayBuffer(), capacity);
  } catch (err) {
    console.warn('[lab] particles: could not load the bottle', err);
    renderer.dispose();
    return;
  }

  // ---- GPU buffers -----------------------------------------------------------------------------------------------
  const tgt = instancedArray(sampled.target, 'vec4');
  const nrm = instancedArray(sampled.normal, 'vec4');
  const pos = instancedArray(capacity, 'vec4');
  const vel = instancedArray(capacity, 'vec4');

  // ---- Uniforms --------------------------------------------------------------------------------------------------
  const uTime = uniform(0);
  const uDt = uniform(1 / 60);
  const uForm = uniform(0);
  const uSpin = uniform(ctx.reduced ? 0.3 : -0.5); // the still frame turns the label towards the viewer
  const uRayO = uniform(new Vector3(0, 0, 10));
  const uRayD = uniform(new Vector3(0, 0, -1));
  const uPush = uniform(0);
  const uRadius = uniform(0.24);
  const uPtrVel = uniform(new Vector3()); // how fast the pointer sweeps, in world units per second at the bottle
  const uCam = uniform(new Vector3(0, 0, 7));
  const uSize = uniform(1.6); // px at the bottle's distance
  const uRef = uniform(7);
  const uGain = uniform(1);

  // Nebula "home" for a scattered point: three loose spiral arms of dust in a slowly turning disc, tilted and rolled
  // so it crosses the stage as a soft diagonal band with a brighter core.
  const nebula = Fn(([i, t]: [N, N]) => {
    const base = i.mul(6);
    const h1 = hash(base), h2 = hash(base.add(1)), h3 = hash(base.add(2));
    const h4 = hash(base.add(3)), h5 = hash(base.add(4)), h6 = hash(base.add(5));
    const arm = floor(h1.mul(3)).mul(2.0943951);
    const r = float(0.3).add(pow(h2, 1.3).mul(4.8));
    const spread = h3.add(h4).sub(1).mul(float(0.5).add(r.mul(0.12)));
    const ang = arm.add(r.mul(1.1)).add(spread.div(r.add(0.5))).add(t.mul(0.045));
    const x = cos(ang).mul(r);
    const zz = sin(ang).mul(r);
    const y = h5.add(h6).sub(1).mul(float(0.12).add(r.mul(0.06)));
    // incline ~24 degrees towards the viewer, then roll ~17 degrees
    const y2 = y.mul(0.914).sub(zz.mul(0.407));
    const z2 = y.mul(0.407).add(zz.mul(0.914));
    const x3 = x.mul(0.956).add(y2.mul(0.292));
    const y3 = y2.mul(0.956).sub(x.mul(0.292));
    return vec3(x3.mul(1.1), y3, z2.sub(0.9));
  });

  // ABC flow: a cheap, divergence-free "curl" field, two octaves, slowly phased in time.
  const flow = Fn(([p, t]: [N, N]) => {
    const a = p.mul(0.9).add(vec3(t.mul(0.07), t.mul(-0.05), t.mul(0.06)));
    const b = p.mul(2.3).add(vec3(t.mul(-0.11), t.mul(0.09), t.mul(0.13)));
    const f1 = vec3(sin(a.z).add(cos(a.y).mul(0.8)), sin(a.x).mul(0.7).add(cos(a.z)), sin(a.y).mul(0.8).add(cos(a.x).mul(0.7)));
    const f2 = vec3(sin(b.z).add(cos(b.y)), sin(b.x).add(cos(b.z)), sin(b.y).add(cos(b.x)));
    return f1.add(f2.mul(0.45));
  });

  const rotY = (p: N, a: N) => {
    const c = cos(a), s = sin(a);
    return vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s)));
  };

  const computeInit = Fn(() => {
    const i = instanceIndex;
    const T = tgt.element(i);
    const start = ctx.reduced ? rotY(T.xyz, uSpin) : nebula(i, float(0));
    pos.element(i).assign(vec4(start, 0.6));
    vel.element(i).assign(vec4(0));
  })().compute(capacity);

  const computeUpdate = Fn(() => {
    const i = instanceIndex;
    const P = pos.element(i);
    const V = vel.element(i);
    const T = tgt.element(i);
    const Nn = nrm.element(i);
    const partId = floor(T.w);
    const seed = fract(T.w);
    const delay = Nn.w;

    // About 4% of the points never join the bottle: they stay behind as a faint haze of dust.
    const k = smoothstep(delay, delay.add(0.3), uForm).mul(step(seed, 0.96)).toVar();
    // While a point travels in, it spirals round the bottle's axis.
    const swirl = pow(float(1).sub(k), 2).mul(2.6).mul(seed.sub(0.5).mul(0.6).add(1)).toVar();
    const home = mix(nebula(i, uTime), rotY(T.xyz, uSpin.add(swirl)), k).toVar();
    const p = P.xyz.toVar();

    // Pointer: a smooth repulsion away from the ray under the finger or cursor. Near it the spring lets go and the
    // curl drift takes over, so the glass blows apart into dust; once the pointer leaves, the spring pulls it home.
    const rel = p.sub(uRayO);
    const along = dot(rel, uRayD);
    const perp = rel.sub(uRayD.mul(along)).toVar();
    const d2 = dot(perp, perp);
    const fall = exp(d2.negate().div(uRadius.mul(uRadius))).mul(uPush).toVar();
    const away = perp.div(sqrt(d2).add(0.0005));
    const twist = vec3(away.y.negate(), away.x, 0);

    // each point gets its own kick direction, so the glass breaks into a spray rather than a clean hole
    const kick = vec3(hash(i.mul(3).add(7)), hash(i.mul(3).add(8)), hash(i.mul(3).add(9))).sub(0.5);

    const stiff = mix(1.4, 34, k).mul(float(1).sub(min(fall, 1).mul(0.9)));
    const damp = max(sqrt(stiff).mul(1.55), 1.6);
    const acc = home.sub(p).mul(stiff).toVar();
    acc.addAssign(flow(p, uTime).mul(mix(0.55, 0.025, k).add(fall.mul(9))));
    acc.addAssign(away.mul(14).add(twist.mul(6)).add(kick.mul(26)).add(uPtrVel.mul(5)).mul(fall));

    const v = V.xyz.mul(exp(damp.negate().mul(uDt))).add(acc.mul(uDt)).toVar();
    const np = p.add(v.mul(uDt)).toVar();

    // Light: brighter at the glass's edges (where the surface turns away from us), dimmer face-on.
    const n = rotY(Nn.xyz, uSpin.add(swirl));
    const ndv = abs(dot(n, normalize(uCam.sub(np))));
    const rim = float(1).sub(ndv);
    const glassLight = float(0.16).add(pow(rim, 2.2).mul(1.5));
    const partLight = select(partId.equal(4), float(0.75).add(rim.mul(0.6)), select(partId.equal(2), float(0.75).add(rim.mul(0.9)),
      select(partId.equal(1), float(0.4).add(rim.mul(0.5)), glassLight)));
    const twinkle = pow(max(sin(uTime.mul(seed.mul(2.5).add(1.2)).add(seed.mul(91))), 0), 30).mul(1.4);
    const dust = float(0.2).add(seed.mul(0.3));
    const speed = min(dot(v, v).mul(0.05), 1.2);
    const light = mix(dust, partLight, k).add(twinkle.mul(k.mul(0.7).add(0.3))).add(speed);

    P.assign(vec4(np, light));
    V.assign(vec4(v, 0));
  })().compute(capacity);

  // ---- Render: one tiny soft sprite per point, additive ---------------------------------------------------------
  const mat = new PointsNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, sizeAttenuation: false });
  mat.alphaToCoverage = false;
  const pa = pos.toAttribute();
  mat.positionNode = pa.xyz;
  const viewZ = modelViewMatrix.mul(vec4(pa.xyz, 1)).z.negate();
  mat.sizeNode = max(uSize.mul(uRef.div(max(viewZ, 0.5))), 1.15);
  // Depth fade: the far side of the bottle and the deep dust dim softly.
  const fade = varying(smoothstep(uRef.add(5), uRef.sub(0.9), viewZ).mul(0.78).add(0.22));
  const light = varying(pa.w);
  // linear-light colours: deep amber, gold, warm white (they add up towards white where the glass turns edge-on)
  const amber = vec3(0.6, 0.16, 0.01);
  const gold = vec3(0.92, 0.42, 0.05);
  const white = vec3(1.0, 0.86, 0.62);
  const tone = clamp(light.sub(1.05).mul(1.1), 0, 1);
  const col = mix(mix(amber, gold, clamp(light.mul(1.6), 0, 1)), white, tone);
  const d = uv().sub(0.5).length();
  const soft2 = exp(d.mul(d).mul(-17));
  mat.colorNode = vec4(col.mul(light).mul(fade).mul(uGain), soft2);

  const sprite = new Sprite(mat);
  sprite.count = count;
  sprite.frustumCulled = false;

  const scene = new Scene();
  scene.add(sprite);
  renderer.setClearColor(new Color(0x0b1366), 1);
  const camera = new PerspectiveCamera(30, 1.5, 0.1, 60);

  // ---- Sizing --------------------------------------------------------------------------------------------------
  let dprCap = Math.min(devicePixelRatio || 1, 2);
  if (soft) dprCap = 1;
  const resize = () => {
    const r = box.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(dprCap);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the 2-unit bottle (plus air) to the stage on any aspect.
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // Portrait stages leave room for the caption: the bottle sits a little smaller and higher.
    const tall = camera.aspect < 1;
    const dist = Math.max((tall ? 3.15 : 2.55) / 2 / tan, 1.85 / 2 / tan / camera.aspect);
    const lift = tall ? -0.2 : 0;
    camera.position.set(0, lift, dist);
    camera.lookAt(0, lift, 0);
    camera.updateProjectionMatrix();
    uCam.value.copy(camera.position);
    uRef.value = dist;
    // ~1.5 css px points on an 870 px tall stage; fewer points get slightly larger, brighter dots.
    const sparse = FULL / count;
    uSize.value = Math.max(1.25, (h / 870) * 1.55) * Math.min(1.5, 0.85 + Math.sqrt(sparse) * 0.15);
    uGain.value = Math.min(3.2, 0.28 * Math.pow(sparse, 0.8) * Math.pow(870 / Math.max(h, 300), 0.55));
  };
  resize();

  const setMeter = () => {
    const api = isGPU ? 'WebGPU' : 'WebGL 2';
    meter.textContent = ctx.reduced
      ? `Drawn once and held still: ${fmt(count)} points, with ${api}, on your device.`
      : `Your device is drawing ${fmt(count)} points right now, with ${api}.`;
  };

  await renderer.computeAsync(computeInit);

  // Once the buffers live on the graphics card, drop the CPU copies (up to 64 MB at 1M points).
  const releaseCpuCopies = () => {
    for (const node of [tgt, nrm, pos, vel]) {
      const attr = node.value as unknown as { array: Float32Array };
      attr.array = new Float32Array(4);
    }
  };

  // ---- Reduced motion: one still, formed frame ---------------------------------------------------------------------
  if (ctx.reduced) {
    uForm.value = 1;
    uDt.value = 0;
    renderer.compute(computeUpdate); // lights the points without moving them
    renderer.render(scene, camera);
    canvas.classList.add('ready');
    releaseCpuCopies();
    setMeter();
    new ResizeObserver(() => { resize(); renderer.render(scene, camera); }).observe(box);
    return;
  }

  // ---- Interaction -------------------------------------------------------------------------------------------------
  canvas.tabIndex = 0;
  const ndc = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  let pushTarget = 0;
  let burstUntil = 0;
  let lastMove = 0;
  let keyActive = false;
  const setFromClient = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((cx - r.left) / r.width) * 2 - 1;
    ndc.y = -(((cy - r.top) / r.height) * 2 - 1);
    lastMove = performance.now();
    pushTarget = 1;
  };
  canvas.addEventListener('pointermove', (e) => setFromClient(e.clientX, e.clientY));
  canvas.addEventListener('pointerdown', (e) => {
    setFromClient(e.clientX, e.clientY);
    smooth.x = ndc.x; smooth.y = ndc.y;
    burstUntil = performance.now() + 420;
  });
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pushTarget = 0; });
  // Touch: passive listeners and touch-action: pan-y on the canvas, so the page always scrolls.
  canvas.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) setFromClient(t.clientX, t.clientY); }, { passive: true });
  canvas.addEventListener('keydown', (e) => {
    const step = 0.08;
    let used = true;
    if (e.key === 'ArrowLeft') ndc.x -= step;
    else if (e.key === 'ArrowRight') ndc.x += step;
    else if (e.key === 'ArrowUp') ndc.y += step;
    else if (e.key === 'ArrowDown') ndc.y -= step;
    else if (e.key === 'Enter' || e.key === ' ') burstUntil = performance.now() + 420;
    else used = false;
    if (!used) return;
    e.preventDefault();
    ndc.x = Math.max(-1, Math.min(1, ndc.x)); ndc.y = Math.max(-1, Math.min(1, ndc.y));
    keyActive = true; pushTarget = 1; lastMove = performance.now();
  });
  canvas.addEventListener('focus', () => { if (!keyActive) { ndc.x = 0; ndc.y = 0; } });
  canvas.addEventListener('blur', () => { keyActive = false; pushTarget = 0; });

  let replayFrom = -1;
  replay?.addEventListener('click', () => { replayFrom = performance.now(); });
  if (replay) replay.hidden = false;
  if (hint) hint.textContent = ctx.coarse
    ? 'Scroll to build it. Touch it to scatter the light.'
    : 'Scroll to build it. Move across it to scatter the light.';

  // ---- Loop ----------------------------------------------------------------------------------------------------
  const ray = new Vector3();
  const hit = new Vector3(), prevHit = new Vector3(), sweep = new Vector3();
  let formShown = 0;
  let push = 0;
  let last = performance.now();
  let t = 0; // animation clock: it only advances while the loop runs, so nothing jumps after a pause
  let running = false;
  let visible = false;
  let shown = false;
  let frames = 0;
  const samples: number[] = [];
  let downgrades = 0;
  let probeDone = false;

  const scrollForm = () => {
    const r = box.getBoundingClientRect();
    const vh = innerHeight;
    // 0 as the stage's top enters the viewport, 1 once its middle is 60% of the way down.
    const from = vh * 0.98, to = vh * 0.6 - r.height / 2;
    const c = Math.max(0, Math.min(1, (from - r.top) / Math.max(1, from - to)));
    return c * c * (3 - 2 * c);
  };

  const frame = (now: number) => {
    if (!running) return;
    requestAnimationFrame(frame);
    const dtRaw = now - last;
    const dt = Math.min(1 / 30, Math.max(1 / 240, dtRaw / 1000));
    last = now;

    // Formation chases the scroll position, or dips and rebuilds after "Build it again".
    let target = scrollForm();
    if (replayFrom > 0) {
      if (now - replayFrom < 1600) target = 0;
      else replayFrom = -1;
    }
    const rate = target < formShown ? 3.2 : 1.7;
    formShown += (target - formShown) * (1 - Math.exp(-dt * rate));
    if (Math.abs(target - formShown) < 0.0005) formShown = target;

    // Pointer: eased strength, and the ray follows smoothly.
    if (!keyActive && now - lastMove > 1400) pushTarget = 0;
    const burst = now < burstUntil ? 2.4 : 1;
    push += (pushTarget * burst - push) * (1 - Math.exp(-dt * 7));
    smooth.x += (ndc.x - smooth.x) * (1 - Math.exp(-dt * 14));
    smooth.y += (ndc.y - smooth.y) * (1 - Math.exp(-dt * 14));
    ray.set(smooth.x, smooth.y, 0.5).unproject(camera).sub(camera.position).normalize();
    uRayO.value.copy(camera.position);
    uRayD.value.copy(ray);
    uPush.value = push;
    // where the ray crosses the bottle's plane, and how fast that point moves (eased, capped)
    hit.copy(camera.position).addScaledVector(ray, -camera.position.z / ray.z);
    sweep.subVectors(hit, prevHit).divideScalar(dt).clampLength(0, 10);
    uPtrVel.value.lerp(sweep, 1 - Math.exp(-dt * 10));
    prevHit.copy(hit);

    // "Pause motion": hold the current frame while nobody is interacting and the build has settled
    if (ctx.still && shown && formShown === target && push < 0.002 && pushTarget === 0 && now >= burstUntil) return;
    t += dt;
    uTime.value = t;
    uDt.value = dt;
    uForm.value = formShown;
    uSpin.value = -0.5 + t * 0.16;

    renderer.compute(computeUpdate);
    renderer.render(scene, camera);

    if (!shown) {
      shown = true;
      canvas.classList.add('ready');
      releaseCpuCopies();
      setMeter();
    }

    // Weak-GPU probe: after a warm-up, if the median frame is slow, draw fewer points (then use a lower pixel ratio).
    // The median ignores one-off hitches such as other exhibits loading nearby.
    if (!probeDone) {
      frames++;
      if (frames > 90) samples.push(dtRaw);
      if (samples.length === 60) {
        samples.sort((a, b) => a - b);
        const median = samples[30];
        samples.length = 0;
        frames = 0;
        if (median > 24) {
          downgrades++;
          if (count > FULL / 8) {
            count = Math.max(FULL / 8, count / 2);
            sprite.count = count;
            computeUpdate.count = count;
          } else if (dprCap > 1) {
            dprCap = 1;
          }
          resize();
          setMeter();
          if (downgrades >= 4) probeDone = true;
        } else probeDone = true;
      }
    }
  };

  const setRunning = (on: boolean) => {
    if (on === running) return;
    running = on;
    if (on) {
      last = performance.now();
      frames = 0;
      samples.length = 0;
      requestAnimationFrame(frame);
    }
  };

  onVisible(box, (v) => { visible = v; setRunning(visible && !document.hidden); });
  document.addEventListener('visibilitychange', () => setRunning(visible && !document.hidden));
  new ResizeObserver(() => resize()).observe(box);
}
