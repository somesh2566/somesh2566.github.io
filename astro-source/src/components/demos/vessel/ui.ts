// Vessel: binds the scent finder and the configurator to the shared config, and keeps the price, labels,
// label preview and SVG bottle in step.
import { subscribe, setConfig, getConfig, scentOf, capOf, shapeOf, priceOf, money, describe, ENGRAVING_MAX, SIZES, type Config, type ScentId, type Size, type CapId, type ShapeId } from './config';
import { drawLabel, labelFontsReady, LABEL_RATIO } from './label';

export function initUI(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-cfg]');
  if (!form) return;
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s);
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view = $('[data-stage-label]');
  const fallback = $<SVGSVGElement>('[data-fallback]');
  const fbName = $<SVGTextElement>('[data-fallback-name]');
  const fbText = $<SVGTextElement>('[data-fallback-text]');
  const engraving = form.elements.namedItem('engraving') as HTMLInputElement;

  const read = (): Partial<Config> => {
    const fd = new FormData(form);
    return {
      shape: (fd.get('shape') as ShapeId | null) ?? 'ribbed',
      scent: fd.get('scent') as ScentId,
      size: Number(fd.get('size')) as Size,
      cap: fd.get('cap') as CapId,
      // eslint-disable-next-line no-control-regex
      engraving: String(fd.get('engraving') ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, ENGRAVING_MAX),
    };
  };
  form.addEventListener('change', () => setConfig(read()));
  engraving.addEventListener('input', () => setConfig(read()));

  const pickScent = (id: string) => {
    const input = form.querySelector<HTMLInputElement>(`input[name="scent"][value="${id}"]`);
    if (!input) return null;
    input.checked = true;
    setConfig(read());
    return input;
  };

  // Live label preview beside the engraving field: the same drawing as the label on the 3D bottle
  const preview = $<HTMLCanvasElement>('[data-label-preview]');
  const previewCtx = preview?.getContext('2d') ?? null;
  const sizePreview = () => {
    if (!preview) return;
    const w = preview.clientWidth || 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    preview.width = Math.round(w * dpr);
    preview.height = Math.round((w / LABEL_RATIO) * dpr);
  };
  if (preview) {
    preview.hidden = false;
    sizePreview();
    new ResizeObserver(() => { sizePreview(); paintPreview(); }).observe(preview);
  }
  const paintPreview = () => {
    if (preview && previewCtx) drawLabel(previewCtx, preview.width, preview.height, getConfig());
  };
  labelFontsReady().then(paintPreview);

  subscribe((c) => {
    const scent = scentOf(c);
    const price = money(priceOf(c));
    const set = (sel: string, t: string) => { const el = $(sel); if (el) el.textContent = t; };
    set('[data-notes]', `${scent.top}. ${scent.heart}. ${scent.base}.`);
    set('[data-price]', price);
    set('[data-price-sub]', `${c.size} ml${capOf(c).extra ? `, porcelain cap + €${capOf(c).extra}` : ''}, engraving included`);
    set('[data-tag-scent]', scent.name);
    set('[data-tag-size]', `${c.size} ml, ${shapeOf(c).name.toLowerCase()} glass`);
    set('[data-tag-cap]', `${capOf(c).name} cap`);
    set('[data-count]', `${c.engraving.length}/${ENGRAVING_MAX}`);
    set('[data-mbar-price]', price);
    set('[data-mbar-sub]', `${scent.name}, ${c.size} ml`);
    view?.setAttribute('aria-label', `Bottle preview: ${describe(c)}`);
    root.style.setProperty('--liquid', scent.color);
    // SVG fallback bottle
    view?.style.setProperty('--size-scale', String(SIZES.find((s) => s.ml === c.size)!.scale));
    fallback?.setAttribute('data-cap', c.cap);
    fallback?.toggleAttribute('data-engraved', !!c.engraving);
    if (fbName) fbName.textContent = scent.name;
    if (fbText) fbText.textContent = c.engraving;
    paintPreview();
  });

  // "What do you want to smell like?": a feeling suggests a scent and fills the bottle with it
  const moods = root.querySelector<HTMLFieldSetElement>('[data-moods]');
  moods?.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name !== 'mood') return;
    pickScent(t.value);
  });

  // "Put X in the bottle" from the scent notes
  root.querySelectorAll<HTMLButtonElement>('[data-choose]').forEach((b) =>
    b.addEventListener('click', () => {
      const input = pickScent(b.dataset.choose || '');
      if (!input) return;
      $('#make')?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
      input.focus({ preventScroll: true });
    }),
  );

  // Mobile price bar: visible while the configurator is on screen but its own button is not
  const bar = $('[data-mbar]');
  const buy = $('[data-buy]');
  const make = $('#make');
  $('[data-mbar-add]')?.addEventListener('click', () => form.requestSubmit());
  if (bar && buy && make) {
    let buyIn = false, makeIn = false, typing = false;
    // Also step aside while the engraving is being typed, so the label preview under the field stays in view
    const sync = () => bar.classList.toggle('is-hidden', buyIn || !makeIn || typing);
    sync();
    engraving.addEventListener('focus', () => { typing = true; sync(); });
    engraving.addEventListener('blur', () => { typing = false; sync(); });
    new IntersectionObserver(([e]) => { buyIn = e.isIntersecting; sync(); }, { rootMargin: '0px 0px -60px 0px' }).observe(buy);
    new IntersectionObserver(([e]) => { makeIn = e.isIntersecting; sync(); }).observe(make);
  }
}
