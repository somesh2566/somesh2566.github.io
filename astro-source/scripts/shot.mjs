// Usage: node scripts/shot.mjs work/vessel [name]   (no leading slash: Git Bash rewrites '/...' args; use 'home' for the home page)
// Saves full-page screenshots at 390x844 (mobile) and 1440x900 (desktop) to .shots/<name>-mobile.png / -desktop.png
// Also prints console errors and page errors. Optional: SHOT_FULL=0 for first-viewport only, SHOT_REDUCED=1 for reduced motion.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
let raw = (process.argv[2] || 'home').replace(/\\/g, '/');
raw = raw.replace(/^[A-Za-z]:\/Program Files\/Git/, '');
const path = raw === 'home' || raw === '' ? '/' : '/' + raw.replace(/^\/+/, '');
const name = process.argv[3] || (path.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home');
const full = process.env.SHOT_FULL !== '0';
const reduced = process.env.SHOT_REDUCED === '1';
mkdirSync('.shots', { recursive: true });
const browser = await chromium.launch();
const sizes = [['mobile', 390, 844], ['desktop', 1440, 900]];
for (const [label, width, height] of sizes) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto('http://localhost:4321' + path, { waitUntil: 'networkidle', timeout: 60000 });
  // scroll through to trigger lazy content and scroll animations, then back to top
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.body.scrollHeight; y += step) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 600));
  });
  await page.waitForTimeout(800);
  const file = `.shots/${name}-${label}.png`;
  await page.screenshot({ path: file, fullPage: full });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  console.log(`${label}: ${file}${overflow ? '  WARNING: horizontal overflow' : ''}`);
  errors.forEach((e) => console.log(`  console error (${label}): ${e}`));
  await ctx.close();
}
await browser.close();
