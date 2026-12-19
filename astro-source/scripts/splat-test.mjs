// Interaction test for the walk-around exhibit (splat). Real GPU unless SWIFT=1.
//   node scripts/splat-test.mjs                 desktop 1440: load, intro, drag, wheel, keys, dblclick, fps
//   W=1024 H=768 node scripts/splat-test.mjs    other desktop size
//   MOBILE=1 node scripts/splat-test.mjs        390 px touch
//   REDUCED=1 ...                               reduced motion
//   POSTER=1 node scripts/splat-test.mjs        capture the posters (public/lab/splat/poster.webp, poster-m.webp)
// Screenshots: .shots/lab/splat-*.png
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = '.shots/lab';
mkdirSync(OUT, { recursive: true });
const mobile = !!process.env.MOBILE;
const reduced = !!process.env.REDUCED;
const W = +(process.env.W || 1440), H = +(process.env.H || 900);
const tag = `${mobile ? 'm' : W}${reduced ? '-reduced' : ''}${process.env.SWIFT ? '-swift' : ''}`;

const args = process.env.SWIFT
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11'];
const browser = await chromium.launch({ args });

async function open(opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`[http ${r.status()}] ${r.url()}`); });
  for (let i = 0; i < 3; i++) {
    try {
      await page.goto(`${BASE}/lab#walk-around`, { waitUntil: 'load' });
      await page.waitForSelector('#walk-around .sp-go', { timeout: 15000 });
      break;
    } catch (e) { if (i === 2) throw e; }
  }
  await page.evaluate(() => document.getElementById('walk-around').querySelector('.sp-stage').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}

async function enter(page) {
  const t0 = Date.now();
  const progress = [];
  const poll = setInterval(async () => {
    const t = await page.locator('#walk-around .sp-load-text').textContent().catch(() => null);
    if (t && progress[progress.length - 1] !== t) progress.push(t);
  }, 120);
  await page.locator('#walk-around .sp-go').click();
  await page.waitForSelector('#walk-around .sp-live', { timeout: 60000 });
  clearInterval(poll);
  return { ms: Date.now() - t0, progress };
}

// Frame rate while the camera keeps moving (arrow keys held): page rAF rate plus frames the exhibit drew.
async function fps(page, seconds = 3) {
  await page.locator('#walk-around .sp-canvas').focus();
  return page.evaluate(async (ms) => {
    const st = document.querySelector('#walk-around .stage');
    const c = document.querySelector('#walk-around .sp-canvas');
    let k = 0;
    const key = setInterval(() => c.dispatchEvent(new KeyboardEvent('keydown', { key: k++ % 24 < 12 ? 'ArrowLeft' : 'ArrowRight', bubbles: true })), 90);
    await new Promise((r) => setTimeout(r, 400));
    const d0 = +(st.dataset.drawn || 0);
    let n = 0;
    const t0 = performance.now();
    await new Promise((done) => { const f = () => { n++; performance.now() - t0 < ms ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    const t = performance.now() - t0;
    clearInterval(key);
    await new Promise((r) => setTimeout(r, 1100));
    return { raf: Math.round((n * 1000) / t), drawn: +(st.dataset.drawn || 0), d0, dpr: st.dataset.dpr };
  }, seconds * 1000);
}

if (process.env.POSTER) {
  const sharp = createRequire(import.meta.url)('sharp');
  for (const [name, vp, w, h] of [['poster', { width: 1600, height: 1000 }, 1600, 1067], ['poster-m', { width: 450, height: 900 }, 900, 1125]]) {
    const { ctx, page } = await open({ viewport: vp, deviceScaleFactor: name === 'poster' ? 1.25 : 2, reducedMotion: 'reduce' });
    await enter(page);
    await page.evaluate(() => { const h = document.querySelector('#walk-around .sp-hint'); if (h) h.style.display = 'none'; });
    await page.waitForTimeout(2500);
    const buf = await page.locator('#walk-around .sp-stage').screenshot();
    await sharp(buf).resize(w, h, { fit: 'cover' }).webp({ quality: 82, effort: 6 }).toFile(`public/lab/splat/${name}.webp`);
    console.log('poster', name);
    await ctx.close();
  }
  await browser.close();
  process.exit(0);
}

const { ctx, page, errors } = await open(
  mobile
    ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, reducedMotion: reduced ? 'reduce' : 'no-preference' }
    : { viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1), reducedMotion: reduced ? 'reduce' : 'no-preference' },
);
await page.screenshot({ path: `${OUT}/splat-${tag}-0-gate.png` });
const label = await page.locator('#walk-around .sp-go').textContent();
const { ms, progress } = await enter(page);
console.log(`button: "${label.trim()}"  loaded in ${ms} ms  progress: ${progress.join(' | ')}`);
await page.waitForTimeout(reduced ? 600 : 1600);
await page.screenshot({ path: `${OUT}/splat-${tag}-1-intro.png` });
await page.waitForTimeout(reduced ? 500 : 4200);
await page.screenshot({ path: `${OUT}/splat-${tag}-2-home.png` });

let box = await page.locator('#walk-around .sp-canvas').boundingBox();
let cx = box.x + box.width / 2, cy = box.y + box.height / 2;
if (!mobile) {
  box = await page.locator('#walk-around .sp-canvas').boundingBox();
  cx = box.x + box.width / 2; cy = box.y + box.height / 2;
  // drag
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(cx - i * 14, cy - i * 3);
  await page.mouse.up();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/splat-${tag}-3-drag.png` });
  // wheel after clicking in: zooms, page stays
  await page.waitForTimeout(800);
  const y2 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(200);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(1200);
  const y3 = await page.evaluate(() => scrollY);
  console.log(`wheel after click zooms and page stays: ${y3 === y2} (${y2} -> ${y3})`);
  await page.screenshot({ path: `${OUT}/splat-${tag}-4-wheel.png` });
  // double-click to walk to the chair area
  await page.mouse.dblclick(cx + box.width * 0.12, cy + box.height * 0.05);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${OUT}/splat-${tag}-5-dblclick.png` });
  // keys
  await page.locator('#walk-around .sp-canvas').focus();
  await page.keyboard.press('Home');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('PageUp');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/splat-${tag}-6-keys.png` });
} else {
  // touch: horizontal swipe turns the room
  await page.touchscreen.tap(cx, cy);
  const cdp = await ctx.newCDPSession(page);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', cx + 80, cy);
  for (let i = 1; i <= 12; i++) await touch('touchMove', cx + 80 - i * 14, cy);
  await touch('touchEnd');
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${OUT}/splat-${tag}-3-swipe.png` });
  // vertical swipe scrolls the page
  const y0 = await page.evaluate(() => scrollY);
  await touch('touchStart', cx, cy + 100);
  for (let i = 1; i <= 10; i++) await touch('touchMove', cx, cy + 100 - i * 25);
  await touch('touchEnd');
  await page.waitForTimeout(800);
  const y1 = await page.evaluate(() => scrollY);
  console.log(`vertical swipe scrolls page: ${y1 !== y0} (${y0} -> ${y1})`);
}
await page.locator('#walk-around .sp-stage').screenshot({ path: `${OUT}/splat-${tag}-stage.png` });
const f = await fps(page, 3);
console.log(`fps while moving (3 s): rAF ${f.raf}/s, exhibit drew ~${Math.round((f.drawn - f.d0) / 3)}/s (counter is updated once a second), dpr ${f.dpr}`);
// off-screen: rendering stops
await page.evaluate(() => scrollTo(0, 0));
await page.waitForTimeout(1500);
const offFps = await page.evaluate(() => {
  const st = document.querySelector('#walk-around .stage');
  const before = st.dataset.fps;
  return new Promise((r) => setTimeout(() => r({ before, after: st.dataset.fps }), 1500));
});
console.log(`off-screen fps label frozen: ${offFps.before === offFps.after}`);
if (!mobile) {
  // A fresh visitor's wheel over the stage (before clicking in) must scroll the page.
  await page.mouse.click(5, 400); // click outside the stage: leaves the room
  await page.evaluate(() => document.querySelector('#walk-around .sp-stage').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(2500);
  const b = await page.locator('#walk-around .sp-canvas').boundingBox();
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(800);
  const y1 = await page.evaluate(() => scrollY);
  console.log(`wheel over stage before clicking in scrolls the page: ${y1 !== y0} (${y0} -> ${y1})`);
}
console.log(errors.length ? errors.join('\n') : 'no console errors or warnings');
await browser.close();
