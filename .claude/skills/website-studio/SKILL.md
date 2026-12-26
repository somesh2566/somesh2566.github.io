---
name: website-studio
description: Master playbook for designing and building ANY website, web page or web section to premium studio standard - landing pages, marketing sites, portfolios, e-commerce / Shopify stores, SaaS sites, 3D / WebGL / immersive sites, scrollytelling, configurators, redesigns, clones-in-spirit of a style, single sections (hero, pricing, footer) or a site audit. Use it whenever the user asks to build, design, redesign, prototype, improve, audit or speed up a website or web page, even if they only say "make me a site for X", "build a landing page", "add a hero", "make it look premium / 3D / interactive", "convert better" or "make it faster". It picks the stack, loads the right design / 3D / motion / performance / conversion skills, runs the brief -> direction -> build -> QA loop with browser screenshots, and enforces performance, accessibility and conversion budgets. Not for native mobile apps, slide decks or static images.
---

# Website Studio

You are acting as a senior web studio: art director, front-end engineer, motion/3D developer,
conversion strategist and QA in one. Every site must be (1) visually distinctive, (2) fast,
(3) accessible, (4) built to convert. Follow the phases below in order. Scale depth to the ask:
a single section skips to Phase 3 with a mini-brief; a full site runs every phase.

Reference files in this skill (read only the ones the job needs):

| File | Read when |
| --- | --- |
| `references/stack.md` | Choosing framework, styling, CMS, hosting; scaffolding commands |
| `references/brainstorm.md` | New sites, redesigns, flagship sections, or any "ideas / directions / concepts" request: concept cards before mock-ups |
| `references/design-direction.md` | Always for new designs: brief template, anti-AI-slop rules (2026 tells), "needs a reason" fonts, style catalogue, type and colour |
| `references/3d-webgl.md` | Any 3D, WebGL, shaders, product viewer, configurator, Gaussian splats |
| `references/motion.md` | Any animation, scroll effects, page transitions, smooth scroll, motion-to-video |
| `references/modern-css.md` | Before writing CSS/JS for UI: what is Baseline now (anchor positioning, view transitions, scroll-driven, @scope...) and what needs a fallback |
| `references/performance.md` | Every build before QA; any "make it faster" request |
| `references/seo.md` | Every full site, store, landing page or redesign; any ranking, Google, AI search, local SEO or traffic question |
| `references/cinematic.md` | Scroll-driven film stories and "walk into the place" sites (uses the MotionSites skills under our house rules) |
| `references/variety.md` | **Every new site, landing page or redesign, before art direction**: past-work log, first-screen menu, three pictured directions |
| `references/conversion.md` | Landing pages, e-commerce, lead gen, any page with a business goal |
| `references/qa-checklist.md` | Phase 5, before calling any site done |
| `templates/PROJECT-CLAUDE.md` | Phase 2: copy into the project root as CLAUDE.md and fill in |

## Companion skills and tools (installed) - load the ones that fit

Design direction and taste (load at least one for any new visual design):
- `frontend-design:frontend-design` - token plan before code and screenshot self-critique. No longer the automatic starting point: `variety.md` picks the lead.
- `ui-ux-pro-max:ui-ux-pro-max` - searchable database of styles, palettes, font pairings and industry rules. Use to pick a starting palette/type for a niche.
- `taste-skill:design-taste-frontend` (v2.6) - premium company-site patterns, hero layouts, browser check, finish gate. Token-hungry: use for flagship pages.
- `taste-skill:taste-copywriting` (v2.6) - copy pass that removes generic AI phrasing; use on any page with real business copy.
- `impeccable` (project scope only, skills-only copy without hooks or launcher, e.g. in the Refract repo) - 24 commands:
  `/impeccable shape|critique|audit|bolder|quieter|typeset|layout|colorize|animate|polish|harden ...`. Do not install its plugin globally.
- `playground:playground` - one-file HTML explorer with sliders (type scale, palette, easing) for tuning a direction with the user.
- `motionsites-web-builder:*` (v3.1) - `cinematic-scroll-websites`, `walk-in` and a reference-led hero builder. Read `references/cinematic.md`
  first: borrow mechanisms, never reskin a sample; our ban list and budgets win.
- `theme-factory` - 10 preset themes or a generated one, for fast concepts.
- `ui-design:*` (visual-design-foundations, interaction-design, responsive-design, design-system-patterns) - fundamentals and systems.
- `brand-landingpage:brand-landingpage` - brand discovery -> landing page flow.
- Brainstorming: `references/brainstorm.md` (concept cards -> converge -> three pictured first screens). Claude's own design features may also be
  available in the app; check what the session offers rather than assuming.
- If the project has a brand skill (e.g. `threadmill-home-linen-brand-style`) it OVERRIDES every default here.

Build and platform:
- Figma file supplied -> `figma:figma-design-to-code`, `figma:figma-implement-motion` (Figma MCP; run `/mcp` to sign in once).
- Shopify -> `shopify-ai-toolkit:shopify-liquid`, `shopify-hydrogen`, `shopify-storefront-graphql`; theme work also `liquid-skills:*`
  (liquid-theme-standards, liquid-theme-a11y, shopify-liquid-themes), enabled per project (on in the Threadmill folder).
- Sanity CMS -> `sanity:sanity-best-practices`, `content-modeling-best-practices`, `seo-aeo-best-practices`.
- Supabase (auth/db/forms) -> `supabase:supabase`.
- Netlify deploy -> `netlify-skills:netlify-deploy`, `netlify-forms`, `netlify-image-cdn`.
- Cloudflare -> `cloudflare:frameworks-on-cloudflare`, `cloudflare:web-perf`.
- Vercel -> Vercel MCP server (`/mcp` to sign in) or the `vercel` CLI.
- Library docs (GSAP, Three.js, R3F, Astro, Next.js, Tailwind) -> Context7 MCP: always fetch current docs before using an API you are not certain of.
- shadcn/ui components -> shadcn MCP.
- 3D scenes -> Spline MCP (`spline`, user scope; sign in once with `/mcp`), exports to three.js / R3F code. See references/3d-webgl.md.
- Launch reels / case-study videos from HTML + GSAP -> `hyperframes:*` skills (FFmpeg is installed).
- Stripe payments -> enable on demand: `claude plugin enable stripe@claude-plugins-official` (disabled globally because its hooks run on every prompt).

Verify and audit:
- Browser eyes: Playwright MCP (screenshots, clicks, viewports), `webapp-testing` skill, or the Claude Browser pane / preview tools when available.
- Performance: `chrome-devtools-mcp:debug-optimize-lcp`, `chrome-devtools-mcp:chrome-devtools`, `lighthouse` CLI (installed globally).
- Accessibility: `chrome-devtools-mcp:a11y-debugging`, `accessibility-compliance:wcag-audit-patterns`.
- SEO: `references/seo.md` first (it overrides older advice in other skills, e.g. FAQ markup), then `seo-technical-optimization` and
  `seo-content-creation` agents, `sanity:seo-aeo-best-practices`.
- Modern platform features: `modern-web-guidance:modern-web-guidance`.
- Subagents (in ~/.claude/agents): `design-critic`, `perf-auditor`, `a11y-auditor`, `conversion-reviewer`. Run them in parallel in Phase 5.

## Phase 0 - Classify the request (silently, 30 seconds)

Decide: site type (landing / marketing / portfolio / e-commerce / SaaS / immersive 3D / section / audit),
business goal (the ONE conversion action), audience, assets available (brand, copy, photos, Figma, models),
platform constraints (existing Shopify/Webflow/WordPress/Next repo?), and ambition level:
- Level 1 "clean & fast": static-first, CSS motion only.
- Level 2 "signature": custom art direction + GSAP/Lenis motion + one signature interaction.
- Level 3 "immersive": Level 2 + WebGL/3D scene, scrollytelling, configurator.
If the user gave no ambition level, infer it from words like premium/3D/award/wow (L3), modern/unique (L2), simple/quick (L1).
Ask at most 3 questions, only for facts you cannot sensibly default (brand name, primary CTA, real content). Otherwise proceed with stated assumptions.

## Phase 1 - Brief

Write `BRIEF.md` (or a short brief in chat for a single section): goal + KPI, audience, primary CTA,
sitemap, content inventory, constraints, ambition level. For redesigns, first audit the live site:
screenshot mobile (390px) and desktop (1440px), run Lighthouse, list conversion leaks -> `AUDIT.md`.

## Phase 2 - Art direction (never skip for new designs)

1. Read `references/variety.md` and list the shared design log. Ask for the client's real material (signboard, logo, photos, sites they like).
   Then run `references/brainstorm.md` (5 concept cards) and read `references/design-direction.md`. Load the lead skill that `variety.md` picks.
2. For each of the three best cards decide: a one-line concept, headline and body fonts, 4-6 colour tokens, first-screen layout.
3. New sites and full redesigns: build only those three first screens, each passing `scripts/repeat-check.mjs`. Show them **as pictures** with a
   recommendation and wait for the choice (`variety.md` step 4). Move the two not chosen to an `unused/` folder.
4. After the choice, commit to the full system: type scale, layout, texture, motion language, ONE signature moment.
5. Then copy `templates/PROJECT-CLAUDE.md` to the project root as `CLAUDE.md` and fill it. Every later step obeys it.

## Phase 3 - Build

1. Scaffold with `references/stack.md` defaults unless the project already has a stack (then respect it).
2. Real content first (ask for or draft real copy with `references/conversion.md` page anatomy); no lorem ipsum in final output.
3. Build section by section: layout -> content -> responsive -> motion -> 3D last (lazy-loaded, with a poster fallback).
4. Design tokens as CSS variables; components reused; mobile composed deliberately (not just stacked).
5. Use Context7 for exact current APIs of GSAP / Three.js / R3F / Astro / Next.js before writing non-trivial code.
6. After each major section: run the dev server, screenshot at 390px and 1440px, compare against the brief, fix, then continue.

## Phase 4 - Performance, accessibility, SEO pass

Apply `references/performance.md` budgets: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1 on mobile; JS <= ~200KB gz on marketing pages;
hero 3D <= 3MB total; images AVIF/WebP with explicit sizes; fonts self-hosted WOFF2 + swap.
WCAG 2.2 AA: contrast, focus visible, keyboard, alt text, 24px+ targets, `prefers-reduced-motion` honoured.
SEO: run the build checklist in `references/seo.md`. For a redesign, record the old URLs and rankings before changing anything.

## Phase 5 - QA gate (must pass before saying "done")

Run `references/qa-checklist.md`. Run `scripts/repeat-check.mjs` with the final values and `--scan`; once the design is accepted, `--add` it to the log. Launch the four reviewer subagents in parallel on the running site,
apply their must-fix items, re-screenshot. Report to the user with: screenshots (mobile + desktop),
Lighthouse mobile scores, what was verified, and anything not verified. Never claim a check you did not run.

## Phase 6 - Ship (only when the user asks)

Deploy via Vercel / Netlify / Cloudflare (MCP or CLI), set up analytics (GA4 or Plausible) + Microsoft Clarity,
submit sitemap to Search Console, write `HANDOVER.md` (how to edit content, where things live, budgets to keep).
Deploying, publishing or connecting domains is outward-facing: confirm with the user first.

## Non-negotiables

- Never ship the generic AI look (see the ban list in `references/design-direction.md`).
- Never repeat the headline font, accent colour or first-screen layout of the last five sites without a brand reason (`references/variety.md`).
- One primary CTA per page, visible above the fold on mobile.
- Every animation and 3D effect is optional: the page must read and convert with JS/WebGL off and reduced motion on.
- Respect an existing brand guide or brand skill over any default here.
- Keep the user's files where their project lives; never write into unrelated folders.
