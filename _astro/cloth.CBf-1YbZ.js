// Lab 04. The moving mesh and the material coordinates share a fixed rail.
// A coarse displacement field carries tension and inertia. Its bicubic surface
// keeps the fine pleats and the weave smooth even on a very small screen.
const fabrics = {
  linen: {
    base: [0.83, 0.758, 0.635],
    depth: 0.89,
    sheen: 0.025,
    frequency: 7.2,
    drag: 5.5,
    response: 39,
    ripple: 1,
    grain: 0.62,
  },
  silk: {
    base: [0.172, 0.226, 0.656],
    depth: 1.12,
    sheen: 0.67,
    frequency: 8.9,
    drag: 3.6,
    response: 46,
    ripple: 1.35,
    grain: 0.36,
  },
  wool: {
    base: [0.372, 0.407, 0.307],
    depth: 0.82,
    sheen: 0.075,
    frequency: 6.1,
    drag: 7.7,
    response: 31,
    ripple: 0.54,
    grain: 0.86,
  },
};
const { sin, cos, exp, PI, min, max, abs } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const NX = 25,
  NY = 17,
  W = 145,
  H = 65,
  rings = 13,
  length = 0.865;
const float = (n) => new Float32Array(n);

// The hanging cloth has a fixed warp length. Lift shortens the projected
// fabric as it comes towards the viewer. The two sides share the load.
function field() {
  const count = NX * NY,
    rest = float(count * 3),
    pos = float(count * 3),
    vel = float(count * 3);
  let active = false;
  function pull(x, y, dx, dy, lift = 0.018) {
    const a = max(0.13, y);
    dx = clamp(dx, -0.12 - 0.39 * a, 0.12 + 0.39 * a);
    dy = clamp(dy, -0.412 * a, 0.026 + 0.021 * a);
    const tension = Math.hypot(dx, dy);
    active = true;
    for (let j = 1; j < NY; j++) {
      const v = j / (NY - 1),
        above = max(0, 1 - v / a),
        below = max(0, v - a);
      const suspend = v / Math.pow(v ** 7 + a ** 7, 1 / 7),
        rise = suspend * (1 + 0.82 * suspend * (1 - suspend));
      for (let i = 0; i < NX; i++) {
        const k = (j * NX + i) * 3,
          u = i / (NX - 1),
          side = u - x;
        const span = 0.525 + 0.28 * above + 0.2 * below;
        const share = exp((-side * side) / (span * span));
        const pinch = exp(-side * side * 14);
        const sweep = dx * (0.38 + 0.62 * share) * suspend * (1 - 0.18 * below);
        const hammock = (-(sweep * sweep) * 0.42) / (length * v + 0.03);
        rest[k] = sweep - side * pinch * tension * 0.41 * rise;
        rest[k + 1] =
          min(hammock, dy * rise) * (0.24 + 0.76 * pinch) +
          min(0, hammock) * 0.45 * (1 - pinch) +
          max(0, dy) * rise * pinch;
        const fold = sin(side * (31 - 11 * above) + above * dx * 9 + below * 8);
        rest[k + 2] =
          rise *
          (0.17 * share * tension +
            lift * pinch +
            0.24 * tension * pinch +
            fold * (0.155 * share * tension) * (0.5 + 0.5 * above));
      }
    }
  }
  function flick(amount) {
    for (let j = 1; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const k = (j * NX + i) * 3,
          t = j / (NY - 1),
          u = i / (NX - 1);
        vel[k] += amount * t * t * (0.3 + 0.18 * sin(6 * u));
        vel[k + 1] -= 0.38 * amount * t * t;
        vel[k + 2] += amount * t * (0.65 + 0.29 * sin(13 * u + t * 4));
      }
  }
  function advance(dt, mat, calm) {
    const n = max(1, Math.ceil(dt * 150)),
      h = dt / n,
      stride = NX * 3;
    let speed = 0;
    for (let pass = 0; pass < n; pass++) {
      speed = 0;
      for (let j = 1; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const k = (j * NX + i) * 3;
          const left = i ? k - 3 : k,
            right = i < NX - 1 ? k + 3 : k,
            up = k - stride,
            down = j < NY - 1 ? k + stride : k;
          const gravity = mat.frequency * (1.13 - (0.26 * j) / (NY - 1));
          for (let c = 0; c < 3; c++) {
            const m = k + c,
              d = pos[m];
            const spring = active ? mat.response : gravity * (c === 1 ? 1.38 : 1);
            const damp = active ? 1.92 * spring : mat.drag + (calm ? 6 : 0) + (c === 1 ? 3.7 : 0);
            const bend = pos[left + c] + pos[right + c] + pos[up + c] + pos[down + c] - 4 * d;
            const force = ((active ? rest[m] : 0) - d) * spring * spring + bend * (active ? 156 : 251);
            const v = (vel[m] = (vel[m] + h * force) / (1 + h * damp));
            speed = max(speed, abs(v), abs(d));
          }
        }
      for (let i = stride; i < pos.length; i++) pos[i] += vel[i] * h;
    }
    return speed;
  }
  return {
    pos,
    pull,
    flick,
    advance,
    release() {
      active = false;
    },
    get held() {
      return active;
    },
  };
}

function knots(size, n) {
  return Array.from({ length: size }, (_, i) => {
    const q = (i * (n - 1)) / (size - 1),
      j = Math.floor(q),
      t = q - j,
      b = t * t,
      c = b * t;
    return [
      max(0, j - 1),
      j,
      min(n - 1, j + 1),
      min(n - 1, j + 2),
      b - 0.5 * (t + c),
      1 - 2.5 * b + 1.5 * c,
      0.5 * t + 2 * b - 1.5 * c,
      0.5 * (c - b),
    ];
  });
}
function expand(src, out, map, count, stride, inc, step) {
  for (let i = 0; i < map.length; i++) {
    const [a, b, c, d, wa, wb, wc, wd] = map[i];
    for (let j = 0; j < count; j++) {
      const k = j * inc,
        m = i * stride + j * step;
      for (let s = 0; s < 3; s++)
        out[m + s] =
          wa * src[k + a * stride + s] +
          wb * src[k + b * stride + s] +
          wc * src[k + c * stride + s] +
          wd * src[k + d * stride + s];
    }
  }
}

const stride = 9;
function drape() {
  const horizontal = knots(W, NX),
    vertical = knots(H, NY),
    rows = float(W * NY * 3),
    motion = float(W * H * 3);
  const data = float(W * H * stride),
    profile = float(W * H * 4),
    index = new Uint16Array((H - 1) * (W - 1) * 6);
  let at = 0;
  // Vary the depth, phase and pitch along the drop. The attachment points
  // at the top stay put. The hem retains a little of the grain's natural bias.
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const k = j * W + i,
        u = i / (W - 1),
        v = j / (H - 1),
        p = u * PI * (rings - 1);
      data[k * stride + 6] = u;
      data[k * stride + 7] = v;
      profile[k * 4] =
        p +
        v * (0.85 * sin(9 * u + 0.6) + 0.51 * sin(22 * u + v * 3) + 0.28 * sin(37 * u - 2 * v)) +
        0.24 * sin(PI * v) * sin(13 * u);
      profile[k * 4 + 1] = 0.039 * (1 + 0.12 * sin(13 * u + 2 * v) + 0.095 * cos(25 * u - 4 * v));
      profile[k * 4 + 2] = 0.008 * sin(p) ** 2 * (1 - v) ** 6 + 0.008 * v * v * sin(12 * u + 0.3);
      profile[k * 4 + 3] = (0.004 * sin(60 * u + 5 * v) + 0.002 * cos(89 * u - 6 * v)) * sin(v * 2);
      if (i === W - 1 || j === H - 1) continue;
      index[at++] = k;
      index[at++] = k + W;
      index[at++] = k + 1;
      index[at++] = k + 1;
      index[at++] = k + W;
      index[at++] = k + W + 1;
    }
  function update(pos, time, breeze, depth, ripple, limit) {
    expand(pos, rows, horizontal, NY, 3, NX * 3, W * 3);
    expand(rows, motion, vertical, W, W * 3, 3, 3);
    for (let j = 0; j < H; j++) {
      const v = j / (H - 1),
        sway = breeze * v * v * 0.017 * sin(time * 1.9 - 2.4 * v);
      for (let i = 0; i < W; i++) {
        const k = j * W + i,
          s = k * stride,
          u = i / (W - 1),
          dx = motion[3 * k],
          dy = motion[3 * k + 1],
          dz = motion[3 * k + 2];
        const phase =
          profile[k * 4] + dz * 2.3 * ripple + 0.12 * v * breeze * sin(10 * u + time * 1.9 - v * 4);
        const crest = sin(phase),
          width = cos(phase);
        const pleat =
          profile[k * 4 + 1] * (crest + 0.17 * crest * width + 0.105 * sin(phase * 2 + 0.8) * v);
        const detail = profile[k * 4 + 3] + v * 0.002 * sin(phase * 2.96 + v * 2.2);
        const texture = depth * (pleat + detail * ripple);
        const z = texture + dz + 0.013 * v * breeze * sin(time * 1.65 + 8 * u - v * 2);
        const x = u - 0.5 + dx + v * v * 0.027 * (u - 0.5) + sway + 0.005 * crest * v;
        // The hem can swing past centre, but a taut warp can't stretch on the rebound.
        const rise = dy > 0 ? (0.038 * v * dy) / (0.038 * v + dy) : dy;
        const y =
          length * v +
          rise +
          profile[k * 4 + 2] +
          v * v * (0.009 * crest + 0.003 * width) -
          dz * dz * 0.64;
        const px = x * (1 + 0.16 * z),
          edge = abs(px) - limit + 0.104;
        data[s] = edge > 0 ? Math.sign(px) * (limit - 0.104 + (0.104 * edge) / (0.104 + edge)) : px;
        data[s + 1] = y + z * (0.06 + 0.08 * v);
        data[s + 2] = z;
        data[s + 8] = texture;
      }
    }
    // Central differences, smooth across the triangles of the surface.
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = (j * W + i) * stride,
          a = i ? k - stride : k,
          b = i < W - 1 ? k + stride : k,
          c = j ? k - W * stride : k,
          d = j < H - 1 ? k + W * stride : k;
        const x = data[b] - data[a],
          y = data[b + 1] - data[a + 1],
          z = data[b + 2] - data[a + 2];
        const X = data[d] - data[c],
          Y = data[d + 1] - data[c + 1],
          Z = data[d + 2] - data[c + 2];
        data[k + 3] = y * Z - z * Y;
        data[k + 4] = z * X - x * Z;
        data[k + 5] = x * Y - y * X;
      }
  }
  function hit(x, y) {
    let score = 0.001,
      point;
    for (let i = 0; i < data.length; i += stride) {
      const dx = x - data[i],
        dy = y - data[i + 1],
        d = dx * dx + dy * dy;
      if (d < score) {
        score = d;
        point = { u: data[i + 6], v: data[i + 7] };
      }
    }
    return point;
  }
  return { data, index, update, hit };
}

// One indexed surface, two passes. A feathered projection onto the wall
// replaces the shadow map and its per-frame filtering cost.
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 uvRelief;
uniform vec3 projection;
uniform bool shadow;
out vec3 N;
out vec3 cloth;
void main(){
  vec3 p=position;
  if(shadow){
    p.xy+=vec2(.042,.038)+p.z*vec2(.16,.13)+(uvRelief.xy-.5)*(.095+.10*p.z);
    p.z=-.75;
  }
  gl_Position=vec4(p.x*projection.x,projection.z-p.y*projection.y,-p.z,1.);
  N=normalize(normal);
  cloth=uvRelief;
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D yarn;
uniform bool shadow;
uniform vec3 base;
uniform float sheen;
uniform float grain;
in vec3 N;
in vec3 cloth;
out vec4 pixel;
void main(){
  vec2 uv=cloth.xy;
  vec2 edge=min(uv,1.-uv);
  if(shadow){
    vec2 alpha=smoothstep(vec2(0.),vec2(.092),edge);
    pixel=vec4(.175,.133,.115,.21*alpha.x*alpha.y);
    return;
  }
  vec3 n=normalize(N);
  // Keep grazing angles continuous, including where a tuck turns over.
  n.z=abs(n.z);
  float valley=smoothstep(-.052,.046,cloth.z);
  vec3 fiber=texture(yarn,uv*vec2(2.15,1.86)).rgb-.5;
  float light=dot(n,vec3(-.712,-.385,.587));
  float soft=max(0.,light+.29);
  float bounce=.49+.51*soft;
  float rim=pow(max(0.,1.-n.z),2.);
  float diffuse=bounce*(.735+.33*valley)*(1.085-.113*uv.x-.041*uv.y);
  float lobe=max(0.,dot(n,vec3(-.41,-.21,.887)));
  float gleam=pow(lobe,18.)+.55*pow(max(0.,dot(n,vec3(.635,.07,.769))),27.);
  // A highlight that narrows below a pixel should soften instead of sparkling.
  vec3 slope=fwidth(n);
  gleam*=1.-.93*smoothstep(.02,.34,dot(slope,slope));
  float satin=step(.3,sheen);
  float flax=1.-step(.045,sheen);
  diffuse=mix(diffuse,.97+.63*(diffuse-.97),flax);
  vec3 highlight=mix(vec3(1.,.921,.813),vec3(.492,.564,1.),satin);
  vec3 color=base*diffuse+highlight*sheen*(gleam*.72+rim*.38+.08*valley);
  float thread=fiber.x*.21+fiber.y*.17+fiber.z*.074;
  color+=grain*(.5+.48*diffuse)*thread*mix(base,vec3(1.),.38);
  // A folded selvedge, turned bottom hem and a line of small running stitches.
  vec2 seam=vec2(.014,uv.y<.5?.046:.031);
  vec2 delta=edge-seam;
  vec2 aa=clamp(fwidth(uv),vec2(.0001),vec2(.007));
  vec2 ridge=1.-smoothstep(vec2(0.),aa*1.23+vec2(.0008),abs(delta));
  vec2 glint=1.-smoothstep(vec2(0.),aa+vec2(.001),abs(delta-vec2(.003)));
  float dash=.7+.3*sin((ridge.x>ridge.y?uv.y:uv.x)*716.);
  float hem=max(1.-smoothstep(-.002,.002,delta.x),1.-smoothstep(-.002,.002,delta.y));
  color*=1.-.057*hem-.195*max(ridge.x,ridge.y)*dash;
  color+=base*.096*max(glint.x,glint.y);
  color*=.94+.06*smoothstep(.0,.066,uv.y);
  vec2 cover=smoothstep(vec2(0.),aa*.95,edge);
  pixel=vec4(color,cover.x*cover.y);
}`;

function renderer(gl, mesh) {
  const program = gl.createProgram();
  function addShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  addShader(gl.VERTEX_SHADER, vertex);
  addShader(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniforms = {};
  for (const name of ['projection', 'shadow', 'base', 'grain', 'sheen'])
    uniforms[name] = gl.getUniformLocation(program, name);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  // The broad penumbra needs fewer samples than the moving weave.
  const shadowIndices = [];
  for (let y = 0; y < H - 1; y += 4)
    for (let x = 0; x < W - 1; x += 4) {
      const a = y * W + x,
        b = a + 4,
        c = a + W * 4,
        d = c + 4;
      shadowIndices.push(a, c, b, b, c, d);
    }
  const elements = new Uint16Array(mesh.index.length + shadowIndices.length);
  elements.set(mesh.index);
  elements.set(shadowIndices, mesh.index.length);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, elements, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.data.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, stride * 4, i * 12);
  }
  // Slubs run with the yarn rather than sticking to screen coordinates.
  const size = 256,
    grain = new Uint8Array(size * size * 4);
  let seed = 201;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const warp = Array.from({ length: size }, rand),
    weft = Array.from({ length: size }, rand);
  for (let i = 0; i < size * size; i++) {
    const x = i % size,
      y = i >> 8;
    grain[4 * i] = 255 * rand();
    grain[4 * i + 1] = 255 * (0.46 * warp[x] + 0.54 * weft[y]);
    grain[4 * i + 2] = (x + y) & 1 ? 220 : 35;
    grain[4 * i + 3] = 255;
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return function draw(frame, mat) {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(
      uniforms.projection,
      (2 * frame.unit) / frame.w,
      (2 * frame.unit) / frame.h,
      1 - (2 * frame.top) / frame.h,
    );
    gl.uniform3fv(uniforms.base, mat.base);
    gl.uniform1f(uniforms.grain, mat.grain);
    gl.uniform1f(uniforms.sheen, mat.sheen);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.data);
    gl.uniform1i(uniforms.shadow, 1);
    gl.drawElements(gl.TRIANGLES, shadowIndices.length, gl.UNSIGNED_SHORT, mesh.index.byteLength);
    gl.uniform1i(uniforms.shadow, 0);
    gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
  };
}

// Paint the stationary hardware once, outside the animation loop.
function rail(canvas, frame) {
  const ctx = canvas.getContext('2d'),
    s = (frame.unit * canvas.width) / frame.w;
  ctx.setTransform(s, 0, 0, s, canvas.width / 2, (frame.top * s) / frame.unit);
  const y = -0.034,
    brass = ['#5b3a20', '#c79550', '#ffdf97', '#b47a36', '#66421f', '#cf985b'];
  function metal(g) {
    brass.forEach((c, i) => g.addColorStop([0, 0.2, 0.34, 0.49, 0.82, 1][i], c));
    return g;
  }
  function brassBar(x, w, y, h) {
    ctx.fillStyle = metal(ctx.createLinearGradient(0, y, 0, y + h));
    ctx.fillRect(x, y, w, h);
  }
  ctx.shadowColor = 'rgba(54,36,18,.24)';
  ctx.shadowBlur = 0.027 * s;
  ctx.shadowOffsetY = 0.024 * s;
  ctx.shadowOffsetX = 0.018 * s;
  brassBar(-0.594, 1.188, y - 0.006, 0.012);
  ctx.shadowColor = 'transparent';
  for (const side of [-1, 1]) {
    const x = 0.597 * side;
    const cap = ctx.createRadialGradient(x - 0.006, y - 0.007, 0.001, x, y, 0.018);
    cap.addColorStop(0, '#fff1ba');
    cap.addColorStop(0.42, '#d2a258');
    cap.addColorStop(0.83, '#66411e');
    cap.addColorStop(1, '#bd8b53');
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(x, y, 0.016, 0, PI * 2);
    ctx.fill();
    brassBar(x - 0.024 * side - 0.005, 0.01, y - 0.009, 0.018);
  }
  for (let i = 0; i < rings; i++) {
    const x = i / (rings - 1) - 0.5;
    ctx.strokeStyle = metal(ctx.createLinearGradient(x - 0.008, 0, x + 0.008, 0));
    ctx.lineWidth = 0.0047;
    ctx.beginPath();
    ctx.ellipse(x, y + 0.008, 0.006, 0.02, 0, 0, PI * 2);
    ctx.stroke();
    ctx.fillStyle = metal(ctx.createLinearGradient(x - 0.005, 0, x + 0.005, 0));
    ctx.fillRect(x - 0.005, y + 0.027, 0.01, 0.015);
  }
}

export function init(host, settings) {
  const sample = host.querySelector('.cloth'),
    stage = sample.querySelector('.cloth-stage'),
    canvas = stage.querySelector('.cloth-canvas');
  const buttons = [...sample.querySelectorAll('.cloth-btn')],
    line = sample.querySelector('.cloth-line');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  function fallback() {
    sample.classList.remove('live');
    sample.classList.add('no-gl');
    stage.querySelector('.cloth-note').hidden = false;
    stage.removeAttribute('tabindex');
  }
  if (!gl) {
    fallback();
    return;
  }
  const mesh = drape(),
    physics = field();
  let draw;
  try {
    draw = renderer(gl, mesh);
  } catch (e) {
    console.warn(e);
    fallback();
    return;
  }
  const hardware = document.createElement('canvas');
  hardware.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  hardware.setAttribute('aria-hidden', 'true');
  stage.insertBefore(hardware, canvas);
  stage.style.background = 'radial-gradient(ellipse at 20% 14%,#fffcf6 0%,#f2eee7 53%,#d6cec1 115%)';
  const frame = {};
  let budget = 1,
    elapsed = 0,
    frames = 0;
  let mat = fabrics.linen,
    calm = settings.reduced || settings.still,
    visible = true,
    paused = false;
  let raf = 0,
    last = 0,
    time = 0,
    breeze = 0,
    keyRelease = 0,
    grab = null,
    depth = mat.depth,
    ripple = mat.ripple;
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    const unit = min(w / 1.302, h / 1.185);
    Object.assign(frame, { w, h, unit, top: (h - length * unit) / 2 - 0.026 * unit });
    const scale = min(2.5, max(1.25, devicePixelRatio || 1), 1680 / max(w, h));
    hardware.width = Math.round(w * max(2, scale));
    hardware.height = Math.round(h * max(2, scale));
    canvas.width = Math.round(w * scale * budget);
    canvas.height = Math.round(h * scale * budget);
    rail(hardware, frame);
    draw(frame, mat);
  }
  function wake() {
    if (raf || paused || !visible || document.hidden) return;
    delete stage.dataset.asleep;
    raf = requestAnimationFrame(animate);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }
  function animate(now) {
    raf = 0;
    const dt = last ? clamp((now - last) / 1000, 0.001, 0.045) : 1 / 60;
    last = now;
    elapsed += dt;
    if (++frames === 48) {
      if (elapsed > 1.01 && budget > 0.7 && canvas.width > frame.w * 1.05) {
        budget = max(0.7, budget * 0.81, (frame.w * budget) / canvas.width);
        resize();
      }
      elapsed = frames = 0;
    }
    if (keyRelease && now >= keyRelease) {
      keyRelease = 0;
      physics.release();
    }
    const speed = physics.advance(dt, mat, calm);
    const catchUp = 1 - exp(-12 * dt);
    depth += (mat.depth - depth) * catchUp;
    ripple += (mat.ripple - ripple) * catchUp;
    breeze += ((calm ? 0 : mat.ripple) - breeze) * (1 - exp(-3.2 * dt));
    time += dt;
    mesh.update(physics.pos, time, breeze, depth, ripple, frame.w / (2 * frame.unit) - 0.018);
    draw(frame, mat);
    if (calm && !physics.held && speed < 0.0006 && breeze < 0.003 && abs(depth - mat.depth) < 0.001) {
      stage.dataset.asleep = '1';
      last = 0;
      return;
    }
    wake();
  }
  mesh.update(physics.pos, 0, 0, depth, ripple, 1);
  resize();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? wake() : stop();
  }).observe(stage);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : wake()));
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    paused = true;
    stop();
    hardware.hidden = true;
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    draw = renderer(gl, mesh);
    paused = false;
    hardware.hidden = false;
    sample.classList.remove('no-gl');
    stage.querySelector('.cloth-note').hidden = true;
    stage.tabIndex = 0;
    sample.classList.add('live');
    resize();
    wake();
  });
  stage.dataset.grid = W + 'x' + H;
  stage.tabIndex = 0;
  stage.setAttribute('role', 'application');
  stage.setAttribute('aria-roledescription', 'fabric sample');
  stage.setAttribute(
    'aria-label',
    'A length of fabric hanging from a brass rail. Drag it to pull it and let go to watch it fall. With the keyboard, arrow keys tug it and Space flicks it.',
  );
  sample.classList.add('live');
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - rect.width / 2) / frame.unit,
      y: (e.clientY - rect.top - frame.top) / frame.unit,
    };
  }
  function touch() {
    sample.classList.add('touched');
    wake();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (grab || e.button > 0) return;
    const p = point(e),
      hit = mesh.hit(p.x, p.y);
    if (!hit) return;
    e.preventDefault();
    keyRelease = 0;
    grab = { id: e.pointerId, ...p, ...hit };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    physics.pull(hit.u, hit.v, 0, 0);
    touch();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (grab && e.pointerId !== grab.id) return;
    const p = point(e);
    if (!grab) {
      if (e.pointerType === 'mouse') canvas.style.cursor = mesh.hit(p.x, p.y) ? 'grab' : '';
      return;
    }
    physics.pull(grab.u, grab.v, p.x - grab.x, p.y - grab.y);
    wake();
  });
  function release(e) {
    if (!grab || e.pointerId !== grab.id) return;
    grab = null;
    canvas.style.cursor = 'grab';
    physics.release();
    wake();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, release);
  stage.addEventListener('keydown', (e) => {
    if (grab || e.target !== stage || e.altKey || e.ctrlKey || e.metaKey) return;
    const tugs = {
      ArrowLeft: [-0.215, -0.03],
      ArrowRight: [0.215, -0.03],
      ArrowUp: [0, -0.19],
      ArrowDown: [0, 0.05],
    };
    if (Object.hasOwn(tugs, e.key)) {
      physics.pull(0.54, 0.8, ...tugs[e.key], 0.08);
      keyRelease = performance.now() + 275;
    } else if (e.key === ' ' || e.key === 'Spacebar') physics.flick(1.42);
    else return;
    e.preventDefault();
    touch();
  });
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      const next = fabrics[button.dataset.fabric];
      if (!next || next === mat) return;
      mat = next;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      line.textContent = button.dataset.line || '';
      if (!calm && !grab) physics.flick(0.52 * mat.ripple);
      wake();
    }),
  );
  settings.onStill((still) => {
    calm = settings.reduced || still;
    wake();
  });
  wake();
}
