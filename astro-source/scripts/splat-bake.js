// Browser half of scripts/splat-build.mjs. Runs inside headless Chromium (GPU), served by that script.
// Lays out a hotel-lounge corner from CC0 Poly Haven assets, lights it, samples the surfaces into flat
// Gaussians and colours each one from ~48 lit "photographs" of the room. PUTs the result to /result.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const params = new URLSearchParams(location.search);
const N_TOTAL = +(params.get('n') || 560000);
const SAVE_VIEWS = params.get('views') === '1';
const W = 1600, H = 1000;
const log = (...a) => console.log(...a);

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);
const gl = renderer.getContext();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 40);

// ---------------- assets ----------------
const texLoader = new THREE.TextureLoader();
const loadTex = (url, srgb, repeat) => {
  const t = texLoader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const gltfLoader = new GLTFLoader();
async function model(id) {
  const g = await gltfLoader.loadAsync(`/assets/models/${id}/${id}.gltf`);
  const root = g.scene;
  root.name = id;
  return root;
}

// Place a model: centre on (x, z) in plan, sit its lowest point at y (or hang its top at yTop).
function place(obj, { x = 0, z = 0, y = 0, yTop, rotY = 0, scale = 1 }) {
  obj.scale.setScalar(scale);
  obj.rotation.y = rotY;
  obj.position.set(0, 0, 0);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x = x - c.x;
  obj.position.z = z - c.z;
  obj.position.y = yTop !== undefined ? yTop - box.max.y : y - box.min.y;
  obj.updateMatrixWorld(true);
  scene.add(obj);
  return new THREE.Box3().setFromObject(obj);
}

// Our own artwork for the frame (the stock texture carries placeholder text): soft colour fields.
function artworkTexture() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#e4dac8'; x.fillRect(0, 0, 768, 1024);
  const field = (y0, h, col, a) => {
    for (let i = 0; i < 26; i++) {
      x.globalAlpha = a * (0.25 + Math.random() * 0.2);
      x.fillStyle = col;
      const j = () => (Math.random() - 0.5) * 18;
      x.beginPath();
      x.roundRect(70 + j(), y0 + j(), 628 + j(), h + j(), 22);
      x.fill();
    }
    x.globalAlpha = 1;
  };
  x.filter = 'blur(5px)';
  field(90, 360, '#a85a3c', 0.85);
  field(500, 150, '#c8a15e', 0.85);
  field(690, 250, '#2a3467', 0.8);
  x.filter = 'none';
  // canvas grain
  const img = x.getImageData(0, 0, 768, 1024);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------- the room ----------------
// Plan (metres): back wall at z = BACK, left wall at x = LEFT, floor at y = 0. Visitors look from +z.
const BACK = -1.55, LEFT = -2.3, ROOM_H = 2.75;
const importance = new Map(); // mesh -> sampling weight per square metre (0 = sampled as a jittered grid)
const planes = []; // flat surfaces sampled on a jittered grid for even coverage
const PLANE_SPACING = +(params.get('plane') || 0.0115);
const kind = new Map(); // mesh -> 'floor' | 'wall' | 'obj'

async function build() {
  const hdr = await new HDRLoader().loadAsync('/assets/hdri/lythwood_lounge.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.55;
  scene.environmentRotation = new THREE.Euler(0, 1.2, 0);

  // Floor: herringbone oak
  const floorMat = new THREE.MeshStandardMaterial({
    map: loadTex('/assets/textures/herringbone_parquet/diff.jpg', true, [3.2, 3.2]),
    normalMap: loadTex('/assets/textures/herringbone_parquet/nor.jpg', false, [3.2, 3.2]),
    roughnessMap: loadTex('/assets/textures/herringbone_parquet/rough.jpg', false, [3.2, 3.2]),
    color: new THREE.Color(0.9, 0.86, 0.82),
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.6).rotateX(-Math.PI / 2), floorMat);
  floor.position.set(0.3, 0, BACK + 2.8);
  floor.receiveShadow = true;
  scene.add(floor);
  importance.set(floor, 0); kind.set(floor, 'floor'); planes.push({ mesh: floor, w: 6.4, h: 5.6, spacing: PLANE_SPACING });

  // Walls: warm limewash plaster
  const wallMat = () => new THREE.MeshStandardMaterial({
    map: loadTex('/assets/textures/painted_plaster_wall/diff.jpg', true, [2.4, 1.1]),
    normalMap: loadTex('/assets/textures/painted_plaster_wall/nor.jpg', false, [2.4, 1.1]),
    roughnessMap: loadTex('/assets/textures/painted_plaster_wall/rough.jpg', false, [2.4, 1.1]),
    color: new THREE.Color(0.74, 0.74, 0.72),
    side: THREE.DoubleSide,
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6.0, ROOM_H), wallMat());
  back.position.set(LEFT + 3.0, ROOM_H / 2, BACK);
  back.receiveShadow = true;
  scene.add(back);
  importance.set(back, 0); kind.set(back, 'wall'); planes.push({ mesh: back, w: 6.0, h: ROOM_H, spacing: PLANE_SPACING * 1.1 });
  const left = new THREE.Mesh(new THREE.PlaneGeometry(4.4, ROOM_H).rotateY(Math.PI / 2), wallMat());
  left.position.set(LEFT, ROOM_H / 2, BACK + 2.2);
  left.receiveShadow = true;
  scene.add(left);
  importance.set(left, 0); kind.set(left, 'wall'); planes.push({ mesh: left, w: 4.4, h: ROOM_H, spacing: PLANE_SPACING * 1.1 });
  // Skirting along both walls
  const skirtMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.82, 0.76, 0.68), roughness: 0.6 });
  const sk1 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.09, 0.018), skirtMat);
  sk1.position.set(LEFT + 3.0, 0.045, BACK + 0.009);
  const sk2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 4.4), skirtMat);
  sk2.position.set(LEFT + 0.009, 0.045, BACK + 2.2);
  for (const s of [sk1, sk2]) { s.receiveShadow = true; scene.add(s); importance.set(s, 1); kind.set(s, 'wall'); }

  // Rug: grey wool herringbone with a bound edge
  const rugMat = new THREE.MeshStandardMaterial({
    map: loadTex('/assets/textures/poly_wool_herringbone/diff.jpg', true, [3, 2]),
    normalMap: loadTex('/assets/textures/poly_wool_herringbone/nor.jpg', false, [3, 2]),
    roughness: 1,
    color: new THREE.Color(0.9, 0.86, 0.8),
  });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.008, 1.7), rugMat);
  rug.position.set(0.35, 0.004, -0.15);
  rug.receiveShadow = true;
  scene.add(rug);
  importance.set(rug, 1.1); kind.set(rug, 'obj');

  const add = async (id, opts, imp = 3) => {
    const m = await model(id);
    const box = place(m, opts);
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      if (/glass/i.test(o.material.name || o.name)) { o.visible = false; return; }
      importance.set(o, imp);
      kind.set(o, 'obj');
    });
    return { m, box };
  };

  // Sideboard along the back wall
  const cab = await add('modern_wooden_cabinet', { x: 0.05, z: BACK + 0.28, rotY: 0 }, 2.4);
  const top = cab.box.max.y;
  await add('ceramic_vase_01', { x: -0.75, z: BACK + 0.27, y: top }, 4);
  await add('brass_vase_01', { x: -0.42, z: BACK + 0.3, y: top, scale: 0.72 }, 4);
  await add('potted_plant_04', { x: 0.95, z: BACK + 0.26, y: top, scale: 1.25 }, 4);
  // Artwork above the sideboard
  const art = await add('hanging_picture_frame_01', { x: 0.2, z: BACK + 0.03, y: top + 0.32, rotY: 0, scale: 1.05 }, 3);
  const artTex = artworkTexture();
  art.m.traverse((o) => { if (o.isMesh && /artwork/i.test(o.material.name)) { o.material.map = artTex; o.material.normalMap = null; o.material.needsUpdate = true; } });
  // Fix the frame flat against the wall if it came in facing another way
  // Lounge chair, ottoman and a tall side table on the rug
  await add('mid_century_lounge_chair', { x: 0.55, z: -0.25, rotY: -0.55 }, 4.5);
  await add('Ottoman_01', { x: 1.25, z: 0.55, rotY: -0.35, scale: 0.85 }, 3.5);
  const side = await add('side_table_tall_01', { x: -0.35, z: -0.55 }, 3.5);
  await add('ceramic_vase_01', { x: -0.35, z: -0.55, y: side.box.max.y, scale: 0.55 }, 4);
  // Plants: a tall one in the corner, a leafy one by the sideboard
  await add('potted_plant_01', { x: LEFT + 0.5, z: BACK + 0.55, rotY: 0.6 }, 3.2);
  await add('potted_plant_02', { x: 1.75, z: BACK + 0.45, rotY: -0.4, scale: 1.1 }, 3.4);
  // Pendant over the side table
  const lamp = await add('modern_ceiling_lamp_01', { x: -0.35, z: -0.55, yTop: ROOM_H + 0.25, scale: 1.0 }, 4);
  let globe = null;
  lamp.m.traverse((o) => { if (o.isMesh && /globe/i.test(o.material.name)) { globe = o; o.castShadow = false; o.material.emissiveIntensity = 7; } });
  const gp = new THREE.Vector3();
  if (globe) new THREE.Box3().setFromObject(globe).getCenter(gp); else gp.set(-0.35, 1.9, -0.55);

  // Lights: soft daylight from a window behind the visitor's left, a warm pendant, the lounge HDRI.
  const sun = new THREE.DirectionalLight(0xfff1de, 2.4);
  sun.position.set(-3.2, 4.6, 3.6);
  sun.target.position.set(0.2, 0.4, -0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.left = -4; sun.shadow.camera.right = 4; sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4;
  sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 14;
  sun.shadow.radius = 6; sun.shadow.blurSamples = 24;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const bulb = new THREE.PointLight(0xffb978, 9, 0, 2);
  bulb.position.copy(gp).add(new THREE.Vector3(0, -0.06, 0));
  bulb.castShadow = true;
  bulb.shadow.mapSize.set(1024, 1024);
  bulb.shadow.radius = 4;
  bulb.shadow.bias = -0.002;
  scene.add(bulb);
  const fill = new THREE.PointLight(0xffd7aa, 2.2, 0, 2);
  fill.position.set(1.8, 1.7, 1.2);
  scene.add(fill);
  return { lampPos: gp };
}

// ---------------- sampling ----------------
function triArea(geo) {
  const p = geo.attributes.position, idx = geo.index;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let s = 0;
  const n = idx ? idx.count : p.count;
  for (let i = 0; i < n; i += 3) {
    const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
    a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); c.fromBufferAttribute(p, i2);
    s += b.sub(a).cross(c.sub(a)).length() * 0.5;
  }
  return s;
}

// Diorama fade: the room dissolves into the navy stage towards the open sides and the top.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function fade(kd, x, y, z) {
  const r = Math.hypot((x - 0.2) / 1.15, (z + 0.35) / 1.0);
  if (kd === 1) return 1 - smooth(1.95, 2.7, r);
  if (kd === 2) return (1 - smooth(1.85, 2.65, y)) * (1 - smooth(2.2, 3.0, r));
  return 1;
}

function sampleAll() {
  scene.updateMatrixWorld(true);
  const P = [], Nn = [], S = [], K = [];
  const push = (x, y, z, nx, ny, nz, sp, kd) => { P.push(x, y, z); Nn.push(nx, ny, nz); S.push(sp); K.push(kd); };

  // Flat surfaces: jittered grid, only where the fade leaves something to see.
  for (const pl of planes) {
    const g = pl.mesh.geometry, m = pl.mesh.matrixWorld;
    const v = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(m));
    const n = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 0).transformDirection(m);
    const e1 = v[1].clone().sub(v[0]), e2 = v[0].clone().sub(v[2]), o = v[2];
    const nu = Math.round(pl.w / pl.spacing), nv = Math.round(pl.h / pl.spacing);
    const kd = kind.get(pl.mesh) === 'floor' ? 1 : 2;
    let c = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const u = (i + 0.5 + (Math.random() - 0.5) * 0.7) / nu, w = (j + 0.5 + (Math.random() - 0.5) * 0.7) / nv;
      const x = o.x + e1.x * u + e2.x * w, y = o.y + e1.y * u + e2.y * w, z = o.z + e1.z * u + e2.z * w;
      if (fade(kd, x, y, z) < 0.03) continue;
      push(x, y, z, n.x, n.y, n.z, pl.spacing, kd);
      c++;
    }
    log(`plane ${kind.get(pl.mesh)}: ${c}`);
  }

  // Everything else: area-weighted random samples, denser on the things people look at.
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh && o.visible && importance.get(o) > 0) meshes.push(o); });
  const items = meshes.map((m) => {
    const g = m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    const area = triArea(g);
    return { m, g, area, w: area * importance.get(m) };
  });
  const wsum = items.reduce((t, it) => t + it.w, 0);
  const pos = new THREE.Vector3(), nor = new THREE.Vector3();
  for (const it of items) {
    const n = Math.max(40, Math.round((N_TOTAL * it.w) / wsum));
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(it.g)).build();
    const spacing = Math.sqrt(it.area / n);
    for (let i = 0; i < n; i++) {
      sampler.sample(pos, nor);
      nor.normalize();
      push(pos.x, pos.y, pos.z, nor.x, nor.y, nor.z, spacing, 0);
    }
  }
  log(`sampled ${S.length} points (${items.length} meshes, ${planes.length} planes)`);
  return { P: Float32Array.from(P), N: Float32Array.from(Nn), S: Float32Array.from(S), K: Uint8Array.from(K), count: S.length };
}

// ---------------- bake views ----------------
function views() {
  const out = [];
  const c = new THREE.Vector3(0.15, 0.8, -0.55);
  const ring = (r, h, a0, a1, step, target = c) => {
    for (let a = a0; a <= a1 + 1e-6; a += step) {
      const t = (a * Math.PI) / 180;
      const pos = new THREE.Vector3(target.x + Math.sin(t) * r, h, target.z + Math.cos(t) * r);
      if (pos.x < LEFT + 0.3 || pos.z < BACK + 0.4) continue; // stay inside the room
      out.push({ pos, target });
    }
  };
  ring(3.6, 1.55, -40, 80, 8);
  ring(2.5, 1.05, -45, 80, 12.5);
  ring(4.5, 2.3, -30, 80, 15);
  ring(3.0, 2.0, -40, 80, 20);
  ring(1.8, 0.55, -50, 50, 25);
  ring(1.35, 1.25, -40, 60, 25, new THREE.Vector3(0.55, 0.5, -0.3));
  ring(2.2, 2.55, -45, 45, 45);
  ring(1.6, 1.4, -30, 30, 30, new THREE.Vector3(0.05, 1.0, -1.3));
  return out;
}

async function bakeColours(s) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1);
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, W, H);
  gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.6, thickness: 1.2, scale: 1.0, samples: 16 });
  gtao.blendIntensity = 0.85;
  composer.addPass(gtao);
  composer.addPass(new OutputPass());

  // Linear view depth for the visibility test
  const depthRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: true });
  const depthMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'varying float vZ; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vZ; void main(){ gl_FragColor = vec4(vZ, 0.0, 0.0, 1.0); }',
  });
  const depth = new Float32Array(W * H * 4);
  const rgba = new Uint8Array(W * H * 4);
  const acc = new Float32Array(s.count * 4);
  const vp = new THREE.Matrix4();
  const list = views();
  const bg = scene.background;
  for (let v = 0; v < list.length; v++) {
    camera.position.copy(list[v].pos);
    camera.lookAt(list[v].target);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    // depth pass
    scene.overrideMaterial = depthMat;
    scene.background = null;
    renderer.setRenderTarget(depthRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(depthRT, 0, 0, W, H, depth);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    scene.background = bg;
    // colour pass
    composer.render();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); // read the tone-mapped canvas, not a pass target
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    if (SAVE_VIEWS && v % 6 === 0) {
      const blob = await new Promise((r) => renderer.domElement.toBlob(r, 'image/png'));
      await fetch(`/view/view-${String(v).padStart(2, '0')}.png`, { method: 'PUT', body: blob });
    }
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const e = vp.elements, ve = camera.matrixWorldInverse.elements;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    let hit = 0;
    for (let i = 0; i < s.count; i++) {
      const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2];
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      if (w <= 0.05) continue;
      const nx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
      const ny = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
      if (nx < -0.999 || nx > 0.999 || ny < -0.999 || ny > 0.999) continue;
      const fx = (nx * 0.5 + 0.5) * W - 0.5, fy = (ny * 0.5 + 0.5) * H - 0.5;
      const px = Math.round(fx), py = Math.round(fy);
      const zv = -(ve[2] * x + ve[6] * y + ve[10] * z + ve[14]);
      const zb = depth[(py * W + px) * 4];
      if (zb <= 0) continue;
      if (Math.abs(zb - zv) > 0.006 + 0.005 * zv) continue;
      let dx = cx - x, dy = cy - y, dz = cz - z;
      const dl = Math.hypot(dx, dy, dz);
      dx /= dl; dy /= dl; dz /= dl;
      const cos = Math.abs(dx * s.N[i * 3] + dy * s.N[i * 3 + 1] + dz * s.N[i * 3 + 2]);
      if (cos < 0.12) continue;
      const wt = (cos * cos * cos * cos) / (zv * zv);
      // bilinear colour
      const x0 = Math.max(0, Math.min(W - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(H - 2, Math.floor(fy)));
      const tx = Math.min(1, Math.max(0, fx - x0)), ty = Math.min(1, Math.max(0, fy - y0));
      const o00 = (y0 * W + x0) * 4, o10 = o00 + 4, o01 = o00 + W * 4, o11 = o01 + 4;
      for (let ch = 0; ch < 3; ch++) {
        const val = (rgba[o00 + ch] * (1 - tx) + rgba[o10 + ch] * tx) * (1 - ty) + (rgba[o01 + ch] * (1 - tx) + rgba[o11 + ch] * tx) * ty;
        acc[i * 4 + ch] += (val / 255) * wt;
      }
      acc[i * 4 + 3] += wt;
      hit++;
    }
    log(`view ${v + 1}/${list.length}: ${hit} samples seen`);
  }
  return acc;
}

// ---------------- assemble Gaussians ----------------
function assemble(s, acc) {
  const STRIDE = 14;
  const out = new Float32Array(s.count * STRIDE);
  const q = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < s.count; i++) {
    const wsum = acc[i * 4 + 3];
    if (wsum <= 0) continue;
    const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2];
    const a = 0.99 * fade(s.K[i], x, y, z);
    if (a < 0.03) continue;
    n.set(s.N[i * 3], s.N[i * 3 + 1], s.N[i * 3 + 2]);
    q.setFromUnitVectors(zAxis, n);
    const sp = s.S[i];
    // Enough overlap that surfaces read as solid (a regular grid needs ~0.85 spacing, random samples ~1.0).
    const st = sp * (s.K[i] ? 0.85 : 0.98), sn = Math.max(0.0008, sp * 0.15);
    const o = k * STRIDE;
    out[o] = x; out[o + 1] = y; out[o + 2] = z;
    out[o + 3] = st; out[o + 4] = st; out[o + 5] = sn;
    out[o + 6] = q.x; out[o + 7] = q.y; out[o + 8] = q.z; out[o + 9] = q.w;
    out[o + 10] = a;
    out[o + 11] = acc[i * 4] / wsum; out[o + 12] = acc[i * 4 + 1] / wsum; out[o + 13] = acc[i * 4 + 2] / wsum;
    k++;
  }
  log(`kept ${k} of ${s.count}`);
  return out.subarray(0, k * STRIDE);
}

try {
  await build();
  await new Promise((r) => setTimeout(r, 1500)); // textures
  const s = sampleAll();
  const acc = await bakeColours(s);
  const data = assemble(s, acc);
  await fetch('/result', { method: 'PUT', body: data });
  log('done');
} catch (err) {
  console.log('BAKE FAILED', err && err.stack ? err.stack : err);
  await fetch('/result', { method: 'PUT', body: new Float32Array(0) });
}
