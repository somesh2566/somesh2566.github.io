// Render the poster for the "living-fabric" exhibit from the live scene: the settled linen, no breeze.
// Writes public/lab/cloth/poster.webp (1200x800, desktop 3:2) and poster-m.webp (800x1000, phone 4:5).
// Usage: node scripts/cloth-poster.mjs   (dev server on :4321)
import { chromium, devices } from 'playwright';
import { createRequire } from 'node:module';
import { readdirSync, mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const pnpmDir = new URL('../node_modules/.pnpm/', import.meta.url);
const sharpDir = readdirSync(pnpmDir).find((d) => /^sharp@/.test(d));
const sharp = require(new URL(`../node_modules/.pnpm/${sharpDir}/node_modules/sharp`, import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));

const BASE = process.env.BASE || 'http://127.0.0.1:4321';
mkdirSync('public/lab/cloth', { recursive: true });
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });

async function capture(contextOpts, out, w, h) {
  const ctx = await browser.newContext({ ...contextOpts, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.goto(`${BASE}/lab#living-fabric`, { waitUntil: 'load' });
      await page.addStyleTag({ content: '.cloth-hint, .cloth-poster, astro-dev-toolbar { display: none !important; } .cloth-canvas { transition: none !important; }' });
      await page.evaluate(() => document.getElementById('living-fabric')?.scrollIntoView({ block: 'center' }));
      await page.waitForSelector('#living-fabric .cloth.live', { timeout: 15000 });
      await page.waitForTimeout(2500);
      const buf = await page.locator('#living-fabric .cloth-stage').screenshot();
      await sharp(buf).resize(w, h, { fit: 'cover' }).webp({ quality: 80, effort: 6 }).toFile(out);
      console.log('poster', out);
      break;
    } catch (e) {
      console.warn(`attempt ${attempt} failed: ${e.message.split('\n')[0]}`);
      if (attempt === 3) throw e;
    }
  }
  await ctx.close();
}

await capture({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, 'public/lab/cloth/poster.webp', 1200, 800);
await capture({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }, 'public/lab/cloth/poster-m.webp', 800, 1000);
await browser.close();
