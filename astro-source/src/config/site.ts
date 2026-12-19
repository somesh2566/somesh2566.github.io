// Single source of truth for the studio's identity and the showroom.
// Rename the studio, change contact details or prices here only.

export const studio = {
  name: 'Refract',
  tagline: 'Websites in every register',
  description:
    'Refract designs and builds fast, distinctive websites: immersive 3D, editorial, e-commerce, SaaS and high-converting landing pages.',
  url: 'https://somesh2566.github.io', // GitHub Pages user site
  email: '', // empty hides every email link. Set a real address to show it.
  formLive: false, // false: the contact form says it does not send yet (GitHub Pages cannot receive form posts)
  whatsapp: '', // e.g. '919876543210' (country code, no +). Empty hides the WhatsApp button.
  city: 'Remote, worldwide',
};

export type Demo = {
  slug: string;
  name: string;
  industry: string;
  style: string;
  techniques: string[];
  // Colours used for the showroom preview swatch on the home page
  swatch: { bg: string; ink: string; accent: string };
  previewFont: string; // CSS font-family stack for the preview
  // The narrative shown after each concept (fictional brand): what the founder told us, why they started, what we heard
  // underneath, why the design looks the way it does, and the review we would design for. No technical build detail.
  story: {
    heard: string;
    motive: string;
    insight: string;
    why: { thing: string; reason: string }[];
    customer: string;
  };
};

export const demos: Demo[] = [
  {
    slug: 'maison-lumen',
    name: 'Maison Lumen',
    industry: 'Boutique hotel',
    style: 'Quiet luxury, cinematic scroll',
    techniques: ['Day to night scroll', 'Concierge-style booking bar', 'Room chapters'],
    swatch: { bg: '#E9E3D8', ink: '#2A2622', accent: '#8C6A43' },
    previewFont: "'Italiana', serif",
    story: {
      heard: 'Our guests come for the silence. Every booking site makes us look loud.',
      motive: 'The founders restored an old signal house above the sea as a place to do nothing for a few days: fourteen rooms, no conference hall, no buffet.',
      insight: 'Luxury here is time. The site should slow people down before it asks for anything.',
      why: [
        { thing: '"Maison" in spaced capitals over "Lumen", with one lit dot.', reason: 'A mark set only in type reads old-world and quiet, and the dot is the lamp in the signal tower the hotel is named for.' },
        { thing: 'Booking as a slim bar on the photograph, not a floating card.', reason: 'Dates are asked for the way a concierge would ask, so the form feels like part of the place, not a booking engine.' },
        { thing: 'Dates written as "Fri 11 Jun" instead of form boxes.', reason: 'The closed form reads like a reservation note, while the calendar still opens in one tap.' },
        { thing: 'One view of the house, from dawn to night, as you scroll.', reason: 'The house never moves and only the light changes, which is the whole promise of a slow stay.' },
        { thing: 'Stone and night navy, with no accent colour.', reason: 'Restraint is the luxury signal; the sea and the light supply the colour.' },
      ],
      customer: 'We booked two nights and stayed five. The website was the first thing that made us slow down, and the hotel kept that promise.',
    },
  },
  {
    slug: 'vessel',
    name: 'Vessel',
    industry: 'Fragrance e-commerce',
    style: 'Scent finder and 3D configurator',
    techniques: ['Scent finder', 'Real-time 3D glass bottle', 'Readable engraving close-up'],
    swatch: { bg: '#DCE3E1', ink: '#16302B', accent: '#C9A227' },
    previewFont: "'Fraunces Variable', serif",
    story: {
      heard: 'People buy perfume for the bottle as much as the scent, and they want it to feel like theirs.',
      motive: 'A glassblower and a perfumer opened one small studio so every bottle could be blown, filled and engraved by the same two pairs of hands.',
      insight: 'People are buying a feeling first and a bottle second. Help them find the scent, then let them hold the bottle before they pay.',
      why: [
        { thing: 'The name first, large, in a perfumer\'s serif.', reason: 'A perfume house sells on its name, so that is what you read before anything else.' },
        { thing: '"What do you want to smell like?" before the bottle.', reason: 'People know how they want to feel long before they know perfume words, so the feeling picks the scent.' },
        { thing: 'The bottle on a stone column, lit from behind.', reason: 'That is how a studio photographs glass: it grounds the bottle and lets the perfume glow.' },
        { thing: 'The engraving read up close, with a flat preview beside it.', reason: 'An engraving you cannot read is not worth paying for, so you see exactly what will be cut.' },
        { thing: 'A logo that takes the colour of your chosen scent.', reason: 'A small detail that makes the bottle feel like yours before you buy it.' },
      ],
      customer: 'I don\'t know perfume words. I picked how I wanted to feel, it suggested Salt Fig, and I watched my initials appear on the bottle before I paid.',
    },
  },
  {
    slug: 'fieldnote',
    name: 'Fieldnote',
    industry: 'B2B SaaS',
    style: 'Bento grid, interactive product tour',
    techniques: ['Live product demo', 'Monthly / annual pricing', 'Feature bento'],
    swatch: { bg: '#F4F6FB', ink: '#121A33', accent: '#4F5BFF' },
    previewFont: "'Onest Variable', sans-serif",
    story: {
      heard: "Our demo calls convert. Our homepage doesn't. Nobody gets the product until they see it.",
      motive: 'Two researchers kept losing customer interviews in scattered documents, so they built the tool they wanted and started selling it to product teams.',
      insight: 'Show the product working in the first screen, not a picture of it.',
      why: [
        { thing: 'A logo made of transcript lines, one highlighted.', reason: 'It shows what the product does, finding the line worth keeping, instead of a generic app icon.' },
        { thing: 'The name set large above one plain claim.', reason: 'Visitors learn who it is and what it does in one glance, then see it working right below.' },
        { thing: 'A live product tour in the first screen.', reason: 'People understand software by using it, so the homepage does the demo call\'s job.' },
        { thing: 'One filled button, with the demo as a text link.', reason: 'One clear next step for those ready, and a quieter path for those who want to talk first.' },
        { thing: 'Pricing that switches between monthly and yearly in place.', reason: 'Buyers compare plans without leaving the page or doing sums.' },
      ],
      customer: 'I understood the product in the first minute without booking a demo. I tried it right there on the homepage.',
    },
  },
  {
    slug: 'ossature',
    name: 'Ossature',
    industry: 'Architecture practice',
    style: 'Quiet monograph, Swiss grid',
    techniques: ['Monograph-style project list', 'Full project views', 'Subtle lens on photos'],
    swatch: { bg: '#F3F2EF', ink: '#171716', accent: '#D4241B' },
    previewFont: "'Familjen Grotesk Variable', sans-serif",
    story: {
      heard: 'We design buildings with nothing extra. Our old website had everything extra.',
      motive: 'Three architects started a practice to build calm public buildings, libraries, baths and schools, that last a hundred years and need nothing added.',
      insight: 'The buildings are the argument. Show them large, keep the grid quiet and let clients judge the work, not the website.',
      why: [
        { thing: 'The name set across the full width, like an inscription.', reason: 'A practice that builds public buildings signs its work, so the name is the first thing you read.' },
        { thing: 'Ink on concrete, with red only in the logo.', reason: 'The buildings and their materials carry the colour, the way the best practices let the work speak.' },
        { thing: 'Projects in unequal pairs, like a printed monograph.', reason: 'Each building gets room to breathe, instead of shrinking into a grid of cards.' },
        { thing: 'Three numbers up front: founded, architects, buildings.', reason: 'A council or a school board sees scale and track record before they read a word.' },
        { thing: 'Plans and drawings beside every photograph.', reason: 'That is how architects present to a client, so the site feels like their own presentation.' },
      ],
      customer: 'We shortlisted them for our new library from the website alone. Every project said where it was, how big it was and how it was built.',
    },
  },
  {
    slug: 'noise-works',
    name: 'Noise Works',
    industry: 'Independent record label and shop',
    style: 'Calm record-crate catalogue',
    techniques: ['Typeset sleeve series', 'Format picker and bag', 'Crate-divider shop guide'],
    swatch: { bg: '#F1EEE6', ink: '#1C2230', accent: '#F2D257' },
    previewFont: "'Archivo Variable', sans-serif",
    story: {
      heard: 'We put out records by the bands who play our back room. The site should feel like flipping through our crates.',
      motive: 'Two DJs opened a record shop on a side street, then started pressing records for the local bands who played in the back room.',
      insight: 'People come to discover music, not to be shouted at. Let the records bring the colour and keep everything else calm.',
      why: [
        { thing: 'The "o" in the name is a record.', reason: 'One glance tells you this is about records, and its label keeps the old Noise Works sound wave.' },
        { thing: 'The name set huge on calm paper.', reason: 'The brand is loud in one place only, so nothing else needs to shout and nothing strains the eyes.' },
        { thing: 'Every sleeve in its own colours.', reason: 'The records bring the colour, like a label\'s house style, while the page around them stays quiet.' },
        { thing: 'The back cover beside the buy button.', reason: 'A real record shows its tracklist on the back, so you know what you are buying before you add it.' },
        { thing: 'Crate dividers to show the shop.', reason: 'The shop is explained with a record shop\'s own furniture, not with stock icons.' },
        { thing: 'Gigs in the one dark section.', reason: 'It feels like walking into the back room at night, and the dates stay easy to scan.' },
      ],
      customer: 'I came for one record, listened to three more right there and bought tickets for Friday.',
    },
  },
  {
    slug: 'bright-smile',
    name: 'Bright Smile Dental',
    industry: 'Dental clinic',
    style: 'Conversion-first landing page',
    techniques: ['Before and after slider', 'Honest cost estimator', 'Booking in two taps + WhatsApp'],
    swatch: { bg: '#FFFFFF', ink: '#0B3B4A', accent: '#14B8A6' },
    previewFont: "'Figtree Variable', sans-serif",
    story: {
      heard: 'Most of our patients are nervous, and they compare three clinics on their phone late at night.',
      motive: 'The practice was opened by a dentist who had watched nervous patients put off treatment for years because nobody told them the price or what it would feel like.',
      insight: 'Answer the fear and the price before they have to ask.',
      why: [
        { thing: 'The practice name set large before anything else.', reason: 'A nervous patient first needs to know who this is and that it is a real, local practice.' },
        { thing: 'A simple smile-and-spark mark in deep teal.', reason: 'Friendly without being childish, and clear even at the size of a browser tab.' },
        { thing: 'A calm waiting-room photograph in the first screen.', reason: 'The first picture should lower anxiety, never show a close-up of a mouth.' },
        { thing: 'One line per reassurance.', reason: 'Anxious readers scan late at night on a phone, so each worry is answered in a single line.' },
        { thing: 'Prices and the estimator shown before booking.', reason: 'The two questions every patient has, the fear and the cost, are answered before they have to ask.' },
      ],
      customer: 'I booked at midnight in two taps. I knew the price before I arrived, and nobody made me feel bad about waiting so long.',
    },
  },
  {
    slug: 'atelier-vela',
    name: 'Atelier Vela',
    industry: 'Fashion label',
    style: 'Editorial magazine, kinetic type',
    techniques: ['Split-text headlines', 'Horizontal pinned lookbook', 'Variable-width type'],
    swatch: { bg: '#1E1B4B', ink: '#F5EFE6', accent: '#F59E8B' },
    previewFont: "'Cormorant Garamond Variable', serif",
    story: {
      heard: 'Our collections are stories. Product grids make them look like stock.',
      motive: 'A tailor from a fishing town makes a few garments a season from undyed wool and silk, and releases each collection as an issue of its own magazine.',
      insight: 'Treat each collection like an issue of a magazine.',
      why: [
        { thing: 'The brand and how it sells come before the magazine.', reason: 'The first lines say what you can buy and how each collection is released, so nobody is lost.' },
        { thing: 'The new issue shown as a real printed cover.', reason: 'The idea that each collection is a magazine issue is understood at a glance, without reading.' },
        { thing: 'A coral sail for a logo.', reason: 'Vela means sail, and coral is the only colour the label adds to its undyed cloth.' },
        { thing: 'Photographs full bleed on the left page, words on the right.', reason: 'Each look is laid out like a magazine spread, so the clothes feel edited, not stocked.' },
        { thing: 'A lookbook you scroll sideways.', reason: 'Turning through the looks feels like turning pages, which is the whole idea of the label.' },
      ],
      customer: 'It felt like reading a magazine, not shopping. I knew who made the coat and why before I saw the price.',
    },
  },
  {
    slug: 'grain-and-ground',
    name: 'Grain & Ground',
    industry: 'Artisan bakery',
    style: 'Warm, photographic, hand-touched',
    techniques: ['Order-ahead menu', 'Day-at-the-bakery timeline', 'Handwritten margin notes'],
    swatch: { bg: '#F4EFE6', ink: '#2A2420', accent: '#2F4F3E' },
    previewFont: '\'Fraunces Variable\', serif',
    story: {
      heard: 'Everything here is made by hand at 4am. Our website feels like a franchise.',
      motive: 'A baker left a hotel kitchen to open one small bakery on Mill Lane, baking everything from 4am in a stone deck oven.',
      insight: 'Let people see the bread, the hands and the early morning, and make ordering as quick as the queue.',
      why: [
        { thing: 'A bottle-green loaf with one score line for a logo.', reason: 'It is the shopfront colour, and a single score on a round loaf is how a baker signs their bread.' },
        { thing: 'The name first, with the bread running off the edge of the screen.', reason: 'You know whose bakery this is, and you see the bread big, before anything else.' },
        { thing: 'A real photograph wherever there is food.', reason: 'You are choosing tomorrow\'s breakfast, so you should see the real thing.' },
        { thing: 'Handwriting only in the margins.', reason: 'It keeps the made-by-hand feeling without drawings standing in for the bread.' },
        { thing: 'Oat paper and bottle green instead of brown.', reason: 'It feels fresher and more refined while staying warm, like walking in at 7am.' },
      ],
      customer: 'I order on the walk to work and my loaf is waiting, still warm. The site looks the way the shop smells.',
    },
  },
  {
    slug: 'pop-fizz',
    name: 'Pop Fizz',
    industry: 'Soda brand, D2C shop',
    style: 'Playful, sticker-pop',
    techniques: ['Flingable stickers', 'Mixed-pack builder', 'Quick-add shop grid'],
    swatch: { bg: '#DDF1F6', ink: '#2A1740', accent: '#EC6BA2' },
    previewFont: "'Bagel Fat One', sans-serif",
    story: {
      heard: 'Our drinkers are nineteen. They screenshot everything.',
      motive: 'Two friends wanted a soda that tastes loud without the sugar, so they made six flavours from real fruit and sell them straight to fans.',
      insight: 'Make every scroll worth a screenshot, and every can one tap from the cart.',
      why: [
        { thing: 'One pink for every button, and the six flavours as soft tints.', reason: 'You always know what to tap, and six loud flavours sit together without fighting.' },
        { thing: 'Bubbles in place of the dot on the i.', reason: 'The fizz lives inside the name, so the logo stays simple and still says soda.' },
        { thing: 'Stickers made of type, shapes and real fruit.', reason: 'The fun stays, and nothing drawn pretends to be a real can or a real fruit.' },
        { thing: 'Sugar shown as teaspoons.', reason: 'Grams are exact, but teaspoons are what people picture, so the difference lands in two seconds.' },
        { thing: 'A calm plum footer as the only dark area.', reason: 'It closes the page quietly and keeps shop, help, socials and the newsletter easy to find.' },
      ],
      customer: 'I screenshotted the flavour page for the group chat, and we split a mixed pack before the lecture ended.',
    },
  },
  {
    slug: 'tidewatch',
    name: 'Tidewatch',
    industry: 'Research & data story',
    style: 'Interactive data scrollytelling',
    techniques: ['Charts that build as you read', 'What-happens-next slider', 'Accessible data tables'],
    swatch: { bg: '#04263A', ink: '#E6F4F1', accent: '#4FD1C5' },
    previewFont: "'Newsreader Variable', serif",
    story: {
      heard: 'Our research matters, but nobody reads a sixty-page PDF.',
      motive: 'A small ocean institute spent ten years measuring coastal water temperatures, and wanted the public, not only other scientists, to see what they found.',
      insight: 'Let people find the finding themselves.',
      why: [
        { thing: 'Labels kept in their own lanes, never on the data.', reason: 'Readers can trust what they see, and nothing overlaps even on a small phone.' },
        { thing: 'One idea per step as you scroll.', reason: 'The threshold, the decade averages and the record each get their own moment, so readers find the pattern themselves.' },
        { thing: 'The projection grows out of the last measurement.', reason: 'The future visibly continues the record, and the uncertainty widens from that point.' },
        { thing: 'A real shoreline filmed from above, moving with your scroll.', reason: 'The data is about a place, so the story starts in that place.' },
        { thing: 'A serif voice and deep sea colours.', reason: 'It reads like a trusted publication, not a dashboard, which is what gets a report read to the end.' },
      ],
      customer: 'I\'ve never read a climate report to the end. I read this one twice, then moved the slider to see what my kids will live with.',
    },
  },
];

export const packages = [
  {
    name: 'Conversion audit',
    for: 'You have a site and want to know why it is not selling',
    includes: ['Speed, SEO and accessibility scores', 'Ten conversion leaks, ranked', 'Video walkthrough and fix list'],
    usd: 900,
    inr: 30000,
    timeline: '3–5 days',
  },
  {
    name: 'Launch page',
    for: 'One offer, one audience, paid traffic ready',
    includes: ['Copy and art direction', 'High-converting landing page', 'Analytics and one A/B test'],
    usd: 4000,
    inr: 95000,
    timeline: '1–2 weeks',
  },
  {
    name: 'Signature site',
    for: 'A brand that should look like nobody else',
    includes: ['5–10 pages with custom direction', 'Motion and one signature interaction', 'CMS, SEO and conversion setup'],
    usd: 15000,
    inr: 400000,
    timeline: '3–6 weeks',
    featured: true,
  },
  {
    name: 'Immersive 3D',
    for: 'Launches, products and places people should explore',
    includes: ['Real-time 3D scene or configurator', 'Scroll-told story', 'Performance budget for phones'],
    usd: 40000,
    inr: 1000000,
    timeline: '6–10 weeks',
  },
];
