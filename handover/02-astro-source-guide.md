# 02: Astro source guide (`astro-source/`)

This is the Astro project as it stood when commit a1b37a0 was deployed (17 Dec 2026). It is **behind the live site**; see [01-project-state.md](01-project-state.md).

## Setup
- Node 22.23.4 or newer (22.24 was used) and pnpm 12.
- `cd astro-source && pnpm install`. pnpm may warn `ERR_PNPM_IGNORED_BUILDS` for onnxruntime-node and protobufjs. That is harmless: they are only used by build scripts.
- `pnpm dev` serves http://127.0.0.1:4321. `pnpm build` writes `dist/`. `pnpm preview --port 4322` serves the built site.
- For image generation only: put `GEMINI_API_KEY=...` in `astro-source/.env`, which is git-ignored and never committed. The site itself needs no keys.

## Stack
Astro 7.5 (static output, no framework), scoped CSS, TypeScript. GSAP 3.15 with ScrollTrigger and SplitText, Lenis smooth scroll (`src/scripts/smooth.ts`), Three.js r187 with WebGPU and WebGL, `@google/model-viewer` (AR), `@mediapipe/tasks-vision` (hand), `@sparkjsdev/spark` (Gaussian splats), `@huggingface/transformers` (mood model, built into a worker), `qrcode`, and `@fontsource` fonts (Bricolage Grotesque for the studio; each concept has its own).

## Layout
```
src/config/site.ts        single source of truth: studio name, contact switches (email '', formLive false, whatsapp ''), the ten demos and their stories
src/config/credits.ts     every third-party asset (the /credits page is generated from it)
src/config/ai-images.ts   slots for the owner's AI images (see AI-PROMPTS.md)
src/layouts/              StudioLayout (home, lab, credits), DemoLayout (concept sites)
src/pages/                index, lab, credits, 404, work/<slug>.astro
src/components/studio/    home sections: Hero (+ prism.ts), Listening, Range (the card deck), Perform, Process, Packages, Contact
src/components/demos/<slug>/  each concept brand's components and scripts
src/components/lab/       Exhibit.astro (frame), <Name>Demo.astro (markup), <name>.ts (behaviour), pieces.ts (all Lab wall-label copy), boot.ts (loader)
public/                   heavy assets: lab/ (models, wasm, onnx, splat), media/, video/, posters/, models/, hdri/
scripts/                  build, test, screenshot and asset scripts (below)
asset-src/                small text inputs only; MANIFEST.tsv lists the big originals kept on the original PC
```

Project docs inside `astro-source/`: `CLAUDE.md` (design direction and budgets), `DEMO-GUIDE.md` (rules for the concept brands), `LAB-BRIEF.md` (the Lab plan), `ASSETS.md` (asset rules), `AI-PROMPTS.md` (the 75 images the owner will generate), `REVISION-BRIEF.md` (the F.docx review).

## How the Lab works
- `boot.ts` finds each `.exhibit`, lazy-loads its module when it scrolls near (or receives focus), and calls `init(stage, ctx)`.
- `ctx = { reduced, coarse, still, onStill(fn) }`:
  - `reduced` is prefers-reduced-motion.
  - `coarse` is a touch pointer.
  - `still` is the "Pause motion" toggle, saved in `localStorage['lab-still']`.
  - `onStill` lets a demo react when the toggle changes.
- Heavy exhibits show a gate button with the download size and fetch nothing until it is clicked: splat room 5.8 MB, hand tracking about 12 MB, mood model about 38 MB raw.
- Every exhibit has a static poster, so it works without JS or WebGL.
- Wall-label copy for all exhibits is in `pieces.ts`.

## Scripts (run from `astro-source/`)
| Area | Scripts |
| --- | --- |
| Deploy | `deploy.sh`: **blocked** (see below). `lh-all.sh`: Lighthouse on several pages (`PAGES="..." MSYS_NO_PATHCONV=1 bash scripts/lh-all.sh`) |
| Screenshots | `shot.mjs`, `review-shots.mjs`, `lab-shot.mjs`, `deck-shot.mjs`, `hero-shot.mjs`, `vessel-shot.mjs`, `tidewatch-steps.mjs`, `sheetshot.mjs` |
| Tests | `deck-test`, `pause-test`, `hand-test`, `particles-test`, `particles-edge`, `cloth-test`, `depth-test`, `mood-test`, `splat-test`, `ar-test`, `check-ink`, `loadtime` |
| Asset builds | `splat-build` (+ `splat-bake.js`), `mood-build`, `depth-build`, `particles-sample`, `ar-assets`, `prep-bottle`, `glb-info`, `posters`, `deck-clips`, `hero-poster`, `hand-poster`, `cloth-poster`, `ar-poster` |
| Images | `fetch-photos` (Unsplash, writes credits), `process-ai` (turns the owner's AI images into web sizes), `gen-image` (Gemini, needs `.env`), `set-why.py` (edits concept stories) |

Most test and screenshot scripts expect the dev server on :4321 or the preview on :4322. The first comment line of each script says how to use it.

## Bringing the two lines together
The live site has the Astra 6.3 work and Astro doesn't. Until they are merged, **only edit `main`** (Option A in [HANDOVER.md](../HANDOVER.md)). To return to building from Astro:

1. List what changed: `git diff --stat a1b37a0 origin/main` (about 80 files). Everything in `studio/`, the new media, posters and clips, `models/perfume-bottle-square.glb`, `lab/lounge/`, `work/*/mark.png`, and edits in the page HTML and two `_astro` cloth files.
2. Copy the new static files into `astro-source/public/`, keeping their paths (`studio/`, `lab/lounge/`, `media/...`, `posters/`, `models/`, `work/<slug>/mark.png`). They are plain CSS and ES modules, so Astro serves them as they are.
3. Port the HTML edits into the `.astro` files. Diff each live page against the 17 Dec build page (`git diff a1b37a0 origin/main -- index.html lab/index.html work/vessel/index.html ...`), then move the new markup, copy and `<link>`/`<script>` tags into the matching component, layout or `pieces.ts`.
4. Port the cloth limits from `_astro/cloth.*.js` and `_astro/worker-*.js` into `src/components/lab/cloth/sim.ts` and `worker.ts`, using the same constants as `studio/cloth-limits.js`.
5. Keep `README.md` (handoff) and `.nojekyll` in the deployed output. `public/.nojekyll` already exists; add `README.md` to `public/` if it should stay.
6. Run `pnpm build`, serve `dist/`, and compare against the live site page by page at 390 and 1440 px (`review-shots.mjs`). Run all the tests above.
7. Only then deploy, with `ALLOW_ASTRO_DEPLOY=1 SITE_DIR=/path/to/a/checkout/of/main bash scripts/deploy.sh "message"`. The script replaces every file in that checkout with `dist/`.

## Deploying from Astro (after the merge only)
`deploy.sh` copies `dist/` into the `main` checkout named by `SITE_DIR` (default `../studio-showcase-site`, which was the layout on the original PC), commits as the no-reply address and pushes. If GitHub rejects the push, run `git -C ../studio-showcase-site reset --mixed origin/main`, fix the cause, and run it again.
