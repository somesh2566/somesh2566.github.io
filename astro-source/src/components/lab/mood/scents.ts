// Vessel's range for the "Say it in your own words" exhibit (key: mood).
// Plain data with type annotations only, so scripts/mood-build.mjs can import it with Node's type stripping.
// After changing any `phrases`, run `node scripts/mood-build.mjs` to rebuild the embeddings and the chip answers.

export type MoodScent = {
  id: string;
  no: string;
  name: string;
  family: string;
  /** One line under the name */
  line: string;
  /** The longer description in the product copy */
  description: string;
  notes: { top: string; heart: string; base: string };
  price: number;
  ml: number;
  /** Short mood phrases. The visitor's words are compared with these. */
  phrases: string[];
  /** bg, surface, ink, accent (+ liquid for the bottle) */
  palette: { bg: string; surface: string; ink: string; accent: string; liquid: string };
  /** CSS font stacks for the display name and the body copy */
  fonts: {
    display: string;
    body: string;
    displayWeight: number;
    displayStyle: 'normal' | 'italic';
    /** Letter spacing for the name, in em */
    tracking: number;
    /** Multiplier for the name size, so wide faces still fit */
    scale: number;
    upper?: boolean;
    /** Face for the one-line description (a real italic where the display face has none) */
    line: string;
    lineStyle: 'normal' | 'italic';
    lineWeight: number;
  };
  /** A photo from src/config/credits.ts */
  photo: { concept: string; name: string; position: string };
};

export const MOOD_SCENTS: MoodScent[] = [
  {
    id: 'grey-tide',
    no: '07',
    name: 'Grey Tide',
    family: 'Marine, mineral',
    line: 'Salt wind and a pale sky, for the walk you take to clear your head.',
    description:
      'A cold, bright marine. Sea spray and juniper first, then the clean bitterness of kelp and iris, drying down to grey amber and bleached driftwood. It smells like the air on a beach in January.',
    notes: { top: 'Sea spray, juniper', heart: 'Kelp, cold iris', base: 'Grey amber, driftwood' },
    price: 96,
    ml: 50,
    phrases: [
      'a winter beach',
      'salt wind on my face',
      'grey sea under a pale sky',
      'cold fresh sea air',
      'a windy coastline in winter',
      'waves breaking on a cold shore',
      'walking alone to clear my head',
      'misty morning on the coast',
      'an ocean breeze',
      'a stormy day at the seaside',
      'brisk, salty and clean',
    ],
    palette: { bg: '#dfe4e5', surface: '#cbd4d6', ink: '#17252c', accent: '#4c6a77', liquid: '#9fb7bf' },
    fonts: {
      display: "'Cormorant Garamond Variable', 'Cormorant Garamond', Georgia, serif",
      body: "'Jost Variable', 'Jost', system-ui, sans-serif",
      displayWeight: 340,
      displayStyle: 'normal',
      tracking: -0.01,
      scale: 1.12,
      line: "'Cormorant Garamond Variable', 'Cormorant Garamond', Georgia, serif",
      lineStyle: 'italic',
      lineWeight: 400,
    },
    photo: { concept: 'atelier-vela', name: 'coast-black-sand', position: '62% 50%' },
  },
  {
    id: 'ember-tea',
    no: '02',
    name: 'Ember Tea',
    family: 'Smoky, warm',
    line: 'Smoked tea and old paper, for cold evenings and long letters.',
    description:
      'Lapsang tea leaves smoked over pine, warmed with bergamot and black pepper. Underneath, benzoin and soft leather, like a reading chair that has been loved for years.',
    notes: { top: 'Bergamot, black pepper', heart: 'Smoked black tea', base: 'Benzoin, old leather' },
    price: 104,
    ml: 50,
    phrases: [
      'reading by candlelight',
      'old books in a quiet library',
      'a crackling fireplace',
      'smoky tea on a cold night',
      'a worn leather armchair',
      'writing letters late at night',
      'a cosy evening indoors',
      'warm and smoky',
      'an autumn evening by the fire',
      'the smell of old paper',
      'whisky in a dark study',
      'a snowed-in cabin in the woods',
    ],
    palette: { bg: '#21150e', surface: '#36241a', ink: '#f4e5cb', accent: '#d9914b', liquid: '#c67a35' },
    fonts: {
      display: "'Fraunces Variable', 'Fraunces', Georgia, serif",
      body: "'Newsreader Variable', 'Newsreader', Georgia, serif",
      displayWeight: 420,
      displayStyle: 'italic',
      tracking: -0.025,
      scale: 1,
      line: "'Fraunces Variable', 'Fraunces', Georgia, serif",
      lineStyle: 'italic',
      lineWeight: 380,
    },
    photo: { concept: 'maison-lumen', name: 'room-sunset-lamp', position: '30% 50%' },
  },
  {
    id: 'open-window',
    no: '05',
    name: 'Open Window',
    family: 'Green, floral',
    line: 'Blossom and clean linen, for the first morning you open every window.',
    description:
      'Neroli and green pear on a breeze, then pear blossom and freshly cut stems. It dries down to white musk and cotton left out in the sun, light enough to wear every day from March.',
    notes: { top: 'Neroli, green pear', heart: 'Pear blossom, cut stems', base: 'White musk, sun-dried linen' },
    price: 92,
    ml: 50,
    phrases: [
      'the first warm day of the year',
      'blossom in the spring sun',
      'sheets drying in a breeze',
      'fresh green stems',
      'opening the windows in April',
      'flowers on a bright morning',
      'light, soft and clean',
      'a garden waking up after winter',
      'new leaves and sunshine',
      'delicate white flowers',
      'fresh laundry',
      'a hopeful new beginning',
      'a bouquet of fresh white flowers',
    ],
    palette: { bg: '#f4f2e6', surface: '#e2e8cc', ink: '#2c3a1f', accent: '#6f8a3a', liquid: '#cfdc9c' },
    fonts: {
      display: "'Instrument Serif', Georgia, serif",
      body: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif",
      displayWeight: 400,
      displayStyle: 'normal',
      tracking: -0.02,
      scale: 1.08,
      line: "'Instrument Serif', Georgia, serif",
      lineStyle: 'italic',
      lineWeight: 400,
    },
    photo: { concept: 'atelier-vela', name: 'linen-white', position: '50% 40%' },
  },
  {
    id: 'salt-fig',
    no: '01',
    name: 'Salt Fig',
    family: 'Green, coastal',
    line: 'Ripe fig and salt on warm skin, for hot days and the walk back from the sea.',
    description:
      'Fig leaf crushed between the fingers, sea salt and a little cut grass. The heart is green fig, ripe but not sweet, resting on cedar and sun-bleached driftwood. Summer, bottled.',
    notes: { top: 'Fig leaf, sea salt', heart: 'Green fig, cut grass', base: 'Cedar, driftwood' },
    price: 96,
    ml: 50,
    phrases: [
      'a summer holiday in Greece',
      'hot sun on white walls',
      'warm skin after a swim',
      'ripe figs under a tree',
      'a long Mediterranean afternoon',
      'lunch by the sea in July',
      'sunshine and salt',
      'lazy summer days',
      'an island holiday',
      'a sunny terrace by the water',
      'warm, green and relaxed',
      'drinks on the beach at sunset',
    ],
    palette: { bg: '#f8f5ee', surface: '#e9e2d0', ink: '#0f2f6b', accent: '#5f7d32', liquid: '#8da562' },
    fonts: {
      display: "'DM Serif Display', Georgia, serif",
      body: "'Archivo Variable', 'Archivo', system-ui, sans-serif",
      displayWeight: 400,
      displayStyle: 'normal',
      tracking: -0.02,
      scale: 1,
      line: "'DM Serif Display', Georgia, serif",
      lineStyle: 'italic',
      lineWeight: 400,
    },
    photo: { concept: 'maison-lumen', name: 'terrace-lanterns', position: '40% 50%' },
  },
  {
    id: 'rose-ash',
    no: '03',
    name: 'Rose Ash',
    family: 'Floral, dry',
    line: 'A dry rose with a little smoke, for dinners that go on too late.',
    description:
      'Pink pepper opens onto rose absolute and powdery iris. Then cedar ash and soft suede take over, so the rose stays dark and dry, never sweet. Made for evenings out.',
    notes: { top: 'Pink pepper', heart: 'Rose absolute, iris', base: 'Cedar ash, suede' },
    price: 112,
    ml: 50,
    phrases: [
      'a romantic dinner for two',
      'red wine and roses',
      'a late night out',
      'dressing up for the evening',
      'a first date',
      'dancing until midnight',
      'elegant and seductive',
      'velvet and dark roses',
      'a glamorous night in the city',
      'a party that goes on too late',
      'falling in love',
    ],
    palette: { bg: '#2a1720', surface: '#43252f', ink: '#f6dfdc', accent: '#e39a9a', liquid: '#c4868a' },
    fonts: {
      display: "'Italiana', 'Didot', Georgia, serif",
      body: "'Cormorant Garamond Variable', 'Cormorant Garamond', Georgia, serif",
      displayWeight: 400,
      displayStyle: 'normal',
      tracking: 0.02,
      scale: 1,
      line: "'Cormorant Garamond Variable', 'Cormorant Garamond', Georgia, serif",
      lineStyle: 'italic',
      lineWeight: 500,
    },
    photo: { concept: 'maison-lumen', name: 'dinner-string-lights', position: '50% 50%' },
  },
  {
    id: 'wet-stone',
    no: '04',
    name: 'Wet Stone',
    family: 'Mineral, fresh',
    line: 'Cool stone and violet leaf, for the first hour after rain.',
    description:
      'Petrichor and lemon peel over wet stone, with violet leaf for a green edge. Vetiver and white musk keep it close and calm. Quiet, clean and a little grey, in the best way.',
    notes: { top: 'Petrichor, lemon peel', heart: 'Wet stone, violet leaf', base: 'Vetiver, white musk' },
    price: 96,
    ml: 50,
    phrases: [
      'a rainy Sunday at home',
      'the street after rain',
      'rain on warm pavement',
      'a grey city morning',
      'a walk in the rain',
      'cool, calm and quiet',
      'a minimal concrete room',
      'the smell of rain',
      'a slow, focused day',
      'a rainy afternoon',
      'clean and understated',
      'a quiet modern gallery',
    ],
    palette: { bg: '#272d30', surface: '#353d41', ink: '#e8eeee', accent: '#9cc5cc', liquid: '#8fb0ba' },
    fonts: {
      display: "'Jost Variable', 'Jost', system-ui, sans-serif",
      body: "'Jost Variable', 'Jost', system-ui, sans-serif",
      displayWeight: 300,
      displayStyle: 'normal',
      tracking: 0.12,
      scale: 0.7,
      upper: true,
      line: "'Jost Variable', 'Jost', system-ui, sans-serif",
      lineStyle: 'normal',
      lineWeight: 300,
    },
    photo: { concept: 'ossature', name: 'concrete-light', position: '50% 60%' },
  },
  {
    id: 'bitter-peel',
    no: '06',
    name: 'Bitter Peel',
    family: 'Citrus, sparkling',
    line: 'A cold spritz of blood orange, for mornings that need a push.',
    description:
      'Blood orange and pink grapefruit, squeezed and still fizzing. Bitter orange leaf and fresh ginger keep it sharp, and a little vetiver and amber stop it running off. Loud, bright, happy.',
    notes: { top: 'Blood orange, pink grapefruit', heart: 'Bitter orange leaf, ginger', base: 'Vetiver, amber' },
    price: 84,
    ml: 50,
    phrases: [
      'a burst of energy',
      'fresh citrus in the morning',
      'a cold spritz on a hot day',
      'something bright and happy',
      'fizzy and playful',
      'a summer party with friends',
      'waking up full of energy',
      'squeezing fresh oranges',
      'a sparkling drink',
      'zesty, loud and fun',
      'a happy colourful day',
    ],
    palette: { bg: '#ff5a2c', surface: '#ff7547', ink: '#1c0900', accent: '#ffe066', liquid: '#ffb347' },
    fonts: {
      display: "'Syne Variable', 'Syne', system-ui, sans-serif",
      body: "'Archivo Variable', 'Archivo', system-ui, sans-serif",
      displayWeight: 800,
      displayStyle: 'normal',
      tracking: -0.04,
      scale: 0.86,
      line: "'Syne Variable', 'Syne', system-ui, sans-serif",
      lineStyle: 'normal',
      lineWeight: 600,
    },
    photo: { concept: 'pop-fizz', name: 'citrus-spread', position: '50% 40%' },
  },
  {
    id: 'warm-crumb',
    no: '08',
    name: 'Warm Crumb',
    family: 'Gourmand, soft',
    line: 'Toast, brown butter and a little spice, for slow mornings in the kitchen.',
    description:
      'Toasted rice and cardamom, then brown butter and oat milk, settling into tonka and creamy sandalwood. Soft and edible without being sugary, like bread still warm from the oven.',
    notes: { top: 'Toasted rice, cardamom', heart: 'Brown butter, oat milk', base: 'Tonka, sandalwood' },
    price: 98,
    ml: 50,
    phrases: [
      'fresh bread from the oven',
      'a cosy kitchen',
      'a slow Sunday breakfast',
      'baking at the weekend',
      'warm and comforting',
      'vanilla and brown sugar',
      'a bakery early in the morning',
      'something sweet and soft',
      'a big hug in a warm jumper',
      'cinnamon toast',
      'coffee and pastries',
    ],
    palette: { bg: '#f0e2c7', surface: '#e3cca4', ink: '#45240d', accent: '#a85a22', liquid: '#d9a25e' },
    fonts: {
      display: "'Newsreader Variable', 'Newsreader', Georgia, serif",
      body: "'Archivo Variable', 'Archivo', system-ui, sans-serif",
      displayWeight: 500,
      displayStyle: 'italic',
      tracking: -0.035,
      scale: 1.02,
      line: "'Newsreader Variable', 'Newsreader', Georgia, serif",
      lineStyle: 'italic',
      lineWeight: 400,
    },
    photo: { concept: 'grain-and-ground', name: 'bread-loaf', position: '50% 55%' },
  },
];

/** The three suggestion chips. Their answers are precomputed at build time, so they work before the model loads. */
export const MOOD_CHIPS = ['A cold walk by the sea', 'Candlelight and old books', 'First warm day of spring'];

export const MOOD_DIMS = 384;
