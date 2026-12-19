// Prints each mesh node of a GLB with its material colour/alpha and bounding box (for wiring a model into code).
import { NodeIO } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { getBounds } from 'file:///C:/Users/DELL/AppData/Roaming/npm/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const b = getBounds(node);
  for (const p of mesh.listPrimitives()) {
    const m = p.getMaterial();
    const sg = m?.getExtension('KHR_materials_pbrSpecularGlossiness');
    console.log(node.getName(), '|', mesh.getName(), '|', m?.getName(), '| base', (sg ? sg.getDiffuseFactor() : m?.getBaseColorFactor())?.map((v) => v.toFixed(2)).join(','),
      '| alpha', m?.getAlphaMode(), '| bbox', b.min.map((v) => v.toFixed(4)).join(','), '->', b.max.map((v) => v.toFixed(4)).join(','));
  }
}
