# QA gate - run before reporting a site as done

Report each item as PASS / FAIL / NOT CHECKED. Never mark PASS without running it.

## Visual
- [ ] Screenshots at 375/390, 768, 1280 and 1440px - no overflow, no horizontal scroll, no overlapping text, no orphaned single words in headlines
- [ ] Matches CLAUDE.md direction (fonts actually loaded, tokens used, no ban-list patterns)
- [ ] Dark/light handled if the design has both; images have consistent art direction
- [ ] `design-critic` subagent run; must-fix items applied

## Function
- [ ] All links and nav work (no 404s); forms submit and show success/error states; buttons have hover/focus/active states
- [ ] Console has no errors; network has no failed requests
- [ ] 404 page exists; redirects from old URLs (redesigns)
- [ ] Analytics + conversion events fire (if set up)

## Performance (perf-auditor subagent)
- [ ] Lighthouse mobile: Performance, Accessibility, Best Practices, SEO >= 90 (report actual numbers)
- [ ] LCP <= 2.5s, CLS <= 0.1, no long tasks > 200ms on interaction
- [ ] JS and 3D budgets met; images AVIF/WebP and sized

## Accessibility (a11y-auditor subagent)
- [ ] Keyboard-only pass: visible focus, logical order, no traps, skip link
- [ ] Contrast AA; alt text; form labels; landmarks; one h1; headings in order
- [ ] `prefers-reduced-motion` disables movement; site usable with JS off for core content
- [ ] Tap targets >= 24px

## SEO
- [ ] Unique title + meta description per page; Open Graph/Twitter image; canonical
- [ ] sitemap.xml, robots.txt, structured data (Organization / LocalBusiness / Product / FAQ as relevant)

## Conversion (conversion-reviewer subagent)
- [ ] Offer understandable in 5 seconds; primary CTA above the fold on mobile; trust near CTA
- [ ] No fabricated proof (testimonials, ratings, logos, numbers) left in

## Report to user
Screenshots (mobile + desktop), Lighthouse numbers, list of what was verified and what was not.
