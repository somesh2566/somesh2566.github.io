// Interaction test for the "Turn it with your hand" exhibit (lab key `hand`).
// Real GPU + Chromium's fake camera fed with asset-src/lab/hand/hand-pan.mjpeg (an open palm panning left and right).
// Checks: fps, drag, keys, camera on -> landmarks found -> bottle turns, zoom logic with made-up hands,
// no third-party requests, camera off when scrolled away, and the camera-denied fallback.
// Usage: node scripts/hand-test.mjs   (env: BASE, OUT)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = process.env.OUT || '.shots/lab';
mkdirSync(OUT, { recursive: true });
const video = resolve('asset-src/lab/hand/hand-pan.mjpeg');
const gpu = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11'];
const ok = (cond, msg) => console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);

async function open(args, ctxOpts = {}) {
  const browser = await chromium.launch({ args: [...gpu, ...args] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...ctxOpts });
  const page = await ctx.newPage();
  // Astro's dev toolbar entry keeps hitting Vite's 'outdated optimize dep' while others add packages, which reloads the page
  await page.route('**/dev-toolbar/**', (r) => r.abort());
  page.__navs = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) page.__navs++; });
  const errors = [], external = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('request', (r) => { const u = new URL(r.url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname) && !u.protocol.startsWith('data') && !u.protocol.startsWith('blob')) external.push(r.url()); });
  for (let i = 0; i < 3; i++) {
    try {
      await page.goto(`${BASE}/lab#hand-control`, { waitUntil: 'load' });
      await page.waitForSelector('#hand-control .hand-view.is-live', { timeout: 20000 });
      break;
    } catch (e) { if (i === 2) throw e; }
  }
  await page.evaluate(() => document.getElementById('hand-control').scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(1500);
  return { browser, page, errors, external };
}
const yawOf = (page) => page.$eval('#hand-control [data-view]', (el) => +el.dataset.yaw);
const statusOf = (page) => page.$eval('#hand-control [data-status-text]', (el) => el.textContent);

// Other people edit the site while this runs, so the dev server can reload the page mid-step. Count navigations
// and run a step again (on a fresh load) when one happened during it.
async function step(page, name, fn, tries = 4) {
  for (let i = 1; i <= tries; i++) {
    const before = page.__navs;
    try {
      const r = await fn();
      if (page.__navs === before) return r;
    } catch (e) {
      if ((page.__navs === before && !/destroyed|navigat|detached/i.test(e.message)) || i === tries) throw e;
      await page.waitForTimeout(1000);
    }
    console.log(`  (page reloaded during "${name}", retrying)`);
    await page.waitForSelector('#hand-control .hand-view.is-live', { timeout: 30000 }).catch(() => {});
    await page.evaluate(() => document.getElementById('hand-control').scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(1500);
  }
  throw new Error(`step "${name}" kept being interrupted`);
}

// 1. GPU, fake camera with a real hand
const fpsProbe = () => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; if (t - t0 < 3000) requestAnimationFrame(f); else r((n * 1000) / (t - t0)); }; requestAnimationFrame(f); });
{
  const { browser, page, errors, external } = await open(['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`]);
  const fps = await step(page, 'fps', () => page.evaluate(fpsProbe));
  console.log(`fps (idle turn, 1440x900): ${fps.toFixed(1)}`);

  await step(page, 'drag', async () => {
    const box = await page.locator('#hand-control [data-view]').boundingBox();
    const y0 = await yawOf(page);
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * 0.4 + i * 20, box.y + box.height * 0.6, { steps: 2 });
    await page.mouse.up();
    await page.waitForTimeout(900);
    const y1 = await yawOf(page);
    ok(y1 - y0 > 1.5, `drag turns the bottle (yaw ${y0.toFixed(2)} -> ${y1.toFixed(2)})`);
  });

  await step(page, 'keys', async () => {
    await page.focus('#hand-control [data-view]');
    await page.waitForTimeout(2500); // let any inertia settle
    const y0 = await yawOf(page);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(1200);
    const y1 = await yawOf(page);
    ok(y0 - y1 > 0.4, `arrow keys turn it (yaw ${y0.toFixed(2)} -> ${y1.toFixed(2)})`);
    await page.keyboard.press('+');
    await page.keyboard.press('+');
    await page.waitForTimeout(1500);
    const z = await page.$eval('#hand-control [data-view]', (el) => +el.dataset.zoom);
    ok(z > 0.35, `plus key zooms (zoom ${z.toFixed(2)})`);
    await page.keyboard.press('Home');
    await page.waitForTimeout(1500);
  });

  await step(page, 'camera', async () => {
    const t0 = Date.now();
    await page.click('#hand-control [data-cam]');
    await page.waitForFunction(() => document.querySelector('#hand-control [data-status-text]').textContent === 'Hand found', null, { timeout: 60000 }).catch(() => {});
    const status = await statusOf(page);
    ok(status === 'Hand found', `landmarks detected from the fake camera ("${status}", ${((Date.now() - t0) / 1000).toFixed(1)} s after the click)`);
    const samples = [];
    for (let i = 0; i < 12; i++) { samples.push(await yawOf(page)); await page.waitForTimeout(500); }
    const span = Math.max(...samples) - Math.min(...samples);
    const turns = samples.slice(1).map((v, i) => Math.sign(v - samples[i])).filter((d, i, a) => i && d && d !== a[i - 1]).length;
    ok(span > 1 && status === 'Hand found', `the bottle follows the moving hand (yaw range over 6 s: ${span.toFixed(2)} rad, ${turns} change(s) of direction; ${samples.map((v) => v.toFixed(2)).join(' ')})`);
    const camFps = await page.evaluate(fpsProbe);
    console.log(`fps with hand tracking: ${camFps.toFixed(1)}`);
    await page.locator('#hand-control').screenshot({ path: `${OUT}/hand-camera-1440.png` });
    await page.waitForTimeout(1300);
    await page.locator('#hand-control [data-view]').screenshot({ path: `${OUT}/hand-camera-1440-b.png` });
    const btn = await page.textContent('#hand-control [data-cam]');
    ok(btn === 'Turn off the camera', `button now says "${btn}"`);
  });

  // Zoom gesture with made-up hands (no pinch footage): open hand moves, pinch, spread, hold, hand gone
  const zoomRun = await step(page, 'gesture logic', () => page.evaluate(async () => {
    const { HandControl } = await import('/src/components/lab/hand/gesture.ts');
    const c = new HandControl();
    const t = { yaw: 0, tilt: 0, zoom: 0 };
    let now = 0;
    const feed = (g, n) => { for (let i = 0; i < n; i++) { now += 33; c.update(g, now, t); } };
    feed({ kind: 'hand', x: 0.5, y: 0.5, spread: 1.1, open: true }, 5);
    feed({ kind: 'hand', x: 0.6, y: 0.4, spread: 1.1, open: true }, 10);
    const turned = t.yaw, tilted = t.tilt;
    feed({ kind: 'hand', x: 0.6, y: 0.4, spread: 0.15, open: false }, 6);
    const pinchMode = c.mode, pinchZoom = t.zoom;
    for (let s = 0.2; s <= 1.2; s += 0.1) feed({ kind: 'hand', x: 0.62, y: 0.4, spread: s, open: false }, 2);
    const zoomed = t.zoom, yawDuringZoom = t.yaw;
    feed({ kind: 'hand', x: 0.62, y: 0.4, spread: 1.2, open: true }, 40);
    const back = c.mode;
    feed({ kind: 'hand', x: 0.72, y: 0.4, spread: 1.2, open: true }, 10);
    const turnedAfter = t.yaw;
    feed({ kind: 'none' }, 20);
    return { turned, tilted, pinchMode, pinchZoom, zoomed, yawDuringZoom, back, turnedAfter, end: c.mode, tiltEnd: t.tilt, zoomEnd: t.zoom };
  }));
  ok(zoomRun.turned > 0.5 && zoomRun.tilted < -0.1, `open hand moving right and up turns and tilts it (yaw ${zoomRun.turned.toFixed(2)}, tilt ${zoomRun.tilted.toFixed(2)})`);
  ok(zoomRun.pinchMode === 'zoom' && zoomRun.pinchZoom < 0.05, 'a pinch switches to zoom (pinched = full view)');
  ok(zoomRun.zoomed > 0.95 && Math.abs(zoomRun.yawDuringZoom - zoomRun.turned) < 0.2, `spreading the pinch zooms in (zoom ${zoomRun.zoomed.toFixed(2)}) without turning`);
  ok(zoomRun.back === 'turn' && zoomRun.turnedAfter - zoomRun.yawDuringZoom > 0.3, `holding the spread hands back to turning, keeping the zoom (${zoomRun.back}, zoom kept ${zoomRun.zoomEnd.toFixed(2)})`);
  ok(zoomRun.end === 'none' && zoomRun.tiltEnd === 0, 'losing the hand ends tracking and the tilt settles upright');

  await step(page, 'scroll away', async () => {
    await page.evaluate(() => window.scrollTo(0, document.getElementById('living-fabric').offsetTop + 400));
    await page.waitForTimeout(1500);
    const off = await page.evaluate(() => ({ btn: document.querySelector('#hand-control [data-cam]').textContent, video: !!document.querySelector('#hand-control video'), status: document.querySelector('#hand-control [data-status-text]').textContent }));
    ok(off.btn === 'Turn on the camera' && !off.video, `scrolling away turns the camera off ("${off.status}")`);
  });
  ok(external.length === 0, `no third-party requests${external.length ? ': ' + external.join(', ') : ''}`);
  const mine = errors.filter((e) => !/dxcompiler|WebGPU is not available|Failed to create device/.test(e));
  console.log(mine.length ? 'console:\n' + mine.join('\n') : 'console: no errors or warnings');
  await browser.close();
}

// 2. Camera denied: drag-to-turn fallback and a clear message
{
  const { browser, page, errors } = await open(['--use-fake-device-for-media-stream'], { permissions: [] });
  await step(page, 'denied', async () => {
    await page.evaluate(() => {
      // Headless Chromium has no permission prompt to dismiss; make the denial explicit
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
    });
    await page.click('#hand-control [data-cam]');
    await page.waitForTimeout(3000);
    const status = await statusOf(page);
    ok(/blocked/.test(status), `denied camera message: "${status}"`);
    const box = await page.locator('#hand-control [data-view]').boundingBox();
    const y0 = await yawOf(page);
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(box.x + 400, box.y + 200, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(800);
    ok((await yawOf(page)) - y0 > 1, 'drag still turns it after the denial');
    await page.locator('#hand-control').screenshot({ path: `${OUT}/hand-denied-1440.png` });
  });
  const mine = errors.filter((e) => !/dxcompiler|WebGPU is not available|Failed to create device/.test(e));
  console.log(mine.length ? 'console:\n' + mine.join('\n') : 'console: no errors or warnings');
  await browser.close();
}
