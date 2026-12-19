// Maison Lumen: the four times of day. Shared by the server-rendered scenes and the live scroll scene.
export type Time = 'dawn' | 'noon' | 'dusk' | 'night';
export const TIMES: Time[] = ['dawn', 'noon', 'dusk', 'night'];

export type Palette = {
  skyTop: string; skyMid: string; skyBot: string;
  seaFar: string; seaMid: string; seaNear: string;
  land: string; house: string; sun: string; ink: string;
  stars: number; lamps: number; mist: number; glint: number;
};

export const PALETTES: Record<Time, Palette> = {
  dawn: {
    skyTop: '#A9B4C6', skyMid: '#D9C6C8', skyBot: '#F0D3BF',
    seaFar: '#B3B5BF', seaMid: '#7C8798', seaNear: '#4A5666',
    land: '#6A6470', house: '#D9D1CC', sun: '#F7D9B6', ink: '#1F2128',
    stars: 0.12, lamps: 0.55, mist: 0.55, glint: 0.7,
  },
  noon: {
    skyTop: '#86AFCB', skyMid: '#BCD5E0', skyBot: '#EAF1EF',
    seaFar: '#6AA3BA', seaMid: '#2E6E8C', seaNear: '#16435A',
    land: '#B59C80', house: '#F7F4EE', sun: '#FFF9E8', ink: '#101D26',
    stars: 0, lamps: 0, mist: 0, glint: 0.45,
  },
  dusk: {
    skyTop: '#2C2B4E', skyMid: '#7E5874', skyBot: '#EFA06C',
    seaFar: '#C88A70', seaMid: '#5A4766', seaNear: '#29243D',
    land: '#382D3C', house: '#C3A08A', sun: '#FFC387', ink: '#F7EDE3',
    stars: 0.22, lamps: 0.75, mist: 0.12, glint: 0.9,
  },
  night: {
    skyTop: '#02040C', skyMid: '#070E22', skyBot: '#121C38',
    seaFar: '#152039', seaMid: '#091226', seaNear: '#030712',
    land: '#050916', house: '#161F35', sun: '#E9E6DC', ink: '#E8E5DC',
    stars: 1, lamps: 1, mist: 0, glint: 0.55,
  },
};

export const COLOR_KEYS = ['skyTop', 'skyMid', 'skyBot', 'seaFar', 'seaMid', 'seaNear', 'land', 'house', 'sun', 'ink'] as const;
export const NUM_KEYS = ['stars', 'lamps', 'mist', 'glint'] as const;

const kebab = (k: string) => '--' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
export const cssVarName = kebab;

/** Inline style string with a palette's custom properties (for server-rendered scenes). */
export function paletteStyle(p: Palette): string {
  const parts: string[] = [];
  for (const k of COLOR_KEYS) parts.push(`${kebab(k)}:${p[k]}`);
  for (const k of NUM_KEYS) parts.push(`${kebab(k)}:${p[k]}`);
  return parts.join(';');
}

// Sun and moon paths, keyed by continuous chapter position f in [0, 4).
// Horizon is at y = 560 in a 1600 x 1000 viewBox.
const SUN: [number, number, number][] = [
  [0, 630, 610], [0.5, 640, 520], [1.5, 690, 120], [2.5, 720, 500], [3.0, 730, 640], [4, 730, 700],
];
const MOON: [number, number, number][] = [
  [0, 700, 720], [2.9, 700, 720], [3.15, 720, 560], [3.5, 770, 290], [4, 790, 200],
];

function track(points: [number, number, number][], f: number): [number, number] {
  if (f <= points[0][0]) return [points[0][1], points[0][2]];
  for (let i = 1; i < points.length; i++) {
    const [f1, x1, y1] = points[i];
    const [f0, x0, y0] = points[i - 1];
    if (f <= f1) {
      const t = (f - f0) / (f1 - f0);
      const e = t * t * (3 - 2 * t);
      return [x0 + (x1 - x0) * e, y0 + (y1 - y0) * e];
    }
  }
  const last = points[points.length - 1];
  return [last[1], last[2]];
}
export const sunAt = (f: number) => track(SUN, f);
export const moonAt = (f: number) => track(MOON, f);

/** Boat crossing the bay, small, only in daylight. */
export const boatAt = (f: number): [number, number] => [560 + Math.min(Math.max(f, 0), 3) * 45, 0];

// Colour interpolation
function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

/** Where the reflection column sits and how visible it is: follows the sun, then the moon. */
export function glintAt(f: number): [number, number] {
  const [sx, sy] = sunAt(f);
  const sv = Math.min(Math.max((600 - sy) / 50, 0), 1);
  if (sv > 0.05) return [sx, sv];
  const [mx, my] = moonAt(f);
  return [mx, Math.min(Math.max((600 - my) / 60, 0), 1)];
}

/** Static chapter positions used for the stacked (reduced motion / no JS) scenes. */
export const STATIC_F: Record<Time, number> = { dawn: 0.4, noon: 1.5, dusk: 2.5, night: 3.5 };
