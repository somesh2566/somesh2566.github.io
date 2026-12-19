// Times DOMContentLoaded and load for one URL and lists requests still pending at 'load' timeout.
import { chromium } from 'playwright';
const url = process.argv[2];
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const pending = new Map();
p.on('request', (r) => pending.set(r, Date.now()));
p.on('requestfinished', (r) => pending.delete(r));
p.on('requestfailed', (r) => { console.log('FAILED', r.url(), r.failure()?.errorText); pending.delete(r); });
p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text()); });
const t0 = Date.now();
try {
  await p.goto(url, { waitUntil: 'load', timeout: 20000 });
  console.log('load in', Date.now() - t0, 'ms');
} catch (e) {
  console.log('TIMEOUT; pending:', [...pending.keys()].map((r) => r.url()));
}
const t = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
console.log(t);
await b.close();
