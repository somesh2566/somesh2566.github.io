// Builds the AR assets for the "See it in your room" exhibit (lab key `ar`):
//   public/lab/ar/perfume-bottle.glb   real size (12 cm), plain geometry, glass + liquid + brass + label
//   public/lab/ar/perfume-bottle.usdz  the same scene for iOS Quick Look, made with three's USDZExporter
//   asset-src/lab/ar/label.png         the baked label, for reference
// It drives the dev server (the Vessel page already loads the label fonts) so three and the label code come through Vite.
// Usage: node scripts/ar-assets.mjs   (dev server on :4321)
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${m.text()}`); });
await page.goto(`${BASE}/work/vessel`, { waitUntil: 'load' });
const out = await page.evaluate(async () => {
  const m = await import('/src/components/lab/ar/export-assets.ts');
  return m.buildArAssets();
});
await browser.close();

mkdirSync(join(root, 'public/lab/ar'), { recursive: true });
mkdirSync(join(root, 'asset-src/lab/ar'), { recursive: true });
const glb = Buffer.from(out.glb, 'base64');
const usdz = Buffer.from(out.usdz, 'base64');
writeFileSync(join(root, 'public/lab/ar/perfume-bottle.glb'), glb);
writeFileSync(join(root, 'public/lab/ar/perfume-bottle.usdz'), usdz);
writeFileSync(join(root, 'asset-src/lab/ar/label.png'), Buffer.from(out.label.split(',')[1], 'base64'));
console.log(`source height ${(out.rawHeight * 100).toFixed(2)} cm`);
console.log(`AR size (m) w ${out.size[0].toFixed(4)} h ${out.size[1].toFixed(4)} d ${out.size[2].toFixed(4)}, min y ${out.min[1].toFixed(5)}, ${out.tris} triangles`);
console.log(`glb ${(glb.length / 1024).toFixed(0)} KB, usdz ${(usdz.length / 1024).toFixed(0)} KB`);
