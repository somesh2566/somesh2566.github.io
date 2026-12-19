// Edge cases for the particles exhibit: no JS, no WebGPU/WebGL, touch scrolling over the canvas, uncapped fps.
import { chromium, devices } from 'playwright';
const GPU = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11', '--disable-dawn-features=use_dxc'];
const URL = 'http://127.0.0.1:4321/lab#particle-product';
const sel = '#particle-product .pp-stage';
const go = async (page) => { for (let i = 0; i < 3; i++) { try { await page.goto(URL, { waitUntil: 'load' }); return; } catch { await page.waitForTimeout(1500); } } };
const centre = (page) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - innerHeight * 0.55); }, sel);

// 1. No JS: the poster and caption only
{
  const b = await chromium.launch({ args: GPU });
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p = await c.newPage();
  await go(p); await centre(p).catch(() => {});
  await p.evaluate(() => {}).catch(() => {});
  await p.locator(sel).scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
  await p.locator(sel).screenshot({ path: '.shots/lab/pp-nojs.png' });
  console.log('no-js meter:', await p.locator('#particle-product .pp-meter').textContent());
  await b.close();
}
// 2. No WebGPU and no WebGL
{
  const b = await chromium.launch({ args: GPU });
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { get: () => undefined });
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl|webgpu/.test(t) ? null : orig.call(this, t, ...a); };
  });
  const p = await c.newPage();
  const logs = []; p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text().slice(0, 160)); });
  await go(p); await centre(p); await p.waitForTimeout(5000);
  await p.locator(sel).screenshot({ path: '.shots/lab/pp-nogl.png' });
  console.log('no-gl meter:', await p.locator('#particle-product .pp-meter').textContent());
  console.log('no-gl logs:', logs.filter((l) => /particles/.test(l)).join(' | ') || 'none from particles');
  await b.close();
}
// 3. Touch: a vertical swipe that starts on the canvas still scrolls the page
{
  const b = await chromium.launch({ args: GPU });
  const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } });
  const p = await c.newPage();
  await go(p); await centre(p); await p.waitForTimeout(4000);
  const box = await p.locator(sel).boundingBox();
  const cdp = await c.newCDPSession(p);
  const x = box.x + box.width / 2, y0 = box.y + box.height * 0.7;
  const before = await p.evaluate(() => scrollY);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - i * 20 }] }); await p.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(600);
  console.log('touch swipe scrolled the page by', (await p.evaluate(() => scrollY)) - before, 'px');
  await b.close();
}
// 4. Uncapped frame rate at 1440 with 1M points (headroom above 60)
{
  const b = await chromium.launch({ args: [...GPU, '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await go(p); await p.waitForTimeout(1000); await centre(p);
  await p.waitForFunction(() => document.querySelector('#particle-product .pp-canvas')?.classList.contains('ready'), null, { timeout: 30000 });
  await p.waitForTimeout(6000);
  const fps = await p.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; if (t - t0 < 3000) requestAnimationFrame(f); else res((n / (t - t0)) * 1000); }; requestAnimationFrame(f); }));
  console.log('uncapped fps', fps.toFixed(0), '|', await p.locator('#particle-product .pp-meter').textContent());
  await b.close();
}
