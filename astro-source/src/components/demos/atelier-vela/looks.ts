// Issue 07, "The Salt Year": the six looks, shared by the lookbook and the shop pages.
export type Look = {
  n: number;
  name: string;
  piece: string; // the shoppable piece
  cloth: string;
  caption: string;
  price: number; // EUR
  page: number; // page in the issue
  plate: string; // plate background
  plateInk: string; // text colour on the plate
  sizes: string[];
  photo: string; // owner-supplied photograph (AI-PROMPTS.md), 4:5, garment on a dress form
  alt: string; // alt text for that photograph
  fallback: string; // real photo shown until it arrives: the cloth or the making behind the look
  fallbackAlt: string;
  fallbackPos?: string; // object-position for the fallback crop
};

export const looks: Look[] = [
  {
    n: 1,
    name: 'The Harbour Coat',
    piece: 'Harbour coat',
    cloth: 'Boiled wool, undyed oat',
    caption: 'Cut from one piece of boiled wool, so no seam sits where the wind hits. It took 41 hours to pattern.',
    price: 690,
    page: 14,
    plate: '#2E2A6B',
    plateInk: '#F5EFE6',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    photo: 'look-harbour-coat',
    alt: 'A long undyed oat boiled-wool coat with a wide turned-up collar, on a dress form by a window.',
    fallback: 'linen-swirl',
    fallbackAlt: 'Undyed oat cloth folded into a loose swirl.',
    fallbackPos: '50% 50%',
  },
  {
    n: 2,
    name: 'Low Tide',
    piece: 'Low tide slip dress',
    cloth: 'Bias-cut washed silk, coral',
    caption: 'A slip cut on the bias so it moves like water going out. Wear it over a knit when the light goes.',
    price: 420,
    page: 18,
    plate: '#F5EFE6',
    plateInk: '#1E1B4B',
    sizes: ['XS', 'S', 'M', 'L'],
    photo: 'look-low-tide',
    alt: 'A coral bias-cut silk slip dress falling in soft folds to the ankle, on a dress form.',
    fallback: 'linen-white',
    fallbackAlt: 'Soft white cloth falling in folds, close up.',
    fallbackPos: '50% 40%',
  },
  {
    n: 3,
    name: 'Rope Knit, Deck Trousers',
    piece: 'Rope knit jumper',
    cloth: 'Hand-cabled merino, cream',
    caption: 'Four cables, knitted by hand in eleven days. The trousers are cotton drill, wide enough for a deck.',
    price: 380,
    page: 22,
    plate: '#F59E8B',
    plateInk: '#1E1B4B',
    sizes: ['S', 'M', 'L', 'XL'],
    photo: 'look-rope-knit',
    alt: 'A cream hand-cabled jumper over wide navy deck trousers, on a dress form.',
    fallback: 'atelier-spools',
    fallbackAlt: 'Spools of thread on small wooden stools in a workshop window.',
    fallbackPos: '48% 55%',
  },
  {
    n: 4,
    name: 'The Salt Cape',
    piece: 'Salt cape',
    cloth: 'Waxed cotton, slate',
    caption: 'Our namesake piece. One side falls straight, the other catches the wind like a sail.',
    price: 560,
    page: 26,
    plate: '#E9E1D3',
    plateInk: '#1E1B4B',
    sizes: ['One size'],
    photo: 'look-salt-cape',
    alt: 'A short slate-grey waxed cotton cape with a stand collar and horn toggles, on a dress form.',
    fallback: 'linen-grey',
    fallbackAlt: 'Grey cloth in deep folds, every thread visible.',
    fallbackPos: '50% 50%',
  },
  {
    n: 5,
    name: 'Net Pleats',
    piece: 'Net pleat skirt',
    cloth: 'Pressed wool, harbour blue',
    caption: 'Twenty-two pleats, pressed by hand, folded like the nets drying on the wall at Porto Vela.',
    price: 340,
    page: 30,
    plate: '#F5EFE6',
    plateInk: '#1E1B4B',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    photo: 'look-net-pleats',
    alt: 'A long harbour-blue pressed-wool skirt with deep pleats and a white cotton shirt, on a dress form.',
    fallback: 'atelier-mannequins',
    fallbackAlt: 'Dress forms in a sewing workshop.',
    fallbackPos: '22% 60%',
  },
  {
    n: 6,
    name: 'The Lantern Gown',
    piece: 'Lantern gown',
    cloth: 'Silk faille, sea glass',
    caption: 'The last look of the issue, for the last night of the year. Sleeves full of air, hem to the floor.',
    price: 980,
    page: 34,
    plate: '#2E2A6B',
    plateInk: '#F5EFE6',
    sizes: ['XS', 'S', 'M', 'L'],
    photo: 'look-lantern-gown',
    alt: 'A full-length pale sea-glass green silk faille gown with full sleeves, on a dress form.',
    fallback: 'coast-driftwood',
    fallbackAlt: 'Bleached driftwood on a stony beach under a heavy grey sky.',
    fallbackPos: '38% 60%',
  },
];

export const pad = (n: number) => String(n).padStart(2, '0');
export const eur = (n: number) => `€${n.toLocaleString('en-IE')}`;
