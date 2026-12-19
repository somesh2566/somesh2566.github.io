// "See it in your room" (lab key `ar`, exhibit #in-your-room).
// Google's <model-viewer> shows the Vessel bottle at real size (12 cm). It is imported only when boot.ts starts this
// module, which happens as the exhibit nears the viewport. On phones that can do AR, our own "See it in your room"
// button sits in model-viewer's ar-button slot: WebXR on Android Chrome, Scene Viewer as the Android fallback,
// Quick Look with a prebuilt USDZ on iPhone and iPad (scripts/ar-assets.mjs). On desktop the QR code takes over.
import type { DemoCtx } from './boot';
import { AR_GLB, AR_USDZ } from './ar/product';

type MV = HTMLElement & { canActivateAR: boolean };

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export async function init(stage: HTMLElement, ctx: DemoCtx) {
  const root = stage.querySelector<HTMLElement>('[data-ar]');
  const view = root?.querySelector<HTMLElement>('[data-view]');
  if (!root || !view) return;
  const go = root.querySelector<HTMLButtonElement>('[data-go]')!;
  const note = root.querySelector<HTMLElement>('[data-note]')!;
  const say = (text: string) => (note.textContent = text);

  if (!hasWebGL()) {
    say('This browser can’t show 3D, so here is a still of the bottle.');
    return;
  }

  // model-viewer 4.4 still loads .hdr files through three's RGBELoader, which prints a deprecation notice on every
  // load. It is harmless; drop exactly that line so the console stays useful.
  const warn = console.warn.bind(console);
  console.warn = (...a: unknown[]) => {
    if (typeof a[0] === 'string' && a[0].startsWith('RGBELoader has been deprecated')) return;
    warn(...a);
  };
  // The package's module entry: it shares the site's three.js (r187) with the other lab exhibits instead of bringing
  // a second copy (r183) that would also trip three's "multiple instances" warning.
  await import('@google/model-viewer');
  const mv = document.createElement('model-viewer') as MV;
  const attrs: Record<string, string> = {
    src: AR_GLB,
    'ios-src': AR_USDZ,
    alt: 'The Vessel perfume bottle, 12 cm tall. Drag or use the arrow keys to turn it.',
    ar: '',
    'ar-modes': 'webxr scene-viewer quick-look',
    'ar-scale': 'fixed', // real size only: no pinch-to-resize in the room
    'ar-placement': 'floor',
    'camera-controls': '',
    'disable-zoom': '', // the wheel keeps scrolling the page
    'disable-pan': '',
    'touch-action': 'pan-y',
    'interaction-prompt': 'none',
    // A calm product camera: slightly above, a long lens, the label turned three-quarters to you
    'camera-orbit': '18deg 76deg 0.44m',
    'camera-target': '0m 0.066m 0m',
    'field-of-view': '24deg',
    'min-camera-orbit': 'auto 55deg 0.44m',
    'max-camera-orbit': 'auto 90deg 0.44m',
    'interpolation-decay': '160',
    // Soft studio light: the same CC0 Poly Haven softbox HDRI the Vessel shop uses (1.6 MB, shared cache)
    'environment-image': '/hdri/studio_small_09_1k.hdr',
    'tone-mapping': 'neutral',
    exposure: '1',
    'shadow-intensity': '1.15',
    'shadow-softness': '0.9',
    loading: 'eager',
    reveal: 'auto',
  };
  if (!ctx.reduced) Object.assign(attrs, { 'auto-rotate-delay': '2500', 'rotation-per-second': '9deg' });
  if (!ctx.reduced && !ctx.still) attrs['auto-rotate'] = '';
  ctx.onStill((still) => mv.toggleAttribute('auto-rotate', !ctx.reduced && !still));
  for (const [k, v] of Object.entries(attrs)) mv.setAttribute(k, v);
  // model-viewer's own loading bar is replaced by the poster underneath
  const bar = document.createElement('div');
  bar.slot = 'progress-bar';
  mv.append(bar);
  go.slot = 'ar-button';
  mv.append(go);
  go.hidden = false; // model-viewer shows the slot only when this device can do AR
  view.append(mv);

  const phone = () => {
    root.classList.add('is-phone');
  };

  // A visible focus ring for keyboard users. :focus-visible does not reach the element when focus sits in its
  // shadow root, so track whether the last input was a key.
  let keyboard = false;
  window.addEventListener('keydown', () => (keyboard = true), true);
  window.addEventListener('pointerdown', () => (keyboard = false), true);
  mv.addEventListener('focus', () => view.classList.toggle('kbd-focus', keyboard));
  mv.addEventListener('blur', () => view.classList.remove('kbd-focus'));

  mv.addEventListener('load', () => {
    requestAnimationFrame(() => view.classList.add('is-live'));
    view.querySelector('.ar-poster')?.setAttribute('aria-hidden', 'true'); // model-viewer describes the bottle now
    // AR support is settled asynchronously (WebXR asks the device); check once it has had a moment
    const decide = () => {
      if (mv.canActivateAR) {
        phone();
        say('');
      } else if (ctx.coarse) {
        phone();
        say('This phone can’t place things in your room, but you can turn the bottle here.');
      }
    };
    decide();
    setTimeout(decide, 600);
  }, { once: true });

  mv.addEventListener('error', (e) => {
    console.warn('[lab] ar: model could not load, keeping the photo.', (e as CustomEvent).detail);
    say('The 3D bottle could not load, so here is a still of it.');
  });
  mv.addEventListener('ar-status', (e) => {
    if ((e as CustomEvent<{ status: string }>).detail.status === 'failed') say('AR could not start on this phone. You can still turn the bottle here.');
  });
}
