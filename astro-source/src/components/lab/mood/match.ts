// Ranking shared by the browser worker and scripts/mood-build.mjs (type annotations only, so Node can strip them).
import { MOOD_SCENTS, MOOD_DIMS } from './scents.ts';

export type Ranked = { id: string; score: number; near: [string, number][] };

/** Flat list of every phrase, in the same order as the stored embeddings. */
export const PHRASE_INDEX: { scent: number; text: string }[] = MOOD_SCENTS.flatMap((s, i) =>
  s.phrases.map((text) => ({ scent: i, text })),
);

/**
 * Score every scent against one query embedding (both L2-normalised, so the dot product is the cosine similarity).
 * A scent's score is a weighted mean of its two nearest phrases: the best phrase counts double, the runner-up
 * keeps one lucky phrase from winning on its own.
 */
export function rank(query: ArrayLike<number>, phrases: Float32Array): Ranked[] {
  const perScent: [string, number][][] = MOOD_SCENTS.map(() => []);
  for (let p = 0; p < PHRASE_INDEX.length; p++) {
    let dot = 0;
    const o = p * MOOD_DIMS;
    for (let d = 0; d < MOOD_DIMS; d++) dot += query[d] * phrases[o + d];
    perScent[PHRASE_INDEX[p].scent].push([PHRASE_INDEX[p].text, dot]);
  }
  return MOOD_SCENTS.map((s, i) => {
    const near = perScent[i].sort((a, b) => b[1] - a[1]);
    const score = (2 * near[0][1] + near[1][1]) / 3;
    return { id: s.id, score, near: near.slice(0, 2).map(([t, v]) => [t, Math.round(v * 1000) / 1000] as [string, number]) };
  }).sort((a, b) => b.score - a.score);
}

/** The stored file: one float32 scale per phrase, then int8 values (value = int8 * scale). */
export function decodePhrases(buf: ArrayBuffer): Float32Array {
  const n = PHRASE_INDEX.length;
  const expected = n * 4 + n * MOOD_DIMS;
  if (buf.byteLength !== expected) throw new Error(`phrases.bin is ${buf.byteLength} bytes, expected ${expected}. Run node scripts/mood-build.mjs`);
  const scales = new Float32Array(buf, 0, n);
  const q = new Int8Array(buf, n * 4, n * MOOD_DIMS);
  const out = new Float32Array(n * MOOD_DIMS);
  for (let p = 0; p < n; p++) for (let d = 0; d < MOOD_DIMS; d++) out[p * MOOD_DIMS + d] = q[p * MOOD_DIMS + d] * scales[p];
  return out;
}
