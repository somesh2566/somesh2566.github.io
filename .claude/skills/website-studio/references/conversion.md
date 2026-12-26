# Conversion (CRO) rules and page anatomy

## Benchmarks to know
Median landing page converts 6.6% (Unbounce, 41K pages; SaaS 3.8%, e-commerce 4.2%, professional services 6.1%).
5th-7th grade reading level copy converts 11.1% vs 5.3% for professional-level copy. 83% of landing visits are mobile.
Cart abandonment averages 70.22%; top causes: extra costs (40%), slow delivery (20%), distrust (19%), forced account (18%), long checkout (17%) (Baymard).
Ideal checkout 12-14 form elements (7-8 fields). 5 reviews vs none = 270% more likely to buy (Spiegel).
57% of viewing time is above the fold; value proposition must land in ~10 seconds (NN/g).

## Page anatomy (what a landing page must answer, not a layout)
Use this as a list of questions to cover. Choose the order from what this buyer asks first, merge or drop what does not apply, and take the
first-screen layout from `variety.md`. Do not stack nine sections in this order by habit: that is one reason our sites looked alike.
1. Hero: what it is, for whom, and ONE obvious action, understood in five seconds. A trust cue nearby. Headline-left with a picture-right is only one way.
2. Proof strip: logos, rating, press.
3. Problem -> outcome, in the customer's words.
4. How it works: 3 steps.
5. Features as benefits ("so what?" answered).
6. Deep proof: case study with numbers, testimonials (video if possible), before/after.
7. Offer & pricing: anchor, inclusions, guarantee / risk reversal.
8. FAQ: real objections.
9. Final CTA: repeat offer; urgency only if true.

## Copy tells that read as AI (2026) - rewrite them
"Build faster. Ship smarter." style paired slogans; "Get started" as the only CTA; "Unlock / Elevate / Seamless / Supercharge";
a headline that never says who it is for; unverified star-rating rows; fake avatar stacks ("Join 10,000+ happy users").
Use `taste-skill:taste-copywriting` for a copy pass on any page with real business copy.

## Rules
- One primary action per page; secondary actions visually quieter.
- CTA copy states the outcome ("Book a viewing", "Get my quote"), never "Submit"/"Learn more".
- Sticky CTA on mobile; tap targets >= 24x24 (WCAG 2.2), ideally 44px.
- Forms: minimum fields, inline validation, progress for multi-step, thank-you page that sets expectations.
- Trust next to the action (reviews, guarantees, payment badges), not only in the footer.
- E-commerce: total price early, guest checkout, delivery date shown, sticky add-to-cart, quick add, clear returns.
- India / Gulf / local businesses: WhatsApp click-to-chat and click-to-call prominent.
- Never invent testimonials, ratings, client logos or statistics; use clearly marked placeholders until the client supplies real ones.

## Measurement setup
GA4 or Plausible + Microsoft Clarity (free heatmaps/recordings). Track primary CTA clicks and form submits as conversion events.
A/B tests: PostHog (free to 1M events) or GrowthBook (free self-hosted). Google Optimize no longer exists.
Write 3-5 headline/CTA variants with different angles (outcome, loss aversion, social proof, speed, exclusivity) for testing.

## Accessibility is conversion and legal risk
WCAG 2.2 AA (WCAG 3 is still a draft, years from final). European Accessibility Act applies since 28 June 2025 (e-commerce, banking, transport...);
the first public fines (Czechia, 2026) were for a missing accessibility statement, so every EU-facing site needs one. EN 301 549 v4.1.1
(Sep 2026) brings WCAG 2.2 AA into the EU standard. US: ~5,100 digital accessibility lawsuits in 2025; ADA Title II (public bodies)
WCAG 2.1 AA deadline moved to April 2027 (large) / 2028 (small).
