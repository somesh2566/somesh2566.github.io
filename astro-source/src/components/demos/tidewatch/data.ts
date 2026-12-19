// ILLUSTRATIVE DATA ONLY. Generated for a concept site; these are not real measurements or projections.

// Deterministic pseudo-noise so server and client render the same series.
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

export type Point = { year: number; value: number };

function build(): Point[] {
  const raw: Point[] = [];
  for (let y = 1960; y <= 2025; y++) {
    const t = (y - 1960) / 65;
    let v = -0.08 + 1.02 * Math.pow(t, 1.7) + 0.07 * Math.sin(y * 1.71) + 0.04 * Math.sin(y * 0.53) + noise(y) * 0.1;
    if (y === 1998) v += 0.12;
    if (y === 2016) v += 0.1;
    if (y === 2024) v += 0.16;
    if (y === 2023) v += 0.08;
    raw.push({ year: y, value: v });
  }
  const base = raw.filter((p) => p.year >= 1961 && p.year <= 1990);
  const mean = base.reduce((s, p) => s + p.value, 0) / base.length;
  return raw.map((p) => ({ year: p.year, value: Math.round((p.value - mean) * 100) / 100 }));
}

export const sst = build();

export const decades = [1960, 1970, 1980, 1990, 2000, 2010, 2020].map((d) => {
  const pts = sst.filter((p) => p.year >= d && p.year < d + 10);
  return { decade: d, label: `${d}s`, mean: Math.round((pts.reduce((s, p) => s + p.value, 0) / pts.length) * 100) / 100, years: pts.length };
});

export const record = sst.reduce((a, b) => (b.value > a.value ? b : a));

// Marine heatwave days per year, decade average (illustrative)
export const heatwaveDays = [
  { label: '1960s', value: 9 },
  { label: '1970s', value: 11 },
  { label: '1980s', value: 15 },
  { label: '1990s', value: 22 },
  { label: '2000s', value: 35 },
  { label: '2010s', value: 57 },
  { label: '2020s', value: 94 },
];

// Scenario projections 2025-2100: central value and likely range (illustrative)
export type ScenarioId = 'low' | 'medium' | 'high';
export const scenarios: Record<ScenarioId, { name: string; blurb: string; end: number; spread: number; curve: number }> = {
  low: { name: 'Low emissions', blurb: 'Emissions fall fast and reach net zero around mid-century.', end: 1.25, spread: 0.28, curve: 0.55 },
  medium: { name: 'Medium emissions', blurb: 'Emissions peak soon, then fall slowly.', end: 1.95, spread: 0.42, curve: 1.0 },
  high: { name: 'High emissions', blurb: 'Emissions keep growing through the century.', end: 3.15, spread: 0.62, curve: 1.45 },
};

// The projection starts exactly on the last recorded year, so the recorded line and every path join without a step.
const LAST = sst[sst.length - 1];
const START = { year: LAST.year, value: LAST.value };

export function projection(id: ScenarioId): { year: number; mid: number; lo: number; hi: number }[] {
  const s = scenarios[id];
  const out = [];
  for (let y = START.year; y <= 2100; y += 5) {
    const t = (y - START.year) / (2100 - START.year);
    const shape = id === 'low' ? 1 - Math.pow(1 - t, 2.2) : Math.pow(t, s.curve);
    const mid = START.value + (s.end - START.value) * shape;
    // the likely range opens from zero at the joint (a recorded year has no spread), then widens
    const spread = s.spread * t + 0.06 * Math.min(1, t * 4);
    out.push({ year: y, mid: round(mid), lo: round(mid - spread), hi: round(mid + spread) });
  }
  return out;
}

const round = (n: number) => Math.round(n * 100) / 100;
const sign = (v: number, d: number) => (Number(v.toFixed(d)) > 0 ? '+' : Number(v.toFixed(d)) < 0 ? '−' : '');
export const fmt = (v: number) => `${sign(v, 1)}${Math.abs(v).toFixed(1)}°C`;
export const fmt2 = (v: number) => `${sign(v, 2)}${Math.abs(v).toFixed(2)}°C`;
