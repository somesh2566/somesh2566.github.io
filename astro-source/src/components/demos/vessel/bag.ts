// Vessel: client-side bag drawer (a native <dialog>, so focus is trapped and Escape closes it). No real checkout.
import { getConfig, scentOf, capOf, shapeOf, priceOf, money, type Config } from './config';

type Line = Config & { id: number; price: number };
const FREE_OVER = 80;
const DELIVERY = 6;

export function initBag(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-cfg]');
  const dialog = root.querySelector<HTMLDialogElement>('[data-bag]');
  const list = root.querySelector<HTMLUListElement>('[data-lines]');
  const empty = root.querySelector<HTMLElement>('[data-empty]');
  const totals = root.querySelector<HTMLElement>('[data-totals]');
  const count = root.querySelector<HTMLElement>('[data-bag-count]');
  const announce = root.querySelector<HTMLElement>('[data-announce]');
  const opener = root.querySelector<HTMLButtonElement>('[data-bag-open]');
  if (!form || !dialog || !list) return;
  const lines: Line[] = [];
  let nextId = 1;

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
    const n = document.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const setText = (sel: string, t: string) => { const n = root.querySelector(sel); if (n) n.textContent = t; };

  const render = () => {
    list.replaceChildren(
      ...lines.map((l) => {
        const li = document.createElement('li');
        li.style.setProperty('--c', scentOf(l).color);
        // Scoped Astro styles reach these through :global() in the page
        li.append(
          el('span', 'l-drop'),
          el('span', 'l-name', `${scentOf(l).name}, ${l.size} ml`),
          el('span', 'l-price', money(l.price)),
          el('span', 'l-meta', `${shapeOf(l).name} glass, ${capOf(l).name.toLowerCase()} cap. ${l.engraving ? `Engraved “${l.engraving}”.` : 'No engraving.'}`),
        );
        const rm = el('button', 'l-remove', 'Remove');
        rm.type = 'button';
        rm.setAttribute('aria-label', `Remove ${scentOf(l).name}, ${l.size} ml`);
        rm.addEventListener('click', () => {
          const i = lines.findIndex((x) => x.id === l.id);
          if (i >= 0) lines.splice(i, 1);
          render();
          if (announce) announce.textContent = `Removed ${scentOf(l).name} from your bag.`;
          (list.querySelector('.l-remove') as HTMLElement | null ?? root.querySelector<HTMLElement>('#bag-title'))?.focus();
        });
        li.append(rm);
        return li;
      }),
    );
    const sub = lines.reduce((s, l) => s + l.price, 0);
    const delivery = sub === 0 || sub >= FREE_OVER ? 0 : DELIVERY;
    setText('[data-subtotal]', money(sub));
    setText('[data-delivery]', delivery ? money(delivery) : 'Free');
    setText('[data-total]', money(sub + delivery));
    if (empty) empty.hidden = lines.length > 0;
    if (totals) totals.hidden = lines.length === 0;
    if (count) {
      count.textContent = String(lines.length);
      count.classList.remove('bump');
      void count.offsetWidth;
      count.classList.add('bump');
      setTimeout(() => count.classList.remove('bump'), 400);
    }
  };

  const open = () => {
    if (!dialog.open) dialog.showModal();
    root.querySelector<HTMLElement>('#bag-title')?.focus();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = getConfig();
    lines.push({ ...c, id: nextId++, price: priceOf(c) });
    render();
    if (announce) announce.textContent = `Added ${scentOf(c).name}, ${c.size} ml to your bag.`;
    open();
  });
  opener?.addEventListener('click', open);
  root.querySelectorAll<HTMLButtonElement>('[data-bag-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  // Click on the backdrop closes the drawer
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  render();
}
