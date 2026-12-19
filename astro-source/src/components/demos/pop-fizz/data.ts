// Pop Fizz product data (fictional brand). Shared by the Astro markup and the cart script.
export type Flavour = {
  id: 'cherry' | 'yuzu' | 'lime' | 'orange' | 'grape' | 'berry';
  name: string;
  note: string;
  body: string; // can colour (softened brand set, all at a similar lightness so no flavour shouts over another)
  tint: string; // pale backdrop that matches the can photo's background
};

export const flavours: Flavour[] = [
  { id: 'cherry', name: 'Cherry Riot', note: 'Dark cherry, squeeze of lime', body: '#EE7393', tint: '#FADCE3' },
  { id: 'yuzu', name: 'Yuzu Zing', note: 'Sharp yuzu, white peach', body: '#F2CF5B', tint: '#FAF0C8' },
  { id: 'lime', name: 'Lime Rave', note: 'Lime, mint, a pinch of salt', body: '#9BD06C', tint: '#DFF1CF' },
  { id: 'orange', name: 'Blood Orange Bop', note: 'Blood orange, pink grapefruit', body: '#F39A62', tint: '#FCE0CD' },
  { id: 'grape', name: 'Grape Static', note: 'Concord grape, blackcurrant', body: '#A991DE', tint: '#E8E0F7' },
  { id: 'berry', name: 'Ice Berry', note: 'Raspberry, blueberry, cold', body: '#7FC3E3', tint: '#D8EEF8' },
];

export const packs = [
  { size: 4, price: 9 },
  { size: 12, price: 24 },
  { size: 24, price: 44 },
] as const;

export const FREE_SHIPPING = 35;
export const MIX_SIZE = 12;
export const MIX_PRICE = 24;

export const money = (n: number) => `$${n.toFixed(2).replace(/\.00$/, '')}`;

// sizes for the hero pit photo (glass cubes), shared by the <img> and its preload link so they pick the same file
export const PIT_SIZES = '(max-width: 860px) 92vw, 46vw';
