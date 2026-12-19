// Renders the hero prism's first 3D frame into the poster images (public/media/hero/prism-*.webp), so the poster
// and the live 3D are the same picture and the 3D fades in without a visible swap. Needs the dev server on :4321.
// Wide poster is 2.4:1 and tall poster 0.4:1: with object-fit: cover they crop exactly like the 3D camera
// (fixed vertical field of view) for every viewport between those ratios.
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
const sharp = createRequire(process.cwd() + '/node_modules/.pnpm/sharp@0.35.6/node_modules/sharp/package.json')('sharp');
import { mkdirSync } from 'node:fs';
mkdirSync('public/media/hero', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const jobs = [
  { name: 'wide', w: 2400, h: 1000, dpr: 1, out: [[2400, 84], [1600, 82], [1000, 80]] },
  { name: 'tall', w: 400, h: 1000, dpr: 2, out: [[800, 80], [500, 78]] },
];
async function capture(page, j) {
  await page.goto('http://localhost:4321/?prism-still', { waitUntil: 'load' });
  await page.addStyleTag({ content: '.hero-content, header, .site-header, [data-concept-bar], .grain, astro-dev-toolbar { visibility: hidden !important; display: none !important; } .prism-poster { display: none !important; }' });
  await page.mouse.move(1, 1);
  await page.waitForFunction(() => (window).__prismStill === true, null, { timeout: 60000 });
  await page.waitForTimeout(300);
  // Full-viewport capture (the prism host fills the hero, which is the first screen)
  return page.screenshot({ type: 'png' });
}
for (const j of jobs) {
  const ctx = await browser.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.dpr, hasTouch: false });
  const page = await ctx.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }));
  let png;
  for (let tries = 0; !png && tries < 3; tries++) png = await capture(page, j).catch((e) => console.warn('retry:', e.message.split('\n')[0]));
  for (const [width, q] of j.out) {
    const file = `public/media/hero/prism-${j.name}-${width}.webp`;
    const info = await sharp(png).resize({ width }).webp({ quality: q, smartSubsample: true, effort: 6 }).toFile(file);
    console.log(file, info.width + 'x' + info.height, Math.round(info.size / 1024) + ' KB');
  }
  await ctx.close();
}
await browser.close();
