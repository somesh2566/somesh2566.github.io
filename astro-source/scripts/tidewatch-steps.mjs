// Screenshots each Tidewatch scrolly step at 1440x900 into .shots/tw-step<n>.png (needs the dev server on :4321)
import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:4321/work/tidewatch', { waitUntil: 'networkidle' });
const steps = await p.$$('[data-step], .step');
console.log('steps', steps.length);
for (let i = 0; i < Math.min(steps.length, 5); i++) {
  const y = await steps[i].evaluate((e) => e.getBoundingClientRect().top + scrollY);
  for (let k = 0; k < 8; k++) { await p.mouse.wheel(0, (y - 300 - (await p.evaluate(() => scrollY))) / 3); await p.waitForTimeout(150); }
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `.shots/tw-step${i + 1}.png` });
}
await b.close();
