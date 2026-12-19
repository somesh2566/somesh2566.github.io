// Interaction test for the "depth-photo" lab exhibit (key: depth).
// Moves the mouse to each corner and screenshots the stage, so the parallax is visibly different; also measures fps,
// checks the depth-map toggle, the photo switcher, the arrow keys and lists what was downloaded.
// Usage: node scripts/depth-test.mjs        Env: W=1440 H=900 BASE=http://127.0.0.1:4321 SWIFT=1 REDUCED=1
//   DPR=2 (device pixel ratio), ISOLATE=1 (block the other lab exhibits so the fps is this exhibit's alone)
//   MOBILE=1 (390x844 touch phone: checks the touch-drag fallback instead of the mouse corners)
import { chromium, devices } from 'playwright';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = '.shots/lab/depth';
mkdirSync(OUT, { recursive: true });
const MOBILE = !!process.env.MOBILE;
const W = MOBILE ? 390 : +(process.env.W || 1440);
const H = MOBILE ? 844 : +(process.env.H || 900);
const args = process.env.SWIFT
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11'];
const browser = await chromium.launch({ args });
const ctx = await browser.newContext({
  ...(MOBILE ? devices['Pixel 7'] : {}),
  viewport: { width: W, height: H },
  deviceScaleFactor: +(process.env.DPR || (MOBILE ? 2.6 : 1)),
  reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference',
});
const page = await ctx.newPage();
if (process.env.ISOLATE) await page.route(/src\/components\/lab\/(?!depth|boot)[a-z]+\.ts/, (r) => r.abort());
const errors = [];
const bytes = new Map();
// Other exhibits' missing posters (404s) and the blocked modules in ISOLATE mode are not this exhibit's problem.
page.on('console', (m) => {
  const t = m.text();
  if ((m.type() === 'error' || m.type() === 'warning') && !/Failed to load resource|could not start/.test(t)) errors.push(`[${m.type()}] ${t}`);
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (r.status() >= 400 && !u.pathname.match(/^\/lab\/(?!depth)/)) errors.push(`[http ${r.status()}] ${u.pathname}`);
  if (u.pathname.startsWith('/lab/depth/')) {
    const b = await r.body().catch(() => null);
    if (b) bytes.set(u.pathname, b.length);
  }
});

const tag = `${W}${process.env.DPR ? `-x${process.env.DPR}` : ''}${process.env.SWIFT ? '-swift' : ''}${process.env.REDUCED ? '-reduced' : ''}`;
// Other exhibits hot-reload while this runs, so the whole pass is retried if the page navigates under it.
async function run() {
  await page.goto(`${BASE}/lab#depth-photo`, { waitUntil: 'load' });
  await page.evaluate(() => document.querySelector('#depth-photo .dp-stage')?.scrollIntoView({ block: 'center' }));
  await page.waitForSelector('#depth-photo .dp-canvas.is-live', { timeout: 20000 });
  await page.waitForTimeout(1200);
  const stage = page.locator('#depth-photo .dp-stage');
  const canvas = page.locator('#depth-photo .dp-canvas');

  // fps: requestAnimationFrame over 3 s (the idle drift keeps the scene drawing), plus frames the exhibit drew
  const fps = await page.evaluate(async () => {
    const c = document.querySelector('#depth-photo .dp-canvas');
    const f0 = c.__depthFrames?.() ?? 0;
    let n = 0;
    const t0 = performance.now();
    await new Promise((res) => { const tick = () => { n++; performance.now() - t0 < 3000 ? requestAnimationFrame(tick) : res(); }; requestAnimationFrame(tick); });
    const s = (performance.now() - t0) / 1000;
    return { raf: +(n / s).toFixed(1), drawn: +(((c.__depthFrames?.() ?? 0) - f0) / s).toFixed(1), buffer: `${c.width}x${c.height}` };
  });
  console.log('fps', JSON.stringify(fps));

  const box = await canvas.boundingBox();
  if (MOBILE) {
    // Touch drag (horizontal, so the page can still scroll vertically): before / after
    await page.evaluate(() => { const c = document.querySelector('#depth-photo .dp-canvas'); c.__t0 = c.__depthFrames(); });
    await stage.screenshot({ path: `${OUT}/touch-before-${tag}.png` });
    const cdp = await ctx.newCDPSession(page);
    const y = box.y + box.height * 0.5;
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', box.x + box.width * 0.75);
    for (let i = 1; i <= 12; i++) { await touch('touchMove', box.x + box.width * (0.75 - i * 0.04)); await page.waitForTimeout(16); }
    await touch('touchEnd');
    await page.waitForTimeout(400);
    await stage.screenshot({ path: `${OUT}/touch-after-${tag}.png` });
    const [a, b] = await Promise.all([`${OUT}/touch-before-${tag}.png`, `${OUT}/touch-after-${tag}.png`].map((f) => sharp(f).resize(200, 250).raw().toBuffer()));
    let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
    console.log('touch drag pixel diff', (d / a.length).toFixed(2), '| hint:', await page.locator('#depth-photo .dp-hint').textContent(), '| tilt button visible:', await page.locator('#depth-photo .dp-tilt').isVisible());
    return;
  }
  // Corners: in reduced motion hover does nothing, so drag instead
  const at = (fx, fy) => [box.x + box.width * fx, box.y + box.height * fy];
  const corners = { tl: [0.03, 0.03], tr: [0.97, 0.03], bl: [0.03, 0.97], br: [0.97, 0.97], c: [0.5, 0.5] };
  const shots = {};
  for (const [k, [fx, fy]] of Object.entries(corners)) {
    if (process.env.REDUCED) {
      const [cx, cy] = at(0.5, 0.5);
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(...at(1 - fx, 1 - fy), { steps: 8 });
      await page.mouse.up();
    } else await page.mouse.move(...at(fx, fy), { steps: 12 });
    await page.waitForTimeout(1500);
    shots[k] = `${OUT}/corner-${k}-${tag}.png`;
    await stage.screenshot({ path: shots[k] });
  }
  const diff = async (a, b) => {
    const [x, y] = await Promise.all([a, b].map((f) => sharp(f).resize(360, 240).raw().toBuffer()));
    let s = 0;
    for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - y[i]);
    return +(s / x.length).toFixed(2);
  };
  console.log('mean abs pixel diff  tl/br', await diff(shots.tl, shots.br), ' tr/bl', await diff(shots.tr, shots.bl), ' tl/tr', await diff(shots.tl, shots.tr), ' c/c(same)', await diff(shots.c, shots.c));

  // Depth map toggle
  await page.click('#depth-photo .dp-toggle');
  await page.waitForTimeout(1200);
  await stage.screenshot({ path: `${OUT}/depthmap-${tag}.png` });
  await page.click('#depth-photo .dp-toggle');

  // Photo switcher
  for (const i of [1, 2]) {
    await page.click(`#depth-photo .dp-thumb[data-i="${i}"]`);
    await page.waitForTimeout(1600);
    await page.mouse.move(...at(0.85, 0.2), { steps: 6 });
    await page.waitForTimeout(1300);
    await page.locator('#depth-photo').screenshot({ path: `${OUT}/photo-${i}-${tag}.png` });
  }

  // Keyboard
  await page.mouse.move(5, 5);
  await canvas.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(1200);
  await stage.screenshot({ path: `${OUT}/keys-left-${tag}.png` });
  const label = await canvas.getAttribute('aria-label');
  console.log('focused canvas label:', label);

  // Off-screen pause: scroll far away and count frames drawn
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  const paused = await page.evaluate(async () => {
    const c = document.querySelector('#depth-photo .dp-canvas');
    const f0 = c.__depthFrames();
    await new Promise((r) => setTimeout(r, 1500));
    return c.__depthFrames() - f0;
  });
  console.log('frames drawn in 1.5 s while scrolled away:', paused);

}
for (let attempt = 1; attempt <= 5; attempt++) {
  try {
    errors.length = 0;
    await run();
    break;
  } catch (e) {
    console.warn(`attempt ${attempt}: ${e.message.split('\n')[0]}`);
    if (attempt === 5) throw e;
    await new Promise((r) => setTimeout(r, 2000));
  }
}

console.log('downloads (/lab/depth):');
let total = 0;
for (const [p, b] of [...bytes].sort()) { total += b; console.log(`  ${p}  ${(b / 1024).toFixed(1)} KB`); }
console.log(`  total ${(total / 1024).toFixed(1)} KB`);
console.log(errors.length ? errors.join('\n') : 'no console errors or warnings');
await browser.close();

// Fallbacks: no JavaScript (poster + caption), and no WebGL (poster + one-line note)
for (const mode of ['nojs', 'nogl']) {
  const b = await chromium.launch({ args: mode === 'nogl' ? ['--disable-webgl', '--disable-3d-apis'] : args });
  const c = await b.newContext({ viewport: { width: W, height: H }, javaScriptEnabled: mode !== 'nojs' });
  const p = await c.newPage();
  await p.goto(`${BASE}/lab#depth-photo`, { waitUntil: 'load' });
  await p.evaluate(() => document.querySelector('#depth-photo .dp-stage')?.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(2500);
  await p.locator('#depth-photo').screenshot({ path: `${OUT}/${mode}-${W}.png` });
  const info = await p.evaluate(() => ({
    posterLoaded: document.querySelector('#depth-photo .dp-poster')?.complete && document.querySelector('#depth-photo .dp-poster')?.naturalWidth > 0,
    note: !document.querySelector('#depth-photo .dp-note')?.hidden,
    controls: getComputedStyle(document.querySelector('#depth-photo .dp-controls')).display,
  }));
  console.log(mode, JSON.stringify(info));
  await b.close();
}
