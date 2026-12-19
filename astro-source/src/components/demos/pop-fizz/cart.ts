// Cart state + shop UI: pack toggle, quick add, mixed-pack builder, slide-in cart with free-shipping progress.
import { gsap, prefersReducedMotion } from '../../../scripts/smooth';
import { flavours, packs, FREE_SHIPPING, MIX_SIZE, MIX_PRICE, money } from './data';

type Line = { key: string; name: string; sub: string; color: string; img?: string; unit: number; qty: number };
const lines = new Map<string, Line>();
const SHIPPING = 5;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

export function initShop() {
  const reduce = prefersReducedMotion();
  const live = $('[data-announce]')!;
  const say = (msg: string) => { live.textContent = ''; requestAnimationFrame(() => (live.textContent = msg)); };
  // can photo URLs (only the ones the owner has supplied so far), written by MixPack.astro
  const canImgs: Record<string, string> = JSON.parse($('[data-can-imgs]')?.getAttribute('data-can-imgs') || '{}');

  // ---- pack toggle
  let pack = 12;
  const priceOf = (size: number) => packs.find((p) => p.size === size)!.price;
  function setPack(size: number) {
    pack = size;
    $$('[data-price]').forEach((el) => (el.textContent = money(priceOf(size))));
    $$('[data-per]').forEach((el) => (el.textContent = `${size} cans, ${money(priceOf(size) / size)} each`));
    $$<HTMLButtonElement>('[data-quick-add]').forEach((b) => {
      const f = flavours.find((x) => x.id === b.dataset.quickAdd)!;
      b.setAttribute('aria-label', `Quick add ${f.name}, ${size}-pack, ${money(priceOf(size))}`);
    });
    const radio = $<HTMLInputElement>(`input[name="pf-pack"][value="${size}"]`);
    if (radio) radio.checked = true;
  }
  $$<HTMLInputElement>('input[name="pf-pack"]').forEach((r) => r.addEventListener('change', () => setPack(Number(r.value))));
  $$<HTMLAnchorElement>('[data-pick-pack]').forEach((a) => a.addEventListener('click', () => setPack(Number(a.dataset.pickPack))));
  setPack(12);

  // ---- cart rendering
  const dialog = $<HTMLDialogElement>('[data-cart]')!;
  const panel = $('[data-cart-panel]')!;
  const list = $('[data-cart-lines]')!;
  const tpl = $<HTMLTemplateElement>('[data-line-tpl]')!;
  const badge = $('[data-cart-count]')!;
  const cartBtn = $<HTMLButtonElement>('[data-cart-open]')!;

  function render() {
    list.replaceChildren();
    let subtotal = 0, count = 0;
    lines.forEach((l) => {
      subtotal += l.unit * l.qty; count += l.qty;
      const li = tpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
      li.style.setProperty('--c', l.color);
      if (l.img) { const sw = $('.swatch', li)!; sw.classList.add('has-photo'); sw.style.backgroundImage = `url("${l.img}")`; }
      $('.name', li)!.textContent = l.name;
      $('.sub', li)!.textContent = l.key.startsWith('mix') ? l.sub : `${l.sub}, ${money(l.unit)} each`;
      $('.n', li)!.textContent = String(l.qty);
      $('.lp', li)!.textContent = money(l.unit * l.qty);
      const dec = $<HTMLButtonElement>('[data-dec]', li)!, inc = $<HTMLButtonElement>('[data-inc]', li)!;
      dec.setAttribute('aria-label', l.qty === 1 ? `Remove ${l.name}` : `One fewer ${l.name}`);
      inc.setAttribute('aria-label', `One more ${l.name}`);
      dec.addEventListener('click', () => change(l.key, -1));
      inc.addEventListener('click', () => change(l.key, 1));
      list.append(li);
    });
    $('[data-cart-empty]')!.hidden = count > 0;
    const ship = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
    $('[data-subtotal]')!.textContent = money(subtotal);
    $('[data-shipping]')!.textContent = subtotal === 0 ? '$0' : ship === 0 ? 'Free' : money(ship);
    $('[data-total]')!.textContent = money(subtotal + ship);
    const left = Math.max(0, FREE_SHIPPING - subtotal);
    $('[data-ship-text]')!.textContent = subtotal === 0 ? `Spend ${money(FREE_SHIPPING)} for free shipping.`
      : left > 0 ? `${money(left)} away from free shipping.` : 'Free shipping unlocked.';
    $('[data-ship-fill]')!.style.width = `${Math.min(100, (subtotal / FREE_SHIPPING) * 100)}%`;
    $('[data-ship-bar]')!.setAttribute('aria-valuenow', String(Math.min(FREE_SHIPPING, subtotal)));
    badge.textContent = String(count);
    cartBtn.setAttribute('aria-label', `Open cart, ${count} ${count === 1 ? 'pack' : 'packs'}`);
    return count;
  }

  function change(key: string, d: number) {
    const l = lines.get(key);
    if (!l) return;
    l.qty += d;
    if (l.qty <= 0) { lines.delete(key); say(`${l.name} removed.`); }
    render();
    const first = $<HTMLButtonElement>('[data-inc]', list);
    if (!lines.has(key)) (first ?? $<HTMLButtonElement>('[data-cart-close]'))!.focus();
    else $$<HTMLElement>('.line', list)[Array.from(lines.keys()).indexOf(key)]?.querySelector<HTMLButtonElement>(d > 0 ? '[data-inc]' : '[data-dec]')?.focus();
  }

  function add(line: Omit<Line, 'qty'>, from?: HTMLElement) {
    const l = lines.get(line.key);
    if (l) l.qty++; else lines.set(line.key, { ...line, qty: 1 });
    render();
    say(`Added ${line.name}, ${line.sub}. Cart total ${$('[data-total]')!.textContent}.`);
    if (!reduce) {
      if (from) fly(from, line.color);
      gsap.fromTo(badge, { scale: 1.9 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1.1, 0.3)', delay: from ? 0.45 : 0 });
      gsap.fromTo(cartBtn, { rotate: -8 }, { rotate: 0, duration: 0.9, ease: 'elastic.out(1.2, 0.3)', delay: from ? 0.45 : 0 });
    }
  }

  function fly(from: HTMLElement, color: string) {
    const a = from.getBoundingClientRect(), b = badge.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    Object.assign(dot.style, {
      position: 'fixed', left: `${a.left + a.width / 2 - 14}px`, top: `${a.top + a.height / 2 - 14}px`, width: '28px', height: '28px',
      borderRadius: '50%', background: color,
      boxShadow: '0 0 0 2px #2A1740', zIndex: '9998', pointerEvents: 'none',
    });
    document.body.append(dot);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    gsap.timeline({ onComplete: () => dot.remove() })
      .to(dot, { x: dx, duration: 0.5, ease: 'power1.in' }, 0)
      .to(dot, { y: dy, duration: 0.5, ease: 'back.in(2.2)' }, 0)
      .to(dot, { scale: 0.4, duration: 0.15 }, 0.38);
  }

  // ---- quick add
  $$<HTMLButtonElement>('[data-quick-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = flavours.find((x) => x.id === btn.dataset.quickAdd)!;
      add({ key: `${f.id}-${pack}`, name: f.name, sub: `${pack}-pack`, color: f.body, img: canImgs[f.id], unit: priceOf(pack) }, btn);
    });
  });

  // ---- open / close drawer
  function open() {
    if (dialog.open) return;
    dialog.showModal();
    if (!reduce) gsap.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: 0.7, ease: 'elastic.out(0.9, 0.8)' });
  }
  function close() {
    if (!dialog.open) return;
    if (reduce) { dialog.close(); return; }
    gsap.to(panel, { xPercent: 105, duration: 0.3, ease: 'power2.in', onComplete: () => dialog.close() });
  }
  cartBtn.addEventListener('click', open);
  $('[data-cart-close]')!.addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  $('[data-checkout]')!.addEventListener('click', (e) => { e.preventDefault(); say('Checkout is a placeholder in this concept.'); });

  // ---- mixed pack builder
  const mix = $('[data-mix]');
  if (mix) {
    const picks: string[] = [];
    const slots = $$<HTMLButtonElement>('[data-mix-slots] .slot', mix);
    const submit = $<HTMLButtonElement>('[data-mix-submit]', mix)!;
    const drawMix = (popIndex = -1) => {
      slots.forEach((s, i) => {
        const id = picks[i], f = flavours.find((x) => x.id === id);
        s.classList.toggle('filled', !!f);
        s.disabled = !f;
        s.style.setProperty('--c', f ? f.body : 'transparent');
        s.style.setProperty('--t', f ? f.tint : 'transparent');
        const img = f ? canImgs[f.id] : undefined;
        s.classList.toggle('has-photo', !!img);
        if (img) s.style.setProperty('--img', `url("${img}")`); else s.style.removeProperty('--img');
        s.setAttribute('aria-label', f ? `Slot ${i + 1}, ${f.name}. Remove` : `Slot ${i + 1}, empty`);
      });
      $('[data-mix-count]', mix)!.textContent = String(picks.length);
      $('[data-mix-bar]', mix)!.style.width = `${(picks.length / MIX_SIZE) * 100}%`;
      const left = MIX_SIZE - picks.length;
      $('[data-mix-label]', mix)!.textContent = left > 0 ? `Pick ${left} more ${left === 1 ? 'can' : 'cans'}` : `Add mixed 12-pack, ${money(MIX_PRICE)}`;
      submit.setAttribute('aria-disabled', String(left > 0));
      if (popIndex >= 0 && !reduce) gsap.fromTo(slots[popIndex].firstElementChild, { scale: 0.3, y: -30 }, { scale: 1, y: 0, duration: 0.7, ease: 'elastic.out(1.1, 0.4)' });
    };
    $$<HTMLButtonElement>('[data-mix-add]', mix).forEach((b) => b.addEventListener('click', () => {
      if (picks.length >= MIX_SIZE) { say('Your box is full. Add it to the cart or take a can out.'); return; }
      picks.push(b.dataset.mixAdd!);
      drawMix(picks.length - 1);
      const f = flavours.find((x) => x.id === b.dataset.mixAdd)!;
      say(`${f.name} added. ${picks.length} of ${MIX_SIZE}.`);
    }));
    slots.forEach((s, i) => s.addEventListener('click', () => {
      if (!picks[i]) return;
      const f = flavours.find((x) => x.id === picks[i])!;
      picks.splice(i, 1);
      drawMix();
      say(`${f.name} removed. ${picks.length} of ${MIX_SIZE}.`);
      (slots[Math.min(i, picks.length - 1)] ?? $('[data-mix-add]', mix))?.focus();
    }));
    $('[data-mix-random]', mix)!.addEventListener('click', () => {
      const start = picks.length;
      while (picks.length < MIX_SIZE) picks.push(flavours[Math.floor(Math.random() * flavours.length)].id);
      drawMix();
      if (!reduce) gsap.fromTo(slots.slice(start).map((s) => s.firstElementChild), { scale: 0.3, y: -30 }, { scale: 1, y: 0, duration: 0.7, ease: 'elastic.out(1.1, 0.4)', stagger: 0.04 });
      say(`Box filled. ${MIX_SIZE} of ${MIX_SIZE}.`);
    });
    $('[data-mix-clear]', mix)!.addEventListener('click', () => { picks.length = 0; drawMix(); say('Box emptied.'); });
    submit.addEventListener('click', () => {
      if (picks.length < MIX_SIZE) { say(`Pick ${MIX_SIZE - picks.length} more cans first.`); return; }
      const counts = flavours.map((f) => [f, picks.filter((p) => p === f.id).length] as const).filter(([, n]) => n > 0);
      const sub = counts.map(([f, n]) => `${n} ${f.name}`).join(', ');
      add({ key: `mix-${[...picks].sort().join('')}`, name: 'Mixed 12-pack', sub, color: '#A991DE', unit: MIX_PRICE }, submit);
      picks.length = 0;
      drawMix();
    });
    drawMix();
  }

  render();
}
