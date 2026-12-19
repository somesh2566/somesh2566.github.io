// Downloads the chosen Unsplash photos (Unsplash License), records credits,
// and writes optimised WebP sizes into public/media/<concept>/.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'node_modules/.pnpm/sharp@0.35.6/node_modules/sharp/package.json'));
const sharp = require('sharp');

const raw = join(root, 'asset-src/raw');
mkdirSync(raw, { recursive: true });
const picks = readFileSync(join(root, 'asset-src/picks.txt'), 'utf8').trim().split('\n').map((l) => l.trim().split(/\s+/));
const credits = [];

for (const [concept, name, slug, photo] of picks) {
  const rawFile = join(raw, `${concept}--${name}.jpg`);
  if (!existsSync(rawFile)) {
    const res = await fetch(`https://images.unsplash.com/${photo}?w=2400&q=82&fm=jpg`);
    if (!res.ok) { console.error('FAIL', name, res.status); continue; }
    writeFileSync(rawFile, Buffer.from(await res.arrayBuffer()));
  }
  let author = '';
  try {
    const page = await (await fetch(`https://unsplash.com/photos/${slug}`, { headers: { 'user-agent': 'Mozilla/5.0' } })).text();
    const t = page.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    author = t.match(/(?:photo|Photo) by ([^|–-]+?)\s*(?:[|–-]|on Unsplash)/)?.[1]?.trim() ?? '';
  } catch {}
  const outDir = join(root, 'public/media', concept);
  mkdirSync(outDir, { recursive: true });
  const meta = await sharp(rawFile).metadata();
  for (const w of [800, 1600]) {
    await sharp(rawFile).resize({ width: w, withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(outDir, `${name}-${w}.webp`));
  }
  credits.push({ concept, file: `/media/${concept}/${name}-{800,1600}.webp`, width: meta.width, height: meta.height, author, source: `https://unsplash.com/photos/${slug}`, license: 'Unsplash License' });
  console.log('ok', concept, name, meta.width + 'x' + meta.height, author || '(author?)');
}
writeFileSync(join(root, 'asset-src/credits.json'), JSON.stringify(credits, null, 2));
