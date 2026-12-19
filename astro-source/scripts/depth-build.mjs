// Offline build for the "depth-photo" lab exhibit (key: depth).
// For each Maison Lumen photo it estimates depth with Depth Anything V2 Small (Apache-2.0, run locally through
// @huggingface/transformers + onnxruntime-node), refines the edges and writes everything the browser needs:
//
//   public/lab/depth/<name>-1800.webp   colour, 1800 px wide (WebGL texture + poster on large screens)
//   public/lab/depth/<name>-900.webp    colour, 900 px wide (poster srcset, small screens)
//   public/lab/depth/<name>-thumb.webp  thumbnail for the switcher buttons
//   public/lab/depth/<name>-back.webp   1200x800 "behind" colour: background painted in under foreground edges (inpainting)
//   public/lab/depth/<name>-depth.webp  lossless, 1200x800. R = front disparity (near = white), G = back disparity
//   asset-src/lab/depth/<name>-depth16.png  16-bit master of the refined front disparity (archive, not shipped)
//   asset-src/lab/depth/debug/<name>.jpg    contact sheet: photo, depth, back depth, back colour
//
// Usage: node scripts/depth-build.mjs [name ...]      (default: every photo in PHOTOS)
// The model (~100 MB fp32) is cached in asset-src/lab/depth/.models on first run. The raw model output per photo is
// cached in asset-src/lab/depth/.cache; pass --fresh to run the model again.
import { AutoModel, AutoProcessor, RawImage, env } from '@huggingface/transformers';
import sharp from 'sharp';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'asset-src/raw');
const OUT = path.join(ROOT, 'public/lab/depth');
const SRC = path.join(ROOT, 'asset-src/lab/depth');
const DBG = path.join(SRC, 'debug');
for (const d of [OUT, SRC, DBG]) mkdirSync(d, { recursive: true });
env.cacheDir = path.join(SRC, '.models');

const MODEL = 'onnx-community/depth-anything-v2-small'; // Apache-2.0 (base/large are CC BY-NC: not usable)
// room-sunset-lamp was tried too: its depth read the open glass door as near, so it is not used.
const PHOTOS = ['terrace-lanterns', 'room-wine-view', 'terrace-sea-tables'];
const DW = 1200; // depth map size (3:2)
const DH = 800;
const R = 44; // widest disocclusion gap, px at depth res: covers the largest gap the viewer can open (see depth.ts MAX_SHIFT)
const TAU = 0.06; // disparity step that counts as a depth edge

// ---------- small float-image helpers (single channel, row-major) ----------
const idx = (x, y, w) => y * w + x;
function resizeBilinear(src, sw, sh, dw, dh) {
  const out = new Float32Array(dw * dh);
  for (let y = 0; y < dh; y++) {
    const fy = Math.min(sh - 1, Math.max(0, ((y + 0.5) * sh) / dh - 0.5));
    const y0 = Math.floor(fy), y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < dw; x++) {
      const fx = Math.min(sw - 1, Math.max(0, ((x + 0.5) * sw) / dw - 0.5));
      const x0 = Math.floor(fx), x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
      const a = src[idx(x0, y0, sw)] * (1 - tx) + src[idx(x1, y0, sw)] * tx;
      const b = src[idx(x0, y1, sw)] * (1 - tx) + src[idx(x1, y1, sw)] * tx;
      out[idx(x, y, dw)] = a * (1 - ty) + b * ty;
    }
  }
  return out;
}
function blur(src, w, h, sigma) {
  if (sigma <= 0) return Float32Array.from(src);
  const r = Math.ceil(sigma * 3);
  const k = new Float32Array(2 * r + 1);
  let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp((-i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += src[idx(Math.min(w - 1, Math.max(0, x + i)), y, w)] * k[i + r];
      tmp[idx(x, y, w)] = a;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += tmp[idx(x, Math.min(h - 1, Math.max(0, y + i)), w)] * k[i + r];
      out[idx(x, y, w)] = a;
    }
  return out;
}
// Separable square min/max filter (radius r)
function rank(src, w, h, r, isMax) {
  const f = isMax ? Math.max : Math.min;
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = src[idx(x, y, w)];
      for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) a = f(a, src[idx(i, y, w)]);
      tmp[idx(x, y, w)] = a;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = tmp[idx(x, y, w)];
      for (let i = Math.max(0, y - r); i <= Math.min(h - 1, y + r); i++) a = f(a, tmp[idx(x, i, w)]);
      out[idx(x, y, w)] = a;
    }
  return out;
}
function percentile(arr, p) {
  const s = Float32Array.from(arr).sort();
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
}
function normalise(a, lo = 0.005, hi = 0.998) {
  const a0 = percentile(a, lo), a1 = percentile(a, hi);
  return a.map((v) => Math.min(1, Math.max(0, (v - a0) / (a1 - a0))));
}
// Least squares fit b ~ s*a + t
function fitAffine(a, b) {
  let sa = 0, sb = 0, saa = 0, sab = 0;
  const n = a.length;
  for (let i = 0; i < n; i++) { sa += a[i]; sb += b[i]; saa += a[i] * a[i]; sab += a[i] * b[i]; }
  const s = (n * sab - sa * sb) / (n * saa - sa * sa);
  return [s, (sb - s * sa) / n];
}

const to8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));

// ---------- model ----------
let model, proc;
async function predict(img, size) {
  model ??= await AutoModel.from_pretrained(MODEL, { dtype: 'fp32' });
  proc ??= await AutoProcessor.from_pretrained(MODEL);
  proc.image_processor.size = { height: size, width: size };
  const inputs = await proc(img);
  const { predicted_depth } = await model(inputs);
  const [h, w] = predicted_depth.dims.slice(-2);
  return resizeBilinear(Float32Array.from(predicted_depth.data), w, h, DW, DH);
}

const FRESH = process.argv.includes('--fresh');
const CACHE = path.join(SRC, '.cache');
mkdirSync(CACHE, { recursive: true });
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const names = args.length ? args : PHOTOS;
for (const name of names) {
  const t0 = Date.now();
  const rawPath = path.join(RAW, `maison-lumen--${name}.jpg`);
  const meta = await sharp(rawPath).metadata();
  // Every photo is cropped to exactly 3:2 so colour and depth line up pixel for pixel.
  const cw = meta.width, ch = Math.round(meta.width / 1.5);
  const crop = { left: 0, top: Math.max(0, Math.round((meta.height - ch) / 2)), width: cw, height: Math.min(ch, meta.height) };
  const base = sharp(rawPath).extract(crop);
  await base.clone().resize(1800, 1200).webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(path.join(OUT, `${name}-1800.webp`));
  await base.clone().resize(900, 600).webp({ quality: 78, effort: 6, smartSubsample: true }).toFile(path.join(OUT, `${name}-900.webp`));
  await base.clone().resize(192, 128).webp({ quality: 72, effort: 6 }).toFile(path.join(OUT, `${name}-thumb.webp`));

  // Depth: a coarse pass (518, the model's native size: best global layout) + a fine pass (1036: crisper edges).
  const cache = path.join(CACHE, `${name}.f32`);
  let D;
  if (!FRESH && existsSync(cache)) D = new Float32Array(readFileSync(cache).buffer.slice(0));
  else {
    const jpg = await base.clone().jpeg({ quality: 95 }).toBuffer();
    const img = await RawImage.fromBlob(new Blob([jpg]));
    const coarse = normalise(await predict(img, 518));
    let fine = await predict(img, 1036);
    const [s, t] = fitAffine(fine, coarse);
    fine = fine.map((v) => v * s + t);
    const lowC = blur(coarse, DW, DH, 6), lowF = blur(fine, DW, DH, 6);
    D = new Float32Array(DW * DH);
    for (let i = 0; i < D.length; i++) D[i] = lowC[i] + (fine[i] - lowF[i]);
    D = normalise(D);
    writeFileSync(cache, Buffer.from(D.buffer));
  }

  // Edge refinement: grow the foreground by 2 px so mixed edge pixels travel with it, then soften slightly.
  const D1 = blur(rank(D, DW, DH, 2, true), DW, DH, 1.2);

  // Back layer ("what is behind the edge"): starting at every depth edge, the far side's depth and colour are
  // grown one pixel at a time into the near side. Each edge grows only as far as the gap it can open
  // (R px per unit of depth step), so slopes and small steps are left alone.
  const rgbBuf = await base.clone().resize(DW, DH).removeAlpha().raw().toBuffer();
  const rgb = new Float32Array(DW * DH * 3);
  for (let i = 0; i < rgb.length; i++) rgb[i] = rgbBuf[i] / 255;
  let B = Float32Array.from(D1), C = Float32Array.from(rgb);
  for (let k = 1; k <= R + 2; k++) {
    const nB = Float32Array.from(B), nC = Float32Array.from(C);
    let changed = 0;
    for (let y = 0; y < DH; y++)
      for (let x = 0; x < DW; x++) {
        const p = idx(x, y, DW);
        let best = B[p];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if ((dx | dy) === 0 || xx < 0 || yy < 0 || xx >= DW || yy >= DH) continue;
          const q = idx(xx, yy, DW), step = D1[p] - B[q];
          if (B[q] < best && step > TAU && k <= R * step + 2) best = B[q];
        }
        if (best >= B[p]) continue;
        let n = 0, sb = 0, s0 = 0, s1 = 0, s2 = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if ((dx | dy) === 0 || xx < 0 || yy < 0 || xx >= DW || yy >= DH) continue;
          const q = idx(xx, yy, DW);
          if (B[q] <= best + 0.03 && D1[p] - B[q] > TAU) { n++; sb += B[q]; s0 += C[q * 3]; s1 += C[q * 3 + 1]; s2 += C[q * 3 + 2]; }
        }
        nB[p] = sb / n; nC[p * 3] = s0 / n; nC[p * 3 + 1] = s1 / n; nC[p * 3 + 2] = s2 / n;
        changed++;
      }
    B = nB; C = nC;
    if (!changed) break;
  }
  const band = new Uint8Array(DW * DH);
  for (let i = 0; i < band.length; i++) band[i] = D1[i] - B[i] > TAU ? 1 : 0;
  // Soften the painted-in colour (it is only ever seen through a moving gap) and the back depth.
  const soft = [0, 1, 2].map((k) => blur(C.filter((_, i) => i % 3 === k), DW, DH, 1));
  const DB = blur(B, DW, DH, 1.5);
  for (let i = 0; i < DB.length; i++) DB[i] = Math.min(D1[i], DB[i]);
  const back = new Uint8Array(DW * DH * 3);
  for (let i = 0; i < DW * DH; i++) for (let k = 0; k < 3; k++) back[i * 3 + k] = to8(band[i] ? soft[k][i] : rgb[i * 3 + k]);
  await sharp(back, { raw: { width: DW, height: DH, channels: 3 } }).webp({ quality: 76, effort: 6, smartSubsample: true }).toFile(path.join(OUT, `${name}-back.webp`));

  // Depth texture: R = front, G = back, B = 0 (lossless webp)
  const dep = new Uint8Array(DW * DH * 3);
  for (let i = 0; i < DW * DH; i++) { dep[i * 3] = to8(D1[i]); dep[i * 3 + 1] = to8(DB[i]); }
  await sharp(dep, { raw: { width: DW, height: DH, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(path.join(OUT, `${name}-depth.webp`));

  // 16-bit master (archive)
  const d16 = new Uint16Array(DW * DH);
  for (let i = 0; i < d16.length; i++) d16[i] = Math.round(D1[i] * 65535);
  await sharp(Buffer.from(d16.buffer), { raw: { width: DW, height: DH, channels: 1, depth: 'ushort' } }).png({ compressionLevel: 9 }).toFile(path.join(SRC, `${name}-depth16.png`));

  // Stats that depth.ts uses as per-photo defaults
  let hz = [0, 0, 0], hn = 0, mid = [];
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    const i = idx(x, y, DW);
    if (D1[i] < 0.08) { for (let k = 0; k < 3; k++) hz[k] += rgb[i * 3 + k]; hn++; }
    if (x > DW * 0.3 && x < DW * 0.7 && y > DH * 0.3 && y < DH * 0.7) mid.push(D1[i]);
  }
  mid.sort((a, b) => a - b);
  const haze = hz.map((v) => +(v / Math.max(1, hn)).toFixed(3));
  const bandPct = ((band.reduce((a, b) => a + b, 0) / band.length) * 100).toFixed(1);

  // Debug sheet
  const g = (arr) => sharp(Buffer.from(arr.map(to8)), { raw: { width: DW, height: DH, channels: 1 } }).resize(600, 400).toColourspace('srgb').png().toBuffer();
  const tiles = [
    await base.clone().resize(600, 400).png().toBuffer(), await g(D1),
    await g(DB), await sharp(back, { raw: { width: DW, height: DH, channels: 3 } }).resize(600, 400).png().toBuffer(),
  ];
  await sharp({ create: { width: 1200, height: 800, channels: 3, background: '#000' } })
    .composite(tiles.map((input, i) => ({ input, left: (i % 2) * 600, top: Math.floor(i / 2) * 400 })))
    .jpeg({ quality: 85 }).toFile(path.join(DBG, `${name}.jpg`));

  console.log(`${name}: ${Date.now() - t0} ms, haze ${JSON.stringify(haze)}, centre median ${mid[mid.length >> 1].toFixed(2)}, band ${bandPct}%`);
}
