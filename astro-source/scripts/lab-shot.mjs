// Screenshot one lab exhibit on the real GPU (WebGL + WebGPU), and print console errors.
// Usage: node scripts/lab-shot.mjs <exhibit-id> [more ids]
// Env: W=1440 H=900 (viewport), WAIT=4000 (ms after scroll), REDUCED=1, MOBILE=1 (390x844, touch),
//      SWIFT=1 (software GL instead of the GPU), BASE=http://127.0.0.1:4321, OUT=.shots/lab
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const ids = process.argv.slice(2);
if (!ids.length) { console.error('usage: node scripts/lab-shot.mjs <exhibit-id> ...'); process.exit(1); }
const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = process.env.OUT || '.shots/lab';
const WAIT = +(process.env.WAIT || 4000);
const mobile = !!process.env.MOBILE;
mkdirSync(OUT, { recursive: true });

const args = process.env.SWIFT
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu']
  : ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11', '--disable-dawn-features=use_dxc'];
const browser = await chromium.launch({ args });
const ctx = await browser.newContext(
  mobile
    ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' }
    : { viewport: { width: +(process.env.W || 1440), height: +(process.env.H || 900) }, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' },
);
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

for (const id of ids) {
  errors.length = 0;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.goto(`${BASE}/lab#${id}`, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ block: 'start' }), id);
      await page.waitForTimeout(WAIT);
      const tag = `${id}-${mobile ? 'm' : process.env.W || 1440}${process.env.REDUCED ? '-reduced' : ''}`;
      await page.screenshot({ path: `${OUT}/${tag}.png` });
      const el = page.locator(`#${id}`);
      if (await el.count()) await el.screenshot({ path: `${OUT}/${tag}-full.png` }).catch(() => {});
      console.log(`saved ${OUT}/${tag}.png`);
      break;
    } catch (e) {
      console.warn(`attempt ${attempt} failed: ${e.message.split('\n')[0]}`);
      if (attempt === 3) throw e;
    }
  }
  console.log(errors.length ? errors.join('\n') : 'no console errors or warnings');
}
await browser.close();
