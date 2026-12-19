// Noise Works shop, client-side only: add records and gig tickets to a bag, review it in a dialog, newsletter sign-up.
// With JS off the page still reads in full and every link works; the bag button only appears once this runs.
type Line = { name: string; price: number; qty: number };
const gbp = (n: number) => `£${n % 1 ? n.toFixed(2) : n}`;

export function initShop() {
  const root = document.querySelector<HTMLElement>('.nw');
  if (!root) return;
  const bag = new Map<string, Line>();
  const openBtn = root.querySelector<HTMLButtonElement>('[data-bag-open]')!;
  const count = root.querySelector<HTMLElement>('[data-bag-count]')!;
  const dialog = root.querySelector<HTMLDialogElement>('[data-bag]')!;
  const lines = root.querySelector<HTMLUListElement>('[data-bag-lines]')!;
  const empty = root.querySelector<HTMLElement>('[data-bag-empty]')!;
  const total = root.querySelector<HTMLElement>('[data-bag-total]')!;
  const note = root.querySelector<HTMLElement>('[data-bag-note]')!;
  const toast = root.querySelector<HTMLElement>('[data-toast]')!;
  let toastTimer = 0;
  openBtn.hidden = false;

  const say = (msg: string) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
  };

  const render = () => {
    const items = [...bag.entries()];
    const n = items.reduce((s, [, l]) => s + l.qty, 0);
    count.textContent = String(n);
    openBtn.classList.toggle('has', n > 0);
    openBtn.setAttribute('aria-label', `Bag, ${n} ${n === 1 ? 'item' : 'items'}`);
    empty.hidden = n > 0;
    total.textContent = gbp(items.reduce((s, [, l]) => s + l.qty * l.price, 0));
    lines.replaceChildren(
      ...items.map(([id, l]) => {
        const li = document.createElement('li');
        const name = document.createElement('span');
        name.textContent = l.qty > 1 ? `${l.qty} × ${l.name}` : l.name;
        const price = document.createElement('strong');
        price.textContent = gbp(l.qty * l.price);
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = 'Remove';
        rm.setAttribute('aria-label', `Remove ${l.name}`);
        rm.addEventListener('click', () => {
          bag.delete(id);
          root.querySelectorAll<HTMLElement>(`[data-add="${id}"]`).forEach((b) => b.classList.remove('done'));
          render();
          (lines.querySelector('button') ?? dialog.querySelector<HTMLElement>('[data-bag-close]'))?.focus();
        });
        li.append(name, price, rm);
        return li;
      }),
    );
  };

  const add = (id: string, name: string, price: number) => {
    const l = bag.get(id);
    if (l) l.qty += 1;
    else bag.set(id, { name, price, qty: 1 });
    note.textContent = '';
    render();
    say(`Added to your bag: ${name}`);
  };

  root.querySelectorAll<HTMLButtonElement>('[data-add]').forEach((b) => {
    b.addEventListener('click', () => {
      add(b.dataset.add!, b.dataset.name!, Number(b.dataset.price));
      b.classList.add('done');
    });
  });

  root.querySelector<HTMLFormElement>('[data-buy]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const pick = (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>('input[name="format"]:checked');
    if (pick) add(`nw031-${pick.value}`, pick.dataset.name!, Number(pick.dataset.price));
  });

  openBtn.addEventListener('click', () => {
    toast.classList.remove('show');
    dialog.showModal();
  });
  root.querySelector('[data-bag-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  root.querySelector('[data-bag-checkout]')?.addEventListener('click', () => {
    note.textContent = bag.size
      ? 'This is a concept shop, so checkout stops here and nothing is charged.'
      : 'Your bag is empty. Add a record first.';
  });

  // newsletter
  const form = root.querySelector<HTMLFormElement>('[data-news]');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector<HTMLInputElement>('input[type="email"]')!;
    const msg = form.querySelector<HTMLElement>('[data-news-msg]')!;
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    input.setAttribute('aria-invalid', String(!ok));
    if (!ok) {
      msg.textContent = 'Enter an email address like name@example.com.';
      input.focus();
      return;
    }
    msg.textContent = `Thanks. The next email goes to ${input.value.trim()} when a record comes out.`;
    form.querySelector('.news-row')?.setAttribute('hidden', '');
  });

  render();
}
