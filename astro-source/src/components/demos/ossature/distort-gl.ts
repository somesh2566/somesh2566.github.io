// Raw WebGL lens for the project pictures. One shared canvas moves to whichever picture is hovered: the photograph
// (cover-cropped exactly like the <img>) or the drawing's SVG is rasterised into a texture, and a fragment shader
// bends it gently around the cursor, like looking through old window glass. Kept subtle on purpose.
const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision mediump float;
uniform sampler2D uTex; uniform vec2 uMouse; uniform vec2 uVel; uniform float uStrength; uniform float uTime; uniform float uAspect;
varying vec2 vUv;
void main(){
  vec2 uv = vUv;
  vec2 d = uv - uMouse; d.x *= uAspect;
  float dist = length(d);
  float fall = smoothstep(0.38, 0.0, dist);
  float ripple = sin(dist * 34.0 - uTime * 2.0);
  vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
  dir.x /= uAspect;
  vec2 off = -dir * uStrength * fall * (0.009 + 0.0015 * ripple) - uVel * fall * 0.35;
  float r = texture2D(uTex, uv + off * 1.05).r;
  float g = texture2D(uTex, uv + off).g;
  float b = texture2D(uTex, uv + off * 0.95).b;
  gl_FragColor = vec4(r, g, b, 1.0);
}`;

export function createDistorter() {
  const canvas = document.createElement('canvas');
  canvas.className = 'dw-gl';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', opacity: '0', transition: 'opacity .2s' });
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uMouse = u('uMouse'), uVel = u('uVel'), uStrength = u('uStrength'), uTime = u('uTime'), uAspect = u('uAspect');
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const cache = new WeakMap<HTMLElement, { key: string; bmp: HTMLCanvasElement }>();
  let host: HTMLElement | null = null;
  let token = 0;
  let raf = 0;
  let strength = 0, target = 0;
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0 };
  const t0 = performance.now();

  async function raster(el: HTMLElement, w: number, h: number) {
    const key = `${w}x${h}`;
    const hit = cache.get(el);
    if (hit && hit.key === key) return hit.bmp;
    const bmp = document.createElement('canvas');
    bmp.width = w;
    bmp.height = h;
    const ctx = bmp.getContext('2d')!;
    ctx.fillStyle = '#ECEBE6'; // drawing paper: letterboxed drawings and unloaded photos never show black
    ctx.fillRect(0, 0, w, h);
    const photo = el.querySelector('img');
    if (photo) {
      // draw with object-fit: cover, as the page shows it
      if (!photo.complete) await photo.decode().catch(() => {});
      const iw = photo.naturalWidth, ih = photo.naturalHeight;
      if (!iw || !ih) return null;
      const s = Math.max(w / iw, h / ih);
      ctx.drawImage(photo, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s);
      cache.set(el, { key, bmp });
      return bmp;
    }
    const svg = el.querySelector('svg');
    if (!svg) return null;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('width', String(w));
    clone.setAttribute('height', String(h));
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      ctx.drawImage(img, 0, 0, w, h);
      cache.set(el, { key, bmp });
      return bmp;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function frame(now: number) {
    strength += (target - strength) * 0.08;
    const px = mouse.x, py = mouse.y;
    mouse.x += (mouse.tx - mouse.x) * 0.12;
    mouse.y += (mouse.ty - mouse.y) * 0.12;
    mouse.vx = mouse.vx * 0.85 + (mouse.x - px) * 0.15;
    mouse.vy = mouse.vy * 0.85 + (mouse.y - py) * 0.15;
    gl!.uniform1f(uStrength, strength);
    gl!.uniform2f(uMouse, mouse.x, mouse.y);
    gl!.uniform2f(uVel, mouse.vx, mouse.vy);
    gl!.uniform1f(uTime, (now - t0) / 1000);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    if (target === 0 && strength < 0.004) {
      raf = 0;
      canvas.style.opacity = '0';
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function setMouse(el: HTMLElement, e: PointerEvent, jump = false) {
    const r = el.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width;
    mouse.ty = 1 - (e.clientY - r.top) / r.height;
    if (jump) { mouse.x = mouse.tx; mouse.y = mouse.ty; mouse.vx = mouse.vy = 0; }
  }

  async function enter(el: HTMLElement, e: PointerEvent) {
    const my = ++token;
    setMouse(el, e, host !== el);
    const r = el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    const bmp = await raster(el, w, h);
    if (!bmp || my !== token) return;
    if (host !== el || canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl!.viewport(0, 0, w, h);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGB, gl!.RGB, gl!.UNSIGNED_BYTE, bmp);
      gl!.uniform1f(uAspect, w / h);
      el.appendChild(canvas);
      host = el;
      strength = 0;
    }
    target = 1;
    if (!raf) raf = requestAnimationFrame(frame);
    requestAnimationFrame(() => (canvas.style.opacity = '1'));
  }

  return {
    attach(el: HTMLElement) {
      el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && enter(el, e));
      el.addEventListener('pointermove', (e) => { if (host === el) setMouse(el, e); });
      el.addEventListener('pointerleave', () => { if (host === el) target = 0; });
    },
  };
}
