// Picture lookup for Grain & Ground: the owner's AI photo when it has been supplied, otherwise an Unsplash fallback
// from credits.ts, otherwise nothing. Decided at build time, so layouts can adapt to what is really there.
import { aiImage } from '../../../config/ai-images';
import { photos } from '../../../config/credits';

export type Pic = { src800: string; src1600: string; width: number; height: number; ai: boolean };

export function pic(ai?: string, fallback?: string): Pic | null {
  const a = ai ? aiImage('grain-and-ground', ai) : null;
  if (a) return { src800: a.src800, src1600: a.src1600, width: a.width, height: a.height, ai: true };
  const p = fallback ? photos.find((x) => x.concept === 'grain-and-ground' && x.name === fallback) : null;
  return p ? { src800: p.src800, src1600: p.src1600, width: p.width, height: p.height, ai: false } : null;
}
