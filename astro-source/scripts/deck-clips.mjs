// Records a short, silent clip of each demo for the home-page card deck.
// Real GPU, production preview server, CDP screencast frames -> constant-rate H.264 via ffmpeg.
// The clip scrolls gently down the page and back again (ping-pong), so it loops without a jump.
// Usage: node scripts/deck-clips.mjs [slug ...]   Env: BASE (default preview :4322), FFMPEG (path)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:4322';
const FFMPEG = process.env.FFMPEG;
if (!FFMPEG || !existsSync(FFMPEG)) { console.error('Set FFMPEG to an ffmpeg executable'); process.exit(1); }
const all = ['maison-lumen', 'vessel', 'fieldnote', 'ossature', 'noise-works', 'bright-smile', 'atelier-vela', 'grain-and-ground', 'pop-fizz', 'tidewatch'];
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : all;
const OUT = 'public/media/deck';
const TMP = resolve('.shots/deck-frames');
mkdirSync(OUT, { recursive: true });

// How far each clip scrolls (in viewport heights) - tuned so each lands on its most telling section
const depth = { 'maison-lumen': 1.1, vessel: 1.0, fieldnote: 1.3, ossature: 1.2, 'noise-works': 1.2, 'bright-smile': 1.2, 'atelier-vela': 1.2, 'grain-and-ground': 1.2, 'pop-fizz': 1.3, tidewatch: 1.0 };

const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required'] });

for (const slug of slugs) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/work/${slug}`, { waitUntil: 'load' });
  // The card shows the brand's own site, so hide the studio's concept bar
  await page.addStyleTag({ content: '.concept-bar{display:none!important}' });
  await page.mouse.move(640, 420);
  await page.waitForTimeout(3500); // hero intro + 3D settle

  const dir = join(TMP, slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1 });

  // Hold, drift the pointer a little (wakes hover/3D), then scroll down smoothly with the wheel
  const t0 = Date.now();
  for (let i = 0; i < 24; i++) { await page.mouse.move(640 + Math.sin(i / 4) * 120, 420 + Math.cos(i / 5) * 60); await page.waitForTimeout(50); }
  const total = 800 * (depth[slug] ?? 1.2);
  const steps = 60;
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, total / steps); await page.waitForTimeout(45); }
  await page.waitForTimeout(1400);
  await cdp.send('Page.stopScreencast');
  console.log(`${slug}: ${frames.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  // Write frames + a concat list with real durations, then ping-pong
  const list = [];
  frames.forEach((f, i) => {
    const file = join(dir, `f${String(i).padStart(4, '0')}.jpg`);
    writeFileSync(file, Buffer.from(f.data, 'base64'));
    const next = frames[i + 1];
    const dur = next ? Math.min(Math.max(next.t - f.t, 1 / 60), 3) : 0.6;
    list.push({ file, dur });
  });
  const pingpong = [...list, ...list.slice(1, -1).reverse()];
  const concat = pingpong.map((x) => `file '${x.file.replace(/\\/g, '/')}'\nduration ${x.dur.toFixed(4)}`).join('\n') + `\nfile '${pingpong[0].file.replace(/\\/g, '/')}'\n`;
  const listFile = join(dir, 'list.txt');
  writeFileSync(listFile, concat);

  const mp4 = `${OUT}/${slug}.mp4`;
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
    '-vf', 'fps=30,scale=960:600:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
    '-profile:v', 'high', '-movflags', '+faststart', '-an', mp4]);
  console.log(`  -> ${mp4} ${(statSync(mp4).size / 1024).toFixed(0)} KB`);
  // Poster from the very first frame (the hero), matched to the video size
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', list[0].file, '-vf', 'scale=960:600:flags=lanczos', '-q:v', '3', `${dir}/poster.jpg`]);
  await ctx.close();
}
await browser.close();
