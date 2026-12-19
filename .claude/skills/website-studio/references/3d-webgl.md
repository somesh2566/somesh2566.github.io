# 3D and WebGL (verified Dec 2026)

## Versions and choices
- Three.js r187 (MIT). WebGPURenderer (`three/webgpu`) + TSL (`three/tsl`) auto-falls back to WebGL 2 but is still "experimental": use WebGLRenderer for client work unless you need compute/new post FX. ShaderMaterial and EffectComposer do NOT work on WebGPURenderer.
- React Three Fiber v9.8 (needs React 19) + drei 10.7 + @react-three/postprocessing 3.2. R3F v10 is beta (WebGPU default): don't use for client work until stable.
- Svelte: Threlte 8. Vue: TresJS 5.
- No-code: Spline (runtime ~296KB JS + ~1MB WASM gz; max 3 embeds/page; code export needs Pro) - fine for quick heroes, poor for budgets. Unicorn Studio for shader backgrounds. Rive for interactive 2D (state machines). dotLottie player for simple AE animations.
- Gaussian splats: Spark (`@sparkjsdev/spark` 2.x, MIT, three-based) with SPZ files (Scaniverse / SuperSplat). Avoid Luma web (abandoned). Theatre.js is stalled - use GSAP timelines.
- WebGPU reaches ~87% of users; always keep a WebGL path.
- Always check current APIs via Context7 before writing R3F/drei/Three code.

## Model pipeline (every model, before shipping)
```bash
npx @gltf-transform/cli inspect in.glb
gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress webp   # or --compress draco
gltf-transform resize out.glb out.glb --width 1024 --height 1024
npx gltfjsx out.glb --types --transform   # R3F component
```
KTX2/Basis for GPU textures (`gltf-transform etc1s|uastc`, KTX2Loader with transcoder path + detectSupport). Bake lighting/AO in Blender.

## Budgets
- Hero 3D total (model + textures + libs) 1-3MB on mobile; banner-type view 500KB / 30K triangles; product view max 3MB / ~150K tris (3D Commerce guidelines).
- Textures 1024px (512px low-end mobile). Few draw calls; instance repeated meshes.
- dpr capped `[1, 1.75]`; `frameloop="demand"` when idle; pause when off-screen (IntersectionObserver); `<PerformanceMonitor>` to degrade.

## Integration rules
1. HTML headline + CTA render first. Canvas mounts after load/idle (dynamic import, `client:visible` in Astro), with a static poster image in its place, so 3D is never the LCP element.
2. Fallbacks: no WebGL, `prefers-reduced-motion`, low-memory devices -> poster image / video.
3. Scroll-driven 3D: drive the camera/timeline from GSAP ScrollTrigger (or drei ScrollControls) - one source of truth for progress.
4. Keep all 3D in `src/components/three/`, lazy-loaded, disposed on unmount.
5. Test on a low-end Android profile (Chrome DevTools CPU 4x throttle) before sign-off.

## Ready prompt: product hero
Load /models/product.glb with useGLTF; drei <Environment preset="studio"> + ContactShadows; slow auto-rotate; drag-to-orbit with clamped angles;
subtle Bloom. HTML headline/CTA first, lazy Canvas with poster fallback, dpr [1,1.75], frameloop demand when idle, pause off-screen,
static poster when no WebGL or reduced motion.

## Ready prompt: configurator
Material/colour swatches swap materials by name; selected variant held in state and synced to URL + cart line item; price updates live;
AR quick-look link (USDZ for iOS, model-viewer/scene-viewer for Android) when assets exist.
