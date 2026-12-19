// Test for the "See it in your room" exhibit (lab key `ar`). Real AR cannot run here; this checks everything around it:
// desktop (viewer + QR, no AR button), the model-viewer attributes, the real-size scale, drag and keys, fps,
// no third-party requests, reduced motion, an Android phone (Scene Viewer intent) and an iPhone (Quick Look link),
// and that the USDZ opens in three's USDZLoader at 12 cm. Saves the QR as a PNG for decoding.
// Usage: node scripts/ar-test.mjs   (dev server on :4321)
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = process.env.OUT || '.shots/lab';
mkdirSync(OUT, { recursive: true });
const gpu = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11'];
const ok = (c, m) => console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`);
const browser = await chromium.launch({ args: gpu });

async function open(ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  // Record AR launches instead of following them (intent:// and rel=ar links)
  await ctx.addInitScript(() => {
    window.__arLinks = [];
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.href.startsWith('intent:') || this.rel === 'ar') { window.__arLinks.push({ href: this.href, rel: this.rel }); return; }
      return click.call(this);
    };
  });
  const page = await ctx.newPage();
  await page.route('**/dev-toolbar/**', (r) => r.abort());
  const errors = [], external = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`[http ${r.status()}] ${r.url()}`); });
  page.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && !['127.0.0.1', 'localhost'].includes(u.hostname)) external.push(r.url()); });
  for (let i = 1; i <= 4; i++) {
    try {
      await page.goto(`${BASE}/lab#in-your-room`, { waitUntil: 'load' });
      await page.waitForSelector('#in-your-room .ar-view.is-live', { timeout: 30000 });
      await page.evaluate(() => document.getElementById('in-your-room').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(2500);
      break;
    } catch (e) { if (i === 4) throw e; }
  }
  return { ctx, page, errors, external };
}
const state = (page) => page.evaluate(() => {
  const mv = document.querySelector('#in-your-room model-viewer');
  const attr = (n) => mv.getAttribute(n);
  const d = mv.getDimensions();
  const o = mv.getCameraOrbit();
  const vis = (sel) => { const el = document.querySelector(sel); return !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0; };
  return {
    src: attr('src'), iosSrc: attr('ios-src'), ar: mv.hasAttribute('ar'), modes: attr('ar-modes'), scale: attr('ar-scale'), placement: attr('ar-placement'),
    autoRotate: mv.hasAttribute('auto-rotate'), canAR: mv.canActivateAR, dims: [d.x, d.y, d.z], theta: o.theta,
    qr: vis('#in-your-room .ar-phone'), button: vis('#in-your-room .ar-go'), note: document.querySelector('#in-your-room [data-note]').textContent,
  };
});

// Desktop 1440
{
  const { ctx, page, errors, external } = await open({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const s = await state(page);
  ok(s.src === '/lab/ar/perfume-bottle.glb' && s.iosSrc === '/lab/ar/perfume-bottle.usdz' && s.ar && s.modes === 'webxr scene-viewer quick-look' && s.scale === 'fixed' && s.placement === 'floor',
    `attributes: src ${s.src}, ios-src ${s.iosSrc}, ar ${s.ar}, ar-modes "${s.modes}", ar-scale ${s.scale}, ar-placement ${s.placement}`);
  ok(Math.abs(s.dims[1] - 0.12) < 0.001, `real size: ${(s.dims[0] * 100).toFixed(1)} x ${(s.dims[1] * 100).toFixed(1)} x ${(s.dims[2] * 100).toFixed(1)} cm (w x h x d)`);
  ok(!s.canAR && s.qr && !s.button, `desktop: no AR, QR shown, no AR button (canActivateAR ${s.canAR})`);
  ok(s.autoRotate, 'slow auto-rotate on (motion allowed)');
  const fps = await page.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; if (t - t0 < 3000) requestAnimationFrame(f); else r((n * 1000) / (t - t0)); }; requestAnimationFrame(f); }));
  console.log(`fps (1440x900): ${fps.toFixed(1)}`);
  const box = await page.locator('#in-your-room model-viewer').boundingBox();
  const t0 = (await state(page)).theta;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.5, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  const t1 = (await state(page)).theta;
  ok(Math.abs(t1 - t0) > 0.5, `drag turns it (theta ${t0.toFixed(2)} -> ${t1.toFixed(2)})`);
  // Reach the viewer the way a keyboard user does: Tab from the element before it
  await page.locator('#in-your-room-title').evaluate((el) => { el.tabIndex = -1; el.focus(); });
  for (let i = 0; i < 6; i++) {
    if (await page.evaluate(() => document.activeElement?.tagName === 'MODEL-VIEWER')) break;
    await page.keyboard.press('Tab');
  }
  const k0 = (await state(page)).theta;
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(800);
  const k1 = (await state(page)).theta;
  ok(Math.abs(k1 - k0) > 0.1, `arrow keys turn it (theta ${k0.toFixed(2)} -> ${k1.toFixed(2)})`);
  const ring = await page.evaluate(() => { const mv = document.querySelector('#in-your-room model-viewer'); const ring = getComputedStyle(mv.parentElement, '::after'); return { focused: document.activeElement === mv, outline: ring.outlineStyle + ' ' + ring.outlineColor }; });
  ok(ring.focused && ring.outline.startsWith('solid'), `visible focus ring on the viewer (${ring.outline})`);
  await page.locator('#in-your-room').screenshot({ path: `${OUT}/ar-desktop-focus.png` });
  await page.locator('#in-your-room .ar-qr svg').screenshot({ path: `${OUT}/ar-qr.png` });

  // USDZ: three's own loader must read it, and it must stand 12 cm tall
  const usd = await page.evaluate(async () => {
    const { USDLoader } = await import('/node_modules/three/examples/jsm/loaders/USDLoader.js');
    const g = await new USDLoader().loadAsync('/lab/ar/perfume-bottle.usdz');
    g.updateMatrixWorld(true);
    let meshes = 0, b = null;
    g.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      b = b ? b.union(bb) : bb;
    });
    return { size: [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], min: b.min.y, meshes };
  }).catch((e) => ({ error: e.message }));
  ok(!usd.error && Math.abs(usd.size[1] - 0.12) < 0.001 && usd.meshes === 5, `USDZ opens in three's USDZLoader: ${usd.error || `${usd.meshes} meshes, ${(usd.size[1] * 100).toFixed(2)} cm tall, base at y ${usd.min.toFixed(4)}`}`);
  ok(external.length === 0, `no third-party requests${external.length ? ': ' + external.join(', ') : ''}`);
  console.log(errors.length ? 'console:\n' + errors.join('\n') : 'console: no errors or warnings');
  await ctx.close();
}

// Reduced motion
{
  const { ctx, page } = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const s = await state(page);
  ok(!s.autoRotate, 'reduced motion: no auto-rotate');
  await ctx.close();
}

// Android phone: Scene Viewer is the AR mode Chromium can show here (no WebXR hit test in headless)
{
  const { ctx, page, errors } = await open({ ...devices['Pixel 7'] });
  const s = await state(page);
  ok(s.canAR && s.button && !s.qr, `Android: AR available (${s.canAR}), button shown, QR hidden`);
  await page.locator('#in-your-room').screenshot({ path: `${OUT}/ar-android.png` });
  await page.tap('#in-your-room .ar-go');
  await page.waitForTimeout(800);
  const links = await page.evaluate(() => window.__arLinks);
  const intent = links.find((l) => l.href.startsWith('intent:'))?.href || '';
  ok(/file=https?:\/\/127\.0\.0\.1:4321\/lab\/ar\/perfume-bottle\.glb/.test(decodeURIComponent(intent)) && /resizable=false/.test(intent) && /mode=ar_preferred/.test(intent),
    `tapping "See it in your room" opens Scene Viewer: ${intent.slice(0, 160)}…`);
  console.log(errors.length ? 'console:\n' + errors.join('\n') : 'console: no errors or warnings');
  await ctx.close();
}

// iPhone (Chrome on iOS UA, which model-viewer treats as Quick Look capable)
{
  const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1';
  const { ctx, page } = await open({ ...devices['iPhone 13'], userAgent: ua });
  const s = await state(page);
  ok(s.canAR && s.button && !s.qr, `iPhone: AR available (${s.canAR}), button shown, QR hidden`);
  await page.locator('#in-your-room').screenshot({ path: `${OUT}/ar-iphone.png` });
  await page.tap('#in-your-room .ar-go');
  await page.waitForTimeout(800);
  const links = await page.evaluate(() => window.__arLinks);
  const ql = links.find((l) => l.rel === 'ar')?.href || '';
  ok(/\/lab\/ar\/perfume-bottle\.usdz/.test(ql), `tapping it opens Quick Look with the prebuilt USDZ: ${ql}`);
  await ctx.close();
}

// A phone without AR (iPhone UA in Chromium: no Quick Look support detected)
{
  const { ctx, page } = await open({ ...devices['iPhone 13'] });
  const s = await state(page);
  ok(!s.canAR && !s.button && !s.qr && /can’t place/.test(s.note), `phone without AR: no button, no QR, note "${s.note}"`);
  await page.locator('#in-your-room').screenshot({ path: `${OUT}/ar-phone-noar.png` });
  await ctx.close();
}
await browser.close();
