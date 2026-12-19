// Bakes the Vessel perfume bottle (public/models/perfume-bottle.glb, Michaela Blanchfield, CC BY 4.0) into a compact
// triangle list for the "A million points of light" exhibit. The browser samples ~1M points from it, weighted by area.
// Output: public/lab/particles/bottle.bin
//   Uint32 nVerts, nTris | Float32 min[3], max[3] | Int16 pos[nVerts*3] (quantised to the box) | pad to 4
//   Uint16 idx[nTris*3] | Uint8 part[nTris]  (0 glass, 1 liquid, 2 cap, 3 tube, 4 label)
// Usage: node scripts/particles-sample.mjs
import { NodeIO } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import { writeFileSync } from 'node:fs';

const PARTS = { glass: 0, liquid: 1, cap: 2, tube: 3, label: 4 };
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read('public/models/perfume-bottle.glb');

const verts = []; const tris = []; const parts = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh || !(node.getName() in PARTS)) continue;
  const m = node.getWorldMatrix(); // column-major
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    const base = verts.length / 3;
    const e = [];
    for (let i = 0; i < pos.getCount(); i++) {
      pos.getElement(i, e);
      const [x, y, z] = e;
      verts.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    const idx = prim.getIndices().getArray();
    for (let i = 0; i < idx.length; i += 3) {
      tris.push(base + idx[i], base + idx[i + 1], base + idx[i + 2]);
      parts.push(PARTS[node.getName()]);
    }
  }
}
const nV = verts.length / 3, nT = tris.length / 3;
if (nV > 65535) throw new Error('too many vertices for Uint16 indices');
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < verts.length; i++) { const a = i % 3; min[a] = Math.min(min[a], verts[i]); max[a] = Math.max(max[a], verts[i]); }

const posBytes = nV * 6, pad = (4 - (posBytes % 4)) % 4;
const buf = new ArrayBuffer(32 + posBytes + pad + nT * 6 + nT);
const dv = new DataView(buf);
dv.setUint32(0, nV, true); dv.setUint32(4, nT, true);
for (let a = 0; a < 3; a++) { dv.setFloat32(8 + a * 4, min[a], true); dv.setFloat32(20 + a * 4, max[a], true); }
const q = new Int16Array(buf, 32, nV * 3);
for (let i = 0; i < verts.length; i++) { const a = i % 3; q[i] = Math.round(((verts[i] - min[a]) / (max[a] - min[a])) * 65534 - 32767); }
new Uint16Array(buf, 32 + posBytes + pad, nT * 3).set(tris);
new Uint8Array(buf, 32 + posBytes + pad + nT * 6, nT).set(parts);
writeFileSync('public/lab/particles/bottle.bin', new Uint8Array(buf));
console.log({ nV, nT, min, max, bytes: buf.byteLength });
