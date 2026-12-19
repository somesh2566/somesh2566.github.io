// Checks the home "Listening" statement inks in on scroll in the production preview (:4322)
import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://127.0.0.1:4322/', { waitUntil: 'networkidle' });
const col = () => p.evaluate(() => { const w = [...document.querySelectorAll('[data-statement] .w')]; return [w[0], w[w.length - 1]].map((e) => getComputedStyle(e).color); });
const y = await p.evaluate(() => document.querySelector('[data-statement]').getBoundingClientRect().top + scrollY);
for (const off of [-700, -300, 100]) {
  for (let k = 0; k < 6; k++) { await p.mouse.wheel(0, (y + off - (await p.evaluate(() => scrollY))) / 3); await p.waitForTimeout(150); }
  await p.waitForTimeout(900);
  console.log('offset', off, await col());
}
await b.close();
