# Refract studio showcase - website

Built with the `website-studio` skill. Every change must follow this file.

## Goal
A studio portfolio that proves range to high-value clients: every website type, style, 3D, motion and conversion pattern.
Audience: founders, marketing leads and brand owners choosing a web studio. Primary action: **Book a discovery call** (contact form at /#contact).
Ambition level: 3 (immersive).

## Studio design direction (home, /lab)
Concept: one beam of light refracted into every kind of website. The studio is the prism.
Mood: confident, precise, generous, playful in one place. Anti-mood: corporate, templated, gloomy.
Type: Bricolage Grotesque Variable only (wght 200-800, wdth 75-100, opsz). Width is the expressive axis: headlines move between condensed and normal.
Colour tokens: --klein #1B2BD6 (ground), --deep #0B1366 (deep sections, footer), --paper #EEF0F4 (light sections), --ink #10134A (text on paper), --signal #FFD23F (CTAs and focus only). Spectral colours appear ONLY inside the 3D prism light.
Layout: left-aligned asymmetric 12-col; uneven section rhythm; full-bleed showroom rows.
Motion: GSAP + Lenis. One page-load sequence (headline lines rise, prism fades in). Scroll: headline width condenses, prism rotates.
Signature moment: real-time glass prism (Three.js) splitting a white beam into a spectrum, reacting to pointer and scroll.
Never: Inter/Roboto display, purple gradients, identical rounded card grids with soft shadows, all-caps eyebrow labels, one accented word in headlines, arrows appended to every link, cream+serif+terracotta, black+neon.

## Concept sites (/work/<slug>)
Each of the ten is its OWN brand with its own fonts, palette and CSS. Rules for building them: DEMO-GUIDE.md.

## Stack
Astro 7 (static, zero JS by default) + scoped CSS + TypeScript scripts. GSAP 3.15 (free, incl. SplitText/ScrollTrigger), Lenis, Three.js r187. Fonts via @fontsource (installed). No Tailwind, no React.
Dev: `pnpm dev` (port 4321). Build/check: `pnpm build` (run before saying done).

## Budgets
LCP <= 2.5s mobile, INP <= 200ms, CLS <= 0.1, Lighthouse mobile >= 90 where possible (3D pages may trade some performance score, never accessibility).
Marketing JS <= ~200KB gz per page excluding lazily loaded Three.js. Every WebGL scene lazy-loads with a static fallback.
WCAG 2.2 AA. One primary CTA per page, above the fold on mobile.

## Content rules
Concept brands are fictional and the footer says so. No real company names, no invented reviews presented as real, data marked illustrative.
No external images or hotlinks: visuals are CSS, SVG, canvas or WebGL made in code.
