# Refract studio portfolio

> **Continuing this project**
> The current site is the static export on `main`. The older [Astro handover](https://github.com/somesh2566/somesh2566.github.io/blob/handover/HANDOVER.md) predates the latest direct edits. Rebuilding from it would overwrite those edits.

[Website](https://somesh2566.github.io/) · [Selected Work](https://somesh2566.github.io/#range) · [Lab](https://somesh2566.github.io/lab/) · [Attribution](https://somesh2566.github.io/credits/) · [Production files](https://github.com/somesh2566/somesh2566.github.io/tree/refract-production/production)

## Current site

Serve this directory at the domain root with `python -m http.server 4173 --bind 127.0.0.1`. Keep `.nojekyll` for GitHub Pages.

- [Selected Work](https://somesh2566.github.io/#range) uses a light, tilted stack with ten refreshed videos, stills and project sites. Each project has a floating menu and next-project link.
- [The Lab](https://somesh2566.github.io/lab/) has ten experiments, including the coastal lounge, the particle bottle and the interactive fabric demo.
- [Packages](https://somesh2566.github.io/#packages) and the Lab quiz share three flexible INR offers. The brief can be downloaded or copied locally.
- The showroom sites are concepts. Their shops, bookings and forms demonstrate interactions without processing real payments or reservations.

The [production archive](https://github.com/somesh2566/somesh2566.github.io/tree/refract-production/production) includes the design assets, image credits and review material. Keep that directory off the deployed branch.

## Historical handoff · 18 December 2026

The main branch is the ready-to-serve static site. The repository started from the generated Astro output in a1b37a0. These changes were made directly to the exported pages and assets. The original Astro source project was not present. Keep .nojekyll and serve the repository at the domain root. No npm install, server build, API key or external database is required for the public pages.

For a local preview, run `python -m http.server 4173 --bind 127.0.0.1` at the repository root and open http://127.0.0.1:4173/. Use a web server because the site uses module imports and root-relative asset paths. The separate [refract-production branch](https://github.com/somesh2566/somesh2566.github.io/tree/refract-production) holds editable assets, generation tools, dependency manifests, QA scripts and review images. Keep its production directory out of Pages.

## What changed

- **Refract identity and motion.** Preserved the triangular logo, Bricolage Grotesque, Klein blue, warm yellow and original seven rainbow colours. The home prism is an interactive triangular optical solid with a light-transmitting WebGL shader, a white incident beam, seven outgoing rays, drag and keyboard controls, pause, reduced motion and a fallback. See studio/prism.js, studio/optics.js and studio/identity.css.
- **Selected Work.** A separate blue section with a spectral marker and yellow accents follows Our Approach. Visitors can choose among ten projects, pause the preview clips, switch to a grid, swipe and return to their last project. The final pass added original vector logos inside each concept, matching icons, new posters and sliding video transitions. See studio/showcase.css, studio/work.js, studio/signatures.css, work/, posters/ and media/deck/.
- **Concepts.** Maison Lumen, Vessel, Fieldnote, Ossature, Bright Smile Dental, Atelier Vela, Grain & Ground, Pop Fizz, Tidewatch and Noise Works are fictional demonstrations. They illustrate different business needs. The project links, sample interactions and visual identities are part of the portfolio. The product work includes six Blender-rendered cans with flavour-specific labels, fresh photography and a selectable square glass bottle alongside the ribbed design.
- **Lab.** Eleven interactive examples have filters, preview navigation and links into the project brief. The Alder is a full 3D room. Select Enter the 3D lounge, drag to turn, click the floor or use WASD to move, then try the lamp, record player and full-screen controls. The roughly 10 MB model loads on demand and needs WebGL 2. Its preview is rendered from the same geometry. See lab/lounge/, studio/lounge.js and studio/alder.js. Fabric constraints run in both the worker and the page. Keep studio/cloth-limits.js and both _astro cloth paths in sync.
- **Enquiries.** The project form retains the chosen idea and package, supports INR and USD, and lets the visitor copy or download a brief locally. It does not send email or book appointments. See studio/enquiry.js.

## Verification and open work

Local Chrome checks covered the home layout from 320 to 1920 px, prism pause and reduced motion by canvas comparison, project switching, return navigation, mobile menus, all eleven Lab exhibits, project brief downloads and currency controls. The lounge was exercised in four directions, in full screen and at mobile dimensions. Strong fabric pulls were checked on linen, silk and wool. The final demo logo pass checked all ten pages at 320, 390, 768 and 1440 px. These are browser checks and viewport simulations. Physical-device camera and AR testing is still outstanding.

The studio email or booking URL is undecided. Choose a destination and test a real submission before promising delivery. The demo checkouts, services and data are illustrative. Preserve the credits page when replacing third-party assets. A future Astro build can overwrite edits to compiled HTML and hashed files, so port the changes before switching to a source-based build.

## Revision sequence

The local development history is recorded here for reference. The deployment combines these passes into one verified snapshot.

| Local revision | Work |
| --- | --- |
| d9edea1 | Restored prism interaction and improved Work, demo navigation and Lab |
| 16811f0 | Refined glass rendering, project viewing and local briefs |
| 64e352a | Restored studio identity and spectrum, added the walkable lounge, product assets and fabric stabilization |
| cb3a3a7 | Separated Work visually, designed all ten demo identities and refreshed packaging and previews |

