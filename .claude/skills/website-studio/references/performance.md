# Performance budgets and fixes (verified 20 Dec 2026)

## Targets (mobile, 75th percentile of real users)
LCP <= 2.5s - INP <= 200ms - CLS <= 0.1 (thresholds unchanged in 2026; ignore claims of an INP 150ms target). Lighthouse mobile >= 90 in all four categories (Lighthouse 13 uses "Insights" audits).
Only ~57.5% of sites pass all three CWV (CrUX Nov 2026); LCP fails most.
Money quotes for clients: Deloitte "Milliseconds Make Millions" - 0.1s faster mobile = +8.4% retail conversions, +10.1% travel.

## Measure
```bash
lighthouse http://localhost:4321 --only-categories=performance,accessibility,best-practices,seo --form-factor=mobile --output=html --output-path=./lighthouse.html --chrome-flags="--headless"
```
Also: Chrome DevTools MCP performance trace (`debug-optimize-lcp` skill), PageSpeed Insights for live URLs (field data), `web-vitals` library for RUM.

## Checklist
- [ ] LCP element (usually hero image/heading) is in the initial HTML; hero image `fetchpriority="high"`, never `loading="lazy"`, AVIF + WebP fallback, correct `sizes`/`srcset`.
- [ ] Below-fold images `loading="lazy" decoding="async"` with width/height (or aspect-ratio) set.
- [ ] Fonts: self-hosted WOFF2, subset, `font-display: swap`, preload only the above-fold display weight, size-adjusted fallback (`size-adjust`/`ascent-override`) to avoid CLS.
- [ ] JS <= ~200KB gz on marketing pages; 3D, video players, chat, maps, carousels load on interaction/visibility (dynamic import, Astro `client:visible`/`client:idle`).
- [ ] Third-party tags after consent and after load; no render-blocking scripts in `<head>`.
- [ ] Break long tasks (`scheduler.yield()` fallback `setTimeout`) to keep INP < 200ms; debounce scroll/resize handlers; passive listeners.
- [ ] Hero video: H.264 + WebM/AV1, < 3MB, `muted playsinline`, poster image is the LCP.
- [ ] Speculation Rules for likely next pages (Chrome 109+ and Safari 27.3+; Firefox ignores it) - one inline `<script type="speculationrules">` with `"prefetch"` for nav links and `"prerender"` with `"eagerness": "moderate"` for the main CTA target. Pair with cross-document View Transitions for instant-feeling static sites.
- [ ] Images: AVIF + WebP stay the default. JPEG XL is on in Chrome 155+ and Firefox 158+ (partial in Safari, none in Edge): optional extra `<source type="image/jxl">` only.
- [ ] `sizes="auto"` on lazy-loaded responsive images (newly Baseline 2026).
- [ ] CDN/edge hosting, Brotli, immutable cache headers on hashed assets.
- [ ] No layout shift from banners, embeds, ads, web fonts or late-loading components (reserve space).
- [ ] Next.js: Server Components by default, `next/image`, `next/font`, Cache Components (`use cache`). Patch security releases.
- [ ] Astro: zero-JS by default; islands only where interactive; `astro:assets` `<Image>`/`<Picture>`.

## Search and AI answers (2026)
- Google's guide "Optimizing for generative AI features": no special files or markup are needed; Google does not use llms.txt.
  Real text in the HTML, one clear h1, accurate structured data that matches the page, and fast pages are what count.
  llms.txt is optional, for other AI services only.
- Browser agents read the DOM and accessibility tree: semantic landmarks, labelled buttons and real links help "machine experience" too.
- Say plainly who the site is for and what it offers in the first screen of text: AI summaries quote it.
- Search Console has a Generative AI performance report: check it after launch.
- Lighthouse has a "Baseline features" audit; CrUX added experimental soft-navigation metrics (Oct 2026) for SPA-style sites.

## 3D/motion specific
Canvas mounts after first paint with a poster; dpr capped; render loop paused off-screen; model budgets per 3d-webgl.md.
