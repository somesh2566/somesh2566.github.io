// Maison Lumen: the direct-booking card. Client-side only; no booking is made.
const ROOMS = [
  { name: 'a Sea Room', sleeps: 2, rate: 420 },
  { name: 'a Terrace Suite', sleeps: 3, rate: 640 },
  { name: 'the Lantern', sleeps: 4, rate: 980 },
];
const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const parse = (v: string) => (v ? new Date(v + 'T12:00:00Z') : null);
const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const short = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export function initBooking(root: HTMLElement) {
  root.classList.add('has-js');
  const panel = root.querySelector<HTMLElement>('[data-booking]');
  const form = root.querySelector<HTMLFormElement>('[data-booking-form]');
  const result = root.querySelector<HTMLElement>('[data-booking-result]');
  const toggles = [...root.querySelectorAll<HTMLElement>('[data-book-toggle]')];
  const close = root.querySelector<HTMLButtonElement>('[data-booking-close]');
  if (!panel || !form || !result) return;
  const arrive = form.elements.namedItem('arrive') as HTMLInputElement;
  const leave = form.elements.namedItem('leave') as HTMLInputElement;
  const guests = form.elements.namedItem('guests') as HTMLSelectElement;

  // The closed state of each date field is set type ("Add date" / "Fri 12 Jun"); the native input lies on top of it.
  const show = (input: HTMLInputElement) => {
    const out = form.querySelector<HTMLElement>(`[data-show="${input.name}"]`);
    if (!out) return;
    const d = parse(input.value);
    out.textContent = d ? short.format(d).replace(',', '') : 'Add date';
    out.classList.toggle('is-empty', !d);
  };
  let pointer = false;
  for (const input of [arrive, leave]) {
    const field = input.closest<HTMLElement>('.b-field');
    input.addEventListener('pointerdown', () => (pointer = true));
    // a click or tap opens the native calendar straight away
    input.addEventListener('click', () => {
      try { input.showPicker(); } catch { /* older browsers open their own picker */ }
    });
    // reached by keyboard: show the real field so typed digits are visible
    input.addEventListener('focus', () => {
      if (!pointer) field?.classList.add('is-typing');
      pointer = false;
    });
    input.addEventListener('blur', () => field?.classList.remove('is-typing'));
    input.addEventListener('input', () => show(input));
    input.addEventListener('change', () => show(input));
    show(input);
  }

  const today = new Date();
  arrive.min = iso(today);
  leave.min = iso(new Date(today.getTime() + DAY));
  arrive.addEventListener('change', () => {
    const a = parse(arrive.value);
    if (!a) return;
    const next = new Date(a.getTime() + DAY);
    leave.min = iso(next);
    const l = parse(leave.value);
    if (!l || l <= a) leave.value = iso(new Date(a.getTime() + 3 * DAY));
    show(leave);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = parse(arrive.value), l = parse(leave.value);
    arrive.removeAttribute('aria-invalid');
    leave.removeAttribute('aria-invalid');
    if (!a || !l) {
      (a ? leave : arrive).setAttribute('aria-invalid', 'true');
      result.innerHTML = `<span class="err">Choose the day you arrive and the day you leave.</span>`;
      (a ? leave : arrive).focus();
      return;
    }
    if (l <= a) {
      leave.setAttribute('aria-invalid', 'true');
      result.innerHTML = `<span class="err">Choose a leaving day after your arrival.</span>`;
      leave.focus();
      return;
    }
    const nights = Math.round((l.getTime() - a.getTime()) / DAY);
    const n = Number(guests.value);
    const fits = ROOMS.filter((r) => r.sleeps >= n);
    // Illustrative availability, stable for a given arrival date
    const free = fits.filter((_, i) => (a.getUTCDate() + i) % 3 !== 0);
    const rooms = free.length ? free : fits.slice(-1);
    const names = rooms.map((r) => r.name);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    const from = money.format(rooms[0].rate * nights);
    const plural = nights === 1 ? 'night' : 'nights';
    result.innerHTML =
      `${nights} ${plural}, ${fmt.format(a)} to ${fmt.format(l)}, for ${n}. ` +
      `${list.charAt(0).toUpperCase() + list.slice(1)} ${rooms.length > 1 ? 'are' : 'is'} free, from ${from} for the stay.` +
      `<small>Concept site: nothing is booked and no payment is taken.</small>`;
  });

  // Step aside once the hotel's own footer arrives, so the card never sits over the closing panels
  const foot = root.querySelector('.foot');
  if (foot) {
    new IntersectionObserver(([e]) => {
      panel.classList.toggle('is-away', e.isIntersecting || e.boundingClientRect.top < 0);
    }).observe(foot);
  }

  // Sheet below 1100px, drop-down under the masthead above it. Several buttons open it (masthead, landing).
  let opener: HTMLElement | null = null;
  const setOpen = (open: boolean, focus = true) => {
    panel.classList.toggle('is-open', open);
    toggles.forEach((t) => t.setAttribute('aria-expanded', String(open)));
    if (open && focus) arrive.focus();
    if (!open && focus) opener?.focus();
  };
  toggles.forEach((t) =>
    t.addEventListener('click', (e) => {
      e.preventDefault();
      // the landing and closing links are "#booking" anchors for no-JS; keep the smooth-scroll handler off them
      e.stopImmediatePropagation();
      opener = t;
      // opened with a mouse or finger: keep the set-type look on the first field (keyboard users get the real field)
      pointer = (e as MouseEvent).detail > 0;
      setOpen(!panel.classList.contains('is-open'));
    }),
  );
  close?.addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false);
  });
}
