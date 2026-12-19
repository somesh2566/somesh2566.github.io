// Order ahead, client-side only: steppers -> live ticket and total -> pickup slot + name -> reserved.
const gbp = (n: number) => `£${n.toFixed(2)}`;

export function orderAhead() {
  const form = document.querySelector<HTMLFormElement>('form[data-order]');
  const done = document.querySelector<HTMLElement>('[data-done]');
  if (!form || !done) return;

  const rows = Array.from(document.querySelectorAll<HTMLElement>('.gg [data-item]'));
  const qty = new Map<string, number>();
  const lines = form.querySelector<HTMLUListElement>('[data-lines]')!;
  const empty = form.querySelector<HTMLElement>('[data-empty]')!;
  const total = form.querySelector<HTMLElement>('[data-total]')!;
  const err = form.querySelector<HTMLElement>('[data-err]')!;
  const announce = document.querySelector<HTMLElement>('[data-announce]')!;
  const bar = document.querySelector<HTMLElement>('[data-bar]');
  const barCount = document.querySelector<HTMLElement>('[data-bar-count]');
  const barTotal = document.querySelector<HTMLElement>('[data-bar-total]');
  const nameInput = form.querySelector<HTMLInputElement>('#gg-name')!;
  let ticketVisible = false;

  const chosen = () =>
    rows
      .map((r) => ({ id: r.dataset.item!, name: r.dataset.name!, price: Number(r.dataset.price), n: qty.get(r.dataset.item!) || 0 }))
      .filter((x) => x.n > 0);
  const sum = () => chosen().reduce((s, x) => s + x.n * x.price, 0);
  const count = () => chosen().reduce((s, x) => s + x.n, 0);

  const renderLines = (ul: HTMLUListElement) => {
    ul.replaceChildren(
      ...chosen().map((x) => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${x.n}</span><span></span><span>${gbp(x.n * x.price)}</span>`;
        (li.children[1] as HTMLElement).textContent = x.name;
        return li;
      }),
    );
  };

  const updateBar = () => {
    if (!bar) return;
    const c = count();
    bar.hidden = c === 0 || ticketVisible;
    if (barCount) barCount.textContent = `${c} ${c === 1 ? 'item' : 'items'}`;
    if (barTotal) barTotal.textContent = gbp(sum());
  };

  const render = () => {
    renderLines(lines);
    empty.hidden = count() > 0;
    total.textContent = gbp(sum());
    updateBar();
  };

  const setters = new Map<string, (n: number) => void>();
  rows.forEach((row) => {
    const id = row.dataset.item!;
    const out = row.querySelector<HTMLOutputElement>('[data-qty]')!;
    const dec = row.querySelector<HTMLButtonElement>('[data-dec]')!;
    const inc = row.querySelector<HTMLButtonElement>('[data-inc]')!;
    const set = (n: number) => {
      n = Math.max(0, Math.min(12, n));
      qty.set(id, n);
      out.value = String(n);
      out.textContent = String(n);
      dec.disabled = n === 0;
      inc.disabled = n === 12;
      row.classList.toggle('has', n > 0);
      if (err.textContent && count() > 0) err.textContent = '';
      render();
      announce.textContent = `${row.dataset.name}: ${n}. Total ${gbp(sum())}.`;
    };
    dec.addEventListener('click', () => {
      set((qty.get(id) || 0) - 1);
      if (dec.disabled) inc.focus();
    });
    inc.addEventListener('click', () => set((qty.get(id) || 0) + 1));
    setters.set(id, set);
  });

  // "Add" under the photographed favourites adds one to the same line of the menu
  document.querySelectorAll<HTMLButtonElement>('.gg [data-add]').forEach((btn) => {
    const id = btn.dataset.add!;
    btn.addEventListener('click', () => {
      setters.get(id)?.((qty.get(id) || 0) + 1);
      const n = qty.get(id) || 0;
      btn.textContent = `${n} in your order`;
      btn.classList.add('added');
    });
  });

  form.addEventListener('change', () => { if (err.textContent) err.textContent = ''; });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const slot = (new FormData(form).get('slot') as string) || '';
    const name = nameInput.value.trim();
    let problem = '';
    let focusEl: HTMLElement | null = null;
    if (count() === 0) { problem = 'Add at least one thing from the menu.'; focusEl = rows[0]?.querySelector('[data-inc]') ?? null; }
    else if (!slot) { problem = 'Choose a pickup time.'; focusEl = form.querySelector('input[name="slot"]'); }
    else if (!name) { problem = 'Add a name so we can find your bag.'; focusEl = nameInput; }
    nameInput.setAttribute('aria-invalid', String(problem.startsWith('Add a name')));
    if (problem) {
      err.textContent = problem;
      focusEl?.focus();
      return;
    }
    const ref = String(1000 + Math.floor(Math.random() * 9000));
    done.querySelector('[data-done-title]')!.textContent = `See you at ${slot}, ${name}.`;
    done.querySelector('[data-done-ref]')!.textContent = `#${ref}`;
    done.querySelector('[data-done-slot]')!.textContent = `${slot} tomorrow`;
    renderLines(done.querySelector<HTMLUListElement>('[data-done-lines]')!);
    done.querySelector('[data-done-total]')!.textContent = gbp(sum());
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });

  done.querySelector('[data-edit]')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector<HTMLButtonElement>('.reserve')?.focus();
  });

  // The mobile bar hides while the ticket itself is on screen
  const ticket = document.querySelector('#order');
  if (ticket && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      ticketVisible = entries.some((en) => en.isIntersecting);
      updateBar();
    }, { rootMargin: '0px 0px -120px 0px' }).observe(ticket);
  }
  render();
}

// "Open now" in the hero, from the visitor's clock
export function openStatus() {
  const el = document.querySelector<HTMLElement>('[data-status]');
  if (!el) return;
  const hours: Record<number, [number, number] | null> = { 0: [8, 13], 1: null, 2: [7, 18], 3: [7, 18], 4: [7, 18], 5: [7, 18], 6: [7, 16] };
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  const today = hours[now.getDay()];
  let text: string;
  let live = false;
  if (!today) text = 'Closed on Mondays. Back on Tuesday at 7:00';
  else if (h >= today[0] && h < today[1]) { text = `Open now, until ${today[1]}:00`; live = true; }
  else if (h < today[0] && h >= 4) text = `The ovens are on. Doors open at ${today[0]}:00`;
  else if (h < today[0]) text = `Asleep for now. Doors open at ${today[0]}:00`;
  else text = 'Closed for today. Reserve now for tomorrow morning';
  el.textContent = text;
  if (live) {
    const dot = document.createElement('span');
    dot.className = 'live';
    dot.setAttribute('aria-hidden', 'true');
    el.prepend(dot);
  }
}
