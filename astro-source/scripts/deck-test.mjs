// Interaction checks for the home-page deck (desktop): index jump, keyboard focus, show-all toggle, video playback.
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://127.0.0.1:4321';
const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(1200);
const top = await page.evaluate(() => document.querySelector('#range').getBoundingClientRect().top + scrollY);
await page.evaluate((y) => scrollTo(0, y + 10), top); await page.waitForTimeout(1500);
const state = () => page.evaluate(() => {
  const cur = document.querySelector('[data-jump][aria-current="true"]');
  const v = [...document.querySelectorAll('[data-card] video')].map((v, i) => (!v.paused ? i : null)).filter((x) => x !== null);
  return { front: cur?.textContent.trim(), playing: v, cls: document.querySelector('#range').className, y: Math.round(scrollY) };
});
console.log('start', JSON.stringify(await state()));
await page.click('[data-jump="6"]'); await page.waitForTimeout(2200);
console.log('after jump to 7', JSON.stringify(await state()));
await page.screenshot({ path: '.shots/deck/test-jump.png' });
// keyboard: focus the 3rd card link
await page.focus('[data-card]:nth-child(3) .card-cta'); await page.waitForTimeout(900);
console.log('after focus card 3', JSON.stringify(await state()));
await page.screenshot({ path: '.shots/deck/test-focus.png' });
await page.click('[data-deck-toggle]'); await page.waitForTimeout(900);
console.log('after show all', JSON.stringify(await state()));
await page.screenshot({ path: '.shots/deck/test-grid.png' });
await page.hover('[data-card]:nth-child(4)'); await page.waitForTimeout(1500);
console.log('hover card 4 in grid', JSON.stringify(await state()));
await page.click('[data-deck-toggle]'); await page.waitForTimeout(900);
console.log('back to deck', JSON.stringify(await state()));
// scroll past the section: nothing should play
await page.evaluate(() => scrollTo(0, document.querySelector('#perform').getBoundingClientRect().top + scrollY + 200)); await page.waitForTimeout(1200);
console.log('past section', JSON.stringify(await state()));
console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no errors');
await b.close();
