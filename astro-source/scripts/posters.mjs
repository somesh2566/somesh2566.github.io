// Capture a 16:10 poster of each concept's first screen for the home showroom.
// Usage: node scripts/posters.mjs [slug ...]   (dev server on :4321)
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const pnpmDir = new URL('../node_modules/.pnpm/', import.meta.url);
const sharpDir = readdirSync(pnpmDir).find((d) => /^sharp@/.test(d));
const sharp = require(new URL(`../node_modules/.pnpm/${sharpDir}/node_modules/sharp`, import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));

const all = ['maison-lumen', 'vessel', 'fieldnote', 'ossature', 'noise-works', 'bright-smile', 'atelier-vela', 'grain-and-ground', 'pop-fizz', 'tidewatch'];
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : all;
// Software WebGL is needed for the 3D concepts, but it stalls screenshots of pages with a <video> (Tidewatch),
// so those use a plain browser.
const NO_GL = new Set(['tidewatch']);
const glBrowser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const plainBrowser = await chromium.launch();
const glPage = await glBrowser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const plainPage = await plainBrowser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const slug of slugs) {
  const page = NO_GL.has(slug) ? plainPage : glPage;
  await page.goto(`http://localhost:4321/work/${slug}`, { waitUntil: 'load' });
  await page.addStyleTag({ content: '.concept-bar, astro-dev-toolbar { display: none !important; }' });
  await page.mouse.move(700, 450);
  // Tidewatch: a scroll would start the scrub video, which stalls headless screenshots; its poster is the hero anyway
  if (slug !== 'tidewatch') await page.mouse.wheel(0, 1);
  await page.waitForTimeout(3500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 900 } });
  for (const w of [640, 1280]) {
    await sharp(buf).resize(w, Math.round((w * 10) / 16), { fit: 'cover', position: 'top' }).webp({ quality: 78 }).toFile(`public/posters/${slug}-${w}.webp`);
  }
  console.log('poster', slug);
}
await glBrowser.close();
await plainBrowser.close();
