// Real photos for this concept (Unsplash License). Data and credits live in src/config/credits.ts.
import { photo, photosFor } from '../../../config/credits';

const CONCEPT = 'maison-lumen';

/** Attributes for a responsive <img>: 800w/1600w srcset, intrinsic size (no layout shift). Add alt/loading yourself. */
export function img(name: string, sizes: string) {
  const p = photo(CONCEPT, name);
  return { src: p.src800, srcset: `${p.src800} 800w, ${p.src1600} 1600w`, sizes, width: p.width, height: p.height };
}

/** Short credit names: "A & B", or "A, B & others" when there are more than two photographers. */
export function photographers() {
  const names = [...new Set(photosFor(CONCEPT).map((p) => p.author))];
  if (names.length <= 2) return names.join(' & ');
  return `${names[0]}, ${names[1]} & others`;
}
