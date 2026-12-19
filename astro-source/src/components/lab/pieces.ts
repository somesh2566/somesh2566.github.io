// The lab's wall labels. Order here = numbering on the page (numbers run on through both groups).
// `match` is the kind of business shown in the hero list; `does` is what it does for that business's customers.
export type Piece = {
  id: string;
  group: 'new' | 'proven';
  name: string;
  match: string;
  goodFor: string;
  does: string;
  reducedNote: string;
};

export const groups = [
  {
    id: 'new',
    title: 'New in the lab',
    lede: 'All seven run live on this page, on your own device. The heavy ones wait for your click before they download anything.',
  },
  {
    id: 'proven',
    title: 'Proven, still worth it',
    lede: 'Four we have shipped before and would ship again, because they help customers decide.',
  },
] as const;

export const pieces: Piece[] = [
  {
    id: 'walk-around', group: 'new', name: 'A room you can walk around', match: 'A hotel, venue or showroom',
    goodFor: 'Hotels, venues, galleries, showrooms and property: places people want to see before they come.',
    does: 'A room in real 3D that visitors move around in the browser. They look behind the chair and up at the lamp, so they arrive already knowing the room. This one is built from photo-scanned furniture; a room filmed on a phone works the same way.',
    reducedNote: 'Motion is reduced, so the view only moves when you drag it.',
  },
  {
    id: 'hand-control', group: 'new', name: 'Turn it with your hand', match: 'A product launch',
    goodFor: 'Product launches, shop-window screens and trade-show stands.',
    does: 'Visitors hold up a hand and the product turns with it, without touching the screen; a pinch brings it closer. The camera picture never leaves their device. It is the kind of moment people show a friend.',
    reducedNote: 'Motion is reduced, so the product only turns when you move it.',
  },
  {
    id: 'particle-product', group: 'new', name: 'A million points of light', match: 'A brand launching something new',
    goodFor: 'Launches, perfume and drinks brands, tech products: anything with a reveal.',
    does: 'The product builds itself out of up to a million glowing points as the visitor scrolls, and scatters where they touch it. A launch that feels like an event, drawn live by the visitor’s own graphics chip.',
    reducedNote: 'Motion is reduced, so the product appears fully formed and stays still.',
  },
  {
    id: 'living-fabric', group: 'new', name: 'Fabric you can touch', match: 'A fashion or home-linen brand',
    goodFor: 'Fashion labels, linen and curtain makers, upholsterers.',
    does: 'Customers grab the cloth and let it fall. Linen swings slowly, silk ripples, wool hangs heavy, so they feel the weight of a fabric before they order a swatch.',
    reducedNote: 'Motion is reduced, so the cloth hangs still until you pull it.',
  },
  {
    id: 'depth-photo', group: 'new', name: 'A photo with real depth', match: 'Any brand with good photography',
    goodFor: 'Hotels, restaurants, travel and property: any brand whose photographs already sell.',
    does: 'A flat photograph opens into real depth as the visitor tilts their phone or moves the mouse, so the view feels like a window rather than a picture. It works from the photos you already have.',
    reducedNote: 'Motion is reduced, so the photograph stays still until you drag it or use the arrow keys.',
  },
  {
    id: 'mood-match', group: 'new', name: 'Say it in your own words', match: 'A shop with many products',
    goodFor: 'Fragrance, candle, tea and gift shops: anywhere customers know the feeling they want but not the product name.',
    does: 'Visitors describe what they are after, like “a cold walk by the sea”, and the page restyles itself around the product that fits. A compact AI model runs inside their own browser, so nothing they type is sent anywhere.',
    reducedNote: 'Motion is reduced, so the page changes without transitions.',
  },
  {
    id: 'in-your-room', group: 'new', name: 'See it in your room', match: 'Furniture, decor or gifts',
    goodFor: 'Furniture, lighting, decor, perfume and gifts: things people want to see at home before they buy.',
    does: 'On a phone, the product steps out of the page and stands on the customer’s own table at its real size. There is no app to install.',
    reducedNote: 'Nothing here moves on its own.',
  },
  {
    id: 'list-to-detail', group: 'proven', name: 'List to detail', match: 'A bakery or a menu',
    goodFor: 'Bakeries, restaurant menus, property listings and small shops.',
    does: 'Picking an item lifts its photo straight out of the list into a full view, so customers never lose their place while they browse. Back takes them exactly where they were.',
    reducedNote: 'Motion is reduced, so the view switches instantly.',
  },
  {
    id: 'liquid-image', group: 'proven', name: 'Liquid image', match: 'A pool, spa or swim label',
    goodFor: 'Pools, spas, swimwear and drinks: anything that should feel cool and wet.',
    does: 'The water ripples where the visitor touches it. The photo stops being a picture and becomes a place they want to step into.',
    reducedNote: 'Motion is reduced, so you see the still photograph.',
  },
  {
    id: 'before-after', group: 'proven', name: 'Before and after', match: 'A renovator or retoucher',
    goodFor: 'Renovators, landscapers, cleaners, photographers and retouchers.',
    does: 'Customers drag the divider themselves and see the difference your work makes. Proof they check with their own hand beats any claim in a headline.',
    reducedNote: 'Nothing moves on its own here; the divider follows your hand and keys exactly.',
  },
  {
    id: 'site-quiz', group: 'proven', name: 'Site quiz', match: 'Anyone selling packages',
    goodFor: 'Any business that sells a few packages, plans or treatments.',
    does: 'Three quick questions and the visitor leaves with the option that suits them and its price, ready to book instead of comparing tabs.',
    reducedNote: 'Nothing here moves, so it works the same with reduced motion.',
  },
];
