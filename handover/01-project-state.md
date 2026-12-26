# 01: Project state (19 Dec 2026)

## The site at https://somesh2566.github.io

| Page | What it does |
| --- | --- |
| `/` Home | Hero "We build websites that sound like you." with the interactive WebGL prism → "It starts with listening" → **Selected Work: "Ten brands. Ten voices."** (blue section, choose a project, preview clips with pause, grid view, swipe on phones) → "A story only works if it loads" → "How a story becomes a site" (Listen, Find the voice, Build, Prove, Stay) → "Ways to start" (Conversion audit, Launch page, Signature site, Immersive 3D) → "Tell us your story" enquiry form |
| `/work/<slug>` | Ten fictional concept sites, each a separate brand with its own fonts, colours, logo and interactions |
| `/lab/` | Eleven interactive exhibits, with a "Find your business" filter and a "Pause motion" control |
| `/credits/` | Every third-party asset with licence, author and the changes made |
| `/404.html` | Not-found page |

### The ten concept brands (`/work/<slug>`)
| Slug | Brand | Kind of site |
| --- | --- | --- |
| maison-lumen | Maison Lumen | Boutique hotel: quiet luxury, cinematic scroll, booking |
| vessel | Vessel | Fragrance e-commerce: scent finder, 3D bottle configurator (ribbed or square) |
| fieldnote | Fieldnote | B2B SaaS: bento grid, interactive product tour, pricing |
| ossature | Ossature | Architecture practice: quiet monograph, Swiss grid |
| noise-works | Noise Works | Independent record label and shop: record-crate catalogue |
| bright-smile | Bright Smile Dental | Dental clinic: conversion-first landing page, booking, cost estimator |
| atelier-vela | Atelier Vela | Fashion label: editorial magazine, kinetic type, lookbook |
| grain-and-ground | Grain & Ground | Artisan bakery: warm, photographic, ordering |
| pop-fizz | Pop Fizz | Soda brand D2C shop: sticker-pop, six Blender-rendered cans, cart |
| tidewatch | Tidewatch | Research and data story: interactive scrollytelling and charts |

### Lab exhibits (`/lab/`, anchor id → question it answers)
New in the lab:
1. `walk-around`: *Will the space suit us?* **The Alder** is a full 3D lounge (GLB, about 10 MB, loads on click, WebGL 2). Drag to turn, click the floor or use WASD to move; try the lamp, the record player and full screen. Astra 6.3 replaced the earlier Gaussian-splat room with it. The old splat files are still in `lab/splat/`.
2. `hand-control`: *Can I see the finish?* Turn the perfume bottle by moving your hand in front of the webcam (MediaPipe, runs on the device).
3. `particle-product`: *What's about to launch?* The bottle builds itself from a million particles (WebGPU, with a WebGL fallback).
4. `living-fabric`: *How will this fabric hang?* A curtain you can grab, in linen, silk or wool. The cloth runs in a worker, and the fabric limits are in both `studio/cloth-limits.js` and the `_astro` cloth files. Keep those in sync.
5. `depth-photo`: *Which view should I book?* A hotel photo opens into 3D with the mouse or by tilting the phone (Depth Anything V2 map, baked offline).
6. `mood-match`: *What if I don't know the name?* Type a mood, and a small AI model in the browser picks the matching scent (all-MiniLM-L6-v2 via transformers.js, about 20 MB over the network).
7. `in-your-room`: *Will it fit on my shelf?* AR placement of the 12 cm bottle (model-viewer; on desktop, a QR code for the phone).

The essentials: `list-to-detail` (*What's inside the loaf?*), `liquid-image` (*What does it feel like?*), `before-after` (*What changes in the edit?*), `site-quiz` (*Which option fits my project?*).

## History
| Date | Commit (main) | Who | What |
| --- | --- | --- | --- |
| 15 Dec | 8a5d952, 286b703 | Claude (Astro) | First publish; real perfume bottle model |
| 16 Dec | 5c9673f | Claude (Astro) | Revision from the F.docx review: brand-first demos, real photos, story section, seamless hero |
| 17 Dec | a1b37a0 | Claude (Astro) | Home card deck; seven new Lab exhibits; design and accessibility review fixes; Lighthouse 100 on home, Lab and credits |
| 18 Dec | f7d01b8 | Astra 6.3 (Codex workspace, other PC) | Prism, Work, ten identities, Lab restructure, The Alder, enquiry form, handoff README |
| 18 Dec | f6710de (`refract-production`) | Astra 6.3 | Production archive: Blender scenes, tools, review images, development bundle |
| 19 Dec | `handover` branch | Claude | This handover: Astro source, Claude kit, knowledge notes |
| 21 Dec | b722148 | Not recorded in the commit | Refresh made directly on `main`: new brand assets and videos, all ten project sites, Lab (ten experiments), flexible INR packages and pricing quiz. **The notes below describe the site before this; for the current site read `README.md` on `main`.** |

## The Astra 6.3 pass (18 Dec) in detail
Source: the commit f7d01b8 diff, `README.md` on `main`, and `production/README.md`.

**How it was done.** The edits went straight into the exported static files on `main`. The original Astro source was not available to that tool. It added a hand-written layer in `studio/` (CSS and ES modules), loaded by the existing pages:
- `studio/prism.js`, `studio/optics.js`, `studio/identity.css`: a new home prism. It is a triangular optical solid with a light-transmitting WebGL shader, a white incoming beam and seven outgoing rays, with drag and keyboard control, pause, reduced motion and a fallback image (`studio/prism.webp`). The identity is kept: triangular logo, Bricolage Grotesque, Klein blue, warm yellow, and the seven rainbow colours.
- `studio/showcase.css`, `studio/work.js`, `studio/signatures.css`: Selected Work as its own blue section with a spectral marker and yellow accents. You choose among ten projects, pause the clips, switch to a grid, swipe, and return to your last project. Video transitions slide.
- `studio/concept.css`, `studio/concept.js` and new `work/<slug>/mark.png`: original vector logos for all ten concepts, matching icons, new posters (`posters/`) and new clips (`media/deck/*.mp4`, made with `production/tools/glide.cjs`).
- `studio/gallery.css`, `studio/lab.css`: the Lab has filters, preview navigation and links into the project brief.
- `studio/lounge.js`, `studio/alder.js`, `lab/lounge/alder.glb`, `lab/lounge/preview.webp`: the walkable lounge, The Alder. It was built in Blender from Poly Haven CC0 models (`production/tools/room.py`, `package-room.cjs`, `bindings.cjs`).
- `studio/cloth-limits.js` plus edits to `_astro/cloth.*.js` and `_astro/worker-*.js`: fabric limits so strong pulls stay stable.
- `studio/enquiry.js`: the project form keeps the chosen idea and package and supports INR and USD. The visitor can copy or download a brief. **It does not send email or book anything**, because no destination has been chosen.
- `models/perfume-bottle-square.glb` (made with `production/tools/square.py`): the square Vessel bottle that was missing.
- Pop Fizz: six Blender-rendered cans (`media/pop-fizz/can-*.webp`, `fruit-*.webp`, from `production/scenes/PopFizz.blend` and `tools/cans.py`).
- `media/ossature/light-court-*.webp`: new Ossature photography.
- Small edits to `index.html`, `lab/index.html`, `credits/index.html`, `404.html` and every `work/*/index.html` to load the new layer.

**What it verified** (its own words, summarised): local Chrome checks of home layouts from 320 to 1920 px; prism pause and reduced motion; project switching; mobile menus; all eleven Lab exhibits; brief downloads; currency; the lounge in four directions, in full screen and at mobile size; cloth on all three fabrics; logos on all ten pages at 320, 390, 768 and 1440 px. **Not verified:** real phones, camera and AR.

**Development history.** `production/development.bundle` holds the four local commits (cb3a3a7 … d9edea1, branch `refract-history`), based on a1b37a0. To restore them in a clone:
```
git fetch production/development.bundle refs/heads/refract-history:refs/heads/refract-history
```

## What is different between the Astro source and the live site
`astro-source/` matches commit a1b37a0 (17 Dec). Everything in the "Astra 6.3 pass" list above is **missing** from it. The Lab copy and order, the home section copy, the Work section, the prism and the lounge differ. See [02-astro-source-guide.md](02-astro-source-guide.md#bringing-the-two-lines-together).
