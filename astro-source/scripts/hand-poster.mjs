// Renders the no-JS poster for "Turn it with your hand" from the live scene (real GPU, dev server on :4321):
// public/lab/hand/poster-1600.webp and poster-800.webp (3:2). The overlays are hidden and reduced motion keeps the
// bottle at its starting pose, so the poster matches the first live frame.
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'node_modules/.pnpm/sharp@0.35.6/node_modules/sharp/package.json'));
const sharp = require('sharp');
const BASE = process.env.BASE || 'http://127.0.0.1:4321';

const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.route('**/dev-toolbar/**', (r) => r.abort());
let png;
for (let attempt = 1; attempt <= 4 && !png; attempt++) {
  try {
    await page.goto(`${BASE}/lab#hand-control`, { waitUntil: 'load' });
    await page.waitForSelector('#hand-control .hand-view[data-env="studio"]', { timeout: 30000 });
    await page.addStyleTag({ content: '#hand-control .hand-status, #hand-control .hand-preview, #hand-control .hand-zoomhint { display: none !important } #hand-control .hand-view { width: 800px !important; box-shadow: none !important; border-radius: 0 !important }' });
    await page.evaluate(() => document.getElementById('hand-control').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(2500);
    png = await page.locator('#hand-control .hand-view').screenshot();
  } catch (e) {
    console.warn(`attempt ${attempt}: ${e.message.split('\n')[0]}`);
  }
}
await browser.close();
const img = sharp(png).resize(1600, 1067, { fit: 'cover' });
await img.clone().webp({ quality: 82 }).toFile(join(root, 'public/lab/hand/poster-1600.webp'));
await img.clone().resize(800, 533).webp({ quality: 80 }).toFile(join(root, 'public/lab/hand/poster-800.webp'));
console.log('wrote public/lab/hand/poster-1600.webp and poster-800.webp');
