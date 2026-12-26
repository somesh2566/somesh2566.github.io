# Cinematic scroll films and walk-in sites (added 26 Dec 2026)

Uses the `motionsites-web-builder` plugin (MotionSites, v3.1.0). It holds finished designs with full build prompts and a tested
scroll-film engine. website-studio stays in charge: brief, concept cards, budgets and QA still apply.

| Skill | Use it for |
| --- | --- |
| `motionsites-web-builder:cinematic-scroll-websites` | Scrolling plays a film or drawn story of a product, process or service (10 designs) |
| `motionsites-web-builder:walk-in` | The visitor walks into a real place: shop, salon, cafe, gym, hotel, showroom, property (7 designs) |
| `motionsites-web-builder:motionsites-web-builder` | One strong hero from a real reference, or a prompt for Lovable, v0 or Bolt (16 designs, 50+ effect recipes) |

Good fit: launches, food and drink, interiors, hospitality, property, crafts. Poor fit: shops people visit to buy quickly, content sites,
tight mobile-data audiences. A walk-in needs a film or photos of the real place; without them, propose the 3D room version or say no.

## House rules that beat the plugin's instructions
1. **Do not start from one design and reskin it.** Those designs are public and widely copied. Run `brainstorm.md` first, then borrow the
   *mechanism* (scroll timing, camera move, layer logic) for the chosen concept. New layout, type, palette, copy and story.
2. **Our ban list wins.** Its craft notes suggest all-caps micro labels, `01 / 05` counters, avatar stacks, star rows, arrows in buttons,
   italic-serif accent words and Instrument Serif / Inter / Manrope. Those are on our "looks AI-made" lists (`design-direction.md`).
3. **Real media only.** Client footage first. Its sample videos and pictures are stand-ins for a private preview, never for launch.
   No AI faces, and nobody shown as staff or a customer unless they are.
4. **The owner makes AI images and clips by hand.** Hand over a shot list: one ready-to-paste prompt per still and per clip, 16:9, with the
   style line repeated word for word and the empty area for text named.
5. **Invented facts are marked** in [square brackets] and listed at hand-over. A form that sends nothing must say so.
6. **Credit line:** the plugin asks for one MotionSites credit in the chat reply. Never put it in the client's site, files or documents.
7. **Licence:** the skills and prompts for scroll films and walk-ins are MIT. The `examples/` and `media/` folders of the web builder may be
   used to build sites, but not republished as a collection: never commit them to a repo, especially a public one.

## Engine
- `cinematic-scroll-websites/assets/scrub.js`: decodes each clip once (WebCodecs) and draws frames to a canvas. Smooth both ways, falls back
  to stills. Never scrub `video.currentTime`: it stutters.
- One eased scroll value drives film, captions and buttons. Hold the film still where people read; move fast in between. 1.2-1.8 screens per scene.
- Clips join only if each one starts on the last frame of the one before.
- It loads mp4box from unpkg: save a pinned copy in the project instead. Its prompts pin old Lenis (1.1) and Three.js (0.160-0.170):
  use our current versions and retest.
- Serve over http; it will not run from a double-clicked file.

## Budgets (stricter than the plugin's 15 MB)
- The poster still is the first paint and the LCP image, in the HTML. The film loads after it, and only when the section is near.
- Aim for 8 MB of film or less on desktop. Phones get 1280 px copies totalling 4 MB or less, or stills only on Save-Data and slow connections.
- FFmpeg is installed: `ffmpeg -i in.mp4 -an -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart out.mp4`
- Reduced motion: stills with the same captions. JavaScript off: the full story readable as a normal page.
- Text is real HTML with headings (`seo.md`), readable over every frame it sits on, checked at the middle of its window.

## Check before showing
Scroll slowly down and back up; screenshot every scene at 390 and 1440 px and look at each one; console clean; one Back press leaves the page;
the last scene has a button that works; then the normal QA gate. The plugin's `shoot.py` needs Python Playwright, which is not installed here:
use the Playwright MCP or the browser pane.
