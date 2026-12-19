// Screenshots the Vessel 3D stage in a few configurations (software WebGL) to .shots/vessel-3d-*.png
// STILL=1 instead renders the hero still of the bottle (4:5, 1600 x 2000) and writes
// public/media/vessel/bottle-still-800.webp and -1600.webp (the hero picture until the studio photo arrives).
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const base = (process.env.BASE || 'http://localhost:4321') + '/work/vessel';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const watch = (page) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
};
const ready = async (page) => {
  await page.evaluate(() => document.querySelector('#make')?.scrollIntoView());
  await page.mouse.wheel(0, 10);
  await page.waitForSelector('[data-stage].is-3d', { timeout: 90000 });
  await page.waitForSelector('[data-canvas-host][data-env="studio"]', { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(1500);
};

if (process.env.STILL === '1') {
  const page = await browser.newPage({ viewport: { width: 800, height: 1000 }, deviceScaleFactor: 2 });
  watch(page);
  await page.goto(base + '?still', { waitUntil: 'networkidle' });
  // The shared dev server can reload the page while other files change, so (re)apply the layout until it holds
  const isolate = () => page.evaluate(() => {
    const v = document.querySelector('.stage-view');
    v.style.cssText = 'position:fixed;inset:0;z-index:2147483000;';
    document.querySelectorAll('.tag,.tools,.closeup,.concept-bar,.top,.mbar,astro-dev-toolbar').forEach((e) => (e.style.cssText = 'display:none !important'));
    const c = document.querySelector('[data-canvas-host] canvas');
    return c ? c.width + 'x' + c.height : 'none';
  });
  for (let i = 0; i < 4; i++) {
    await ready(page);
    await isolate();
    await page.waitForTimeout(3000);
    if ((await isolate()) === '1600x2000') break;
  }
  mkdirSync('.shots', { recursive: true });
  await page.locator('[data-canvas-host] canvas').screenshot({ path: '.shots/vessel-still.png' });
  const require = createRequire(new URL('../node_modules/.pnpm/sharp@0.35.6/node_modules/sharp/package.json', import.meta.url));
  const sharp = require('sharp');
  mkdirSync('public/media/vessel', { recursive: true });
  for (const w of [800, 1600]) {
    await sharp('.shots/vessel-still.png').resize({ width: w, height: w * 1.25, fit: 'cover' }).webp({ quality: 84 }).toFile(`public/media/vessel/bottle-still-${w}.webp`);
  }
  console.log('wrote public/media/vessel/bottle-still-800.webp and -1600.webp');
} else {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page);
  await page.goto(base, { waitUntil: 'networkidle' });
  await ready(page);
  const stage = page.locator('[data-stage]');
  const shots = [
    ['default', async () => {}],
    ['rose-black-engraved', async () => {
      await page.check('input[name=scent][value=rose-ash]', { force: true });
      await page.check('input[name=cap][value=black]', { force: true });
      await page.fill('#engraving', 'For Maya');
    }],
    ['ember-porcelain', async () => {
      await page.fill('#engraving', '');
      await page.check('input[name=scent][value=ember-tea]', { force: true });
      await page.check('input[name=cap][value=porcelain]', { force: true });
      await page.check('input[name=size][value="100"]', { force: true });
    }],
  ];
  for (const [name, act] of shots) {
    await act();
    await page.waitForTimeout(3600);
    await stage.screenshot({ path: `.shots/vessel-3d-${name}.png` });
  }
  // Phone: the sticky stage while typing an engraving
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  watch(phone);
  await phone.goto(base, { waitUntil: 'networkidle' });
  await ready(phone);
  await phone.fill('#engraving', '12.06.2026');
  await phone.waitForTimeout(3600);
  await phone.screenshot({ path: '.shots/vessel-3d-phone-engraved.png', timeout: 120000 });
}
console.log(errors.length ? errors.join('\n') : 'no errors');
await browser.close();
