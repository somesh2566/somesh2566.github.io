# SEO and AI search (checked 26 Dec 2026)

Read for every full site, landing page, store or redesign, and for any "rank", "Google", "SEO", "AI search" or "traffic dropped" request.
Facts marked [G] come from Google's own documentation, [O] from the named vendor's own page, [S] from surveys or third-party studies
(useful direction, not proof). Re-check https://developers.google.com/search/updates before quoting a rule older than two months.

## What matters, in order
1. The page can be crawled, rendered and indexed.
2. It answers a real need with something only this business can say.
3. Titles, headings, links and images make the subject plain.
4. It is fast, stable and easy to use on a phone (`performance.md`).
5. Other real people and sites mention it.
Google says optimising for AI Overviews and AI Mode *is* SEO; "AEO" and "GEO" need no separate tricks [G].

## Build checklist
Crawling and indexing
- [ ] Every page returns 200, sits in `sitemap.xml` (absolute canonical URLs, real `<lastmod>`), and is reachable by a normal `<a href>`.
- [ ] `robots.txt` does not block CSS, JS or images. No stray `noindex` left over from staging. Staging itself is behind a login or `noindex`.
- [ ] One canonical per page; http/https, www and trailing-slash variants all redirect to one version.
- [ ] Main content is in the HTML response, not only drawn by JavaScript. Check with "view source" or `curl`, then URL Inspection.
- [ ] Missing pages return a real 404 with a helpful page. Do not redirect them all to the home page or block them in robots.txt [G].
- [ ] URLs: short, lowercase, words split with hyphens (not underscores) [G].
Page content
- [ ] Unique `<title>`: main subject first, brand last. No official character limit; keep the important words in the first ~55 characters.
- [ ] Unique meta description written as a reason to click. One clear `<h1>`; headings that describe their section.
- [ ] The first screen says in real text what this is, who it is for and where (city or region if local).
- [ ] Descriptive link text; related pages link to each other. No orphan pages.
- [ ] Images: real `alt`, descriptive file names, `<img>` rather than CSS background for anything meaningful.
- [ ] `og:image` (1200x630 or larger). Google uses schema.org markup and `og:image` when it picks thumbnails for Search and Discover [G].
- [ ] Favicon, site name in `WebSite` markup, `lang` on `<html>`; `hreflang` pairs if there are several languages or countries.
Back button
- [ ] Never trap or rewrite the Back button. "Back button hijacking" is a named Google spam policy since April 2026 [G]. Check scroll
      stories, page-transition routers, modals and quizzes: one Back press must leave the page or close the layer the visitor opened.

## 3D, film and scroll sites (our usual work)
- Every headline, caption, price and button is real HTML text on top of the canvas or video, never baked into a frame.
- A scroll story still needs one `<h1>`, an `<h2>` per scene, and a plain section after it with the practical facts.
- Text revealed on scroll must be in the DOM at load and visible with JavaScript off or motion reduced.
- Give each project, product or place its own URL. One long page cannot rank for ten subjects.
- Videos worth finding: a real `<video>` or embed on its own page, a crawlable file, a poster, `VideoObject` markup.
- Demo or concept sites with invented businesses: `noindex` them if they could be mistaken for real companies.

## Structured data (JSON-LD, must match what the page visibly shows)
| Site | Use |
| --- | --- |
| Any business | `Organization` (or the most specific `LocalBusiness` type), `WebSite`, `BreadcrumbList` |
| Shop | `Product` + `Offer` (price, currency, availability, shipping, returns), `category`, real `aggregateRating` only |
| Article / news | `Article` with a named author, dates, image |
| Events, jobs, recipes, video, holiday rentals, software | Their own type: see Google's search gallery |
- **FAQ rich results are gone:** they stopped showing on 7 May 2026 and Google removed the documentation in June [G]. Keep an FAQ on the
  page when it helps buyers, but do not add or sell `FAQPage` markup as an SEO gain. Some installed skills (`sanity:seo-aeo-best-practices`)
  still recommend it: ignore that part. How-to and practice-problem results are retired too.
- Never mark up fake, bought or undisclosed incentivised reviews: explicitly against the review snippet rules since July 2026 [G].
- Structured data is not required for AI features and there is no special AI schema [G].
- Test with the Rich Results Test before launch.

## AI search
What Google says to ignore [G]: `llms.txt` (Google does not read it; harmless for other tools), chopping text into chunks, rewriting text
for AI, chasing fake mentions, writing a page for every phrasing of a question (that is scaled content abuse).
What helps:
- First-hand, specific content: your own numbers, photos, process, prices, failures, opinions. "Seven tips" pages anyone could write do not.
- Facts kept current and consistent across the site, Business Profile, Merchant Center and social pages.
- Good images and video beside the text.
Settings to check at launch:
- Search Console > Settings > Search generative AI: worldwide since 31 Aug 2026; the default is *include*. Leave it on unless the client
  objects. Turning it off removes the site from AI Overviews and AI Mode but does not change normal ranking [G].
- `Google-Extended` in robots.txt limits Gemini training and grounding. It does not affect Search [G].
- robots.txt for other assistants. To be findable, allow the search bots; training bots are a separate choice for the client:

| Company | Search (allow to be found) | Training (client's choice) | Visits when a user asks |
| --- | --- | --- | --- |
| OpenAI [O] | `OAI-SearchBot` | `GPTBot` | `ChatGPT-User` |
| Anthropic [O] | `Claude-SearchBot` | `ClaudeBot` | `Claude-User` |
| Perplexity [O] | `PerplexityBot` | none | `Perplexity-User` |

  Check the firewall too: Cloudflare and similar tools may block these bots even when robots.txt allows them.
AI agents that browse for people read screenshots, the HTML and the accessibility tree [G]: real `<button>`/`<a>`/`<label for>`, no
invisible overlays over controls, a stable layout, nothing essential on hover only. WebMCP is an origin trial: do not build client work on it.

Be honest about traffic [S]: a randomised field study (early 2026) found AI Overviews cut organic clicks by about 38% on searches that
show them; clicks on the AI citations themselves are around 1%. Sell SEO on enquiries and sales, not on visit counts.

## Local businesses (salons, clinics, cafes, builders, studios)
- Google Business Profile comes first: right primary category (the strongest factor in Whitespark's 2026 survey [S]), true name, hours,
  services, real photos, posts. Profile Q&A was retired in late 2025; AI now answers from the profile and website, so keep both complete.
- Steady recent reviews matter more than one burst [S]. Ask every customer; never pay, gate or write them.
- Site: one page per real service and per real location, with address, map, phone, WhatsApp, local photos and `LocalBusiness` markup.
  No copy-paste "service in every city" pages.
- Name, address and phone identical everywhere.

## Shopify and other shops
- Unique descriptions (not the supplier's), clear titles with material, size and use, full variants, barcode/GTIN, product type,
  real shipping and return policies. These same fields feed Google, ChatGPT and other assistants through Shopify Catalog [O].
- Google AI Mode and Gemini get products through Merchant Center: keep the Google & YouTube channel syncing and fix disapprovals.
- Collection pages do the ranking for "linen duvet covers"-type searches: give each a short useful intro, filters that do not create
  endless indexable URLs, and links to guides.
- Fill in the store's policies and Shopify's knowledge base so assistants answer correctly.
- Discontinued product: 301 to the closest real replacement, otherwise let it 404. Out of stock: keep the page.

## Redesigns and moves (where most traffic is lost)
1. Before: export top pages and queries from Search Console, crawl all URLs, save titles, headings and copy that rank.
2. Keep URLs when possible. Otherwise map each old URL to its closest new page with a 301, no chains.
3. Do not delete ranking copy for a cleaner look: restyle it or move it lower.
4. Launch: remove staging `noindex`, submit the sitemap, test the redirects, watch 404s and indexing for four weeks.

## When traffic moves
Compare the date with the Search Status Dashboard before changing anything. Late 2026 was busy [G]: core update from 10 Nov, spam update
8-9 Dec, December core update finished about 18 Dec, and a January 2027 core update is already announced. Wait until a rollout ends and
about a week has passed, then compare the same weekdays. Check for tracking changes, lost pages and seasonality before blaming an update.

## Measure
Search Console on day one (domain property). Performance report for queries; the Generative AI report now has clicks and CTR; Insights
shows AI query groups and impression share [G]. Analytics: enquiries, calls, WhatsApp taps and sales by landing page.

## Never
Promise rankings or dates; buy links or reviews; publish bulk AI pages; hide text; copy competitor pages; invent authors, awards or statistics.

## Sources
Google: search/updates, ai-optimization-guide, gen-ai-controls, structured-data search gallery (developers.google.com/search);
status.search.google.com; web.dev/articles/ai-agent-site-ux. OpenAI: developers.openai.com/docs/gptbot. Anthropic: support.claude.com
article 8896518. Perplexity: docs.perplexity.ai/guides/bots. Shopify: help.shopify.com "Optimizing products for AI platforms".
Studies: searchenginejournal.com (AI Overviews field study), orbitmedia.com (AI citation CTR), whitespark.ca (local ranking factors 2026).
