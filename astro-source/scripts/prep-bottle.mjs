// Prepares the Sketchfab perfume bottle (Michaela Blanchfield, CC BY 4.0) for Vessel:
// names the five parts, removes every texture and extra UV set (the page sets its own materials and label), then writes a clean GLB.
// Usage: node scripts/prep-bottle.mjs in.glb out.glb   (then meshopt-compress with the gltf-transform CLI)
import { NodeIO } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { prune, dedup, weld } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/functions/dist/index.js';
const NAMES = { Mesh6_Color_A05_0: 'label', Mesh5_Color_A01_0: 'glass', Mesh4__Color_A05_1_0: 'liquid', Mesh3_Color_E04_0: 'cap', Mesh2_Color_D07_0: 'tube' };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
for (const ext of root.listExtensionsUsed()) ext.dispose();
for (const t of root.listTextures()) t.dispose();
for (const node of root.listNodes()) {
  const name = NAMES[node.getName()];
  if (!name) continue;
  node.setName(name);
  node.getMesh().setName(name);
  for (const p of node.getMesh().listPrimitives()) {
    p.getMaterial()?.setName(name);
    for (const s of p.listSemantics()) if (/^(TEXCOORD_[1-9]|TANGENT)$/.test(s) || (s === 'TEXCOORD_0' && name !== 'label')) p.setAttribute(s, null);
  }
}
await doc.transform(dedup(), weld(), prune({ keepAttributes: true }));
await io.write(process.argv[3], doc);
console.log('wrote', process.argv[3]);
