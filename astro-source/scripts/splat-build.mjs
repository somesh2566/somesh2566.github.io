// Builds the "walk-around" splat scene (public/lab/splat/lounge.spz) from CC0 Poly Haven assets.
//
//   node scripts/splat-build.mjs            fetch assets (cached), bake, write .ply + .spz
//   node scripts/splat-build.mjs --views    also save the bake camera renders to .shots/lab/splat-bake/
//   N=450000 node scripts/splat-build.mjs   number of Gaussians to sample before culling (default 460000)
//
// How it works
// 1. Downloads CC0 models, textures and an HDRI from Poly Haven into asset-src/lab/splat/polyhaven/ (once).
// 2. Lays out a hotel-lounge corner in three.js inside headless Chromium on the real GPU, lit with the
//    HDRI, a soft window light and a warm pendant (PBR + soft shadows + ACES tone mapping).
// 3. Samples the textured surfaces into flat Gaussians (one disc per sample, oriented to the surface).
// 4. Photographs the lit room from ~48 camera positions that cover the visitor's orbit, and gives every
//    Gaussian the colour those photographs saw at its position (depth-tested, best-facing views weighted).
//    Gaussians no camera saw are dropped, so the file only holds what a visitor can reach.
// 5. Writes a standard 3DGS .ply (asset-src) and a gzip SPZ v2 file (public) that Spark loads.
import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'asset-src/lab/splat/polyhaven');
const OUT_PLY = join(ROOT, 'asset-src/lab/splat/lounge.ply');
const OUT_SPZ = join(ROOT, 'public/lab/splat/lounge.spz');
const VIEWS_DIR = join(ROOT, '.shots/lab/splat-bake');
const SAVE_VIEWS = process.argv.includes('--views');
const N = +(process.env.N || 560000);
const UA = { 'User-Agent': 'refract-studio-asset-build/1.0' };

// ---------- 1. Poly Haven assets (CC0) ----------
const MODELS = {
  mid_century_lounge_chair: '2k',
  Ottoman_01: '2k',
  modern_wooden_cabinet: '2k',
  side_table_tall_01: '1k',
  potted_plant_01: '2k',
  potted_plant_02: '2k',
  potted_plant_04: '1k',
  ceramic_vase_01: '1k',
  brass_vase_01: '1k',
  modern_ceiling_lamp_01: '1k',
  hanging_picture_frame_01: '1k',
};
const TEXTURES = { herringbone_parquet: '1k', painted_plaster_wall: '1k', poly_wool_herringbone: '1k' };
const HDRI = { lythwood_lounge: '1k' };

async function download(url, file) {
  if (existsSync(file) && statSync(file).size > 0) return;
  mkdirSync(dirname(file), { recursive: true });
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  console.log('  fetched', url.split('/').pop());
}
async function api(path) {
  const r = await fetch(`https://api.polyhaven.com/${path}`, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${path}`);
  return r.json();
}
async function fetchAssets() {
  const credits = [];
  for (const [id, res] of Object.entries(MODELS)) {
    const dir = join(SRC, 'models', id);
    const gltfFile = join(dir, `${id}.gltf`);
    if (!existsSync(gltfFile)) {
      const files = await api(`files/${id}`);
      const g = files.gltf[res].gltf;
      await download(g.url, gltfFile);
      for (const [rel, f] of Object.entries(g.include)) await download(f.url, join(dir, rel));
    }
    credits.push(id);
  }
  for (const [id, res] of Object.entries(TEXTURES)) {
    const dir = join(SRC, 'textures', id);
    if (!existsSync(join(dir, 'diff.jpg'))) {
      const files = await api(`files/${id}`);
      await download(files.Diffuse[res].jpg.url, join(dir, 'diff.jpg'));
      await download(files.nor_gl[res].jpg.url, join(dir, 'nor.jpg'));
      const rough = files.Rough || files.rough;
      if (rough) await download(rough[res].jpg.url, join(dir, 'rough.jpg'));
    }
    credits.push(id);
  }
  for (const [id, res] of Object.entries(HDRI)) {
    const file = join(SRC, 'hdri', `${id}.hdr`);
    if (!existsSync(file)) {
      const files = await api(`files/${id}`);
      await download(files.hdri[res].hdr.url, file);
    }
    credits.push(id);
  }
  // Record authors for the credits list (Poly Haven asks for none, but the lead credits everything).
  const infoFile = join(SRC, 'credits.json');
  if (!existsSync(infoFile)) {
    const out = {};
    for (const id of credits) {
      const info = await api(`info/${id}`);
      out[id] = { name: info.name, authors: Object.keys(info.authors || {}), url: `https://polyhaven.com/a/${id}`, license: 'CC0 1.0' };
    }
    writeFileSync(infoFile, JSON.stringify(out, null, 2));
  }
}

// ---------- 2-4. Bake in the browser ----------
const BAKE_HTML = `<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
</head><body style="margin:0;background:#000"><script type="module" src="/bake.js"></script></body></html>`;

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (req.method === 'PUT' && url === '/result') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      server.emit('result', Buffer.concat(chunks));
      res.end('ok');
    });
    return;
  }
  if (req.method === 'PUT' && url.startsWith('/view/')) {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      mkdirSync(VIEWS_DIR, { recursive: true });
      writeFileSync(join(VIEWS_DIR, url.slice(6)), Buffer.concat(chunks));
      res.end('ok');
    });
    return;
  }
  let file;
  if (url === '/' || url === '/bake.html') {
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(BAKE_HTML);
  }
  if (url === '/bake.js') file = join(ROOT, 'scripts/splat-bake.js');
  else if (url.startsWith('/three/')) file = join(ROOT, 'node_modules/three', url.slice(7));
  else if (url.startsWith('/assets/')) file = join(SRC, url.slice(8));
  if (!file || !existsSync(file)) {
    res.writeHead(404);
    return res.end();
  }
  const types = { '.js': 'text/javascript', '.json': 'application/json', '.gltf': 'model/gltf+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream' };
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});

async function bake() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('console', (m) => console.log('  [page]', m.text()));
  page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  const result = new Promise((r) => server.once('result', r));
  await page.goto(`http://127.0.0.1:${port}/bake.html?n=${N}&views=${SAVE_VIEWS ? 1 : 0}`);
  const buf = await result;
  await browser.close();
  server.close();
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}

// ---------- 5. Writers ----------
const STRIDE = 14; // x y z  sx sy sz (linear)  qx qy qz qw  opacity  r g b (sRGB 0..1)
const SH_C0 = 0.28209479177387814;

function writePly(data) {
  const n = data.length / STRIDE;
  const props = ['x', 'y', 'z', 'nx', 'ny', 'nz', 'f_dc_0', 'f_dc_1', 'f_dc_2', 'opacity', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3'];
  const header = `ply\nformat binary_little_endian 1.0\nelement vertex ${n}\n${props.map((p) => `property float ${p}`).join('\n')}\nend_header\n`;
  const body = new Float32Array(n * props.length);
  for (let i = 0; i < n; i++) {
    const s = data.subarray(i * STRIDE, i * STRIDE + STRIDE);
    const o = i * props.length;
    body[o] = s[0]; body[o + 1] = s[1]; body[o + 2] = s[2];
    body[o + 6] = (s[11] - 0.5) / SH_C0; body[o + 7] = (s[12] - 0.5) / SH_C0; body[o + 8] = (s[13] - 0.5) / SH_C0;
    const a = Math.min(Math.max(s[10], 1e-4), 1 - 1e-4);
    body[o + 9] = Math.log(a / (1 - a));
    body[o + 10] = Math.log(s[3]); body[o + 11] = Math.log(s[4]); body[o + 12] = Math.log(s[5]);
    body[o + 13] = s[9]; body[o + 14] = s[6]; body[o + 15] = s[7]; body[o + 16] = s[8]; // w x y z
  }
  mkdirSync(dirname(OUT_PLY), { recursive: true });
  writeFileSync(OUT_PLY, Buffer.concat([Buffer.from(header, 'ascii'), Buffer.from(body.buffer)]));
}

// SPZ v2 (Niantic): gzip( header | positions 24-bit fixed | alpha u8 | colour u8x3 | log-scale u8x3 | quat xyz u8x3 )
function writeSpz(data) {
  const n = data.length / STRIDE;
  const FRAC = 12;
  const head = Buffer.alloc(16);
  head.writeUInt32LE(0x5053474e, 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(n, 8);
  head.writeUInt8(0, 12); // SH degree 0: colour only, view-independent
  head.writeUInt8(FRAC, 13);
  head.writeUInt8(0, 14);
  head.writeUInt8(0, 15);
  const pos = Buffer.alloc(n * 9), alpha = Buffer.alloc(n), col = Buffer.alloc(n * 3), scl = Buffer.alloc(n * 3), rot = Buffer.alloc(n * 3);
  const u8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  for (let i = 0; i < n; i++) {
    const s = data.subarray(i * STRIDE, i * STRIDE + STRIDE);
    for (let k = 0; k < 3; k++) {
      let f = Math.round(s[k] * (1 << FRAC));
      if (f < 0) f += 1 << 24;
      pos[i * 9 + k * 3] = f & 0xff;
      pos[i * 9 + k * 3 + 1] = (f >> 8) & 0xff;
      pos[i * 9 + k * 3 + 2] = (f >> 16) & 0xff;
      col[i * 3 + k] = u8(((s[11 + k] - 0.5) / SH_C0) * 0.15 * 255 + 127.5);
      scl[i * 3 + k] = u8((Math.log(s[3 + k]) + 10) * 16);
    }
    alpha[i] = u8(s[10] * 255);
    let [x, y, z, w] = [s[6], s[7], s[8], s[9]];
    const len = Math.hypot(x, y, z, w) || 1;
    const sign = w < 0 ? -1 : 1;
    x = (x / len) * sign; y = (y / len) * sign; z = (z / len) * sign;
    rot[i * 3] = u8((x + 1) * 127.5);
    rot[i * 3 + 1] = u8((y + 1) * 127.5);
    rot[i * 3 + 2] = u8((z + 1) * 127.5);
  }
  const gz = gzipSync(Buffer.concat([head, pos, alpha, col, scl, rot]), { level: 9 });
  mkdirSync(dirname(OUT_SPZ), { recursive: true });
  writeFileSync(OUT_SPZ, gz);
  return gz.length;
}

console.log('1/3 Poly Haven assets');
await fetchAssets();
if (process.argv.includes('--fetch-only')) process.exit(0);
console.log('2/3 baking in Chromium (GPU)');
const t0 = Date.now();
const data = await bake();
console.log(`  ${data.length / STRIDE} Gaussians kept, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log('3/3 writing');
writePly(data);
const bytes = writeSpz(data);
console.log(`  ${OUT_PLY} (${(statSync(OUT_PLY).size / 1e6).toFixed(1)} MB)`);
console.log(`  ${OUT_SPZ} (${(bytes / 1e6).toFixed(2)} MB)`);
