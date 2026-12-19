// Screenshots of the home-page card deck at several points of its scroll (desktop) or swipe (MOBILE=1).
// Usage: node scripts/deck-shot.mjs   Env: BASE, W, H, MOBILE=1, REDUCED=1, STOPS="0,0.5,1,4.5"
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const OUT = '.shots/deck'; mkdirSync(OUT, { recursive: true });
const mobile = !!process.env.MOBILE;
const stops = (process.env.STOPS || '0,0.3,0.5,0.7,1,2,5,9').split(',').map(Number);
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(mobile
  ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' }
  : { viewport: { width: +(process.env.W || 1440), height: +(process.env.H || 900) }, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
await page.goto(BASE + '/', { waitUntil: 'load' });
await page.waitForTimeout(1500);
const tag = mobile ? 'm' : (process.env.W || 1440);
const info = await page.evaluate(() => {
  const s = document.querySelector('#range');
  return { top: s.getBoundingClientRect().top + scrollY, cls: s.className, vh: innerHeight };
});
console.log('section', JSON.stringify(info));
for (const k of stops) {
  if (mobile) {
    // Bring the deck into view, then drag the top card left by k card-widths' worth of progress (k < 1 = mid-drag)
    await page.evaluate(() => document.querySelector('[data-deck]').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(400);
    const box = await page.locator('[data-deck]').boundingBox();
    const y = box.y + box.height * 0.5, x0 = box.x + box.width * 0.8;
    if (k > 0 && k < 1) {
      await page.mouse.move(x0, y); await page.mouse.down();
      const dx = k * box.width * 1.78;
      for (let i = 1; i <= 12; i++) { await page.mouse.move(x0 - (dx * i) / 12, y + i); await page.waitForTimeout(16); }
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${OUT}/deck-m-drag-${k}.png` });
      await page.mouse.up();
      await page.waitForTimeout(800);
    } else if (k >= 1) {
      for (let i = 0; i < k; i++) { await page.locator('[data-step="1"]').click(); await page.waitForTimeout(550); }
    }
  } else {
    // progress k (in cards) -> scroll position inside the pin: 0.6 viewport per card
    await page.evaluate(([top, y]) => window.scrollTo(0, top + y), [info.top, k * info.vh * 0.6]);
  }
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/deck-${tag}${process.env.REDUCED ? '-r' : ''}-${k}.png` });
}
console.log(errs.length ? errs.join('\n') : 'no console errors');
await browser.close();
