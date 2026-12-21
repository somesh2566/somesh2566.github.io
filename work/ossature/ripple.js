// Original Ossature glass ripple, shared by the hero and gallery.
const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision mediump float;
uniform sampler2D uTex; uniform vec2 uMouse; uniform vec2 uVel; uniform float uStrength; uniform float uTime; uniform float uAspect;
varying vec2 vUv;
void main(){
  vec2 uv = vUv;
  vec2 d = uv - uMouse; d.x *= uAspect;
  float dist = length(d);
  float fall = 1.0 - smoothstep(0.0, 0.38, dist);
  float ripple = sin(dist * 34.0 - uTime * 2.0);
  vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
  dir.x /= uAspect;
  vec2 off = -dir * uStrength * fall * (0.009 + 0.0015 * ripple) - uVel * fall * 0.35;
  float r = texture2D(uTex, uv + off * 1.05).r;
  float g = texture2D(uTex, uv + off).g;
  float b = texture2D(uTex, uv + off * 0.95).b;
  gl_FragColor = vec4(r, g, b, 1.0);
}`;

function createDistorter() {
  const canvas = document.createElement('canvas');
  canvas.className = 'dw-gl';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', opacity: '0', transition: 'opacity .2s' });
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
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
  const u = (n) => gl.getUniformLocation(prog, n);
  const uMouse = u('uMouse'), uVel = u('uVel'), uStrength = u('uStrength'), uTime = u('uTime'), uAspect = u('uAspect');
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);


  const mouse = {x:.5, y:.5, tx:.5, ty:.5, vx:0, vy:0};
  let host, currentImage, target = 0, strength = 0, raf = 0;
  const off = () => { target = 0; };
  function detach() {
    cancelAnimationFrame(raf);
    canvas.remove();
    canvas.style.opacity = '0';
    host = currentImage = null;
    raf = strength = target = 0;
  }
  function render(now) {
    if (!host || !currentImage?.isConnected || currentImage !== host.querySelector('img:last-of-type') || !enabled.matches) return detach();
    const dx = (mouse.tx - mouse.x) * .12, dy = (mouse.ty - mouse.y) * .12;
    mouse.x += dx;
    mouse.y += dy;
    mouse.vx = mouse.vx*.85 + dx*.15;
    mouse.vy = mouse.vy*.85 + dy*.15;
    strength += (target-strength)*.08;
    gl.uniform1f(uStrength,strength);
    gl.uniform2f(uMouse,mouse.x,mouse.y);
    gl.uniform2f(uVel,mouse.vx,mouse.vy);
    gl.uniform1f(uTime,now/1000);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    canvas.style.opacity = '1';
    if (target === 0 && strength < .004) return detach();
    raf = requestAnimationFrame(render);
  }
  function handle(event) {
    if (!enabled.matches || event.pointerType !== 'mouse') return;
    const el = event.currentTarget;
    const image = el.querySelector('img:last-of-type');
    if (!image?.complete || !image.naturalWidth || image.getAnimations().length) return;
    const rect = el.getBoundingClientRect();
    mouse.tx = (event.clientX-rect.left)/rect.width;
    mouse.ty = 1-(event.clientY-rect.top)/rect.height;
    if (el !== host || currentImage !== image) {
      detach();
      const dpr = Math.min(devicePixelRatio,1.6);
      const w = Math.round(rect.width*dpr), h = Math.round(rect.height*dpr);
      const bmp = document.createElement('canvas');
      bmp.width = canvas.width = w;
      bmp.height = canvas.height = h;
      // Match the exact focal point of each object-fit:cover photograph.
      const [px,py] = getComputedStyle(image).objectPosition.split(' ').map(n=>parseFloat(n)/100);
      const k = Math.max(w/image.naturalWidth,h/image.naturalHeight);
      const dw = k*image.naturalWidth, dh = k*image.naturalHeight;
      bmp.getContext('2d').drawImage(image,(w-dw)*px,(h-dh)*py,dw,dh);
      gl.viewport(0,0,w,h);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bmp);
      gl.uniform1f(uAspect,w/h);
      mouse.x = mouse.tx;
      mouse.y = mouse.ty;
      mouse.vx = mouse.vy = 0;
      host = el;
      currentImage = image;
      el.appendChild(canvas);
    }
    target = 1;
    if (!raf) raf = requestAnimationFrame(render);
  }
  for (const el of document.querySelectorAll('.oss .spot,.oss .visual,.oss .studio-picture')) {
    el.addEventListener('pointermove',handle);
    el.addEventListener('pointerleave',()=>{if(host===el)off()});
    el.addEventListener('pointercancel',off);
  }
  addEventListener('resize',detach);
  addEventListener('blur',detach);
  document.addEventListener('visibilitychange',detach);
  canvas.addEventListener('webglcontextlost',detach);
  enabled.addEventListener('change',detach);
}
const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
if(enabled.matches) createDistorter();
else enabled.addEventListener('change',()=>{if(enabled.matches)createDistorter()}, {once:true});
