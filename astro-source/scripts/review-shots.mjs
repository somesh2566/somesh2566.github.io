// First-screen + scrolled screenshots of every page at desktop and phone, stitched into contact sheets in .shots/review/
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const sharp = createRequire(process.cwd() + '/node_modules/.pnpm/sharp@0.35.6/node_modules/sharp/package.json')('sharp');
mkdirSync('.shots/review', { recursive: true });
const BASE = process.env.BASE || 'http://localhost:4321';
const pages = (process.env.PAGES || '/,/lab,/work/maison-lumen,/work/vessel,/work/fieldnote,/work/ossature,/work/noise-works,/work/bright-smile,/work/atelier-vela,/work/grain-and-ground,/work/pop-fizz,/work/tidewatch').split(',');
const stops = Number(process.env.STOPS || 4);
const browser = await chromium.launch({ args: process.env.NOGL ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [label, vp] of [['d', { width: 1440, height: 900 }], ['m', { width: 390, height: 844 }]]) {
  for (const path of pages) {
    const name = (path.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home') + '-' + label;
    let done = false;
    for (let attempt = 0; attempt < 3 && !done; attempt++) {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: label === 'm', isMobile: label === 'm' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      try {
        await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 });
        await page.addStyleTag({ content: 'astro-dev-toolbar{display:none!important}' });
        await page.mouse.move(vp.width / 2, vp.height / 2);
        await page.waitForTimeout(2500);
        const H = await page.evaluate(() => document.documentElement.scrollHeight);
        const bufs = [];
        for (let i = 0; i < stops; i++) {
          const y = Math.round(((H - vp.height) * i) / Math.max(1, stops - 1));
          for (let k = 1; k <= 6; k++) { await page.mouse.wheel(0, (y - (await page.evaluate(() => scrollY))) / (7 - k)); await page.waitForTimeout(120); }
          await page.evaluate((y) => window.scrollTo(0, y), y);
          await page.waitForTimeout(1200);
          bufs.push(await page.screenshot({ type: 'png', timeout: 90000, animations: 'disabled' }));
        }
        const w = vp.width, h = vp.height, gap = 12;
        const sheet = sharp({ create: { width: w * stops + gap * (stops - 1), height: h, channels: 3, background: '#888' } })
          .composite(bufs.map((b, i) => ({ input: b, left: i * (w + gap), top: 0 })));
        await sheet.png().toFile(`.shots/review/${name}.png`);
        console.log(name, 'H=' + H, errors.length ? 'ERRORS: ' + errors.join(' | ') : '');
        done = true;
      } catch (e) { console.warn(name, 'retry', e.message.split('\n')[0]); }
      await ctx.close();
    }
  }
}
await browser.close();
