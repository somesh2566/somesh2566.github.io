# Building a concept site (/work/<slug>)

You are building ONE fictional brand's website as part of a studio showcase. It must look like a completely different studio
could have made it: its own fonts, palette, layout system and motion language. Quality bar: Awwwards honourable mention.
Read `CLAUDE.md` (budgets, content rules) and `src/config/site.ts` (your demo's name, industry, style, techniques, swatch).
Also read `~/.claude/skills/website-studio/references/design-direction.md` plus whichever of motion.md / 3d-webgl.md / conversion.md apply.

## The narrative
The showcase tells a story: we listen to each client, find the insight, and build a site that carries their story with a personal touch.
Your demo has a `story` in `src/config/site.ts` (what the founders told us, the insight, what we built). Your page must EMBODY that insight,
especially in the first screen and the signature interaction. DemoLayout automatically appends a "The story behind <brand>" panel
(Refract blue) after your content, so do not repeat that text yourself; end your page with your brand's own footer.

## Files you own (touch nothing else)
- `src/pages/work/<slug>.astro` - the page
- `src/components/demos/<slug>/` - any components, scripts (`.ts`) and styles for this demo
Do NOT edit layouts, `src/config/site.ts`, `package.json`, other demos, or install packages. If you believe something shared must change, say so in your final report instead.

## Page skeleton
```astro
---
import DemoLayout from '../../layouts/DemoLayout.astro';
import '@fontsource-variable/fraunces/standard.css'; // only fonts from package.json
---
<DemoLayout slug="vessel" title="Vessel - Fragrance you design" description="..." themeColor="#16302B">
  <header>...</header>
  <main id="main">...</main>
  <footer>...</footer>
</DemoLayout>
<style>/* scoped styles */</style>
<script>/* or import './script.ts' from your folder */</script>
```
- DemoLayout adds a slim "concept bar" fixed at the bottom centre (about 48px tall): leave ~72px bottom padding on the last section and keep sticky mobile CTAs clear of it (e.g. place them at bottom: 70px or top of viewport).
- DemoLayout runs Lenis smooth scroll by default (desktop, non-reduced-motion). Pass `smooth={false}` if your page doesn't want it.
- Use `import { gsap, ScrollTrigger, prefersReducedMotion } from '../../scripts/smooth';` (relative to your file) for GSAP. SplitText: `import { SplitText } from 'gsap/SplitText'; gsap.registerPlugin(SplitText);`
- Three.js: `import * as THREE from 'three'` inside a script that is dynamically imported when the canvas is near the viewport (IntersectionObserver), with a static CSS/SVG fallback rendered in HTML first.
- Use `:global()` sparingly; prefer scoped styles. Set `html`/`body` background for your page with a `<style is:global>` block scoped by a body-level class you add on your root element only if necessary (e.g. `:global(body:has(.vessel-root))`).

## Available fonts (import the CSS from node_modules; do not add others)
Variable: bricolage-grotesque (studio's own, avoid), fraunces, manrope, instrument-sans, space-grotesk, archivo (wdth), syne, unbounded,
newsreader, jost, cormorant-garamond, caveat, big-shoulders-display, figtree, onest, familjen-grotesk.
Static: instrument-serif, dm-serif-display, anton, rubik-mono-one, bagel-fat-one, italiana, libre-caslon-text.
Import paths: `@fontsource-variable/<name>/standard.css` if it exists, else `@fontsource-variable/<name>/index.css`; static: `@fontsource/<name>/400.css` (check node_modules for exact files).
CSS family names: '<Name> Variable' for variable packages (e.g. 'Fraunces Variable'), '<Name>' for static.

## Must-haves
- Real, specific copy for the fictional brand (no lorem ipsum). Plain, active voice. Fictional brand only: no real companies, no fake press logos of real outlets. Testimonials, if any, use clearly fictional first names and are part of a concept site (footer of the studio already says so).
- No external images/videos/hotlinks. Build visuals with CSS, SVG, canvas or WebGL. Make them beautiful: gradients with intent, generative patterns, illustrated SVG, typographic compositions.
- One primary CTA per page, visible in the first viewport on mobile.
- Responsive from 360px to 1920px; mobile composed deliberately.
- WCAG 2.2 AA: contrast, visible focus, keyboard operable custom controls (sliders, toggles, drag must have keyboard/button alternatives), semantic landmarks, one h1, alt text / aria-labels for meaningful visuals, target size >= 24px.
- `prefers-reduced-motion`: no movement, content fully visible. With JS disabled the content must still be readable (set hidden initial states from JS, not CSS).
- Performance: no layout shift; heavy JS (Three.js) lazy; keep each demo's own JS small.
- Avoid the generic AI tells listed in CLAUDE.md, unless your demo's style intentionally uses one (e.g. neo-brutalism uses thick borders on purpose).

## Verify before you finish
A dev server already runs at http://localhost:4321 with hot reload (do not start another, do not run `pnpm build`, do not use the shared Playwright MCP browser: other builders use it at the same time).
Take screenshots with the project script, from the project root:
`cd /c/Users/DELL/Downloads/studio-showcase && node scripts/shot.mjs work/<slug>` (no leading slash). It writes `.shots/work-<slug>-mobile.png` and `-desktop.png`
(full page, at 390px and 1440px) and prints console errors and horizontal-overflow warnings. `SHOT_FULL=0` = first viewport only; `SHOT_REDUCED=1` = reduced motion.
Open the PNGs with the Read tool, look at them critically as a senior art director, fix issues, and repeat at least twice. Also check one reduced-motion run. No console errors allowed.
WebGL may render black/empty in headless screenshots: if so, verify the fallback looks good and say in your report that WebGL needs a real-browser check.

## Final report (short)
What you built, the techniques used, fonts/colours chosen, anything you could not verify, and any shared change you need.
