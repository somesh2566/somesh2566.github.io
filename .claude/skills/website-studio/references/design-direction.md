# Design direction: making it look custom, not AI-generated (updated 26 Dec 2026)

Before choosing a direction for a new site, read `variety.md` (past work and first-screen menu), then run the concept cards in `brainstorm.md`.

## Ban list (the "AI slop" tells) - never ship these unless the brand explicitly demands them

- Inter / Roboto / Arial / Open Sans / Lato / system UI as the DISPLAY face
- Purple-to-blue gradients on white; gradient washes behind everything; glass cards everywhere
- Centered hero -> 3 identical feature cards -> logo strip -> pricing table, in that order
- Identical rounded "SaaS cards" with one radius and uniform soft grey shadows
- One accented word in a headline; all-caps eyebrow labels over every heading; arrows tacked onto every link; middle-dot meta strings
- Every section the same height, padding and fade-up animation
- The two default "AI palettes": warm cream + serif display + terracotta accent, and near-black + a single neon accent
- Emoji as icons; stock "team at laptop" photos; lorem ipsum in anything shown to a client
- 2026 tells (named in design-community "AI slop" lists, Oct-Dec 2026):
  - one gradient-text word in the headline; a blurred colour blob behind the hero; coloured glows under cards
  - sparkle icons on anything "AI"; cards that scale up on hover; Lucide ticks inside tinted circles
  - a gradient "Most popular" pricing pill; DiceBear or initials avatar stacks; unverified five-star rows
  - everything centred; untouched shadcn/Tailwind default styling (zinc greys, rounded-xl, ring focus)
  - Inter 700 as the display face; Space Grotesk as the "techy" default
  - "tasteslop": a classic serif used only to look human, with no reason in the brand

## Our own habits (found by comparing 15 of our sites, 26 Dec 2026) - treat like the ban list
- Headline left, one object right; a solid button with an underlined link beside it
- A golden-yellow button, most often on dark blue or teal or with navy text
- Bricolage Grotesque; any heavy, tight grotesque headline broken over three or four short lines
- Off-white or pale grey-green ground with one dark ink and one bright accent
- "One clever interactive object" as every site's idea. Sometimes the right idea is a great photograph, a price list or a timetable.

## Direction recipe (write into the project CLAUDE.md)

1. **Concept** - one evocative line grounded in the client's industry and materials.
2. **Mood words** (3-5) and **anti-mood** (3).
3. **References** - 2-3 URLs, and name the specific mechanism borrowed from each.
4. **Type** - distinctive display + calm body (+ optional mono accent). Size jumps of 3x+; extreme weight contrast.
5. **Colour** - 60/30/10: dominant ground, secondary, one sharp accent reserved for CTAs/highlights. Off-white/off-black beat pure #fff/#000. Tokens in OKLCH.
6. **Layout** - named grid system; vary section density; break the grid once per page deliberately.
7. **Texture & imagery** - one photographic rule; optional grain (SVG noise 3-6% opacity); no mixed image styles.
8. **Motion language** - one orchestrated page-load sequence; scroll technique; durations; reduced-motion behaviour.
9. **Signature moment** - exactly one memorable interaction.

## Font sources and premium pairings

Free: Google Fonts, Fontshare (ITF, free commercial), Velvetyne, Collletttivo. Paid: Pangram Pangram, Klim, Grilli Type, Dinamo, Commercial Type.
**"Needs a reason" fonts (2026):** Fraunces, Bricolage Grotesque, Newsreader, Instrument Serif, Space Grotesk, Inter, Geist, Manrope.
They are now what AI tools reach for first, so they read as generated. Use one only when the brief gives a specific reason
(write the reason in the project CLAUDE.md); never as the default.
Start the search elsewhere: the brand's own history and materials, then Fontshare, Velvetyne, Collletttivo, Google Fonts' less-used
families (filter by recent additions), open brand families (Google Sans Flex - OFL since Dec 2025, Zalando Sans, Stack Sans, Vend Sans),
or a paid foundry. Variable fonts with width/optical axes give more range from one file.
Example pairings (starting points, not defaults): PP Editorial New + PP Neue Montreal (luxury) - Clash Display + Satoshi (startup) -
Google Sans Flex wide + a mono accent (product tech) - a grotesk with a width axis used at two extremes (one-family systems).
Vary choices between projects; do not default to the same pairing twice in a row; the shared design log (`variety.md`) records what each site used.
Fluid display: `font-size: clamp(3rem, 8vw, 9rem); line-height: .92; letter-spacing: -0.03em;`

## Style catalogue (pick ONE dominant + at most one accent)

| Style | Best for | Key tech |
| --- | --- | --- |
| Immersive 3D (scene is the site, camera on scroll) | Launches, automotive, tech, events | Three.js/R3F, ScrollTrigger, postprocessing |
| 3D product showcase / configurator | Furniture, sneakers, watches, jewellery, D2C | R3F + drei, GLB, variant state -> cart |
| Scrollytelling (pinned chapters) | Brand stories, reports, real estate projects | GSAP pin + scrub, Lenis |
| Editorial / magazine | Fashion, architecture, hospitality, studios | CSS grid, variable fonts, clip-path reveals |
| Swiss minimal | Architects, consultancies, premium B2B | strict grid, one accent, restrained motion |
| Luxury quiet | Hotels, villas, real estate, jewellery, clinics | slow 1-1.4s easing, cinematic video, View Transitions |
| Neo-brutalism | Startups, creative tools, Gen-Z | thick borders, raw colour, hard shadows |
| Bento grid | SaaS, apps, feature tours | CSS grid tiles + per-tile micro-interactions |
| Kinetic typography | Agencies, music, personal brands | GSAP SplitText, variable fonts, marquees |
| WebGL image effects | Photographers, fashion, galleries | shader displacement, RGB shift, liquid transitions |
| Dark tech | AI, dev tools, security | subtle grid, glow, particles (avoid the neon-on-black cliche) |
| Retro / Y2K / playful | Gen-Z D2C, beverages, events | Rive, stickers, springs |
| Organic / handmade | Food, wellness, craft, home goods | hand-drawn SVG, paper grain, earth tones |
| Conversion-first landing | Paid traffic, lead gen, local services | single CTA, sticky mobile CTA, proof stack |
| Premium e-commerce | Fashion, home, beauty | big imagery, quick add, sticky ATC, trust near CTA |
| Gamified exploration | Campaigns, portfolios | R3F + Rapier physics, easter eggs |
| Type / grid as hero | Studios, foundries, cultural, B2B with no imagery | huge variable type, visible grid, text-box-trim, scroll-scrubbed weight/width |
| Deadpan concept, premium craft | Launches, D2C, campaigns that need to be talked about | one absurd or witty idea executed seriously (e.g. Lusion's Oryzo, 2026) |
| Scroll film / walk-in place | Food, craft, hospitality, salons, property, launches | `cinematic.md`: film frames on canvas, one scroll value, stills fallback |
| Infinite canvas | Portfolios, archives, galleries | pan/zoom plane, drag inertia, WebGL or CSS transforms, list fallback |

## Signature interaction menu

Product assembles on scroll (GLB parts + scrubbed timeline) - cursor lens reveals second image (mask) - variable-font weight on scroll -
list-to-detail morph (View Transitions) - liquid image hover (shader) - draggable infinite gallery (WebGL + inertia) -
day/night scene toggle - live configurator with price - magnetic buttons + custom cursor (gsap.quickTo) - scroll-scrubbed video/image sequence -
interactive calculator or quiz (lead gen).

## What is winning in 2026 (for references, not copying)
Awwwards Sites of the Month 2026 were all craft-built WebGL or type-led: Bruno Simon portfolio (3D drivable world), The Renaissance
Edition (Shopify), Oryzo AI (Lusion, deadpan concept), Floema (Bürocratik), ERA Residence and Son Daven (The First The Last),
Santioni Spirits (Active Theory), Grids (Obys, grid as hero). Webby 2026 Visual Design: Igloo Inc (Bureaux), FOLLOW.ART.
Adobe 2026 trends: "Surreal Silliness", "All the Feels", "Local Flavor", and a pushback towards analog, human-made looks.
Colour: Pantone 2026 was Cloud Dancer (a white); Pantone 2027 is Aqua Splash (14-4812, pale blue-green) - saturated, specific colour is back.
Build palettes in OKLCH (oklch.com, Evil Martians Harmonizer, Huetone, Leonardo) and check contrast by hand.
2027 forecasts (agency opinion, not data) agree on: fewer but better motion moments, hand-drawn marks and handwriting, loud flat colour,
real photography over stock or AI, and type with a clear point of view. Treat as a prompt for concept cards, not a style to apply.
Free assets: Poly Haven (CC0 textures, HDRIs, models), Phosphor / Iconoir / Lucide icons (but never Lucide ticks in tinted circles).

## Iteration loop (use every time)

1. Diverge: run `brainstorm.md` (concept cards), then picture three first screens (`variety.md` step 4).
2. Screenshot 390px + 1440px; critique as a senior art director: hierarchy, spacing rhythm, contrast, typographic scale, distinctiveness.
3. Score 1-10 on distinctiveness, clarity of offer, trust, mobile ergonomics, performance; fix everything under 8.
4. Lock the system into DESIGN.md + tokens once approved; reuse it everywhere.
5. Slop pass before showing anyone: check the ban list line by line; run `/impeccable critique` or `/impeccable audit` where the
   Impeccable skill is installed (project scope), and `taste-skill:design-taste-frontend`'s finish gate on flagship pages.
