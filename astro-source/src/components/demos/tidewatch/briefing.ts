// Briefing list form: inline validation, no network (concept site).
export function initBriefing(form: HTMLFormElement) {
  const input = form.querySelector<HTMLInputElement>('input[type="email"]')!;
  const err = form.querySelector<HTMLElement>('[data-err]')!;
  const done = form.parentElement!.querySelector<HTMLElement>('[data-done]')!;
  form.noValidate = true;
  const check = () => {
    const v = input.value.trim();
    const msg = !v ? 'Enter your email address to join the list.' : !input.checkValidity() ? 'That email address is missing something. Check it has an @ and a domain, like name@example.org.' : '';
    err.textContent = msg;
    input.setAttribute('aria-invalid', String(!!msg));
    return !msg;
  };
  input.addEventListener('blur', () => { if (input.value) check(); });
  input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') check(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!check()) { input.focus(); return; }
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });
}
