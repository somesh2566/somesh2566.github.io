// Interaction test for the "Say it in your own words" lab exhibit (key: mood, id: mood-match).
//   node scripts/mood-test.mjs                 desktop 1440, GPU, device auto
//   DEVICE=wasm node scripts/mood-test.mjs     force the CPU runtime (?mood-device=wasm)
//   W=1024 / MOBILE=1 / REDUCED=1              other viewports, reduced motion
//   QUERIES=20                                 extra timed queries for the inference benchmark
// Checks: nothing heavy loads before the click, the chips work before the model, load size and time, four typed moods
// with a screenshot of each, inference time per query, renderer memory, no third-party requests, console errors.
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = '.shots/lab/mood';
const mobile = !!process.env.MOBILE;
const reduced = !!process.env.REDUCED;
const W = +(process.env.W || 1440);
const DEVICE = process.env.DEVICE || '';
const tag = `${mobile ? 'm' : W}${reduced ? '-reduced' : ''}${DEVICE ? `-${DEVICE}` : ''}${process.env.CH ? `-${process.env.CH}` : ''}`;
mkdirSync(OUT, { recursive: true });

const MOODS = [
  ['a cold walk by the sea', 'Grey Tide'],
  ['something for a rainy Sunday with a book', 'Wet Stone'],
  ['dinner with someone I love', 'Rose Ash'],
  ['fresh bread and coffee on a slow morning', 'Warm Crumb'],
  // ALL=1 also shows the other four scents
  ...(process.env.ALL
    ? [
        ['first warm day of spring', 'Open Window'],
        ['a holiday on a Greek island', 'Salt Fig'],
        ['energy for a bright Monday morning', 'Bitter Peel'],
        ['candlelight and old books', 'Ember Tea'],
      ]
    : []),
];

const browser = await chromium.launch({
  // CH=chrome uses the installed Chrome: Playwright's own headless build cannot create a WebGPU device on this PC
  channel: process.env.CH || undefined,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-angle=d3d11'],
});
const ctx = await browser.newContext({
  ...(mobile ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } } : { viewport: { width: W, height: W === 1024 ? 768 : 900 }, deviceScaleFactor: 1 }),
  reducedMotion: reduced ? 'reduce' : 'no-preference',
});
// Private memory of every process of this browser (pids from CDP), in MB
const cdp = await browser.newBrowserCDPSession();
const memMB = async () => {
  try {
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
    const ids = processInfo.map((p) => p.id).join(',');
    const out = execSync(`powershell -NoProfile -Command "(Get-Process -Id ${ids} -ErrorAction SilentlyContinue | Measure-Object -Property PrivateMemorySize64 -Sum).Sum"`, { encoding: 'utf8' });
    return Math.round(+out.trim() / 1e6);
  } catch {
    return NaN;
  }
};
const page = await ctx.newPage();

const logs = [];
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()} (${m.location().url})`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
ctx.on('weberror', (e) => logs.push(`[weberror] ${e.error().message}`));
const requests = [];
page.on('requestfinished', async (r) => {
  const s = await r.sizes().catch(() => null);
  requests.push({ url: r.url(), bytes: s ? s.responseBodySize + s.responseHeadersSize : 0, t: Date.now() });
});
page.on('worker', (w) => w.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`[worker ${m.type()}] ${m.text()}`)));

const url = `${BASE}/lab${DEVICE ? `?mood-device=${DEVICE}` : ''}#mood-match`;
for (let i = 1; i <= 3; i++) {
  try {
    await page.goto(url, { waitUntil: 'load' });
    break;
  } catch (e) {
    if (i === 3) throw e;
  }
}
await page.waitForTimeout(500);
await page.evaluate(() => document.getElementById('mood-match')?.scrollIntoView({ block: 'start' }));
await page.waitForSelector('#mood-match [data-mood]');
await page.waitForFunction(() => '__mood' in window, null, { timeout: 15000 });
await page.waitForTimeout(1200);
const stage = page.locator('#mood-match .stage');
const shot = async (name) => {
  await stage.screenshot({ path: `${OUT}/${tag}-${name}.png` });
  console.log(`  saved ${OUT}/${tag}-${name}.png`);
};

const heavyBefore = requests.filter((r) => r.url.startsWith(`${BASE}/lab/mood/`) || /\.onnx|\.wasm/.test(r.url));
console.log(`before click: ${heavyBefore.length ? 'LOADED ' + heavyBefore.map((r) => r.url).join(', ') : 'no model, runtime or worker requested'}`);
const buttonText = (await page.locator('#mood-match [data-go]').innerText()).replace(/\s+/g, ' ');
console.log(`button: "${buttonText}"`);
await shot('0-start');

// Chip before the model: precomputed answer
await page.locator('#mood-match [data-chip]').nth(1).click();
await page.waitForTimeout(reduced ? 400 : 1700);
console.log(`chip before model -> ${await page.locator('#mood-match [data-name-sr]').innerText()} | ${await page.locator('#mood-match [data-why-line]').innerText()}`);
await shot('1-chip-precomputed');

// Load the model
const memBefore = await memMB();
let t0 = Date.now();
let reqStart = requests.length;
await page.locator('#mood-match [data-go]').click();
await page.evaluate(() => (window.__moodClicked = true));
await page.waitForTimeout(400);
await shot('2-loading');
for (let k = 0; ; k++) {
  const st = await page
    .evaluate(() => (!window.__moodClicked ? 'reloaded' : window.__mood?.device ? 'ready' : /could not load/.test(document.querySelector('#mood-match [data-status]')?.textContent || '') ? 'failed' : 'wait'))
    .catch(() => 'reloaded');
  if (st === 'ready' || st === 'failed') break;
  if (k > 400) throw new Error('model did not load in time');
  if (st === 'reloaded') {
    console.log('  (dev server reloaded the page during the load, clicking again)');
    await page.waitForSelector('#mood-match [data-go]');
    await page.evaluate(() => document.getElementById('mood-match')?.scrollIntoView({ block: 'start' }));
    await page.waitForFunction(() => '__mood' in window, null, { timeout: 15000 });
    t0 = Date.now();
    reqStart = requests.length;
    await page.locator('#mood-match [data-go]').click();
    await page.evaluate(() => (window.__moodClicked = true));
  }
  await page.waitForTimeout(250);
}
const wall = Date.now() - t0;
await page.waitForTimeout(300);
const stats = await page.evaluate(() => ({ ...window.__mood }));
const loaded = requests.slice(reqStart).filter((r) => r.url.startsWith(`${BASE}/lab/mood/`));
const total = loaded.reduce((a, r) => a + r.bytes, 0);
console.log(`model ready on ${stats.device}: ${wall} ms wall, ${stats.loadMs} ms in worker, warm-up ${stats.warmMs} ms`);
console.log(`downloaded for the model: ${(total / 1e6).toFixed(1)} MB in ${loaded.length} requests`);
loaded.forEach((r) => console.log(`    ${(r.bytes / 1e6).toFixed(2)} MB  ${r.url.replace(BASE, '')}`));
console.log(`status: ${await page.locator('#mood-match [data-status]').innerText()}`);

// Other people edit the site while this runs, so the dev server can reload the page: if that happened, load the
// model again (it now comes from the cache) before the next step.
let reloads = 0;
const ensureModel = async () => {
  if (await page.evaluate(() => !!window.__mood?.device).catch(() => false)) return;
  reloads++;
  await page.waitForSelector('#mood-match [data-go]');
  await page.evaluate(() => document.getElementById('mood-match')?.scrollIntoView({ block: 'start' }));
  await page.waitForFunction(() => '__mood' in window, null, { timeout: 15000 });
  await page.locator('#mood-match [data-go]').click();
  await page.waitForFunction(() => window.__mood?.device, null, { timeout: 120000 });
};

// Runs one step; if the page reloaded under it, loads the model again and repeats the step.
const step = async (fn) => {
  for (let k = 0; k < 4; k++) {
    try {
      await ensureModel();
      await page.evaluate(() => (window.__moodStep = true));
      const out = await fn();
      if (await page.evaluate(() => window.__moodStep === true)) return out;
    } catch (e) {
      if (k === 3) throw e;
    }
    console.log('  (page reloaded during the step, repeating it)');
  }
};

// Four typed moods
const input = page.locator('#mood-match [data-q]');
let i = 3;
for (const [text, want] of MOODS) {
  const line = await step(async () => {
    await input.fill('');
    await input.pressSequentially(text, { delay: 35 });
    await page.waitForTimeout(reduced ? 900 : 2000);
    const got = await page.locator('#mood-match [data-name-sr]').innerText({ timeout: 3000 });
    const whyText = await page.locator('#mood-match [data-why-line]').innerText({ timeout: 3000 });
    const altsText = await page.locator('#mood-match [data-alt]').allInnerTexts();
    await shot(`${i}-${want.toLowerCase().replace(/\s+/g, '-')}`);
    return `${got.toLowerCase() === want.toLowerCase() ? 'ok  ' : 'DIFF'} "${text}" -> ${got} (expected ${want}) | ${whyText} | also: ${altsText.join(', ')}`;
  });
  i++;
  console.log(line);
}
console.log(`live region: ${await page.locator('#mood-match [data-live]').innerText()}`);

// Runner-up button, Add to bag
await step(async () => {
  await input.fill('a cold walk by the sea');
  await page.waitForTimeout(1800);
  await page.locator('#mood-match [data-alt]').first().click({ timeout: 5000 });
  await page.waitForTimeout(reduced ? 500 : 1800);
  console.log(`runner-up click -> ${await page.locator('#mood-match [data-name-sr]').innerText()}`);
  await page.locator('#mood-match [data-bag]').click({ timeout: 5000 });
  console.log(`bag note: ${await page.locator('#mood-match [data-bag-note]').innerText()}`);
  await shot('7-runner-up-bag');
});

// Keyboard: tab into the field, the focus ring must show
await input.focus();
await page.keyboard.press('Tab');
const focused = await page.evaluate(() => {
  const el = document.activeElement;
  const cs = el ? getComputedStyle(el) : null;
  return el ? `${el.tagName} "${el.textContent?.trim().slice(0, 30)}" outline ${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}` : 'none';
});
console.log(`focus after Tab: ${focused}`);
await shot('8-focus');

// Inference benchmark
await ensureModel();
const extra = +(process.env.QUERIES || 20);
const bench = ['a cold walk by the sea', 'candlelight and old books', 'first warm day of spring', 'a holiday on a Greek island', 'lemonade on the porch', 'a quiet museum', 'camping by a campfire', 'sexy and mysterious', 'my grandmother’s kitchen', 'city streets after a storm'];
await page.evaluate(() => (window.__mood.times.length = 0));
for (let k = 0; k < extra; k++) {
  await input.fill(bench[k % bench.length] + (k >= bench.length ? ' again' : ''));
  await page.waitForTimeout(320);
}
await page.waitForTimeout(600);
const times = (await page.evaluate(() => window.__mood.times)).slice().sort((a, b) => a - b);
const med = times[Math.floor(times.length / 2)];
console.log(`inference per query (${times.length} queries): median ${med} ms, min ${times[0]} ms, max ${times[times.length - 1]} ms`);
const memAfter = await memMB();
await ensureModel();
const heap = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null));
console.log(`memory: browser processes ${memBefore} MB before load, ${memAfter} MB after (+${memAfter - memBefore} MB); page JS heap ${heap} MB`);

// Smoothness while the page restyles (rAF over 3 s, switching scent once a second)
const measureFps = () => page.evaluate(async () => {
  const chips = Array.from(document.querySelectorAll('#mood-match [data-chip]'));
  let frames = 0;
  let worst = 0;
  let last = performance.now();
  const start = last;
  let k = 0;
  const timer = setInterval(() => chips[k++ % chips.length].click(), 1000);
  await new Promise((done) => {
    const tick = (t) => {
      frames++;
      worst = Math.max(worst, t - last);
      last = t;
      if (t - start < 3000) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
  clearInterval(timer);
  return { fps: Math.round((frames / (performance.now() - start)) * 1000), worstFrameMs: Math.round(worst) };
});
let fps = { fps: NaN, worstFrameMs: NaN };
for (let k = 0; k < 3; k++) {
  try {
    await ensureModel();
    fps = await measureFps();
    break;
  } catch {
    await page.waitForTimeout(1500);
  }
}
console.log(`fps while restyling: ${fps.fps} (worst frame ${fps.worstFrameMs} ms)`);

const foreign = requests.filter((r) => !r.url.startsWith(BASE) && !r.url.startsWith('data:') && !r.url.startsWith('blob:'));
console.log(`page reloads by the dev server during the test: ${reloads}`);
console.log(foreign.length ? `THIRD-PARTY REQUESTS: ${foreign.map((r) => r.url).join(', ')}` : 'no third-party requests');
const mine = logs.filter((l) => !/\/lab\/(hand|particles|cloth|depth|splat|ar)\//.test(l));
console.log(mine.length ? `console:\n${mine.join('\n')}` : 'no console errors or warnings');
await browser.close();
