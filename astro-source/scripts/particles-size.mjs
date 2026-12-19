// Measures the particles exhibit's JS chunk (minified + gzip) with a throwaway Vite build into a temp folder.
// It does not touch dist/. Usage: node scripts/particles-size.mjs [outDir]
import { build } from '../node_modules/.pnpm/vite@8.4.2_yaml@2.9.1/node_modules/vite/dist/node/index.js';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const out = process.argv[2] || join(tmpdir(), 'particles-size');
await build({
  configFile: false, logLevel: 'warn', root: process.cwd(), publicDir: false,
  build: {
    outDir: out, emptyOutDir: true, minify: true, write: true, target: 'es2022',
    lib: { entry: 'src/components/lab/particles.ts', formats: ['es'], fileName: 'particles' },
  },
});
for (const f of readdirSync(out).filter((f) => f.endsWith('.js'))) {
  const b = readFileSync(join(out, f));
  console.log(f, (statSync(join(out, f)).size / 1024).toFixed(1), 'KB min,', (gzipSync(b, { level: 9 }).length / 1024).toFixed(1), 'KB gzip');
}
