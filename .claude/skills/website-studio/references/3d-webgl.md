# 3D and WebGL (verified 26 Dec 2026)

## Versions and choices
- Three.js r188 (MIT, 21 Dec 2026). WebGPURenderer (`three/webgpu`) + TSL (`three/tsl`) falls back to WebGL 2 automatically.
  New builds that need compute, splats or new post FX: start on WebGPURenderer + TSL. Ports of existing WebGLRenderer code, or anything
  built on ShaderMaterial / EffectComposer (these do NOT work on WebGPURenderer): stay on WebGLRenderer. Test the fallback path on a
  machine without WebGPU before sign-off.
- **Upgrading r187 -> r188 changes looks and removes code.** Pin the version on finished sites; upgrade only with before/after screenshots.
  Ambient and hemisphere lights now reflect on standard/physical materials (lower their intensity if an environment map is used); ambient
  occlusion is weaker; `LightProbe` no longer lights anything. Removed: `GTAOPass`, `SAOPass`, `SSAOPass`, `SSRPass`, `TAARenderPass`,
  `Refractor`, `Water2`, `ACESFilmicToneMappingShader`, `GammaCorrectionShader` (use `OutputPass`), `ProgressiveLightMap`.
  Screen-space AO and reflections now need WebGPURenderer nodes. New: crossfading between LOD levels.
- r185 added WebXR on WebGPU; r186 added native Gaussian splatting on WebGPU/TSL (PLY/SPZ, raycasting, culling).
- React Three Fiber v9.8.2 (needs React 19) + drei 10.7 + @react-three/postprocessing 3.2. R3F v10 is beta (WebGPU default): don't use for client work until stable.
- Svelte: Threlte 8. Vue: TresJS 5.
- Spline MCP is configured at user scope (`spline`, sign in once with `/mcp`): Claude can build and edit Spline scenes and export to vanilla three.js / R3F code, which avoids the heavy runtime below.
- No-code: Spline (runtime ~296KB JS + ~1MB WASM gz; max 3 embeds/page; code export needs Pro) - fine for quick heroes, poor for budgets. Unicorn Studio for shader backgrounds. Rive for interactive 2D (state machines). dotLottie player for simple AE animations.
- Gaussian splats: Spark (`@sparkjsdev/spark` 2.5, 25 Dec 2026: SOG v3, faster SPZ v4 loading; MIT, three-based; LOD + streaming on WebGL 2) with SPZ files (Scaniverse / SuperSplat), or Three.js r186+ native splats when already on WebGPURenderer. Avoid Luma web (abandoned). Theatre.js is stalled - use GSAP timelines.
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
