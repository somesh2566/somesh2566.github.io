// Single-scene version of the Refract Lab depth-photo renderer.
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
uniform sampler2D uF0, uB0, uD0;
uniform vec2 uC0;       // centre of the terrace view
uniform vec2 uHalf;          // half of the visible photo, in uv
uniform vec2 uOff;           // parallax offset (photo uv per unit of depth)
uniform float uZoom;
uniform float uPiv;           // pivot depth
uniform float uFocus;         // resting depth-of-field focus
uniform vec2 uFocusUv;       // where the pointer is (screen 0..1); focus pulls to the depth there
uniform float uFocusMix;     // 0 = resting focus, 1 = focus under the pointer
uniform int uSteps;
uniform float uDof;
uniform float uBaseLod;
uniform float uBackLod;      // log2(front width / back width)
uniform vec4 uHaze0; // linear rgb + amount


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
  vec4 a = scene(uF0, uB0, uD0, uC0, uPiv, uFocus, uHaze0);
  outColor = vec4(toSrgb(a.rgb), 1.0);
}`;

export async function attach(button, image, motion) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const gl = canvas.getContext('webgl2', {alpha:false, depth:false, antialias:false, powerPreference:'low-power', preserveDrawingBuffer:true});
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER,VERT], [gl.FRAGMENT_SHADER,FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,text);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error('Depth rendering unavailable');
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const path = '/media/maison-lumen/breakfast-';
  const bitmap = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Terrace layer unavailable');
    return createImageBitmap(await response.blob(), {colorSpaceConversion:'none'});
  };
  const [front, back, depth] = await Promise.all([
    bitmap(image.currentSrc || image.src), bitmap(path+'back.webp'), bitmap(path+'depth.webp')
  ]);
  const ratio = front.width/front.height;
  const texWidth = front.width;
  const at = name=>gl.getUniformLocation(program,name);
  gl.uniform2f(at('uTexel'),1/depth.width,1/depth.height);
  gl.uniform1f(at('uBackLod'),Math.log2(texWidth/back.width));
  [front,back,depth].forEach((picture,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,picture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(at(['uF0','uB0','uD0'][i]),i);
    picture.close();
  });
  gl.uniform1f(at('uDof'),0.48);
  gl.uniform1f(at('uFocus'),0.48);
  gl.uniform1f(at('uPiv'),0.022); // The horizon stays anchored to the far shore.
  const offset = at('uOff'), steps = at('uSteps'), focus = at('uFocusUv'), mix = at('uFocusMix');
  const limited = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  let visible = false, frame = 0, last = 0, entered = false, arrival = null;
  let x = 0, y = 0, tx = 0, ty = 0, dragging = false, touch = null;
  const clamp = n=>Math.min(1,Math.max(-1,n));
  const schedule = ()=>{
    if (visible && !frame && motion.matches && !document.hidden) frame = requestAnimationFrame(render);
  };
  function render(now) {
    frame = 0;
    if (!visible || !motion.matches) return;
    const dt = last ? Math.min(66,now-last) : 16;
    last = now;
    let aimX = tx, aimY = ty;
    if (arrival !== null) {
      // A single gentle move on entry gives touch visitors a cue to explore.
      const phase = Math.min(1,(now-arrival)/2050);
      aimX = -.52 * Math.sin(phase*Math.PI)**2;
      aimY = .2 * Math.sin(phase*Math.PI*2);
      if (phase >= 1) arrival = null;
    }
    const ease = 1 - Math.exp(-dt / (touch ? 90 : 150));
    x += (aimX-x)*ease;
    y += (aimY-y)*ease;
    const moving = arrival !== null || Math.abs(aimX-x)+Math.abs(aimY-y) > .001;
    if (!moving) { x=aimX; y=aimY; last=0; }
    gl.uniform2f(offset,-x*.022,-y*.012*ratio);
    gl.uniform1i(steps,Math.min(22,6+Math.ceil(Math.hypot(15*x,9*y))));
    gl.uniform2f(focus,.5+x*.5,.5+y*.5);
    gl.uniform1f(mix,Math.min(1,Math.hypot(x,y)*2));
    gl.drawArrays(gl.TRIANGLES,0,3);
    canvas.classList.add('ready');
    if (moving) schedule();
  }
  function resize() {
    const rect = button.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(devicePixelRatio, (limited?1120:1700)/rect.width, 2);
    canvas.width = Math.round(rect.width*dpr);
    canvas.height = Math.round(rect.height*dpr);
    gl.viewport(0,0,canvas.width,canvas.height);
    const a = rect.width/rect.height;
    const fw = Math.min(1,a/ratio), fh = Math.min(1,ratio/a);
    const p = parseFloat(getComputedStyle(image).objectPosition) / 100 || .5;
    gl.uniform2f(at('uC0'),.5+(p-.5)*(1-fw),.5);
    gl.uniform2f(at('uHalf'),fw*.476,fh*.476);
    gl.uniform1f(at('uBaseLod'),Math.max(0,Math.log2(texWidth*fw/canvas.width)-.4));
    schedule();
  }
  function steer(horizontal,vertical) {
    entered = true;
    arrival = null;
    tx = clamp(horizontal);
    ty = clamp(vertical);
    schedule();
  }
  function center() {
    touch = null;
    steer(0,0);
  }
  button.addEventListener('pointerdown',event=>{
    dragging = false;
    if (event.pointerType === 'mouse' || !motion.matches || !event.isPrimary) return;
    touch = event.clientX;
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove',event=>{
    if (!motion.matches || !event.isPrimary) return;
    const r = button.getBoundingClientRect();
    const dy = (event.clientY-r.top)*2/r.height-1;
    if (event.pointerType === 'mouse') steer((event.clientX-r.left)*2/r.width-1,dy);
    else if (touch!==null && (dragging || Math.abs(event.clientX-touch)>7)) {
      dragging = true;
      steer((event.clientX-touch)*3/r.width,dy);
    }
  });
  button.addEventListener('pointerup',()=>{ if (touch!==null) center(); });
  button.addEventListener('pointercancel',center);
  button.addEventListener('pointerleave',()=>{ if (touch===null) center(); });
  button.addEventListener('click',event=>{
    if (dragging && event.detail) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
    dragging = false;
  },true);
  button.addEventListener('keydown',event=>{
    if (!motion.matches || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    steer(tx+(event.key==='ArrowLeft'?-.45:.45),0);
  });
  button.addEventListener('blur',center);
  canvas.addEventListener('webglcontextlost',()=>canvas.remove());
  motion.addEventListener('change',()=>{center(); canvas.classList.remove('ready');});
  button.prepend(canvas);
  new ResizeObserver(resize).observe(button);
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    if (!visible) { last=0; return; }
    if (!entered && entry.intersectionRatio>=.3) {
      entered = true;
      arrival = performance.now();
    }
    schedule();
  },{threshold:[0,.3]}).observe(button);
  resize();
}
