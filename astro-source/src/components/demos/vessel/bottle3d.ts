// Vessel: the real-time glass bottle. Lazy-loaded by loader.ts; Three.js lives only in this chunk.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { SCENTS, SIZES, SHAPES, type Config, type ShapeId } from './config';
import { drawLabel, labelFontsReady, LABEL_RATIO } from './label';

// Ribbed bottle: modelled by Michaela Blanchfield on Sketchfab (CC BY 4.0), cleaned by scripts/prep-bottle.mjs into
// five named parts (glass, liquid, cap, label, tube), no textures, meshopt-compressed. Credit on /credits.
// Every shape is normalised to the same height, so a second model drops in without retuning the camera.
const BOTTLE_HEIGHT = 2.83; // scene units, cap included, before the size scale
const PEDESTAL_R = 1.18;
const FOV = 26;

type Subscribe = (fn: (c: Config) => void) => unknown;
export type BottleApi = { turn(dir: number): void; focusLabel(on: boolean): void };

const BACKDROP = ['#f6f8f6', '#e2e8e6', '#c4cfcb'];

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Soft round shadow or light: `stops` are [offset 0..1, alpha 0..1]. */
function radial(rgb: string, stops: [number, number][]) {
  return canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, a]) => g.addColorStop(o, `rgba(${rgb},${a})`));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
}

type Prepared = {
  root: THREE.Group;
  baseRadius: number; // footprint radius at scale 1, for the contact shadow
  label: { center: THREE.Vector3; width: number; height: number };
};

export async function mountBottle(host: HTMLElement, subscribe: Subscribe, opts: { shapes: ShapeId[] }): Promise<BottleApi> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const available = SHAPES.filter((s) => opts.shapes.includes(s.id));
  if (!available.length) available.push(SHAPES[0]);
  const gltfCache = new Map<ShapeId, Promise<THREE.Group>>();
  const fetchShape = (id: ShapeId) => {
    if (!gltfCache.has(id)) gltfCache.set(id, loader.loadAsync((available.find((s) => s.id === id) ?? available[0]).model).then((g) => g.scene));
    return gltfCache.get(id)!;
  };
  // Start the first download before anything else; the SVG bottle stays on screen until the first 3D frame is ready
  const firstShape = available[0].id;
  void fetchShape(firstShape);

  const dpr = window.devicePixelRatio || 1;
  const renderer = new THREE.WebGLRenderer({ antialias: dpr < 2, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(dpr, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  host.append(renderer.domElement);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  // RoomEnvironment lights the glass straight away; the real studio HDRI replaces it once it arrives (see loadStudioHdr)
  const pmrem = new THREE.PMREMGenerator(renderer);
  let roomEnv: THREE.WebGLRenderTarget | null = pmrem.fromScene(new RoomEnvironment(), 0);
  scene.environment = roomEnv.texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60);
  scene.add(camera);

  // Backdrop: a seamless studio sweep, fixed to the camera so it never shows an edge
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: canvasTexture(512, 512, (ctx) => {
        ctx.fillStyle = BACKDROP[2];
        ctx.fillRect(0, 0, 512, 512);
        ctx.save();
        ctx.translate(256, 200);
        ctx.scale(1, 0.9);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.62 * 512);
        g.addColorStop(0, BACKDROP[0]);
        g.addColorStop(0.5, BACKDROP[1]);
        g.addColorStop(1, BACKDROP[2]);
        ctx.fillStyle = g;
        ctx.fillRect(-512, -512, 1024, 1024);
        ctx.restore();
      }),
    }),
  );
  const BACK_Z = 18;
  backdrop.position.set(0, 0, -BACK_Z);
  camera.add(backdrop);

  // Light: the glass is lit from behind, as in a studio, so the liquid glows and throws colour forward onto the stone
  const back = new THREE.DirectionalLight(0xffffff, 1.4);
  back.position.set(-3, 5, -4);
  scene.add(back);
  const fill = new THREE.DirectionalLight(0xffffff, 0.7);
  fill.position.set(3.5, 3, 5);
  scene.add(fill);

  // Pedestal: a pale stone column with a softened edge that runs out of the bottom of the frame
  {
    const R = PEDESTAL_R;
    const profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(R - 0.05, 0),
      new THREE.Vector2(R - 0.018, -0.006),
      new THREE.Vector2(R - 0.004, -0.022),
      new THREE.Vector2(R, -0.05),
      new THREE.Vector2(R, -9),
    ];
    const pedestal = new THREE.Mesh(
      new THREE.LatheGeometry(profile, 160),
      new THREE.MeshPhysicalMaterial({ color: '#c2ccc7', roughness: 0.82, metalness: 0, sheen: 0.35, sheenRoughness: 0.9, sheenColor: new THREE.Color('#f4f7f5'), envMapIntensity: 0.75 }),
    );
    scene.add(pedestal);
  }

  // Shadows and coloured light on the pedestal, scaled with the bottle
  const base = new THREE.Group();
  scene.add(base);
  const flat = (tex: THREE.Texture, y: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    base.add(m);
    return m;
  };
  const contact = flat(radial('14,32,28', [[0, 0.75], [0.72, 0.62], [0.86, 0.22], [1, 0]]), 0.003);
  const soft = flat(radial('22,48,43', [[0, 0.32], [0.45, 0.18], [1, 0]]), 0.002);
  const caustic = flat(radial('255,255,255', [[0, 0.9], [0.35, 0.45], [1, 0]]), 0.004);
  const causticMat = caustic.material as THREE.MeshBasicMaterial;
  causticMat.opacity = 0.5;

  // Shared materials: every shape wears the same glass, liquid, caps and label
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', transmission: 1, roughness: 0.015, ior: 1.5, thickness: 0.35,
    attenuationColor: new THREE.Color('#dbe8e3'), attenuationDistance: 3,
    clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 1,
  });
  const liquidMat = new THREE.MeshPhysicalMaterial({ color: SCENTS[0].color, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, emissive: SCENTS[0].color, emissiveIntensity: 0.12, envMapIntensity: 0.6 });
  // Liquid depth: deeper colour where you look straight through it, lighter and brighter where it thins at the sides
  liquidMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      float vsEdge = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.5);
      diffuseColor.rgb = mix(diffuseColor.rgb * 0.8, min(diffuseColor.rgb * 1.22 + 0.05, vec3(1.0)), vsEdge);`,
    );
  };
  liquidMat.customProgramCacheKey = () => 'vessel-liquid';
  const tubeMat = new THREE.MeshStandardMaterial({ color: '#eef3f1', roughness: 0.25, metalness: 0, transparent: true, opacity: 0.5 });
  const brushed = canvasTexture(4, 512, (ctx) => {
    for (let y = 0; y < 512; y++) {
      const v = 105 + Math.random() * 40;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 4, 1);
    }
  }, false);
  const caps = {
    brass: new THREE.MeshPhysicalMaterial({ color: '#c9a227', metalness: 1, roughness: 0.34, roughnessMap: brushed, clearcoat: 0.2 }),
    black: new THREE.MeshPhysicalMaterial({ color: '#1a1c1b', metalness: 0.1, roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.5 }),
    porcelain: new THREE.MeshPhysicalMaterial({ color: '#f4f1ea', metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }),
  };

  // Label: one canvas, drawn by the same code as the 2D preview, large enough to stay sharp in the close-up
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 2048;
  labelCanvas.height = Math.round(2048 / LABEL_RATIO);
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = maxAniso;
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, emissiveMap: labelTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.22, roughness: 0.42, metalness: 0, envMapIntensity: 0.4 });
  const fontsP = labelFontsReady();

  const cylindricalUV = (g: THREE.BufferGeometry) => {
    const pos = g.getAttribute('position');
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = Math.atan2(pos.getZ(i), pos.getX(i)) / (Math.PI * 2) + 0.5;
      uv[i * 2 + 1] = (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y || 1);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  };
  const planarUV = (g: THREE.BufferGeometry) => {
    const pos = g.getAttribute('position');
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x || 1);
      uv[i * 2 + 1] = (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y || 1);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  };

  const prepared = new Map<ShapeId, Promise<Prepared>>();
  const build = async (id: ShapeId): Promise<Prepared> => {
    const model = await fetchShape(id);
    const root = new THREE.Group();
    root.add(model);
    const find = (name: string) => {
      const m = model.getObjectByName(name);
      return m instanceof THREE.Mesh ? m : null;
    };
    const glass = find('glass');
    if (!glass) throw new Error(`Vessel: bottle "${id}" has no glass part`);
    glass.material = glassMat;
    const liquid = find('liquid');
    if (liquid) liquid.material = liquidMat;
    const tube = find('tube');
    if (tube) tube.material = tubeMat;
    const cap = find('cap');
    if (cap) {
      cylindricalUV(cap.geometry as THREE.BufferGeometry);
      cap.material = caps.brass;
      cap.userData.isCap = true;
    }

    // Normalise: the same height for every shape, standing on y = 0, centred
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    model.scale.multiplyScalar(BOTTLE_HEIGHT / (box.max.y - box.min.y));
    model.updateMatrixWorld(true);
    box.setFromObject(model);
    model.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    model.updateMatrixWorld(true);
    const glassBox = new THREE.Box3().setFromObject(glass);
    const baseRadius = (Math.max(glassBox.max.x - glassBox.min.x, glassBox.max.z - glassBox.min.z) / 2) * 0.66;

    let label = find('label');
    if (label) {
      planarUV(label.geometry as THREE.BufferGeometry);
    } else {
      // No label plate in this model: put a flat one on the front of the glass at mid-height
      const w = (glassBox.max.x - glassBox.min.x) * 0.5;
      label = new THREE.Mesh(new THREE.PlaneGeometry(w, w / LABEL_RATIO), labelMat);
      label.position.set((glassBox.min.x + glassBox.max.x) / 2, (glassBox.min.y + glassBox.max.y) / 2, glassBox.max.z + 0.004);
      root.add(label);
    }
    label.material = labelMat;
    root.updateMatrixWorld(true);
    const lb = new THREE.Box3().setFromObject(label);
    return { root, baseRadius, label: { center: lb.getCenter(new THREE.Vector3()), width: lb.max.x - lb.min.x, height: lb.max.y - lb.min.y } };
  };
  const prepare = (id: ShapeId) => {
    if (!prepared.has(id)) prepared.set(id, build(id));
    return prepared.get(id)!;
  };

  const bottle = new THREE.Group();
  scene.add(bottle);
  let current = await prepare(firstShape);
  let currentId: ShapeId = firstShape;
  bottle.add(current.root);
  const placeShadows = () => {
    const r = current.baseRadius;
    contact.scale.setScalar(r * 2.5);
    soft.scale.setScalar(r * 5.2);
    soft.position.set(r * 0.25, 0.002, r * 0.35);
    caustic.scale.set(r * 2.8, r * 1.8, 1);
    caustic.position.set(r * 0.55, 0.004, r * 1.05);
  };
  placeShadows();
  await fontsP;

  // State the render loop eases towards
  const liquidTarget = new THREE.Color(SCENTS[0].color);
  let capMat = caps.brass;
  let scaleTarget = 0.9, scale = 0.9;
  // ?still holds a fixed three-quarter view with no idle turn (used by scripts/vessel-shot.mjs to render the hero still)
  const still = /[?&]still\b/.test(location.search);
  let angle = 0.5, target = 0.5, vel = 0, dragging = false, lastInteract = -1e9;
  if (still) angle = target = 0.38;
  let zoom = 0, zoomTarget = 0;
  let lastEngraving = '';
  let wanted: ShapeId = firstShape;
  const faceFront = () => {
    target = Math.round(angle / (Math.PI * 2)) * Math.PI * 2;
    vel = 0;
    lastInteract = performance.now();
  };
  const applyCap = () => current.root.traverse((o) => { if (o instanceof THREE.Mesh && o.userData.isCap) o.material = capMat; });

  subscribe((c) => {
    liquidTarget.set(SCENTS.find((s) => s.id === c.scent)!.color);
    scaleTarget = SIZES.find((s) => s.ml === c.size)!.scale;
    capMat = caps[c.cap];
    applyCap();
    drawLabel(labelCanvas.getContext('2d')!, labelCanvas.width, labelCanvas.height, c);
    labelTex.needsUpdate = true;
    if (c.engraving !== lastEngraving) {
      lastEngraving = c.engraving;
      if (c.engraving) {
        faceFront();
        zoomTarget = 1;
      }
    }
    wanted = c.shape;
    if (c.shape !== currentId && available.some((s) => s.id === c.shape)) {
      const want = c.shape;
      prepare(want)
        .then((p) => {
          if (want !== wanted) return;
          bottle.remove(current.root);
          current = p;
          currentId = want;
          bottle.add(p.root);
          applyCap();
          placeShadows();
        })
        .catch((err) => console.warn('Vessel: could not load that bottle shape.', err));
    }
  });

  // Camera: a full view of the bottle on its pedestal, and a close-up that fills the frame with the label
  const fullPos = new THREE.Vector3(), fullLook = new THREE.Vector3();
  const closePos = new THREE.Vector3(), closeLook = new THREE.Vector3();
  let aspect = 1;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const frameFull = () => {
    // Visible height: the 100 ml bottle fills about two thirds; never narrower than the pedestal plus a margin
    const vh = Math.max(4.5, (PEDESTAL_R * 2 + 0.9) / aspect);
    const dist = vh / 2 / tanHalf;
    const lookY = vh * 0.25;
    fullLook.set(0, lookY, 0);
    fullPos.set(0, lookY + dist * 0.1, dist);
  };
  const frameClose = () => {
    const l = current.label;
    const lw = l.width * scale, lh = l.height * scale;
    const c = l.center.clone().multiplyScalar(scale);
    const vw = lw / 0.56;
    const vh = Math.max(vw / aspect, lh / 0.3);
    const dist = vh / 2 / tanHalf;
    closeLook.copy(c);
    closePos.set(c.x, c.y + dist * 0.04, c.z + dist);
  };

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const bh = 2 * BACK_Z * tanHalf;
    backdrop.scale.set(bh * aspect * 1.04, bh * 1.04, 1);
    frameFull();
  };
  new ResizeObserver(resize).observe(host);
  resize();

  // Pointer: drag to turn, with a little inertia
  let lastX = 0;
  host.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    vel = 0;
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = (e.clientX - lastX) * 0.011;
    lastX = e.clientX;
    target += dx;
    vel = dx;
  });
  const release = () => {
    dragging = false;
    lastInteract = performance.now();
  };
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', release);

  const smooth = (x: number) => x * x * (3 - 2 * x);
  const place = () => {
    frameClose();
    const z = smooth(Math.min(1, Math.max(0, zoom)));
    camera.position.lerpVectors(fullPos, closePos, z);
    camera.lookAt(new THREE.Vector3().lerpVectors(fullLook, closeLook, z));
  };

  // Render only while visible
  let raf = 0, last = performance.now(), onScreen = true;
  const frame = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    if (!dragging) {
      target += vel;
      vel *= 0.93;
      if (!still && zoomTarget === 0 && t - lastInteract > 2600) target += 0.26 * dt; // slow idle turn
    }
    angle += (target - angle) * (dragging ? 0.4 : 1 - Math.exp(-dt * 5));
    bottle.rotation.y = angle;
    scale += (scaleTarget - scale) * (1 - Math.exp(-dt * 6));
    bottle.scale.setScalar(scale);
    base.scale.setScalar(scale);
    zoom += (zoomTarget - zoom) * (1 - Math.exp(-dt * 3.2));
    place();
    liquidMat.color.lerp(liquidTarget, 1 - Math.exp(-dt * 7));
    liquidMat.emissive.copy(liquidMat.color);
    causticMat.color.copy(liquidMat.color);
    renderer.render(scene, camera);
    host.dataset.zoom = zoom.toFixed(2);
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    const should = onScreen && !document.hidden;
    if (should && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!should && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); }).observe(host);
  document.addEventListener('visibilitychange', run);

  // Compile shaders off the critical path, then draw the first frame before revealing the canvas
  place();
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  run();

  // With the bottle on screen, fetch the 1.6 MB studio HDRI (Poly Haven, CC0) and swap it in as the environment,
  // so the glass reflects real softboxes. HDRLoader is r180+'s name for the old RGBELoader.
  const loadStudioHdr = async () => {
    try {
      const { HDRLoader } = await import('three/examples/jsm/loaders/HDRLoader.js');
      const hdr = await new HDRLoader().loadAsync('/hdri/studio_small_09_1k.hdr');
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const studio = pmrem.fromEquirectangular(hdr);
      hdr.dispose();
      pmrem.dispose();
      scene.environment = studio.texture;
      scene.environmentRotation.set(0, -0.6, 0); // the big softbox sits on the camera-left shoulder of the bottle
      scene.environmentIntensity = 0.9;
      roomEnv?.dispose();
      roomEnv = null;
      host.dataset.env = 'studio';
    } catch (err) {
      pmrem.dispose();
      console.warn('Vessel: studio HDRI unavailable, keeping the room environment.', err);
    }
  };
  const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
  idle(() => void loadStudioHdr());

  return {
    turn(dir: number) {
      target += dir * (Math.PI / 4);
      vel = 0;
      lastInteract = performance.now();
    },
    focusLabel(on: boolean) {
      if (on) faceFront();
      zoomTarget = on ? 1 : 0;
      lastInteract = performance.now();
    },
  };
}
