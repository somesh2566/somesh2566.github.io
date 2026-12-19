import type { DemoCtx } from './boot';
import { onVisible } from './boot';
import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial,
  MeshStandardMaterial, DataTexture, RGBAFormat, UnsignedByteType, RepeatWrapping, SRGBColorSpace,
  LinearMipmapLinearFilter, LinearFilter, DoubleSide, Color, DirectionalLight, HemisphereLight, PCFShadowMap,
  PlaneGeometry, ShadowMaterial, CylinderGeometry, SphereGeometry, TorusGeometry, InstancedMesh, Object3D,
  Raycaster, Vector2, Vector3, Plane, PMREMGenerator, NeutralToneMapping, Group, DynamicDrawUsage,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  FABRICS, createHost, RAIL_Y, RAIL_Z, RAIL_R, RING_R, RING_Y, CLIP_TOP, CLIP_LEN, WALL_Z, RAIL_HALF, BRACKET_X,
  CLOTH_W, DROP, type FabricKey, type ToSim, type FromSim,
} from './cloth/sim';

/*
  Fabric you can touch: the scene, the input and the bridge to the simulation.
  The physics and the weave textures run in a Web Worker (cloth/worker.ts, falling back to the main thread with the
  same code). Each frame the main thread hands the worker two spare buffers and gets back the latest positions and
  normals, so the render loop never waits on the solver.
*/

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  const root = stage.querySelector<HTMLElement>('.cloth')!;
  const box = root.querySelector<HTMLElement>('.cloth-stage')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.cloth-canvas')!;
  const note = root.querySelector<HTMLElement>('.cloth-note')!;
  const line = root.querySelector<HTMLElement>('.cloth-line')!;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.cloth-btn'));

  // Without WebGL2 the poster stays, with a one-line note (checked first so three.js does not log errors)
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) { note.hidden = false; root.classList.add('no-gl'); return; }
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    note.hidden = false;
    root.classList.add('no-gl');
    return;
  }

  const small = ctx.coarse || Math.min(window.innerWidth, window.innerHeight) < 560;
  const weak = small || (navigator.hardwareConcurrency || 8) <= 4;
  const NX = small ? 56 : 80, NY = small ? 42 : 60, RINGS = small ? 9 : 11, N = NX * NY;
  const d = CLOTH_W / (NX - 1);
  const ringIdx = Array.from({ length: RINGS }, (_, k) => Math.round((k * (NX - 1)) / (RINGS - 1)));
  let dprCap = Math.min(window.devicePixelRatio || 1, weak ? 1.5 : 2);

  renderer.setPixelRatio(dprCap);
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  envScene.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as MeshStandardMaterial).dispose(); } });
  pmrem.dispose();
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(26, 1.5, 0.1, 30);

  // Lights: a soft key from the upper left that rakes across the folds and throws the shadow, a cool fill,
  // and a warm bounce from below
  const key = new DirectionalLight(0xfff4e6, 2.3);
  key.position.set(-2.7, 1.7, 2.1);
  key.target.position.set(0.05, -0.8, WALL_Z);
  key.castShadow = true;
  const sm = key.shadow;
  sm.mapSize.set(weak ? 1024 : 2048, weak ? 1024 : 2048);
  sm.camera.left = -1.35; sm.camera.right = 1.35; sm.camera.top = 1.0; sm.camera.bottom = -1.05;
  sm.camera.near = 0.5; sm.camera.far = 7;
  sm.radius = weak ? 4 : 7;
  sm.bias = -0.0005; sm.normalBias = 0.012;
  scene.add(key, key.target);
  const fill = new DirectionalLight(0xdfe6ff, 0.35);
  fill.position.set(2.2, 0.4, 2.4);
  scene.add(fill);
  scene.add(new HemisphereLight(0xf2f4fa, 0xb9a98e, 0.3));

  // Wall: catches the shadow only; the paper colour comes from the page behind the canvas
  const wall = new Mesh(new PlaneGeometry(8, 6), new ShadowMaterial({ color: new Color('#10134a'), opacity: 0.2 }));
  wall.position.set(0, -0.8, WALL_Z);
  wall.receiveShadow = true;
  scene.add(wall);

  // Rail, finials, brackets and wall plates in brushed brass
  const brass = new MeshStandardMaterial({ color: '#b8975f', metalness: 1, roughness: 0.36, envMapIntensity: 1.15 });
  const railGroup = new Group();
  const rod = new Mesh(new CylinderGeometry(RAIL_R, RAIL_R, RAIL_HALF * 2, 24), brass);
  rod.rotation.z = Math.PI / 2;
  railGroup.add(rod);
  const finGeo = new SphereGeometry(0.024, 24, 16);
  const collarGeo = new CylinderGeometry(0.015, 0.015, 0.012, 24);
  const armGeo = new CylinderGeometry(0.0065, 0.0065, -WALL_Z, 16);
  const plateGeo = new CylinderGeometry(0.028, 0.028, 0.008, 32);
  for (const s of [-1, 1]) {
    const fin = new Mesh(finGeo, brass); fin.position.set(s * (RAIL_HALF + 0.02), RAIL_Y, RAIL_Z); railGroup.add(fin);
    const col = new Mesh(collarGeo, brass); col.rotation.z = Math.PI / 2; col.position.set(s * (RAIL_HALF - 0.002), RAIL_Y, RAIL_Z); railGroup.add(col);
    const arm = new Mesh(armGeo, brass); arm.rotation.x = Math.PI / 2; arm.position.set(s * BRACKET_X, RAIL_Y, WALL_Z / 2); railGroup.add(arm);
    const plate = new Mesh(plateGeo, brass); plate.rotation.x = Math.PI / 2; plate.position.set(s * BRACKET_X, RAIL_Y, WALL_Z + 0.004); railGroup.add(plate);
  }
  railGroup.traverse((o) => { o.castShadow = true; });
  scene.add(railGroup);

  // Cloth geometry: positions and normals arrive from the simulation each frame
  const geo = new BufferGeometry();
  const posAttr = new BufferAttribute(new Float32Array(N * 3), 3).setUsage(DynamicDrawUsage);
  const nrmAttr = new BufferAttribute(new Float32Array(N * 3), 3).setUsage(DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('normal', nrmAttr);
  const uv = new Float32Array(N * 2); // in metres; each weave sets its own repeat
  for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) { const i = r * NX + c; uv[i * 2] = c * d; uv[i * 2 + 1] = (NY - 1 - r) * d; }
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  const idx = new Uint32Array((NX - 1) * (NY - 1) * 6);
  let o = 0;
  for (let r = 0; r < NY - 1; r++) {
    for (let c = 0; c < NX - 1; c++) {
      const a = r * NX + c, b = a + 1, cc = a + NX, dd = cc + 1;
      idx[o++] = a; idx[o++] = cc; idx[o++] = b;
      idx[o++] = b; idx[o++] = cc; idx[o++] = dd;
    }
  }
  geo.setIndex(new BufferAttribute(idx, 1));

  // One physical material per fabric; the weave maps arrive from the worker
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const materials = {} as Record<FabricKey, MeshPhysicalMaterial>;
  for (const k of Object.keys(FABRICS) as FabricKey[]) {
    const f = FABRICS[k];
    const m = new MeshPhysicalMaterial({
      color: f.color, roughness: f.rough[1], metalness: 0, side: DoubleSide,
      normalScale: new Vector2(f.normalScale, f.normalScale),
      sheen: f.sheen, sheenColor: new Color(f.sheenColor), sheenRoughness: f.sheenRoughness,
      envMapIntensity: f.envIntensity,
    });
    if (f.anisotropy > 0) { m.anisotropy = f.anisotropy; m.anisotropyRotation = Math.PI / 2; }
    materials[k] = m;
  }
  let current: FabricKey = 'linen';
  const cloth = new Mesh(geo, materials[current]);
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  cloth.frustumCulled = false;
  scene.add(cloth);

  const applyWeave = (m: Extract<FromSim, { type: 'weave' }>) => {
    const f = FABRICS[m.fabric], mat = materials[m.fabric];
    const tex = (data: Uint8Array, srgb: boolean) => {
      const t = new DataTexture(data, m.S, m.S, RGBAFormat, UnsignedByteType);
      t.wrapS = t.wrapT = RepeatWrapping;
      t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
      t.generateMipmaps = true; t.anisotropy = maxAniso;
      t.repeat.set(1 / f.tile, 1 / f.tile);
      if (srgb) t.colorSpace = SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    };
    mat.map = tex(m.col, true); mat.normalMap = tex(m.nor, false); mat.roughnessMap = tex(m.rgh, false);
    mat.roughness = 1;
    mat.needsUpdate = true;
    // Compile the shader now, while nothing is moving, so switching fabric later does not stutter
    if (camera.aspect && ready) {
      const was = cloth.material;
      cloth.material = mat;
      renderer.compile(scene, camera);
      cloth.material = was;
    }
  };

  // Rings and the little clips that hold the cloth
  const ringGeo = new TorusGeometry(RING_R, 0.0032, 10, 36);
  ringGeo.rotateY(Math.PI / 2);
  const rings = new InstancedMesh(ringGeo, brass, RINGS);
  const clipGeo = new CylinderGeometry(0.003, 0.0042, CLIP_LEN, 10);
  const clips = new InstancedMesh(clipGeo, brass, RINGS);
  rings.castShadow = clips.castShadow = true;
  rings.frustumCulled = clips.frustumCulled = false;
  scene.add(rings, clips);
  const dummy = new Object3D();
  const placeRings = () => {
    const p = posAttr.array as Float32Array;
    for (let k = 0; k < RINGS; k++) {
      const x = p[ringIdx[k] * 3];
      dummy.position.set(x, RING_Y, RAIL_Z); dummy.updateMatrix();
      rings.setMatrixAt(k, dummy.matrix);
      dummy.position.set(x, CLIP_TOP - CLIP_LEN / 2, RAIL_Z); dummy.updateMatrix();
      clips.setMatrixAt(k, dummy.matrix);
    }
    rings.instanceMatrix.needsUpdate = true; clips.instanceMatrix.needsUpdate = true;
  };

  // Camera framing: fit the rail and the hem with a little air, whatever the stage shape
  const fit = () => {
    const w = box.clientWidth || 1, h = box.clientHeight || 1;
    camera.aspect = w / h;
    const vh = Math.tan(((camera.fov / 2) * Math.PI) / 180);
    const top = 0.16, bottom = -(DROP + (NY - 1) * d) - 0.22;
    // In portrait the rail ends may run out of frame, like a close photograph; the cloth stays whole
    const H = top - bottom, W = camera.aspect < 1 ? CLOTH_W * 0.86 + 0.16 : RAIL_HALF * 2 + 0.34;
    const dist = Math.max(H / 2 / vh, W / 2 / (vh * camera.aspect));
    const cy = (top + bottom) / 2;
    camera.position.set(0.12, cy + 0.32, dist);
    camera.lookAt(0, cy + 0.02, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  // ---------- bridge to the simulation ----------
  let ready = false, inFlight = false, fresh = false, maxV = 1, busy = false, simMs = 0;
  let spare: { pos?: Float32Array; nrm?: Float32Array } = {};
  let onReady: () => void = () => {};
  const receive = (m: FromSim) => {
    if (m.type === 'weave') { applyWeave(m); return; }
    // Swap the fresh arrays into the geometry and keep the old ones to hand back
    spare = { pos: posAttr.array as Float32Array, nrm: nrmAttr.array as Float32Array };
    posAttr.array = m.pos; nrmAttr.array = m.nrm;
    posAttr.needsUpdate = true; nrmAttr.needsUpdate = true;
    maxV = m.maxV; busy = m.busy; simMs = m.simMs;
    inFlight = false; fresh = true;
    if (m.ready && !ready) { ready = true; onReady(); }
  };
  let send: (m: ToSim, transfer?: Transferable[]) => void;
  const inline = () => {
    const host = createHost((m) => queueMicrotask(() => receive(m)));
    send = (m) => host(m);
    box.dataset.sim = 'main thread';
  };
  try {
    const worker = new Worker(new URL('./cloth/worker.ts', import.meta.url), { type: 'module' });
    send = (m, t) => worker.postMessage(m, t || []);
    box.dataset.sim = 'worker';
    worker.onmessage = (e: MessageEvent<FromSim>) => receive(e.data);
    worker.onerror = () => {
      // The worker could not start: run the same simulation here instead
      if (ready) return;
      worker.terminate();
      inline();
      start();
    };
  } catch {
    inline();
  }
  const start = () => send({ type: 'init', NX, NY, rings: RINGS, fabric: current, reduced: ctx.reduced || ctx.still, tex: small ? 256 : 512, settle: 150 });
  start();
  await new Promise<void>((r) => { onReady = r; });

  fit();
  placeRings();
  renderer.compile(scene, camera);

  // ---------- loop ----------
  let visible = true, running = false, lastPost = 0, still = 0;
  let frames = 0, tAcc = 0, lastT = 0, slow = 0;
  const render = () => { placeRings(); renderer.render(scene, camera); };
  const post = (now: number) => {
    const dt = lastPost ? (now - lastPost) / 1000 : 1 / 60;
    lastPost = now;
    inFlight = true;
    const { pos, nrm } = spare;
    spare = {};
    send({ type: 'step', dt, pos, nrm }, pos && nrm ? [pos.buffer, nrm.buffer] : []);
  };
  const loop = (t: number) => {
    if (!running) return;
    if (fresh) { render(); fresh = false; }
    if (!inFlight) post(t);
    // Adaptive quality: lower the pixel ratio if frames keep running long
    if (lastT) { tAcc += t - lastT; frames++; }
    lastT = t;
    if (frames === 90) {
      const avg = tAcc / frames;
      box.dataset.simMs = simMs.toFixed(2);
      box.dataset.frameMs = avg.toFixed(1);
      box.dataset.maxV = maxV.toFixed(4);
      if (avg > 22 && dprCap > 1) { if (++slow >= 2) { dprCap = Math.max(1, dprCap - 0.25); renderer.setPixelRatio(dprCap); fit(); slow = 0; } }
      else slow = 0;
      frames = 0; tAcc = 0;
    }
    // With reduced motion there is no breeze, so sleep once the cloth has come to rest
    if ((ctx.reduced || ctx.still) && !busy) {
      still = maxV < 0.015 ? still + 1 : 0; // under 0.25 mm per frame
      if (still > 40) { running = false; box.dataset.asleep = '1'; return; }
    }
    requestAnimationFrame(loop);
  };
  const wake = () => {
    still = 0;
    if (running || !visible || document.hidden) return;
    delete box.dataset.asleep;
    running = true; lastPost = 0; lastT = 0; frames = 0; tAcc = 0;
    requestAnimationFrame(loop);
  };
  onVisible(box, (v) => { visible = v; if (v) wake(); else running = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else wake(); });
  new ResizeObserver(() => { fit(); render(); }).observe(box);

  render();
  box.dataset.grid = `${NX}x${NY}`;
  root.classList.add('live');
  box.tabIndex = 0;
  box.setAttribute('role', 'application');
  box.setAttribute('aria-roledescription', 'fabric sample');
  box.setAttribute('aria-label', 'A length of fabric hanging from a brass rail. Drag it to pull it and let go to watch it fall. With the keyboard, arrow keys tug it and Space flicks it.');

  wake();

  // ---------- pointer ----------
  const ray = new Raycaster();
  const ndc = new Vector2();
  const plane = new Plane();
  const hit = new Vector3();
  const camDir = new Vector3();
  const tmp = new Vector3();
  let pointerId = -1, hoverQueued = false;
  const toNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  const pick = () => {
    geo.computeBoundingSphere();
    const hits = ray.intersectObject(cloth, false);
    if (!hits.length || !hits[0].face) return -1;
    const p = posAttr.array as Float32Array, q = hits[0].point;
    const { a, b, c } = hits[0].face;
    let best = a, bd = Infinity;
    for (const v of [a, b, c]) {
      const dx = p[v * 3] - q.x, dy = p[v * 3 + 1] - q.y, dz = p[v * 3 + 2] - q.z;
      const dd = dx * dx + dy * dy + dz * dz;
      if (dd < bd) { bd = dd; best = v; }
    }
    // The top row is the header tape on the rings: hold the cloth just below it instead
    if (best < NX) best += NX;
    hit.copy(q);
    return best;
  };
  const touched = () => root.classList.add('touched');
  canvas.addEventListener('pointerdown', (e) => {
    if (pointerId !== -1 || e.button > 0) return;
    toNdc(e);
    const i = pick();
    if (i < 0) return;
    e.preventDefault();
    pointerId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    camera.getWorldDirection(camDir);
    plane.setFromNormalAndCoplanarPoint(camDir, hit);
    const p = posAttr.array as Float32Array;
    send({ type: 'grab', i, x: p[i * 3], y: p[i * 3 + 1], z: p[i * 3 + 2], radius: small ? 1.6 : 2.2 });
    canvas.style.cursor = 'grabbing';
    touched();
    wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === pointerId) {
      toNdc(e);
      if (ray.ray.intersectPlane(plane, tmp)) send({ type: 'target', x: tmp.x, y: tmp.y, z: Math.max(tmp.z, WALL_Z + 0.02) });
      return;
    }
    // Hover cursor for the mouse, at most one raycast per frame
    if (e.pointerType !== 'mouse' || pointerId !== -1 || hoverQueued) return;
    hoverQueued = true;
    requestAnimationFrame(() => { hoverQueued = false; toNdc(e); canvas.style.cursor = pick() >= 0 ? 'grab' : ''; });
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    pointerId = -1;
    send({ type: 'release' });
    canvas.style.cursor = 'grab';
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);

  // ---------- keyboard ----------
  box.addEventListener('keydown', (e) => {
    if (e.target !== box || e.altKey || e.ctrlKey || e.metaKey) return;
    const s = 0.16;
    switch (e.key) {
      case 'ArrowLeft': send({ type: 'tug', dx: -s, dy: 0.02, dz: 0.04 }); break;
      case 'ArrowRight': send({ type: 'tug', dx: s, dy: 0.02, dz: 0.04 }); break;
      case 'ArrowUp': send({ type: 'tug', dx: 0, dy: s * 0.9, dz: 0.12 }); break;
      case 'ArrowDown': send({ type: 'tug', dx: 0, dy: -0.04, dz: s * 0.9 }); break;
      case ' ': case 'Spacebar': send({ type: 'flick' }); break;
      default: return;
    }
    e.preventDefault();
    touched();
    wake();
  });

  // "Pause motion" on the page: calm the breeze and let the cloth come to rest (or wake it again)
  ctx.onStill((still) => { send({ type: 'calm', on: ctx.reduced || still }); wake(); });

  // ---------- fabric toggles ----------
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.fabric as FabricKey;
      if (!k || k === current || !(k in FABRICS)) return;
      current = k;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      line.textContent = btn.dataset.line || '';
      cloth.material = materials[k];
      send({ type: 'fabric', fabric: k, sway: !ctx.reduced && !ctx.still });
      wake();
    });
  });
}
