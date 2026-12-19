// The mood exhibit's Web Worker: loads the sentence-embedding model (all-MiniLM-L6-v2, int8) with transformers.js,
// embeds what the visitor types and ranks Vessel's scents. Everything is fetched from our own origin
// (public/lab/mood/); nothing the visitor types leaves this worker.
// Bundled into public/lab/mood/mood-worker.js by scripts/mood-build.mjs.
import { env, pipeline } from '@huggingface/transformers';
import { rank, decodePhrases, type Ranked } from './match.ts';
import sizes from './sizes.json';

type In =
  | { type: 'load'; base: string; device?: 'auto' | 'webgpu' | 'wasm' }
  | { type: 'match'; id: number; text: string };
export type Out =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'ready'; device: 'webgpu' | 'wasm'; loadMs: number; warmMs: number }
  | { type: 'result'; id: number; ranking: Ranked[]; ms: number }
  | { type: 'error'; message: string };

const MODEL = 'Xenova/all-MiniLM-L6-v2';
// The WebGPU-capable runtime is bigger, so it is fetched only when the device can use it.
const RUNTIME = {
  webgpu: 'ort-wasm-simd-threaded.asyncify',
  wasm: 'ort-wasm-simd-threaded',
};
const MODEL_FILES = ['onnx/model_quantized.onnx', 'tokenizer.json', 'tokenizer_config.json', 'config.json'];
const CACHE = 'vessel-mood-v1';

// Typed by hand: the project is checked with the DOM library, not the worker one
const scope = self as unknown as { postMessage(m: Out): void; onmessage: ((e: MessageEvent<In>) => void) | null };
const post = (m: Out) => scope.postMessage(m);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let extractor: any = null;
let phrases: Float32Array | null = null;
let loading: Promise<void> | null = null;

async function webgpuUsable() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gpu = (navigator as any).gpu;
    if (!gpu) return false;
    return !!(await gpu.requestAdapter());
  } catch {
    return false;
  }
}

/** Fetch with byte progress, kept in the Cache API so every file downloads once. */
async function fetchOnce(url: string, onBytes: (loaded: number) => void): Promise<ArrayBuffer> {
  let cache: Cache | null = null;
  try {
    cache = await caches.open(CACHE);
    const hit = await cache.match(url);
    if (hit) {
      const b = await hit.arrayBuffer();
      onBytes(b.byteLength);
      return b;
    }
  } catch {
    cache = null;
  }
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Could not load ${url} (${res.status})`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.byteLength;
    onBytes(loaded);
  }
  const out = new Uint8Array(loaded);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.byteLength;
  }
  try {
    await cache?.put(url, new Response(out, { headers: { 'content-length': String(loaded) } }));
  } catch {
    /* storage full or private mode: it simply downloads again next time */
  }
  return out.buffer;
}

async function load(base: string, want: 'auto' | 'webgpu' | 'wasm') {
  const t0 = performance.now();
  let device: 'webgpu' | 'wasm' = want === 'wasm' ? 'wasm' : want === 'webgpu' || (await webgpuUsable()) ? 'webgpu' : 'wasm';
  const runtime = RUNTIME[device];
  const runtimePath = `${base}ort/${runtime}.wasm`;
  const modelBase = `${base}models/${MODEL}/`;

  // One progress bar for everything: raw sizes measured by scripts/mood-build.mjs (the stream may arrive compressed,
  // so the byte count can finish below the total; the bar is closed when loading is done).
  const total = sizes.runtime[device].raw + sizes.model.raw;
  const got: Record<string, number> = {};
  let last = 0;
  const progress = (key: string) => (n: number) => {
    got[key] = n;
    const now = performance.now();
    if (now - last < 80) return;
    last = now;
    post({ type: 'progress', loaded: Math.min(total, Object.values(got).reduce((a, b) => a + b, 0)), total });
  };

  // Our own fetch of every file (with progress and a cache), handed to transformers.js through env.fetch,
  // so nothing is requested twice and nothing goes anywhere but our own origin.
  const files = new Map<string, ArrayBuffer>();
  const [wasmBinary, phraseBuf] = await Promise.all([
    fetchOnce(runtimePath, progress('runtime')),
    fetch(`${base}phrases.bin`).then((r) => {
      if (!r.ok) throw new Error(`Could not load phrases.bin (${r.status})`);
      return r.arrayBuffer();
    }),
    ...MODEL_FILES.map((f) => fetchOnce(modelBase + f, progress(f)).then((b) => files.set(modelBase + f, b))),
  ]);
  phrases = decodePhrases(phraseBuf);
  post({ type: 'progress', loaded: total, total });

  const onnx = env.backends.onnx as unknown as { wasm: Record<string, unknown> };
  onnx.wasm.wasmBinary = wasmBinary;
  onnx.wasm.wasmPaths = { mjs: `${base}ort/${runtime}.mjs`, wasm: runtimePath };
  env.useWasmCache = false; // we already hold the binary
  env.useBrowserCache = false; // and the model files (in our own cache)
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = `${base}models/`;
  env.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.origin).pathname;
    const buf = files.get(path);
    if (buf) return new Response(buf, { headers: { 'content-length': String(buf.byteLength) } });
    return fetch(input, init);
  }) as typeof fetch;

  const make = (dev: 'webgpu' | 'wasm') =>
    pipeline('feature-extraction', MODEL, { dtype: 'q8', device: dev, session_options: { logSeverityLevel: 3 } });
  try {
    extractor = await make(device);
  } catch (err) {
    if (device !== 'webgpu') throw err;
    // WebGPU listed but not usable for this model: the same runtime also runs on the CPU
    device = 'wasm';
    extractor = await make('wasm');
  }
  files.clear();
  onnx.wasm.wasmBinary = undefined; // the runtime is compiled now; let the 14 MB copy go
  const loadMs = performance.now() - t0;
  const w0 = performance.now();
  await extractor('warm up', { pooling: 'mean', normalize: true });
  post({ type: 'ready', device, loadMs: Math.round(loadMs), warmMs: Math.round(performance.now() - w0) });
}

// Only the newest query matters: older ones still queued are skipped.
let latest = 0;
let busy = false;
let pending: { id: number; text: string } | null = null;

async function runMatches() {
  if (busy) return;
  busy = true;
  while (pending) {
    const job = pending;
    pending = null;
    if (job.id < latest) continue;
    try {
      const t = performance.now();
      const out = await extractor(job.text, { pooling: 'mean', normalize: true });
      const ranking = rank(out.data as Float32Array, phrases!);
      post({ type: 'result', id: job.id, ranking: ranking.slice(0, 3), ms: Math.round((performance.now() - t) * 10) / 10 });
    } catch (err) {
      post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
    }
  }
  busy = false;
}

scope.onmessage = async (e: MessageEvent<In>) => {
  const m = e.data;
  try {
    if (m.type === 'load') {
      loading ??= load(m.base, m.device ?? 'auto');
      await loading;
    } else if (m.type === 'match') {
      if (!loading) throw new Error('The model is not loaded yet');
      await loading;
      latest = Math.max(latest, m.id);
      pending = { id: m.id, text: m.text.slice(0, 300) };
      runMatches();
    }
  } catch (err) {
    loading = null;
    post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
