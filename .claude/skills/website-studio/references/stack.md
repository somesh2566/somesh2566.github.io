# Stack decisions and scaffolding (verified 26 Dec 2026)

## Decision table

| Situation | Framework | Why |
| --- | --- | --- |
| Marketing site, portfolio, landing page, blog, docs | **Astro 7** (7.5) | Zero JS by default, islands only where needed, best Core Web Vitals |
| E-commerce (custom), logged-in areas, dashboards, apps | **Next.js 16.5** (App Router, RSC, Cache Components) | Server components, caching, ecosystem |
| Shopify store | Shopify theme (Liquid, Online Store 2.0) or **Hydrogen** for headless | Merchant can self-manage; use shopify-ai-toolkit skills |
| Client must edit visually themselves, no dev retainer | Webflow / Framer (design there) | Hand-coded is wrong when the client needs no-code editing |
| Single quick prototype / artifact / one-pager demo | Plain HTML + CSS + a little JS, or `web-artifacts-builder` | Fastest to share |
| Existing repo | **Keep its stack** | Never migrate frameworks unasked |

Styling: Tailwind CSS v4.3 + CSS custom properties as tokens (default), or CSS modules for heavy art direction.
Components: shadcn/ui (copy-in, owned) on React; native HTML + small islands on Astro.
Motion: GSAP + ScrollTrigger + Lenis (see motion.md). React UI micro-interactions: Motion (`motion/react`).
3D: Three.js r188 for new work (read the upgrade warning in 3d-webgl.md); React Three Fiber v9 + drei inside React; plain Three.js inside Astro islands (see 3d-webgl.md).
CMS: Sanity (structured, great DX) or Payload (self-hosted, Next-native); Shopify for commerce; markdown/MDX content collections for small sites.
Forms: Netlify Forms, Formspree, or a server action -> email (Resend) / Supabase table. Always spam protection (honeypot or Cloudflare Turnstile).
Hosting: Vercel (Next), Netlify or Cloudflare Pages/Workers (Astro, static). Cloudflare owns Astro since Jan 2026.
Build tooling: Vite 8 (Rolldown replaces esbuild/Rollup); Astro 7.5 needs Node 22.23.4+.
Analytics: Plausible or GA4 + Microsoft Clarity (free heatmaps/recordings); PostHog or GrowthBook for A/B tests.

## Astro 7 notes (released 22 Jun 2026; 7.5 current)
- Rust `.astro` compiler is stricter: unclosed or mis-nested tags are build errors (no auto HTML repair), and whitespace between
  elements collapses JSX-style, so check inline gaps between links/spans after upgrading.
- Markdown now uses the Rust processor by default; projects with remark/rehype plugins must add `@astrojs/markdown-remark`.
- Built-in Fonts API (Astro 6+) for self-hosted fonts with fallbacks; stable CSP; experimental incremental static builds (7.2).
- 7.4: `astro build --timings` shows what is slow, and fonts warn when a provider lacks a weight. 7.5 (10 Dec): `dist/` can be built in CI and
  moved; optional Rust image service `@astrojs/image-napi` (Sharp stays the default).
- Upgrading 6 -> 7: `pnpm dlx @astrojs/upgrade`, then build and diff the HTML of every page.

## Scaffolding commands (pnpm is installed globally; npm also fine)

```bash
# Astro + Tailwind
pnpm create astro@latest my-site -- --template minimal --install --git
cd my-site && pnpm astro add tailwind sitemap
# add React islands only if needed (for R3F / Motion):
pnpm astro add react

# Next.js
pnpm create next-app@latest my-app --ts --tailwind --eslint --app --src-dir --import-alias "@/*"
cd my-app && pnpm dlx shadcn@latest init

# Motion & scroll
pnpm add gsap lenis            # GSAP incl. SplitText, ScrollTrigger etc. is free
pnpm add motion                # React only, import from "motion/react"

# 3D
pnpm add three @react-three/fiber @react-three/drei @react-three/postprocessing   # React
pnpm add three                                                                    # vanilla / Astro
pnpm add @react-three/rapier                                                       # physics, optional
pnpm add @sparkjsdev/spark                                                         # Gaussian splats, optional

# Fonts (self-hosted)
pnpm add @fontsource-variable/<font-name>   # or download WOFF2 from Fontshare / Google Fonts into /public/fonts

# Sanity
pnpm create sanity@latest -- --template clean --create-project "Site" --dataset production
```

Global CLIs available on this machine: `pnpm`, `vercel`, `lighthouse`, `gltf-transform`, `serve`.
Use `npx netlify-cli` for Netlify, `npx gltfjsx` for R3F model components.

## Project skeleton

```text
CLAUDE.md          design direction + rules (from templates/PROJECT-CLAUDE.md)
BRIEF.md           goals, KPI, audience, sitemap
AUDIT.md           baseline of the old site (redesigns)
DESIGN.md          tokens, type scale, components, motion rules (extract once direction is approved)
src/components/    sections/, ui/, three/ (3D isolated + lazy-loaded)
src/styles/        tokens.css, global.css
public/models/     optimised .glb only
public/fonts/      woff2 only
tests/visual/      Playwright screenshot specs
```
