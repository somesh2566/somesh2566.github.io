// Build-time only (never imported by the site). scripts/ar-assets.mjs opens the Vessel page on the dev server in
// Playwright and calls buildArAssets() through Vite, so this file can use three, its exporters and the real Vessel label.
// It turns the studio's working model (public/models/perfume-bottle.glb, meshopt + quantized, no materials) into:
//   - an AR GLB at real size (12 cm tall, metres, standing on y = 0), plain float geometry so no decoder is needed,
//     with glass, Ember Tea liquid, brushed brass cap and the enamel label baked to a texture;
//   - a USDZ for iOS Quick Look from the same scene (glass as opacity + ior, which is what UsdPreviewSurface has).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { drawLabel, labelFontsReady, LABEL_RATIO } from '../../demos/vessel/label';
import { AR_HEIGHT_M, AR_SCENT, AR_SIZE_ML, AR_LIQUID } from './product';

const toFloat = (g: THREE.BufferGeometry) => {
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    const arr = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) arr[i * a.itemSize + k] = a.getComponent(i, k);
    out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  if (g.index) out.setIndex(Array.from(g.index.array as ArrayLike<number>));
  return out;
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

const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

export async function buildArAssets(src = '/models/perfume-bottle.glb') {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src);
  gltf.scene.updateMatrixWorld(true);

  // The label, drawn by the same code the Vessel shop uses
  await labelFontsReady();
  const lc = document.createElement('canvas');
  lc.width = 1024;
  lc.height = Math.round(1024 / LABEL_RATIO);
  drawLabel(lc.getContext('2d')!, lc.width, lc.height, { scent: AR_SCENT, size: AR_SIZE_ML, engraving: '' });
  const labelTex = new THREE.CanvasTexture(lc);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  // flipY stays true, as in the Vessel shop: the planar UVs put v = 1 at the top of the label. Both exporters flip the image to suit.

  const mats = {
    glass: new THREE.MeshPhysicalMaterial({
      name: 'glass', color: '#ffffff', metalness: 0, roughness: 0.03, transmission: 1, ior: 1.5,
      thickness: 0.012, attenuationColor: new THREE.Color('#e2ece8'), attenuationDistance: 0.25,
      clearcoat: 1, clearcoatRoughness: 0.03,
      // Faintly transparent as well as transmissive: viewers without transmission (Scene Viewer) still see clear
      // glass, and model-viewer in the page and in WebXR renders both (tested: clearer than opaque transmission alone)
      transparent: true, opacity: 0.32,
    }),
    liquid: new THREE.MeshPhysicalMaterial({
      name: 'liquid', color: AR_LIQUID, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08,
      emissive: new THREE.Color(AR_LIQUID).multiplyScalar(0.1),
    }),
    cap: new THREE.MeshPhysicalMaterial({ name: 'cap', color: '#c9a227', metalness: 1, roughness: 0.32, clearcoat: 0.2 }),
    tube: new THREE.MeshStandardMaterial({ name: 'tube', color: '#eef3f1', roughness: 0.25, transparent: true, opacity: 0.5 }),
    label: new THREE.MeshStandardMaterial({ name: 'label', map: labelTex, roughness: 0.45, metalness: 0 }),
  } as const;

  const parts: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const name = o.name as keyof typeof mats;
    if (!(name in mats)) return;
    const g = toFloat(o.geometry as THREE.BufferGeometry);
    if (name === 'label') planarUV(g);
    else g.deleteAttribute('uv');
    g.applyMatrix4(o.matrixWorld);
    const m = new THREE.Mesh(g, mats[name]);
    m.name = name;
    parts.push(m);
  });

  // Real size: AR_HEIGHT_M tall, centred on x/z, standing on the floor
  const box = new THREE.Box3();
  parts.forEach((p) => box.expandByObject(p));
  const rawHeight = box.max.y - box.min.y;
  const s = AR_HEIGHT_M / rawHeight;
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  for (const p of parts) {
    p.geometry.translate(-cx, -box.min.y, -cz);
    p.geometry.scale(s, s, s);
    p.geometry.computeBoundingBox();
    p.geometry.computeBoundingSphere();
  }
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.name = 'vessel-ember-tea-100ml';
  scene.add(root);
  // Draw order: liquid and label before the glass around them
  for (const n of ['liquid', 'tube', 'cap', 'label', 'glass']) parts.filter((p) => p.name === n).forEach((p) => root.add(p));
  scene.updateMatrixWorld(true);
  const final = new THREE.Box3().setFromObject(root);
  const tris = parts.reduce((n, p) => n + (p.geometry.index ? p.geometry.index.count / 3 : 0), 0);

  const glb = (await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true })) as ArrayBuffer;

  // USDZ: same meshes, glass expressed the way Quick Look understands it. USDZExporter flips textures itself.
  const usdGlass = new THREE.MeshPhysicalMaterial({
    name: 'glass', color: '#f4f8f6', roughness: 0.04, metalness: 0, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.03,
    transparent: true, opacity: 0.22,
  });
  const usdLabelTex = new THREE.CanvasTexture(lc);
  usdLabelTex.colorSpace = THREE.SRGBColorSpace;
  const usdLabel = new THREE.MeshStandardMaterial({ name: 'label', map: usdLabelTex, roughness: 0.45 });
  const usdScene = scene.clone(true);
  usdScene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.name === 'glass') o.material = usdGlass;
    if (o.name === 'label') o.material = usdLabel;
  });
  const usdz = await new USDZExporter().parseAsync(usdScene, {
    quickLookCompatible: true,
    maxTextureSize: 1024,
    ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } },
  });

  return {
    glb: b64(glb),
    usdz: b64(usdz),
    label: lc.toDataURL('image/png'),
    rawHeight,
    size: final.getSize(new THREE.Vector3()).toArray(),
    min: final.min.toArray(),
    tris,
  };
}
