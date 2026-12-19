// Tomorrow morning's menu. Prices in GBP. soldOutBy11 marks what usually goes before 11.
// photo: the AI menu shoot name, an Unsplash fallback (only where one honestly shows the item) and alt text.
export type Item = { id: string; name: string; note: string; price: number; soldOutBy11?: boolean; photo?: { ai: string; fallback?: string; alt: string } };
export type Category = { id: string; name: string; hand: string; items: Item[] };

export const menu: Category[] = [
  {
    id: 'loaves',
    name: 'Loaves',
    hand: 'out of the oven from 6:15',
    items: [
      { id: 'country', name: 'Country sourdough', note: 'Two-day ferment, dark crust, 900 g', price: 5.2, photo: { ai: 'menu-country-sourdough', fallback: 'bread-loaf', alt: 'A round country sourdough loaf with a deep golden, cracked crust' } },
      { id: 'rye', name: 'Seeded rye', note: 'Sunflower, flax and rye from Halden Farm', price: 5.8, photo: { ai: 'menu-seeded-rye', alt: 'A dark seeded rye loaf baked in a tin, sliced, seeds on the crust' } },
      { id: 'spelt', name: 'Spelt and honey tin', note: 'Soft crumb, made for toast', price: 4.9 },
      { id: 'baguette', name: 'Baguette', note: 'Shaped by hand, baked every hour until 10', price: 2.4, soldOutBy11: true },
    ],
  },
  {
    id: 'pastries',
    name: 'Pastries',
    hand: 'laminated the night before',
    items: [
      { id: 'croissant', name: 'Butter croissant', note: 'Three days from dough to shelf', price: 2.6, soldOutBy11: true, photo: { ai: 'menu-butter-croissant', fallback: 'croissant-tray', alt: 'Butter croissants with crisp, shiny layers' } },
      { id: 'cardamom', name: 'Cardamom bun', note: 'Knotted by hand, sugar and crushed pods', price: 3.1, soldOutBy11: true, photo: { ai: 'menu-cardamom-bun', alt: 'Three twisted cardamom buns topped with pearl sugar' } },
      { id: 'painchoc', name: 'Pain au chocolat', note: 'Two bars of dark chocolate', price: 2.9 },
      { id: 'danish', name: 'Poached pear danish', note: 'This week’s fruit, with vanilla custard', price: 3.4 },
    ],
  },
  {
    id: 'savoury',
    name: 'Something savoury',
    hand: 'ready from 9',
    items: [
      { id: 'scone', name: 'Cheese and onion scone', note: 'Mature cheddar, spring onion', price: 3.2 },
      { id: 'focaccia', name: 'Focaccia slab', note: 'Rosemary, sea salt, a lot of olive oil', price: 3.8, photo: { ai: 'menu-focaccia-slab', alt: 'A dimpled slab of focaccia with olive oil, rosemary and flaky salt' } },
      { id: 'tart', name: 'Leek and gruyère tart', note: 'Butter pastry, one slice', price: 4.5, photo: { ai: 'menu-leek-tart', alt: 'A leek and gruyère tart with a golden pastry edge, one slice taken out' } },
    ],
  },
];

export const slots = ['7:00', '7:30', '8:00', '8:30', '9:00', '9:30', '10:00', '10:30', '11:00', '12:00'];

export const gbp = (n: number) => `£${n.toFixed(2)}`;
