# Motion and interaction (verified 26 Dec 2026)

## Picks
- GSAP 3.15.1 + ScrollTrigger, SplitText, Flip, MorphSVG - all free (standard no-charge licence; commercial client sites OK; not for building a competing no-code animation tool). GSAP 4 is beta (4.0.0-beta.6): don't use for client work yet. 3.15 replaced `yoyoEase` with `easeReverse`.
- Lenis 1.3.32 (<5KB; Lenis 2 is still a dev build) smooth scroll, synced to ScrollTrigger. Locomotive Scroll v5 = Lenis + parallax attributes.
- Motion 15.0 (`motion`, import from `motion/react`) for React UI micro-interactions, layout and exit animations. v15 lazy-loads layout/drag (~30% smaller) and sets `inert` on exiting elements.
- Swup 4 for multi-page transitions (Barba is stale). Prefer native View Transitions first.
- Native, no JS, now Baseline in all three engines:
  - CSS scroll-driven animations (`animation-timeline: scroll()/view()`) - Baseline 27 Oct 2026 (Firefox 159). Use for simple reveals,
    progress bars and parallax; keep GSAP ScrollTrigger for pinning and scrubbed multi-step timelines. Test `animation-range` in Firefox.
  - Cross-document View Transitions (`@view-transition { navigation: auto; }` + `pageswap`/`pagereveal`) - Baseline 8 Dec 2026
    (Firefox 162). First choice for page-to-page transitions on static multi-page sites, before Swup or a client router.
  - `sibling-index()` / `sibling-count()` for staggered delays without JS: `transition-delay: calc(sibling-index() * 40ms)`.
- Chromium-only extras (progressive enhancement): scroll-state container queries (stuck/snapped headers), `::scroll-marker` carousels.

## Recipes
```js
// Lenis + ScrollTrigger sync (once, in layout)
import Lenis from "lenis"; import gsap from "gsap"; import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
const lenis = new Lenis(); lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);

// Everything inside reduced-motion guard
const mm = gsap.matchMedia();
mm.add("(prefers-reduced-motion: no-preference)", () => {
  // Headline split reveal
  const split = SplitText.create(".hero-title", { type: "lines,words", mask: "lines" });
  gsap.from(split.words, { yPercent: 110, duration: 0.9, ease: "expo.out", stagger: 0.04 });
  // Pinned chapter
  gsap.timeline({ scrollTrigger: { trigger: ".chapter", start: "top top", end: "+=200%", pin: true, scrub: 1 } })
    .to(".chapter img", { scale: 1.2 }).from(".chapter .caption", { opacity: 0, y: 40 }, "<0.3");
});

// Magnetic button
const xTo = gsap.quickTo(btn, "x", { duration: 0.4, ease: "power3" }), yTo = gsap.quickTo(btn, "y", { duration: 0.4, ease: "power3" });
```
```css
@media (prefers-reduced-motion: no-preference) {
  .reveal { animation: fade-up linear both; animation-timeline: view(); animation-range: entry 10% cover 35%; }
}
@keyframes fade-up { from { opacity: 0; translate: 0 40px; } }
```
In React use `useGSAP()` from `@gsap/react` for cleanup. In Astro put GSAP in a `<script>` (bundled) or a client island.

## Rules
- One orchestrated page-load sequence (<= 1.2s total) beats scattered effects.
- Entrances `expo.out`/`power3.out` 0.6-0.9s; UI feedback 150-250ms; luxury feel 1-1.4s.
- Animate only transform, opacity, clip-path, filter. Never animate layout properties.
- Never hide the h1/CTA behind an animation that delays readability (kills LCP and conversion). Set initial states in JS, not CSS, so no-JS users see content.
- Native scroll feel on touch devices; pinned sections need progress cues and keyboard access.
- Every effect has a reduced-motion version (usually: no movement, instant opacity).
- 2026 award-site motion vocabulary to reach for instead of fade-ups: guided scroll (camera-like pacing through one idea), infinite
  draggable canvas, live/dynamic text, shader fills on type and images. Use 3D only when it carries the concept.
- Optional sound layer: micro-audio cues or an ambient loop, muted by default, with a visible, labelled toggle that remembers the choice.

## Scroll films and walk-in places
Scrolling that plays a film, or walks into a shop, hotel or showroom: read `cinematic.md`.

## Video from the same motion code
`hyperframes` plugin (HeyGen, installed): renders HTML + GSAP compositions to MP4 for launch reels, case-study clips and social cuts.
Needs Node 22.19+ and FFmpeg (both installed on this PC). Start with `hyperframes:hyperframes`.
