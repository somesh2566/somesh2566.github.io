// Fieldnote page: sign-up form (local only) and the demo link note. The load motion is CSS-only, so no JS runs before first paint.

function signup() {
  const form = document.querySelector<HTMLFormElement>('[data-signup]');
  if (!form) return;
  const input = form.querySelector<HTMLInputElement>('input[type="email"]')!;
  const msg = form.querySelector<HTMLElement>('[data-signup-msg]')!;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    input.setAttribute('aria-invalid', String(!ok));
    msg.classList.toggle('err', !ok);
    msg.classList.toggle('ok', ok);
    msg.textContent = ok
      ? 'Trial ready. In the real product, a sign-in link would now be on its way to that inbox. This concept sends nothing.'
      : 'Enter a work email like name@company.com to start the trial.';
    if (!ok) input.focus();
  });
}

function demoLink() {
  const link = document.querySelector<HTMLAnchorElement>('[data-demo-link]');
  const msg = document.querySelector<HTMLElement>('[data-demo-msg]');
  link?.addEventListener('click', (e) => {
    e.preventDefault();
    if (msg) msg.textContent = 'In the real product this opens a booking calendar. This concept does not book meetings.';
  });
}

export function initPage() {
  signup();
  demoLink();
}
