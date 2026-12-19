import type { DemoCtx } from './boot';
import { onVisible } from './boot';

// Ripples on a real photograph. The <img> underneath is the poster and the fallback (no WebGL, reduced motion,
// JS off); the canvas only fades in once the photo is on the graphics card.

const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `precision mediump float;
uniform sampler2D uTex; uniform float uAspect; uniform vec2 uCover; uniform float uTime; uniform vec3 uDrops[10];
uniform vec2 uMouse; uniform float uHover; varying vec2 vUv;
void main(){
  vec2 uv = vUv; vec2 disp = vec2(0.0); float lit = 0.0;
  for (int i = 0; i < 10; i++) {
    vec3 d = uDrops[i];
    float age = uTime - d.z;
    if (age < 0.0 || age > 3.2) continue;
    vec2 p = uv - d.xy; p.x *= uAspect;
    float dist = length(p);
    float front = age * 0.34;
    float ring = exp(-pow((dist - front) * 10.0, 2.0));
    float fade = exp(-age * 1.3);
    float wave = sin((dist - front) * 64.0) * ring * fade;
    disp += normalize(p + 0.00001) * wave * 0.022;
    lit += max(wave, 0.0) * fade;
  }
  vec2 m = uv - uMouse; m.x *= uAspect;
  float md = length(m);
  float hw = uHover * smoothstep(0.26, 0.0, md) * sin(md * 34.0 - uTime * 4.0);
  disp += normalize(m + 0.00001) * hw * 0.01;
  disp.x /= uAspect;
  vec2 tuv = 0.5 + (clamp(uv + disp, 0.001, 0.999) - 0.5) * uCover;
  vec3 c = texture2D(uTex, tuv).rgb;
  // a soft sheen on the crests, like sun on moving water
  c += lit * 0.1 + max(hw, 0.0) * 0.035;
  gl_FragColor = vec4(c, 1.0);
}`;

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  if (ctx.reduced) return; // the still photo is the whole exhibit
  const box = stage.querySelector<HTMLElement>('.liq')!;
  const img = stage.querySelector<HTMLImageElement>('.liq-photo')!;
  const canvas = stage.querySelector<HTMLCanvasElement>('.liq-canvas')!;

  // We are already near the viewport: fetch the photo now rather than waiting for the lazy trigger.
  img.loading = 'eager';
  if (!img.complete || !img.naturalWidth) {
    await new Promise<void>((res, rej) => {
      img.addEventListener('load', () => res(), { once: true });
      img.addEventListener('error', () => rej(new Error('photo failed')), { once: true });
    });
  }
  try { await img.decode(); } catch { /* already decoded */ }

  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return;

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return; // photo stays as it is
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uAspect = u('uAspect'), uCover = u('uCover'), uTime = u('uTime'), uDrops = u('uDrops'), uMouse = u('uMouse'), uHover = u('uHover');
  const drops = new Float32Array(30).fill(-10);
  let di = 0;
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  const mouse = { x: 0.5, y: 0.5 };
  let hover = 0, hoverTarget = 0, lastDrop = 0, lastX = -1, lastY = -1;

  const draw = () => {
    gl.uniform1f(uTime, now());
    gl.uniform3fv(uDrops, drops);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uHover, hover);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    const a = r.width / Math.max(1, r.height);
    gl.uniform1f(uAspect, a);
    // object-fit: cover, matched to the <img> underneath so the swap is invisible
    if (a > imgAspect) gl.uniform2f(uCover, 1, imgAspect / a);
    else gl.uniform2f(uCover, a / imgAspect, 1);
    draw();
  };

  let raf = 0, visible = true;
  const busy = () => {
    const tt = now();
    for (let i = 0; i < 10; i++) if (tt - drops[i * 3 + 2] < 3.2) return true;
    return hover > 0.01 || hoverTarget > 0;
  };
  const loop = () => {
    hover += (hoverTarget - hover) * 0.06;
    draw();
    raf = visible && busy() ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };
  const drop = (x: number, y: number) => {
    drops[di * 3] = x; drops[di * 3 + 1] = y; drops[di * 3 + 2] = now();
    di = (di + 1) % 10;
    kick();
  };

  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height };
  };
  box.addEventListener('pointermove', (e) => {
    const p = local(e);
    mouse.x = p.x; mouse.y = p.y;
    if (e.pointerType === 'mouse') hoverTarget = 1;
    const tt = performance.now();
    if (Math.hypot(p.x - lastX, p.y - lastY) > 0.08 && tt - lastDrop > 140) {
      drop(p.x, p.y); lastDrop = tt; lastX = p.x; lastY = p.y;
    }
    kick();
  });
  box.addEventListener('pointerleave', () => { hoverTarget = 0; kick(); });
  box.addEventListener('pointerdown', (e) => { const p = local(e); drop(p.x, p.y); });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      drop(0.3 + Math.random() * 0.4, 0.35 + Math.random() * 0.4);
    }
  });
  box.addEventListener('focus', () => drop(0.5, 0.55));

  new ResizeObserver(resize).observe(canvas);
  onVisible(box, (v) => { visible = v; if (v) kick(); });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); cancelAnimationFrame(raf); raf = 0; canvas.classList.remove('ready');
  });
  resize();
  canvas.classList.add('ready');
  // one welcome ripple so the effect announces itself, then the water rests
  setTimeout(() => drop(0.62, 0.58), 400);
}
