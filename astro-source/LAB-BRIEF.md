# Lab brief: seven new exhibits

Project: `C:\Users\DELL\Downloads\studio-showcase`, an Astro 7 site (Three.js r187, GSAP, Lenis, pnpm).
It is "Refract", a web studio's showcase. The `/lab` page proves the studio can do things almost no website does yet.
The owner wants the new exhibits to be **mind-blowing, very new and flawless**: not the usual effects everyone uses.
Each one must still say plainly what it does for a business's customers. That copy lives in
`src/components/lab/pieces.ts`, which is owned by the lead and must not be edited.

## How an exhibit is wired (already done by the lead)
- `src/pages/lab.astro` renders `<Exhibit ... demo="<key>"><XDemo /></Exhibit>`. The wall label (name, "Good for",
  "What it does") comes from `pieces.ts`. The stage is a `<div class="stage" data-demo="<key>">` that wraps your component.
- `src/components/lab/boot.ts` lazy-loads `./<key>.ts` when the stage nears the viewport, then calls
  `init(stage: HTMLElement, ctx: { reduced: boolean; coarse: boolean })`. Your module must export `init`.
  `onVisible(el, fn)` in boot.ts is a helper for pausing render loops off-screen.
- The stubs to replace are `src/components/lab/<Name>Demo.astro` and `src/components/lab/<key>.ts`.

| Key | Exhibit id (`/lab#id`) | Files | Surface |
|---|---|---|---|
| splat | walk-around | SplatDemo.astro, splat.ts | deep navy (`on-deep`), layout `wide` (stage is full width) |
| hand | hand-control | HandDemo.astro, hand.ts | klein blue (`on-klein`), layout `split` (stage is about 7/12 wide) |
| particles | particle-product | ParticlesDemo.astro, particles.ts | deep navy, `wide` |
| cloth | living-fabric | ClothDemo.astro, cloth.ts | paper (`on-light`), `split-rev` |
| depth | depth-photo | DepthDemo.astro, depth.ts | klein blue, `wide` |
| mood | mood-match | MoodDemo.astro, mood.ts | paper, `wide` |
| ar | in-your-room | ArDemo.astro, ar.ts | deep navy, `split` |

You may add more files, but only with your key as a prefix or inside your own folder:
- `src/components/lab/<key>/...`
- `public/lab/<key>/...` for assets and models
- `scripts/<key>-*.mjs` for build-time asset scripts
- `asset-src/lab/<key>/...` for source files

## Hard rules
1. Edit only your own files (listed above). Never edit lab.astro, boot.ts, pieces.ts, Exhibit.astro, credits.ts,
   site.ts, the layouts, other exhibits or package.json. If you need a dependency, install it with
   `pnpm add <pkg>` (the lead accepts that package.json/lockfile change). Tell the lead in your report.
2. Never run `pnpm build`, deploy or git, and never stop the dev servers (dev :4321, preview :4322). Don't delete
   files with `rm`. A safety check blocks it, so don't work around it: leave unused files and list them in your report.
3. **Assets must be legally reusable on a commercial site:** CC0, CC BY, the Unsplash License, or MIT/Apache
   models. You may download from reputable sources only: npm, Poly Haven, Hugging Face (official or onnx-community
   / Xenova repos), Google's MediaPipe storage, GitHub releases of well-known projects. Self-host everything you load
   at runtime under `public/lab/<key>/`. No runtime calls to third-party CDNs or APIs. Report the exact source URL,
   author and licence of every asset so the lead can credit it.
4. **No AI-generated people, no faces.** Existing real photos are in `public/media/<concept>/` (credits in
   `src/config/credits.ts`; use `photo(concept, name)` from there). The Vessel perfume bottle model is at
   `public/models/perfume-bottle.glb` (CC BY 4.0, already credited).
5. **Performance:** nothing heavy may load before the visitor reaches your exhibit. Big downloads (models over about
   2 MB, camera, AI weights) start only on a clear click ("Turn on the camera", "Load the room, 9 MB"), and the button
   states the size. Pause the render loop off-screen (`onVisible`) and when the tab is hidden. Cap the device pixel
   ratio at 2, and lower it on weak devices. Dispose of GPU resources you replace.
6. **Fallbacks:**
   - The Astro component must render a good-looking static state with no JS: a real poster image plus a caption.
     The page must never show an empty box.
   - With `ctx.reduced`, no motion starts on its own.
   - Without WebGPU, use WebGL2. Without WebGL, keep the poster and show a one-line note.
   - With the camera denied, use drag-to-turn.
   - Touch must work (`touch-action` set sensibly so the page can still scroll vertically).
   - Keyboard: every control is a real `<button>`/`<input>` with a visible focus ring. A canvas you can drag also
     responds to arrow keys when focused (`tabindex="0"`, `role="img"` or `application` with an `aria-label` that
     says how to use it).
7. **Visual quality:** this is a premium studio site. Match the page:
   - font: Bricolage Grotesque, `var(--font)`
   - tokens: `--klein #1b2bd6`, `--deep #0b1366`, `--paper #eef0f4`, `--ink #10134a`, `--signal #ffd23f`
   - radius `0.375rem` on stages, buttons `.btn .btn-primary` / `.btn-ghost` already exist globally

   Stages are about 3:2 on desktop and 4:5 on phones (≤520px). Avoid template looks: no glassmorphism cards, no
   neon gradients, no emoji. Captions name a believable sample business, in plain sentence case. Lighting, colour
   and motion must look expensive. Ease everything; no jank.
8. **Copy:** UI text is plain, active, sentence case, no em-dash lists, no "AI-powered" hype. Button labels say
   what happens ("Turn on the camera"). Mention privacy plainly where relevant ("The picture stays on your device").

## Testing (required before you report)
- Dev server: http://127.0.0.1:4321/lab#<id>. It hot-reloads; other people are editing other exhibits at the same
  time, so a reload mid-screenshot can happen. Retry it.
- Screenshot helper (uses the real NVIDIA GPU, WebGL and WebGPU work):
  `cd C:/Users/DELL/Downloads/studio-showcase && node scripts/lab-shot.mjs <id>`. It prints console errors and
  warnings and saves `.shots/lab/<id>-1440.png`.
  - Env vars: `W=1024`, `MOBILE=1` (390 px touch), `REDUCED=1`, `SWIFT=1` (software GL, to test the fallback),
    `WAIT=8000`.
  - Look at the PNGs with the Read tool.
- For interactions, write your own Playwright script in `scripts/<key>-test.mjs`. Launch with
  `chromium.launch({ args: ['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--use-angle=d3d11'] })`.
  Drag, click, press keys, then screenshot. Fake camera:
  `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, optionally with
  `--use-file-for-fake-video-capture=<file.y4m|.mjpeg>`.
- Check at 1440×900, 1024×768 and 390 px mobile, plus reduced motion. Zero console errors. Frame rate: measure with
  requestAnimationFrame over 3 s on the GPU. Aim for 60 fps at 1440. Report the number.
- Use Context7 / current docs when unsure of an API (three/webgpu and TSL change quickly; r187 is installed:
  read `node_modules/three/src` or `node_modules/three/examples/jsm` to confirm).

## Report back (your final message)
- What you built and how it looks and behaves.
- Every file you created or changed.
- Packages added.
- Assets with source, author and licence.
- Download sizes, and what loads when.
- Measured fps.
- What you tested and the screenshot paths.
- Anything not verified.
- Suggested wording changes for the wall label in pieces.ts, if the build differs from the copy there.
