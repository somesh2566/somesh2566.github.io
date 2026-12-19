// Checks the two pause controls: "Pause the clips" on the home deck and "Pause motion" in the lab.
// Usage: node scripts/pause-test.mjs   Env: BASE (default the preview server)
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://127.0.0.1:4322';
const browser = await chromium.launch({
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11', '--disable-dawn-features=use_dxc'],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

// ---- Home: clips ----
await page.goto(BASE + '/', { waitUntil: 'load' });
await page.locator('#range').scrollIntoViewIfNeeded();
await page.mouse.wheel(0, 200);
await page.waitForTimeout(2500);
const playing = () => page.$$eval('#range video', (vs) => vs.map((v, i) => (!v.paused ? i : -1)).filter((i) => i >= 0));
console.log('clips playing before', await playing());
const clip = page.locator('[data-clip-toggle]');
await clip.click();
await page.waitForTimeout(400);
console.log('after pause', await playing(), 'pressed', await clip.getAttribute('aria-pressed'));
await page.mouse.wheel(0, 900);
await page.waitForTimeout(1500);
console.log('after scrolling to next card, still paused', await playing());
await clip.click();
await page.waitForTimeout(800);
console.log('after resume', await playing(), 'pressed', await clip.getAttribute('aria-pressed'));

// ---- Lab: motion ----
const diff = async (loc) => {
  const a = await loc.screenshot();
  await page.waitForTimeout(1500);
  const b = await loc.screenshot();
  return Buffer.compare(a, b) !== 0;
};
await page.goto(BASE + '/lab', { waitUntil: 'load' });
await page.evaluate(() => localStorage.removeItem('lab-still'));
await page.reload({ waitUntil: 'load' });
const toggles = page.locator('[data-motion-toggle]');
console.log('motion toggles visible', await toggles.evaluateAll((bs) => bs.map((b) => !b.hidden)));
const ids = ['particle-product', 'living-fabric', 'depth-photo', 'hand-control', 'in-your-room'];
for (const id of ids) {
  const st = page.locator(`#${id} [data-demo]`).first();
  await st.scrollIntoViewIfNeeded();
  await page.mouse.move(5, 450); // pointer off the stage
  await page.waitForTimeout(6000); // modules load, idle timers pass
  console.log(id, 'moving on its own', await diff(st));
}
await page.evaluate(() => window.scrollTo(0, 0));
await page.locator('.hero-actions [data-motion-toggle]').click();
console.log('pressed', await toggles.evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-pressed'))));
for (const id of ids) {
  const st = page.locator(`#${id} [data-demo]`).first();
  await st.scrollIntoViewIfNeeded();
  await page.mouse.move(5, 450);
  await page.waitForTimeout(7000); // let anything in flight come to rest
  console.log(id, 'moving after pause', await diff(st));
}
console.log('saved', await page.evaluate(() => localStorage.getItem('lab-still')));
await page.evaluate(() => localStorage.removeItem('lab-still'));
console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'no errors');
await browser.close();
