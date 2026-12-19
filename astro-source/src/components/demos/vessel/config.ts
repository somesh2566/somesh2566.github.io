// Vessel: product data and the configuration store shared by the controls, the SVG fallback and the 3D bottle.
export type ScentId = 'salt-fig' | 'ember-tea' | 'rose-ash' | 'wet-stone';
export type CapId = 'brass' | 'black' | 'porcelain';
export type ShapeId = 'ribbed' | 'square';
export type Size = 30 | 50 | 100;

export const SCENTS: { id: ScentId; name: string; color: string; family: string; top: string; heart: string; base: string; wear: string }[] = [
  { id: 'salt-fig', name: 'Salt Fig', color: '#8DA562', family: 'Green, coastal', top: 'Fig leaf, sea salt', heart: 'Green fig, cut grass', base: 'Cedar, driftwood', wear: 'For hot days and the walk back from the sea.' },
  { id: 'ember-tea', name: 'Ember Tea', color: '#C67A35', family: 'Smoky, warm', top: 'Bergamot, black pepper', heart: 'Smoked black tea', base: 'Benzoin, leather', wear: 'For cold evenings and long letters.' },
  { id: 'rose-ash', name: 'Rose Ash', color: '#C4868A', family: 'Floral, dry', top: 'Pink pepper', heart: 'Rose absolute, iris', base: 'Cedar ash, suede', wear: 'For dinners that go on too late.' },
  { id: 'wet-stone', name: 'Wet Stone', color: '#8FB0BA', family: 'Mineral, fresh', top: 'Petrichor, lemon peel', heart: 'Wet stone, violet leaf', base: 'Vetiver, white musk', wear: 'For the first hour after rain.' },
];

/** "What do you want to smell like?": one feeling per scent. `image` is the AI image name (AI-PROMPTS.md, Vessel set). */
export const MOODS: { scent: ScentId; feeling: string; things: string; why: string; image: string; tint: string; deep: string }[] = [
  { scent: 'salt-fig', feeling: 'Salt on warm skin', things: 'Ripe fig, sea salt, driftwood', why: 'Green and a little salty, like the walk back from the sea.', image: 'mood-salt-fig', tint: '#e3e8d6', deep: '#4f6331' },
  { scent: 'ember-tea', feeling: 'Smoke and a long letter', things: 'Smoked tea, amber, old paper', why: 'Warm and smoky, for cold evenings and slow writing.', image: 'mood-ember-tea', tint: '#ecdfd0', deep: '#7a431a' },
  { scent: 'rose-ash', feeling: 'A rose the morning after', things: 'Dried rose, iris, soft suede', why: 'A dry rose with a little ash, for dinners that go on too late.', image: 'mood-rose-ash', tint: '#efe0df', deep: '#7c4448' },
  { scent: 'wet-stone', feeling: 'The street after rain', things: 'Wet stone, violet leaf, lemon peel', why: 'Cool and mineral, like the first hour after rain.', image: 'mood-wet-stone', tint: '#dce6e8', deep: '#3d5f69' },
];

export const SIZES: { ml: Size; price: number; scale: number }[] = [
  { ml: 30, price: 68, scale: 0.78 },
  { ml: 50, price: 96, scale: 0.9 },
  { ml: 100, price: 145, scale: 1.04 },
];
export const CAPS: { id: CapId; name: string; extra: number }[] = [
  { id: 'brass', name: 'Brushed brass', extra: 0 },
  { id: 'black', name: 'Matte black', extra: 0 },
  { id: 'porcelain', name: 'Porcelain white', extra: 14 },
];
/**
 * Bottle shapes. Each one is a GLB in /public/models with parts named glass, liquid, cap and label (tube optional),
 * prepared the way scripts/prep-bottle.mjs prepares the ribbed bottle. The page offers the shape choice only for
 * models that exist on disk, so adding public/models/perfume-bottle-square.glb switches the choice on.
 */
export const SHAPES: { id: ShapeId; name: string; note: string; model: string }[] = [
  { id: 'ribbed', name: 'Ribbed', note: 'Fluted glass, round shoulders', model: '/models/perfume-bottle.glb' },
  { id: 'square', name: 'Square', note: 'Heavy glass, flat sides', model: '/models/perfume-bottle-square.glb' },
];
export const ENGRAVING_MAX = 14;

export type Config = { shape: ShapeId; scent: ScentId; size: Size; cap: CapId; engraving: string };

let state: Config = { shape: 'ribbed', scent: 'salt-fig', size: 50, cap: 'brass', engraving: '' };
const listeners = new Set<(c: Config) => void>();

export const getConfig = () => state;
export function setConfig(patch: Partial<Config>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}
export function subscribe(fn: (c: Config) => void) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

export const scentOf = (c: Config) => SCENTS.find((s) => s.id === c.scent)!;
export const sizeOf = (c: Config) => SIZES.find((s) => s.ml === c.size)!;
export const capOf = (c: Config) => CAPS.find((s) => s.id === c.cap)!;
export const shapeOf = (c: Config) => SHAPES.find((s) => s.id === c.shape) ?? SHAPES[0];
export const priceOf = (c: Config) => sizeOf(c).price + capOf(c).extra;
export const money = (n: number) => `€${n}`;
export const describe = (c: Config) =>
  `${scentOf(c).name}, ${c.size} ml, ${shapeOf(c).name.toLowerCase()} bottle, ${capOf(c).name.toLowerCase()} cap${c.engraving ? `, engraved “${c.engraving}”` : ''}`;
