// Image picking for Pop Fizz: the owner's AI photos (src/config/ai-images.ts) win when they exist,
// otherwise the best real Unsplash photo from credits.ts. Each call says what it fell back to, so the markup
// can switch layout or copy (e.g. a tag-wall caption written for the fallback photo).
import { aiImg, aiImage } from '../../../config/ai-images';
import { photo } from '../../../config/credits';

export type Pic = { src: string; srcset: string; sizes: string; width: number; height: number; ai: boolean };

/** The first image that exists: AI names are tried in order, then the Unsplash fallback (if given). */
export function pick(aiNames: string[], sizes: string, fallback?: string): Pic | null {
  for (const n of aiNames) {
    const a = aiImg('pop-fizz', n, sizes);
    if (a) return { ...a, ai: true };
  }
  if (!fallback) return null;
  const p = photo('pop-fizz', fallback);
  return { src: p.src800, srcset: `${p.src800} 800w, ${p.src1600} 1600w`, sizes, width: p.width, height: p.height, ai: false };
}

/** The 800w URL of a can photo, or null until the owner supplies it (used as a CSS background in small slots). */
export const canSrc = (id: string) => aiImage('pop-fizz', `can-${id}`)?.src800 ?? null;
