// Two-step booking: (1) visit + time, (2) name + phone. Inline validation, then a success state.
export function initBooking() {
  const form = document.querySelector<HTMLFormElement>('[data-booking]');
  const done = document.querySelector<HTMLElement>('[data-booked]');
  if (!form || !done) return;
  const steps = Array.from(form.querySelectorAll<HTMLElement>('[data-step]'));
  const progress = form.querySelector<HTMLElement>('[data-progress]')!;
  const bar = form.querySelector<HTMLElement>('[data-progress-bar]')!;
  const err = (k: string) => form.querySelector<HTMLElement>(`[data-err="${k}"]`)!;
  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | RadioNodeList | null)?.value ?? '';

  function show(n: 1 | 2) {
    steps.forEach((s) => (s.hidden = s.dataset.step !== String(n)));
    progress.textContent = n === 1 ? 'Step 1 of 2: your visit' : 'Step 2 of 2: how to reach you';
    bar.style.width = n === 1 ? '50%' : '100%';
  }

  function checkStep1() {
    const visit = val('visit');
    const time = val('time');
    err('visit').textContent = visit ? '' : 'Pick what the visit is for. "Not sure yet" is fine.';
    err('time').textContent = time ? '' : 'Pick a time that suits you, or "Soonest available".';
    if (!visit) return form!.querySelector<HTMLInputElement>('input[name="visit"]')!;
    if (!time) return form!.querySelector<HTMLInputElement>('input[name="time"]')!;
    return null;
  }

  const rules: Record<string, (v: string) => string> = {
    name: (v) => (v.trim().length < 2 ? 'Tell us your name so we know who to ask for.' : ''),
    phone: (v) => {
      const digits = v.replace(/\D/g, '');
      if (!digits) return 'Add a phone number so we can call you back.';
      return digits.length < 7 || digits.length > 15 ? 'That number looks too short or too long. Check the digits.' : '';
    },
  };
  function checkField(name: string) {
    const input = form!.elements.namedItem(name) as HTMLInputElement;
    const msg = rules[name](input.value);
    err(name).textContent = msg;
    input.setAttribute('aria-invalid', String(Boolean(msg)));
    return msg ? input : null;
  }

  // clear choice errors as soon as something is picked
  form.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'visit' || t.name === 'time') err(t.name).textContent = '';
  });
  (['name', 'phone'] as const).forEach((n) => {
    const input = form.elements.namedItem(n) as HTMLInputElement;
    input.addEventListener('blur', (e) => {
      // skip when focus moves to the submit button: submit validates anyway and a late error would shift the button
      if ((e.relatedTarget as HTMLElement | null)?.matches?.('[type="submit"]')) return;
      if (input.value) checkField(n);
    });
    input.addEventListener('input', () => input.getAttribute('aria-invalid') === 'true' && checkField(n));
  });

  form.querySelector('[data-next]')!.addEventListener('click', () => {
    const bad = checkStep1();
    if (bad) return bad.focus();
    show(2);
    (form.elements.namedItem('name') as HTMLInputElement).focus();
  });
  form.querySelector('[data-back]')!.addEventListener('click', () => {
    show(1);
    form.querySelector<HTMLInputElement>('input[name="visit"]:checked, input[name="visit"]')?.focus();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const s1 = checkStep1();
    if (s1) {
      show(1);
      return s1.focus();
    }
    const bad = [checkField('name'), checkField('phone')].find(Boolean);
    if (bad) return bad.focus();
    const name = val('name').trim().split(/\s+/)[0];
    const when: Record<string, string> = {
      soonest: 'the soonest available',
      morning: 'a weekday morning',
      afternoon: 'a weekday afternoon',
      evening: 'a weekday evening',
      saturday: 'a Saturday',
    };
    const timeLabel = when[val('time')] ?? 'a';
    const nervous = (form.elements.namedItem('nervous') as HTMLInputElement).checked;
    done.querySelector('[data-booked-title]')!.textContent = `Thanks, ${name}. Request sent.`;
    done.querySelector('[data-booked-text]')!.textContent =
      `We will call ${val('phone').trim()} within 2 hours (8am to 8pm) to agree ${timeLabel} slot.` +
      (nervous ? ' We have noted that you would like extra time, so your first visit is booked long and unhurried.' : '');
    form.hidden = true;
    done.hidden = false;
    const title = done.querySelector<HTMLElement>('[data-booked-title]')!;
    title.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'center' });
  });

  show(1);
}
