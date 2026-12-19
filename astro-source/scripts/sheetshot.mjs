import { chromium } from 'playwright';
const dir = 'C:/Users/DELL/AppData/Local/Temp/claude/dcb159aba9610179/ae9ac03f-43be-466d-9d41-b386874e4fc2/scratchpad/assets';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
await p.goto('file:///' + dir + '/sheet.html', { waitUntil: 'networkidle' });
const sections = await p.$$('section');
let i = 0;
for (const s of sections) {
  i += 1;
  await s.screenshot({ path: `${dir}/sheet-${String(i).padStart(2, '0')}.jpg`, quality: 70, type: 'jpeg' });
}
await b.close();
console.log('shots', i);
