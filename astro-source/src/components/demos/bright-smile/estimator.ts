// Transparent cost estimator: price range, monthly figure and what is included, updated as you tick.
import { treatments, money, PLAN_MIN } from './pricing';

const FEE_24 = 0.049; // 24-month plans carry a fixed fee; 6 and 12 months are 0%

export function initEstimator() {
  const root = document.querySelector<HTMLElement>('[data-estimator]');
  if (!root) return;
  const form = root.querySelector('form')!;
  const lines = root.querySelector<HTMLElement>('[data-lines]')!;
  const total = root.querySelector<HTMLElement>('[data-total]')!;
  const monthly = root.querySelector<HTMLElement>('[data-monthly]')!;
  const includes = root.querySelector<HTMLElement>('[data-includes]')!;
  const bookLink = root.querySelector<HTMLAnchorElement>('[data-est-book]');

  const li = (cls = '') => {
    const el = document.createElement('li');
    if (cls) el.className = cls;
    return el;
  };

  function selected() {
    return treatments
      .filter((t) => (form.querySelector<HTMLInputElement>(`#est-${t.id}`)?.checked ?? false))
      .map((t) => {
        const qty = Number(form.querySelector<HTMLSelectElement>(`[data-qty="${t.id}"]`)?.value ?? 1);
        return { t, qty };
      });
  }

  function render() {
    const picked = selected();
    const months = Number(form.querySelector<HTMLInputElement>('input[name="months"]:checked')?.value ?? 12);
    lines.replaceChildren();
    includes.replaceChildren();

    if (!picked.length) {
      const el = li('empty');
      el.textContent = 'Tick a treatment to see a price range.';
      lines.append(el);
      total.textContent = `${money(0)}`;
      monthly.textContent = 'Nothing picked yet. A check-up is a good place to start.';
      return;
    }

    let min = 0;
    let max = 0;
    for (const { t, qty } of picked) {
      min += t.min * qty;
      max += t.max * qty;
      const el = li();
      const a = document.createElement('span');
      a.textContent = qty > 1 ? `${t.name} x ${qty}` : t.name;
      const b = document.createElement('span');
      b.textContent = `${money(t.min * qty)} to ${money(t.max * qty)}`;
      el.append(a, b);
      lines.append(el);
      if (picked.length > 1) {
        const g = li('grp');
        g.textContent = t.name;
        includes.append(g);
      }
      for (const inc of t.includes) {
        const i = li();
        i.textContent = inc;
        includes.append(i);
      }
    }
    total.textContent = `${money(min)} to ${money(max)}`;

    if (min < PLAN_MIN) {
      monthly.textContent = `Paid on the day. Payment plans start at ${money(PLAN_MIN)}. Most insurance plans cover part of a check-up.`;
    } else {
      const fee = months === 24 ? 1 + FEE_24 : 1;
      const lo = Math.ceil((min * fee) / months);
      const hi = Math.ceil((max * fee) / months);
      monthly.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = `${money(lo)} to ${money(hi)} a month`;
      monthly.append(strong, ` for ${months} months, ${months === 24 ? 'including the 4.9% plan fee' : 'at 0% interest'}. No deposit needed to start.`);
    }

    if (bookLink) bookLink.dataset.treatment = picked[0].t.id;
  }

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', (e) => {
    const qty = (e.target as HTMLElement).closest<HTMLSelectElement>('[data-qty]');
    const box = qty ? form.querySelector<HTMLInputElement>(`#est-${qty.dataset.qty}`) : null;
    if (box) box.checked = true;
    render();
  });
  render();

  // carry the first picked treatment into the booking form
  bookLink?.addEventListener('click', () => {
    const id = bookLink.dataset.treatment;
    const radio = id ? document.querySelector<HTMLInputElement>(`input[name="visit"][value="${id}"]`) : null;
    if (radio) radio.checked = true;
  });
}
