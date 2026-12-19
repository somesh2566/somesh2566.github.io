# Modern CSS and HTML to use (status checked 20 Dec 2026)

Source: web-features / webstatus.dev, web.dev "New to the web platform", MDN release notes. Chrome and Firefox now ship every
two weeks (since Sep 2026), so re-check status with the `modern-web-guidance` skill or webstatus.dev before relying on anything
in the second list. Always prefer these over JS when they do the job.

## Safe everywhere (Baseline in Chrome, Safari and Firefox)
| Feature | Since | Use it for |
| --- | --- | --- |
| Cross-document view transitions `@view-transition { navigation: auto; }` | 8 Dec 2026 | Page-to-page transitions on static sites (see motion.md) |
| Scroll-driven animations `animation-timeline: scroll()/view()` | 27 Oct 2026 | Reveals, progress bars, parallax without JS |
| Anchor positioning `anchor-name`, `position-anchor`, `position-area`, `position-try` | Jan-Dec 2026 | Tooltips, menus, labels tied to elements; use `anchor-visible`/`anchor-valid` keywords |
| Popover API + `popover="hint"` | hint: 14 Dec 2026 | Menus, tooltips, toasts with light-dismiss and no z-index fights |
| `@scope` | 24 Mar 2026 | Component-scoped styles in Astro/plain HTML without BEM |
| `shape()` in `clip-path` | 24 Feb 2026 | Responsive masks and reveals (replaces SVG `path()` with fixed pixels) |
| `text-box-trim` / `text-box-edge` | Aug 2026 | Optical alignment of big display type and buttons (no extra space above caps) |
| `sibling-index()` / `sibling-count()` | Aug 2026 | Stagger delays and fan-out layouts without JS |
| `field-sizing: content` | Jun 2026 | Auto-growing textareas and inputs in enquiry forms |
| `light-dark()` (widely available Nov 2026), relative colour `oklch(from var(--c) l c h / .5)`, `color-mix()` | - | Theming from a few OKLCH tokens |
| `sizes="auto"` on lazy images | 2026 | Correct responsive image size without hand-written `sizes` |
| `random()` | Nov 2026 | Organic variation (rotation, delay) per element |
| Container size queries | - | Components that adapt to their slot, not the viewport (style queries and `contrast-color()` are Interop 2026 work: test before use) |

## Progressive enhancement only (not in all engines yet - always ship a fallback)
| Feature | Where | Fallback |
| --- | --- | --- |
| Customizable `<select>` (`appearance: base-select`) | Chrome 135+, Safari 27+ | Native select still works |
| CSS `if()`, `@function`, `corner-shape` (squircles, notches) | Chrome, Safari 27.3 | Plain values / border-radius |
| Scroll-state container queries (stuck, snapped) | Chrome only | Static header style |
| Interest invokers `interestfor` (hover/focus popovers) | Chrome only | Click-to-open popover |
| `::scroll-marker` / `::scroll-button` carousels | Chrome only | Scroll-snap row with real buttons |
| `reading-flow` | Chrome only | Keep DOM order = visual order |
| Grid Lanes (masonry) | Safari only (Chrome behind flag) | CSS columns or a small JS layout |
| Speculation Rules | Chrome, Safari 27.3 (not Firefox) | Normal navigation |

## Snippets
```css
/* Tooltip tied to its trigger */
.tip-trigger { anchor-name: --tip; }
.tip { position: fixed; position-anchor: --tip; position-area: top; position-try-fallbacks: flip-block; }

/* Optical display type */
h1 { text-box: trim-both cap alphabetic; }

/* JS-free stagger */
.list > * { transition-delay: calc(sibling-index() * 40ms); }

/* Page transitions on a static site */
@view-transition { navigation: auto; }
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
```
