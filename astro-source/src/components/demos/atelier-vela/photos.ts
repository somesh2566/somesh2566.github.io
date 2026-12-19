// Images for this concept. Owner-supplied AI photographs (src/config/ai-images.ts) when present,
// otherwise the real Unsplash photos in src/config/credits.ts.
import { photo, photosFor } from '../../../config/credits';
import { aiImg } from '../../../config/ai-images';
import type { Look } from './looks';

const CONCEPT = 'atelier-vela';

/** Attributes for a responsive <img>: 800w/1600w srcset, intrinsic size (no layout shift). Add alt/loading yourself. */
export function img(name: string, sizes: string) {
  const p = photo(CONCEPT, name);
  return { src: p.src800, srcset: `${p.src800} 800w, ${p.src1600} 1600w`, sizes, width: p.width, height: p.height };
}

/** An owner-supplied photograph, or null until it arrives. */
export function ai(name: string, sizes: string) {
  return aiImg(CONCEPT, name, sizes);
}

/** The picture of a look: its photograph when supplied, otherwise the cloth or workshop photo behind it. */
export function lookImg(l: Look, sizes: string) {
  const shot = ai(l.photo, sizes);
  if (shot) return { attrs: shot, alt: l.alt, real: true, pos: '50% 35%' };
  return { attrs: img(l.fallback, sizes), alt: l.fallbackAlt, real: false, pos: l.fallbackPos ?? '50% 50%' };
}

/** The cover of Issue 07 (the page's LCP image): the owner's cover photograph, or the cliffs it was shot on. */
export const coverSizes = '(max-width: 760px) 88vw, (max-width: 1100px) 40vw, 36vw';
export function coverImg() {
  const coverAi = ai('cover-issue-07', coverSizes);
  return { coverAi, cover: coverAi ?? img('coast-cliff', coverSizes) };
}

/** True once the owner has supplied the look photographs. */
export const hasLookPhotos = () => !!ai('look-harbour-coat', '1px');

/** Short credit names: "A & B", or "A, B & others" when there are more than two photographers. */
export function photographers() {
  const names = [...new Set(photosFor(CONCEPT).map((p) => p.author))];
  if (names.length <= 2) return names.join(' & ');
  return `${names[0]}, ${names[1]} & others`;
}
