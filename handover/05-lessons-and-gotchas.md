# 05: Lessons and gotchas

These are things that cost time once. Check here before you debug.

## GitHub and deploying
- **Push protection false alarm.** transformers.js contains the class name `Mistral3` + `ForConditionalGeneration` (one 32-letter word). GitHub flags it as a "Mistral AI API key" and rejects the push. It is not a key.
  - The fix is in `astro-source/scripts/mood-build.mjs`: after building it splits the string (`"Mistral3" + "ForConditionalGeneration"`) in `public/lab/mood/mood-worker.js`.
  - On `main` the built worker already has the split.
  - Never use the "allow secret" link.
- **Rejected push from the deploy folder.** Run `git reset --mixed origin/main` in that checkout, fix the cause, then deploy again.
- **GitHub Pages compresses wasm** on the wire. Hand tracking wasm is 14.7 MB raw and 4.2 MB sent. The mood onnxruntime wasm is 14.3 MB raw and 3.7 MB sent. The mood onnx model is about 16 MB sent.
- **The static site needs a server for local preview** (ES modules, root-relative paths): `python -m http.server 4173 --bind 127.0.0.1`.
- `.nojekyll` must stay at the site root, or Pages drops folders that start with `_` (such as `_astro/`).

## Windows and Git Bash
- Git Bash rewrites arguments that start with `/` into Windows paths. Pass page paths without the leading slash (`node scripts/shot.mjs work/vessel`). Use `MSYS_NO_PATHCONV=1` for `lh-all.sh`.
- `gh` is not on the Bash PATH: `export PATH="/c/Program Files/GitHub CLI:$PATH"`.

## Testing with a real GPU in Playwright
Headless Chromium uses a software renderer by default, so WebGPU and heavy WebGL fail or crawl. Launch it like this:
```js
chromium.launch({ headless: true, args: ['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--use-angle=d3d11','--disable-dawn-features=use_dxc'] })
```
`lab-shot.mjs`, `particles-test.mjs`, `hand-test.mjs` and the others already do this. `SWIFT=1` forces software rendering in some tests.

## Lab specifics
- **Mood model:** runs on WASM. The WebGPU onnxruntime (27 MB) was dropped to keep the site lean. To bring it back, see the `PREFER_WEBGPU` comment in `src/components/lab/mood.ts`.
- **Pause motion:** every self-moving exhibit must check `ctx.still` and listen with `ctx.onStill`. Cloth uses a `{type:'calm', on}` message to its worker. `pause-test.mjs` checks five stages before and after the pause.
- **AR:** model-viewer keeps settling for a few seconds after load. Wait about 7 s before testing stillness.
- **AR QR code:** standard OpenCV decoders failed on rounded "eye" finders and on error level M. Use `errorCorrectionLevel: 'L'`, plain square modules and a 4-module quiet zone. The current code decodes at 1× and 4×.
- **Walk-around room:** no good camera-captured room could be downloaded without an account. The 17 Dec version was baked from CC0 Poly Haven models into 603K Gaussians (`lounge.spz`, 4.65 MB). The labelled CC BY captures on SuperSplat need a login (superspl.at/scene/61d541d1 Hotel Suite, 9d370db9 Reading Room, b49c8638 café). Astra 6.3 then replaced the exhibit with The Alder (a GLB room), and the splat files are still on `main`.
- **Cloth:** the fabric limits live in both `studio/cloth-limits.js` and the `_astro` cloth and worker chunks on `main`. Change both together.
- **Lighthouse accessibility:** small numbered labels (`.m-no`) at 4.49:1 contrast cost points. Raising their opacity to 0.82 got the score to 100.

## Home deck (17 Dec version, in the Astro source)
- The cards sit at 16:9 to cut empty strips from the clips. A `--veil` variable fades the content of the cards behind; the curve is `(d - 0.6) / 0.4`, because a stronger curve made the incoming card look ghosted.
- "Pause the clips" is hidden under reduced motion or Save-Data. Reduced motion shows the grid instead of the deck.

## Budgets that held on 17 Dec
Lighthouse on mobile scored 100 on every category for home, Lab and credits; /work/vessel scored 99/100/100/100. LCP was 0.9 s on home and 1.2 s on Lab. The built site was 103 MB in all, most of it click-to-load Lab assets.
The Astra 6.3 pass added larger clips and posters plus a 10 MB lounge, and **Lighthouse has not been re-run since**.
