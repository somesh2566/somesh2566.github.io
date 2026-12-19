# Motion and interaction (verified Dec 2026)

## Picks
- GSAP 3.15 + ScrollTrigger, SplitText, Flip, MorphSVG - all free (standard no-charge licence; commercial client sites OK; not for building a competing no-code animation tool). GSAP 4 is beta: don't use for client work yet.
- Lenis 1.3 (<5KB) smooth scroll, synced to ScrollTrigger. Locomotive Scroll v5 = Lenis + parallax attributes.
- Motion 15 (`motion`, import from `motion/react`) for React UI micro-interactions, layout and exit animations.
- Swup 4 for multi-page transitions (Barba is stale). Prefer native View Transitions first.
- Native, no JS: CSS scroll-driven animations (`animation-timeline: scroll()/view()`) - Chrome 115+, Safari 26+, Firefox 159+.
  View Transitions same-document (Chrome 111+, Safari 18+, Firefox 144+); cross-document via `@view-transition { navigation: auto; }` (Chrome 126+, Safari 18.2+, Firefox partial).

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
