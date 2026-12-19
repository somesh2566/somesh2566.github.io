// Screenshots the home hero before (SVG poster) and after the WebGL prism mounts, at three sizes, to .shots/hero-*.png
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [w, h] of (process.env.SIZES ? JSON.parse(process.env.SIZES) : [[1920, 1080], [1440, 900], [390, 844]])) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto((process.env.BASE || 'http://localhost:4321') + '/', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `.shots/hero-${w}-poster.png` });
  await page.mouse.move(w * 0.5, h * 0.5);
  await page.mouse.down(); await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('.prism-ready'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `.shots/hero-${w}-3d.png` });
  await page.close();
}
await browser.close();
console.log('done');
