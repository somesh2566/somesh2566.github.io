// Renders the no-JS poster for "See it in your room" from the live <model-viewer> (real GPU, dev server on :4321):
// public/lab/ar/poster-1200.webp and poster-600.webp (square; the stage crops it to fit).
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'node_modules/.pnpm/sharp@0.35.6/node_modules/sharp/package.json'));
const sharp = require('sharp');
const BASE = process.env.BASE || 'http://127.0.0.1:4321';

const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.route('**/dev-toolbar/**', (r) => r.abort());
let png;
for (let attempt = 1; attempt <= 4 && !png; attempt++) {
  try {
    await page.goto(`${BASE}/lab#in-your-room`, { waitUntil: 'load' });
    await page.waitForSelector('#in-your-room .ar-view.is-live', { timeout: 30000 });
    await page.addStyleTag({ content: '#in-your-room .ar-stage { display: block !important; aspect-ratio: auto !important; width: 600px !important } #in-your-room .ar-phone, #in-your-room .ar-go { display: none !important } #in-your-room .ar-view { width: 600px !important; height: 600px !important; aspect-ratio: auto !important }' });
    await page.evaluate(() => document.getElementById('in-your-room').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(3500);
    png = await page.locator('#in-your-room .ar-view').screenshot();
  } catch (e) {
    console.warn(`attempt ${attempt}: ${e.message.split('\n')[0]}`);
  }
}
await browser.close();
const img = sharp(png).resize(1200, 1200, { fit: 'cover' });
await img.clone().webp({ quality: 82 }).toFile(join(root, 'public/lab/ar/poster-1200.webp'));
await img.clone().resize(600, 600).webp({ quality: 80 }).toFile(join(root, 'public/lab/ar/poster-600.webp'));
console.log('wrote public/lab/ar/poster-1200.webp and poster-600.webp');
