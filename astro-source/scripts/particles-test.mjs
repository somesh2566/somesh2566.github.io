// Interaction + fps test for the "particle-product" exhibit on the real GPU.
// Usage: node scripts/particles-test.mjs   Env: W, H, MOBILE=1, REDUCED=1, GL=1 (force the WebGL 2 path), POSTER=1
// Note: bundled Chromium needs --disable-dawn-features=use_dxc on this machine, or WebGPU falls back to WebGL 2.
import { chromium, devices } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = '.shots/lab';
mkdirSync(OUT, { recursive: true });
const mobile = !!process.env.MOBILE;
const W = +(process.env.W || 1440), H = +(process.env.H || 900);
const tag = `pp-${mobile ? 'm' : W}${process.env.REDUCED ? '-reduced' : ''}${process.env.GL ? '-gl' : ''}`;
const browser = await chromium.launch({
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11', '--disable-dawn-features=use_dxc'],
});
const ctx = await browser.newContext(
  mobile
    ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' }
    : { viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' },
);
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const url = `http://127.0.0.1:4321/lab${process.env.GL ? '?particles=webgl' : ''}#particle-product`;
for (let i = 0; i < 3; i++) {
  try { await page.goto(url, { waitUntil: 'load' }); break; } catch (e) { console.warn('retry', e.message.split('\n')[0]); }
}
// Other exhibits hot-reload while we test: retry anything that loses its page.
const center = async () => {
  for (let i = 0; i < 4; i++) {
    try {
      await page.waitForLoadState('load');
      return await page.evaluate(() => {
        const s = document.querySelector('#particle-product .pp-stage');
        const r = s.getBoundingClientRect();
        window.scrollBy(0, r.top + r.height / 2 - innerHeight * 0.55);
      });
    } catch { await page.waitForTimeout(1500); }
  }
};
await page.waitForTimeout(800);
await center();
await page.waitForFunction(() => document.querySelector('#particle-product .pp-canvas')?.classList.contains('ready'), null, { timeout: 30000 }).catch(() => logs.push('canvas never became ready'));
await page.waitForTimeout(500);
await center();
await page.waitForTimeout(+(process.env.WAIT || 5000));
const stage = page.locator('#particle-product .pp-stage');
await stage.screenshot({ path: `${OUT}/${tag}-formed.png` });
await page.screenshot({ path: `${OUT}/${tag}-view.png` });

const fps = await page.evaluate(() => new Promise((res) => {
  let n = 0; const t0 = performance.now();
  const f = (t) => { n++; if (t - t0 < 3000) requestAnimationFrame(f); else res((n / (t - t0)) * 1000); };
  requestAnimationFrame(f);
}));
const meter = await page.locator('#particle-product .pp-meter').textContent();
console.log(`fps ${fps.toFixed(1)} | ${meter}`);

if (!process.env.REDUCED) {
  const box = await stage.boundingBox();
  // sweep the pointer across the bottle
  if (mobile) {
    await page.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height * 0.45);
    await page.waitForTimeout(250);
  } else {
    for (let i = 0; i <= 20; i++) {
      await page.mouse.move(box.x + box.width * (0.38 + i * 0.012), box.y + box.height * (0.35 + i * 0.012));
      await page.waitForTimeout(16);
    }
    await page.waitForTimeout(150);
  }
  await stage.screenshot({ path: `${OUT}/${tag}-scatter.png` });
  // keyboard
  await page.mouse.move(5, 5);
  await page.focus('#particle-product .pp-canvas');
  for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60); }
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  await stage.screenshot({ path: `${OUT}/${tag}-keys.png` });
  // replay
  await page.locator('#particle-product .pp-canvas').blur();
  await page.click('#particle-product .pp-replay');
  await page.waitForTimeout(1300);
  await stage.screenshot({ path: `${OUT}/${tag}-replay-out.png` });
  await page.waitForTimeout(1800);
  await stage.screenshot({ path: `${OUT}/${tag}-replay-mid.png` });
  // scroll up: partial formation
  await page.evaluate(() => {
    const s = document.querySelector('#particle-product .pp-stage');
    window.scrollBy(0, s.getBoundingClientRect().top - innerHeight * 0.72);
  });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/${tag}-partial.png` });
}

if (process.env.POSTER) {
  // Render the formed exhibit as the poster: stage at 1500x1000, captions hidden, webp via a 2D canvas.
  await page.evaluate(() => {
    const st = document.querySelector('#particle-product .pp-stage');
    st.querySelectorAll('.pp-cap, .pp-meter').forEach((e) => (e.style.visibility = 'hidden'));
  });
  await center();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(6000);
  const png = await stage.screenshot();
  const webp = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 1500; c.height = 1000;
    c.getContext('2d').drawImage(img, 0, 0, 1500, 1000);
    return c.toDataURL('image/webp', 0.82).split(',')[1];
  }, png.toString('base64'));
  writeFileSync('public/lab/particles/poster.webp', Buffer.from(webp, 'base64'));
  console.log('poster written', Buffer.from(webp, 'base64').length, 'bytes');
}
console.log(logs.length ? logs.join('\n') : 'no console errors or warnings');
await browser.close();
