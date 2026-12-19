// Noise Works' AI photos (sleeve-1 ... sleeve-6, shop-crates, shop-front, gig-room, turntable): <img> attributes,
// or null until the owner supplies them. Every section is composed to look finished either way.
import { aiImg } from '../../../config/ai-images';

export const nwImg = (name: string, sizes: string) => aiImg('noise-works', name, sizes);
