# Performance budgets and fixes (verified Dec 2026)

## Targets (mobile, 75th percentile of real users)
LCP <= 2.5s - INP <= 200ms - CLS <= 0.1. Lighthouse mobile >= 90 in all four categories (Lighthouse 13 uses "Insights" audits).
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
- [ ] Speculation Rules for likely next pages (Chromium) + `<link rel="prefetch">` fallback.
- [ ] CDN/edge hosting, Brotli, immutable cache headers on hashed assets.
- [ ] No layout shift from banners, embeds, ads, web fonts or late-loading components (reserve space).
- [ ] Next.js: Server Components by default, `next/image`, `next/font`, Cache Components (`use cache`). Patch security releases.
- [ ] Astro: zero-JS by default; islands only where interactive; `astro:assets` `<Image>`/`<Picture>`.

## 3D/motion specific
Canvas mounts after first paint with a poster; dpr capped; render loop paused off-screen; model budgets per 3d-webgl.md.
