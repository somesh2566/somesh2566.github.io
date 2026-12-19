// Shop the issue (client-side bag) and the "Get the next issue" signup.
const eur = (n: number) => `€${n.toLocaleString('en-IE')}`;

export function shop() {
  const counts = document.querySelectorAll<HTMLElement>('[data-bag-count]');
  const summary = document.querySelector<HTMLElement>('[data-bag-summary]');
  const bag: { name: string; size: string; price: number }[] = [];

  const render = (added?: { name: string; size: string }) => {
    counts.forEach((c) => (c.textContent = String(bag.length)));
    if (!summary) return;
    const total = bag.reduce((s, b) => s + b.price, 0);
    const pieces = `${bag.length} ${bag.length === 1 ? 'piece' : 'pieces'}`;
    summary.textContent = added
      ? `Added the ${added.name.toLowerCase()}${added.size === 'One size' ? '' : `, size ${added.size}`}. Your bag: ${pieces}, ${eur(total)}.`
      : `Your bag: ${pieces}, ${eur(total)}.`;
  };

  document.querySelectorAll<HTMLFormElement>('form[data-item]').forEach((form) => {
    const err = form.querySelector<HTMLElement>('.item-err')!;
    const btn = form.querySelector<HTMLButtonElement>('.add')!;
    const fieldset = form.querySelector('fieldset');
    form.addEventListener('change', () => { err.textContent = ''; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const size = (new FormData(form).get('size') as string) || '';
      if (!size) {
        err.textContent = 'Choose a size first.';
        (fieldset?.querySelector('input') as HTMLInputElement | null)?.focus();
        return;
      }
      const name = form.dataset.name || 'piece';
      bag.push({ name, size, price: Number(form.dataset.price) || 0 });
      render({ name, size });
      btn.textContent = 'Added to bag';
      btn.setAttribute('data-added', '');
      window.setTimeout(() => { btn.textContent = 'Add another'; btn.removeAttribute('data-added'); }, 1800);
    });
  });
}

export function signup() {
  const form = document.querySelector<HTMLFormElement>('form[data-signup]');
  const done = document.querySelector<HTMLElement>('[data-signup-done]');
  if (!form || !done) return;
  const input = form.querySelector<HTMLInputElement>('input[type="email"]')!;
  const msg = form.querySelector<HTMLElement>('.signup-msg')!;
  const hint = msg.textContent;
  const valid = () => input.value.trim() !== '' && input.checkValidity();
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true' && valid()) {
      input.removeAttribute('aria-invalid');
      msg.textContent = hint;
      msg.classList.remove('err');
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!valid()) {
      input.setAttribute('aria-invalid', 'true');
      msg.textContent = input.value.trim() ? 'That email address is missing something. Check it and try again.' : 'Enter your email address to get Issue 08.';
      msg.classList.add('err');
      input.focus();
      return;
    }
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });
}
