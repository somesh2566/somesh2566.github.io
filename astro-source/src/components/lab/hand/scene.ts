// "Turn it with your hand": the Vessel bottle floating in a klein-blue studio sweep.
// Lighting and materials follow the Vessel shop's bottle (src/components/demos/vessel/bottle3d.ts): transmissive
// glass, a liquid that glows where it thins, brushed brass, the enamel label, a room environment that is swapped
// for the studio HDRI once the first frame is up. The bottle turns about its own centre so it can tilt as well as spin.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { drawLabel, labelFontsReady, LABEL_RATIO } from '../../demos/vessel/label';
import '@fontsource-variable/fraunces/standard.css';
import '@fontsource-variable/manrope/index.css';

const MODEL = '/models/perfume-bottle.glb';
const HDRI = '/hdri/studio_small_09_1k.hdr';
const H = 2.6; // bottle height in scene units, cap included
const FOV = 24;
const LIQUID = '#b45f1e'; // Ember Tea, a shade deeper than the shop swatch so it reads as amber through blue glass
const FLOOR_Y = -H / 2 - 0.34;

export type Pose = { yaw: number; tilt: number; zoom: number; lift: number };
export type BottleScene = {
  render(pose: Pose): void;
  resize(): void;
  setDpr(max: number): void;
  dispose(): void;
  canvas: HTMLCanvasElement;
};

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  // CPU-backed: the backdrop reads its pixels back once to add grain, which would stall a GPU canvas
  draw(c.getContext('2d', { willReadFrequently: true })!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const radial = (rgb: string, stops: [number, number][]) =>
  canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, a]) => g.addColorStop(o, `rgba(${rgb},${a})`));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });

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

export async function createBottleScene(host: HTMLElement, opts: { maxDpr: number }): Promise<BottleScene> {
  const gltfP = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  let maxDpr = opts.maxDpr;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  let env: THREE.WebGLRenderTarget | null = pmrem.fromScene(new RoomEnvironment(), 0.02);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.8;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 80);
  scene.add(camera);

  // Klein sweep: a lit pool behind the bottle falling off to a deeper blue, fixed to the camera so it has no edge
  const BACK_Z = 22;
  const backTex = canvasTexture(1024, 1024, (ctx) => {
    ctx.fillStyle = '#0f1c9e';
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.save();
    ctx.translate(512, 430);
    ctx.scale(1.25, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 560);
    g.addColorStop(0, '#4a5cf6');
    g.addColorStop(0.32, '#2f41e8');
    g.addColorStop(0.62, '#1b2bd6');
    g.addColorStop(1, '#0f1c9e');
    ctx.fillStyle = g;
    ctx.fillRect(-1024, -1024, 2048, 2048);
    ctx.restore();
    // A fine grain so the gradient never bands on big screens
    const img = ctx.getImageData(0, 0, 1024, 1024);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 3;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: backTex, toneMapped: false, depthWrite: false }));
  backdrop.position.z = -BACK_Z;
  backdrop.renderOrder = -1;
  camera.add(backdrop);

  // Light: a cool rim from behind-left so the glass edges draw themselves, a warm kicker that makes the liquid glow,
  // and a soft frontal fill.
  const rim = new THREE.DirectionalLight('#dfe6ff', 1.6);
  rim.position.set(-4, 5, -5);
  scene.add(rim);
  const warm = new THREE.DirectionalLight('#ffd9a8', 0.9);
  warm.position.set(4, 1.5, -3);
  scene.add(warm);
  const fill = new THREE.DirectionalLight('#ffffff', 0.55);
  fill.position.set(2.5, 3, 6);
  scene.add(fill);

  // Floor shadow and the amber light the liquid throws, both on an invisible floor under the floating bottle
  const floor = new THREE.Group();
  floor.position.y = FLOOR_Y;
  scene.add(floor);
  const flat = (tex: THREE.Texture, y: number, blending: THREE.Blending = THREE.NormalBlending) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, blending }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    floor.add(m);
    return m;
  };
  const shadow = flat(radial('6,12,70', [[0, 0.62], [0.4, 0.38], [0.75, 0.1], [1, 0]]), 0.001);
  const glow = flat(radial('255,176,92', [[0, 0.55], [0.4, 0.2], [1, 0]]), 0.002, THREE.AdditiveBlending);
  (glow.material as THREE.MeshBasicMaterial).opacity = 0.45;

  // Materials (from the Vessel shop's bottle)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', transmission: 1, roughness: 0.02, ior: 1.5, thickness: 0.32,
    attenuationColor: new THREE.Color('#dde6ff'), attenuationDistance: 3,
    clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 1.05,
  });
  const liquidMat = new THREE.MeshPhysicalMaterial({ color: LIQUID, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, emissive: LIQUID, emissiveIntensity: 0.1, envMapIntensity: 0.45 });
  liquidMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      float vsEdge = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.5);
      diffuseColor.rgb = mix(diffuseColor.rgb * 0.78, min(diffuseColor.rgb * 1.25 + 0.05, vec3(1.0)), vsEdge);`,
    );
  };
  liquidMat.customProgramCacheKey = () => 'hand-liquid';
  const tubeMat = new THREE.MeshStandardMaterial({ color: '#eef3f1', roughness: 0.25, transparent: true, opacity: 0.5 });
  const brushed = (() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    for (let y = 0; y < 512; y++) {
      const v = 105 + Math.random() * 40;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 4, 1);
    }
    return new THREE.CanvasTexture(c);
  })();
  const brassMat = new THREE.MeshPhysicalMaterial({ color: '#c9a227', metalness: 1, roughness: 0.32, roughnessMap: brushed, clearcoat: 0.2 });

  await labelFontsReady();
  const lc = document.createElement('canvas');
  lc.width = 1536;
  lc.height = Math.round(1536 / LABEL_RATIO);
  drawLabel(lc.getContext('2d')!, lc.width, lc.height, { scent: 'ember-tea', size: 100, engraving: '' });
  const labelTex = new THREE.CanvasTexture(lc);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, emissiveMap: labelTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.2, roughness: 0.42, metalness: 0, envMapIntensity: 0.4 });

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

  const model = (await gltfP).scene;
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.name === 'glass') o.material = glassMat;
    else if (o.name === 'liquid') o.material = liquidMat;
    else if (o.name === 'tube') o.material = tubeMat;
    else if (o.name === 'cap') {
      cylindricalUV(o.geometry as THREE.BufferGeometry);
      o.material = brassMat;
    } else if (o.name === 'label') {
      planarUV(o.geometry as THREE.BufferGeometry);
      o.material = labelMat;
    }
  });
  // Normalise to H tall and centre it, so the pivot is the middle of the bottle
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  model.scale.multiplyScalar(H / (box.max.y - box.min.y));
  model.updateMatrixWorld(true);
  box.setFromObject(model);
  model.position.sub(box.getCenter(new THREE.Vector3()));
  const width = box.max.x - box.min.x;
  const bottle = new THREE.Group();
  bottle.add(model);
  scene.add(bottle);
  shadow.scale.set(width * 2.3, width * 1.5, 1);
  glow.scale.set(width * 2.2, width * 1.6, 1);
  glow.position.set(width * 0.35, 0.002, width * 0.45);

  // Camera framing: the full bottle with air around it, and a close view of the label
  let aspect = 1;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const look = new THREE.Vector3();
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const bh = 2 * BACK_Z * tanHalf;
    backdrop.scale.set(bh * aspect * 1.04, bh * 1.04, 1);
  };
  const place = (zoom: number) => {
    const vhFull = Math.max(H * 1.48, (width * 2.5) / aspect);
    const vhClose = Math.max(H * 0.5, (width * 1.25) / aspect);
    const vh = THREE.MathUtils.lerp(vhFull, vhClose, zoom);
    const dist = vh / 2 / tanHalf;
    look.set(0, THREE.MathUtils.lerp(-0.12, -0.08, zoom), 0);
    camera.position.set(0, look.y + dist * 0.06, dist);
    camera.lookAt(look);
  };
  resize();

  const render = (p: Pose) => {
    bottle.rotation.set(p.tilt, p.yaw, 0, 'XYZ');
    bottle.position.y = p.lift;
    // The shadow tightens and darkens a little as the bottle comes down, and follows the tilt
    const k = 1 - p.lift * 0.6;
    shadow.scale.set(width * 2.3 * (1 + Math.abs(p.tilt) * 0.5), width * 1.5 * k, 1);
    (shadow.material as THREE.MeshBasicMaterial).opacity = 0.95 * k;
    shadow.position.z = -Math.sin(p.tilt) * H * 0.35;
    glow.position.z = width * 0.45 - Math.sin(p.tilt) * H * 0.3;
    place(p.zoom);
    renderer.render(scene, camera);
  };

  // First frame ready: compile off the critical path
  place(0);
  await renderer.compileAsync(scene, camera);
  render({ yaw: 0, tilt: 0, zoom: 0, lift: 0 });

  // Studio HDRI for real softbox reflections, fetched once the bottle is on screen (shared with the Vessel shop, CC0)
  let disposed = false;
  const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 300));
  idle(async () => {
    try {
      const { HDRLoader } = await import('three/examples/jsm/loaders/HDRLoader.js');
      const hdr = await new HDRLoader().loadAsync(HDRI);
      if (disposed) { hdr.dispose(); return; }
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const studio = pmrem.fromEquirectangular(hdr);
      hdr.dispose();
      scene.environment = studio.texture;
      scene.environmentRotation.set(0, -0.7, 0);
      scene.environmentIntensity = 0.9;
      env?.dispose();
      env = studio;
      host.dataset.env = 'studio';
    } catch (err) {
      console.warn('[lab] hand: studio light unavailable, keeping the room light.', err);
    }
  });

  return {
    canvas,
    render,
    resize,
    setDpr(max: number) {
      maxDpr = max;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      resize();
    },
    dispose() {
      disposed = true;
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material as THREE.Material & { map?: THREE.Texture | null };
          m.map?.dispose();
          m.dispose();
        }
      });
      labelTex.dispose();
      brushed.dispose();
      env?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
