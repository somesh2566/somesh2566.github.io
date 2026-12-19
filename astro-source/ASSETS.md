# Real photos and 3D assets: placement brief

Every photo is under the Unsplash License (free, no Unsplash+). 3D assets are Poly Haven CC0.
Data, sizes and credits live in `src/config/credits.ts` (import `photo(concept, name)` or `photosFor(concept)`).
Files: `/media/<concept>/<name>-800.webp` and `-1600.webp` (originals 2400px wide in `asset-src/raw`, not served).
The /credits page lists everyone automatically. Each concept also shows a short credit line in its own footer.

## Rules for every concept
- Photos replace or sit beside code-drawn decoration. They do not replace the concept's signature idea
  (Fieldnote's live app, Tidewatch's charts, Vessel's parametric bottle, Ossature's drawings, Bright Smile's slider).
- Use `<img>` with `srcset="...-800.webp 800w, ...-1600.webp 1600w"`, a real `sizes`, and `width`/`height` from credits.ts.
- At most one image is the LCP candidate: `loading="eager" fetchpriority="high"` and a `<link rel="preload" as="image" imagesrcset imagesizes>` in the head slot.
  Everything else `loading="lazy" decoding="async"`.
- Never hide the hero h1 behind JS. Text over a photo needs a scrim so contrast stays at least 4.5:1 (3:1 for large text).
- Decorative photos get `alt=""`; photos that carry meaning get short, factual alt text.
- No photo may present a person as the brand's staff or customer. Only the hands-only bakery shots show people.
- Credit line in the concept footer, e.g. "Photos: Ruben Aster, Wei Feng and others on Unsplash. Full credits" linking to /credits.

## Placements (suggested; the builder may improve them)
- maison-lumen: hero = room-sunset-lamp (full bleed, scrim); rooms = room-wine-view, room-window-pillows; restaurant band = dinner-string-lights, dinner-sunset; terrace-lanterns, terrace-sea-tables in a gallery or the stay section.
- grain-and-ground: hero = bread-loaf or bread-rustic beside the hand-drawn type; story = hands-dough, hands-flour; menu/bake = bread-crumb, croissant-tray, bread-rack.
  3D: `/models/croissant.glb` (340 KB, meshopt + WebP textures, needs `MeshoptDecoder` from `three/examples/jsm/libs/meshopt_decoder.module.js`). A slow turntable croissant the visitor can drag, mounted after load + interaction/idle, skipped on reduced motion/low power, with a still photo fallback.
- bright-smile: "the practice" section = clinic-room, waiting-tree, waiting-lounge.
- atelier-vela: editorial spreads = coast-black-sand, coast-cliff, coast-driftwood; material pages = linen-swirl, linen-white, linen-grey; atelier = atelier-spools, atelier-mannequins.
- pop-fizz: citrus-wheels, citrus-pink, citrus-spread as flavour panels; ice-fruit and glass-cubes as playful backgrounds/stickers.
- noise-works: print-red-ink, ink-shelves, collage-desk inside image-viewer windows.
- tidewatch: ocean-foam, ocean-wave, ocean-teal as section backgrounds behind charts (dark overlay; charts stay legible).
- ossature: concrete-boardform, concrete-light as material panels or texture behind the drawings (subtle).
- vessel: `/hdri/studio_small_09_1k.hdr` (1.6 MB) via `RGBELoader` + PMREM as the bottle's environment so glass shows real studio reflections; load it only after the 3D scene mounts; keep RoomEnvironment as fallback while it loads.
- fieldnote: none (the live app is the point).
