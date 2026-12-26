# QA gate - run before reporting a site as done

Report each item as PASS / FAIL / NOT CHECKED. Never mark PASS without running it.

## Visual
- [ ] Screenshots at 375/390, 768, 1280 and 1440px - no overflow, no horizontal scroll, no overlapping text, no orphaned single words in headlines
- [ ] Matches CLAUDE.md direction (fonts actually loaded, tokens used, no ban-list patterns)
- [ ] Dark/light handled if the design has both; images have consistent art direction
- [ ] `design-critic` subagent run; must-fix items applied
- [ ] Slop pass: no item from the `design-direction.md` ban list (incl. the 2026 tells); no "needs a reason" font used without a written reason;
      `/impeccable audit` run where the Impeccable skill is installed. (`npx impeccable detect <url>` gives a scored scan but downloads a
      native engine: run it only with the owner's OK.)
- [ ] Copy pass: no AI copy tells (`conversion.md`); `taste-skill:taste-copywriting` used on flagship pages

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
- [ ] EU-facing site: accessibility statement page linked in the footer (EAA)

## Variety
- [ ] `repeat-check.mjs` run with the final values and `--scan`: clear, or each repeat has a real brand reason
- [ ] First screen compared by eye with the last five in `~/.claude/design-log/heroes/`: could not be mistaken for any of them
- [ ] Accepted design saved with `--add` and a picture

## SEO
- [ ] Unique title + meta description per page; Open Graph/Twitter image; canonical
- [ ] `seo.md` build checklist run; sitemap.xml, robots.txt (search bots allowed), no leftover `noindex`, main text present in the raw HTML
- [ ] Structured data matches the visible page and passes the Rich Results Test (Organization / LocalBusiness / Product; no FAQPage: retired May 2026)
- [ ] One press of Back leaves the page or closes the open layer (scroll stories, transitions, modals, quizzes)
- [ ] Redesign: every old URL returns 200 or a single 301 to its closest new page
- [ ] First screen of text says who the site is for and what it offers (AI answers quote it); content is real text, not images
- [ ] Lighthouse "Baseline features" audit reviewed: anything not yet Baseline has a fallback (`modern-css.md`)

## Conversion (conversion-reviewer subagent)
- [ ] Offer understandable in 5 seconds; primary CTA above the fold on mobile; trust near CTA
- [ ] No fabricated proof (testimonials, ratings, logos, numbers) left in

## Report to user
Screenshots (mobile + desktop), Lighthouse numbers, list of what was verified and what was not.
