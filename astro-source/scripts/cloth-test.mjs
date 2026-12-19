// Interaction test for the "living-fabric" lab exhibit (cloth.ts).
// Usage: node scripts/cloth-test.mjs [mode]   modes: all (default), drag, fabrics, keys, fps, close
// Env: W/H viewport, MOBILE=1, REDUCED=1, DPR=2, BASE=http://127.0.0.1:4321, OUT=.shots/lab
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const mode = process.argv[2] || 'all';
const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = process.env.OUT || '.shots/lab';
const mobile = !!process.env.MOBILE;
const reduced = !!process.env.REDUCED;
mkdirSync(OUT, { recursive: true });
const tag = `${mobile ? 'm' : process.env.W || 1440}${reduced ? '-reduced' : ''}`;

const args = process.env.NOGL ? ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis']
  : process.env.SWIFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11'];
const browser = await chromium.launch({ args });
const ctx = await browser.newContext(
  mobile
    ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, reducedMotion: reduced ? 'reduce' : 'no-preference' }
    : { viewport: { width: +(process.env.W || 1440), height: +(process.env.H || 900) }, deviceScaleFactor: +(process.env.DPR || 1), reducedMotion: reduced ? 'reduce' : 'no-preference' },
);
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => {
  if (m.type() !== 'error' && m.type() !== 'warning') return;
  const t = m.text();
  // Other exhibits on the page log WebGPU adapter noise on this machine; keep only what could be ours.
  if (/WebGPU|dxcompiler|EnsureDXC|powerPreference|Failed to create device/.test(t)) return;
  errors.push(`[${m.type()}] ${t}`);
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

async function open() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.goto(`${BASE}/lab#living-fabric`, { waitUntil: 'load' });
      await page.waitForTimeout(400);
      await page.evaluate(() => document.getElementById('living-fabric')?.scrollIntoView({ block: 'center' }));
      await page.waitForSelector('#living-fabric .cloth.live', { timeout: 15000 });
      await page.waitForTimeout(1200);
      return;
    } catch (e) {
      console.warn(`open attempt ${attempt} failed: ${e.message.split('\n')[0]}`);
      if (attempt === 3) throw e;
    }
  }
}
const stage = () => page.locator('#living-fabric .cloth-stage');
const shot = async (name) => {
  const p = `${OUT}/cloth-${name}-${tag}.png`;
  await stage().screenshot({ path: p });
  console.log('saved', p);
};

async function fps(ms = 3000) {
  return page.evaluate((ms) => new Promise((res) => {
    let n = 0; const t0 = performance.now(); let worst = 0; let last = t0;
    const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else res({ fps: +(n / ((t - t0) / 1000)).toFixed(1), worstFrameMs: +worst.toFixed(1) }); };
    requestAnimationFrame(f);
  }), ms);
}

async function drag() {
  const b = await stage().boundingBox();
  const sx = b.x + b.width * 0.55, sy = b.y + b.height * 0.7;
  const scrollY0 = await page.evaluate(() => scrollY);
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) { await page.mouse.move(sx - b.width * 0.22 * (i / 20), sy - b.height * 0.25 * (i / 20)); await page.waitForTimeout(16); }
  await page.waitForTimeout(250);
  await shot('drag-held');
  await page.mouse.up();
  await page.waitForTimeout(120);
  await shot('drag-swing-120ms');
  await page.waitForTimeout(400);
  await shot('drag-swing-520ms');
  await page.waitForTimeout(2500);
  await shot('drag-settled-3s');
  console.log('after release + 3 s: asleep =', await stage().getAttribute('data-asleep'), '(reduced motion sleeps once settled)');
  console.log('page scroll unchanged by drag:', scrollY0 === (await page.evaluate(() => scrollY)));
}

async function touchDrag() {
  // Real touch drag through CDP so touch-action is honoured: the page must not scroll while pulling the cloth.
  const b = await stage().boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const yA = await page.evaluate(() => scrollY);
  await page.waitForTimeout(1000);
  const y0 = await page.evaluate(() => scrollY);
  console.log('scroll drift with no touch over 1 s:', y0 - yA, 'px');
  const sx = b.x + b.width * 0.5, sy = b.y + b.height * 0.6;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
  for (let i = 1; i <= 15; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + i * 4, y: sy - i * 10 }] });
    await page.waitForTimeout(16);
  }
  const yHeld = await page.evaluate(() => scrollY);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(200);
  // Measure before any element screenshot: Playwright scrolls the element into view to capture it
  const y1 = await page.evaluate(() => scrollY);
  console.log('touch drag on cloth scrolled the page by', yHeld - y0, 'px while held,', y1 - y0, 'px after release (want 0)');
  await shot('touch-swing');
  // A swipe on the caption below the stage must still scroll the page
  const bar = await page.locator('#living-fabric .cloth-line').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bar.x + 20, y: bar.y + 10 }] });
  for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bar.x + 20, y: bar.y + 10 - i * 15 }] }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  console.log('swipe on caption scrolled the page by', (await page.evaluate(() => scrollY)) - y1, 'px (want > 0)');
}

async function fabrics() {
  for (const k of ['silk', 'wool', 'linen']) {
    await page.click(`#living-fabric .cloth-btn[data-fabric="${k}"]`);
    const pressed = await page.$$eval('#living-fabric .cloth-btn', (bs) => bs.map((b) => `${b.dataset.fabric}=${b.getAttribute('aria-pressed')}`).join(' '));
    console.log(pressed, '|', await page.textContent('#living-fabric .cloth-line'));
    await page.waitForTimeout(3500);
    await shot(`fabric-${k}`);
  }
}

async function keys() {
  await stage().focus();
  await page.waitForTimeout(200);
  await shot('keys-focus');
  const y0 = await page.evaluate(() => scrollY);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  await shot('keys-left');
  await page.waitForTimeout(1500);
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  await shot('keys-space');
  console.log('arrow keys and Space did not scroll the page:', y0 === (await page.evaluate(() => scrollY)));
  // Tab reaches the fabric buttons with a visible focus ring
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150);
  console.log('Tab after stage focuses:', await page.evaluate(() => document.activeElement?.textContent?.trim()));
  await page.locator('#living-fabric .cloth').screenshot({ path: `${OUT}/cloth-keys-tab-${tag}.png` });
}

if (process.env.NOGL) {
  // No WebGL: the poster stays and a one-line note appears
  await page.goto(`${BASE}/lab#living-fabric`, { waitUntil: 'load' });
  await page.evaluate(() => document.getElementById('living-fabric')?.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(4000);
  console.log('note visible:', await page.isVisible('#living-fabric .cloth-note'), '| live:', await page.$('#living-fabric .cloth.live') !== null);
  await page.locator('#living-fabric .cloth').screenshot({ path: `${OUT}/cloth-nogl-${tag}.png` });
  console.log(errors.length ? errors.join('\n') : 'no console errors or warnings');
  await browser.close();
  process.exit(0);
}
await open();
console.log('grid', await stage().getAttribute('data-grid'));
if (mode === 'all' || mode === 'fps') {
  await page.waitForTimeout(1000);
  console.log('idle (breeze)', JSON.stringify(await fps()));
  console.log('sim ms per frame (last sample)', await stage().getAttribute('data-sim-ms'));
}
if (mode === 'all' || mode === 'still') {
  // Nothing should move on its own under reduced motion; with the breeze on, two frames should differ
  const a = await stage().screenshot();
  await page.waitForTimeout(1500);
  const b = await stage().screenshot();
  console.log('sim asleep:', await stage().getAttribute('data-asleep'), 'max speed m/s:', await stage().getAttribute('data-max-v'));
  console.log('frames 1.5 s apart identical:', a.equals(b), reduced ? '(want true)' : '(want false: breeze)');
}
if (mode === 'all' || mode === 'close') await shot('rest');
if (mode === 'all' || mode === 'drag') {
  if (mobile) await touchDrag();
  else {
    const p = fps(3000);
    await drag();
    console.log('during drag', JSON.stringify(await p));
  }
}
if (mode === 'all' || mode === 'keys') await keys();
if (mode === 'all' || mode === 'fabrics') await fabrics();
console.log(errors.length ? errors.join('\n') : 'no console errors or warnings');
await browser.close();
