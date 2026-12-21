// Hand-drawn motion: the signature writes itself once as it comes into view, the day's timeline line is inked as you read, and the lines "boil" slightly while you scroll.
// Performance: every stroke has pathLength="1" (nothing is measured), the hero text is never hidden, and each
// scroll drawing is only set up when it comes near the viewport, so almost nothing runs on load.
import { t as gsap } from '/_astro/gsap.DRoLVGD_.js';

const inkPaths = (root) => Array.from(root.querySelectorAll('.sk-ink path, path[pathLength]'));
// presentation attributes stay unitless, so pathLength="1" scales the dash (GSAP would add px to the CSS props)
// offset slightly past 1 so round caps don't leave a zero-length dot at each path's start
const hide = (paths) =>
  gsap.set(paths, { attr: { 'stroke-dasharray': '1 2', 'stroke-dashoffset': 1.02 } });
const ink = { attr: { 'stroke-dashoffset': 0 } };

/** Runs setup(el) once, the first time el comes within ~half a screen of the viewport. */
function whenNear(els, setup) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        setup(e.target);
      });
    },
    { rootMargin: '50% 0px 50% 0px' },
  );
  els.forEach((el) => io.observe(el));
}

export const onIdle = (fn) =>
  'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300);

// One page-load moment: the hero photo settles from a slight zoom while the handwritten note beside it is written.
// The headline, copy, CTA and the photo itself (LCP) are visible from the first paint.
export function heroIntro() {
  const html = document.documentElement;
  const hero = document.querySelector('.gg .hero');
  if (!hero || !html.classList.contains('gg-intro')) return;
  const img = hero.querySelector('.hero-photo img');
  const note = hero.querySelector('.hero-note');
  html.classList.remove('gg-intro');
  const tl = gsap.timeline();
  if (img) tl.fromTo(img, { scale: 1.06 }, { scale: 1, duration: 1.6, ease: 'power2.out' }, 0);
  if (note)
    tl.fromTo(note, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.7);
}

export function drawOnScroll() {
  // The signature inks itself as it rises through the viewport
  const sketches = Array.from(document.querySelectorAll('.gg .sk'));
  whenNear(sketches, (svg) => {
    const paths = inkPaths(svg);
    hide(paths);
    // written once as it comes into view, then it stays (not scrubbed back when you scroll up)
    const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: 'top 85%', once: true } });
    tl.to(paths, { ...ink, ease: 'power1.inOut', duration: 0.62, stagger: 0.32 }, 0);
  });

  // The day's line is inked from 4:00 to 18:00 as you read; the stops light up as it reaches them
  const body = document.querySelector('.gg .day-body');
  if (body)
    whenNear([body], () => {
      const line = body.querySelector('.day-line path');
      if (!line) return;
      hide([line]);
      gsap.to(line, {
        ...ink,
        ease: 'none',
        scrollTrigger: { trigger: body, start: 'top 65%', end: 'bottom 65%', scrub: 0.4 },
      });
      body.querySelectorAll('.stop .dot').forEach((dot) => {
        gsap.fromTo(
          dot,
          { backgroundColor: '#F4EFE6' },
          {
            backgroundColor: '#2F4F3E',
            duration: 0.3,
            scrollTrigger: { trigger: dot, start: 'top 65%', toggleActions: 'play none none reverse' },
          },
        );
      });
    });

  // "sold out by 11" circles get drawn round once, when they come into view
  whenNear(Array.from(document.querySelectorAll('.gg .sold path')), (p) => {
    hide([p]);
    gsap.to(p, {
      ...ink,
      duration: 0.7,
      ease: 'power2.inOut',
      scrollTrigger: { trigger: p, start: 'top 85%' },
    });
  });
}

// Line boil: while the page is scrolling, re-seed the roughening filter a few times a second,
// so the ink looks redrawn frame by frame like a hand-made animation. Still when you stop.
export function boil() {
  const turb = document.querySelector('[data-boil]');
  if (!turb) return;
  let last = 0;
  let seed = 3;
  window.addEventListener(
    'scroll',
    () => {
      const now = performance.now();
      if (now - last < 160) return;
      last = now;
      seed = (seed % 5) + 1;
      turb.setAttribute('seed', String(seed));
    },
    { passive: true },
  );
}

heroIntro();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
  onIdle(() => {
    drawOnScroll();
    boil();
  });

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const gbp = (p) => '£' + (p / 100).toFixed(2);
const ticket = $('#order'),
  form = $('[data-order]'),
  done = $('[data-done]'),
  error = $('[data-err]');
const nameField = $('#gg-name'),
  slots = $$('[name="slot"]');
const rows = $$('[data-item]').map((row) => ({
  row,
  id: row.dataset.item,
  name: row.dataset.name,
  pence: Math.round(100 * Number(row.dataset.price)),
  qty: 0,
  late: !!row.closest('[aria-labelledby="cat-savoury"]'),
  add: $(`[data-add="${row.dataset.item}"]`),
}));
const selected = () => rows.filter((r) => r.qty > 0);
const cost = () => rows.reduce((v, r) => v + r.pence * r.qty, 0);
const count = () => rows.reduce((v, r) => v + r.qty, 0);
const orderKey = 'gg-order-1';

function nextBake() {
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(clock.formatToParts(new Date()).map((p) => [p.type, Number(p.value)]));
  const today = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const day = today.getUTCDay(),
    open = day === 0 ? 8 : 7,
    close = day === 0 ? 13 : day === 6 ? 16 : 18;
  const live = day !== 1 && parts.hour >= open && parts.hour < close;
  const status = $('[data-status]');
  status.textContent =
    day === 1
      ? 'Closed on Mondays. Back Tuesday at 7.'
      : live
        ? `Open now until ${close}:00`
        : parts.hour < open
          ? `Doors open today at ${open}:00`
          : 'Closed for the day. Order ahead below.';
  if (live) {
    const dot = document.createElement('span');
    dot.className = 'live';
    status.prepend(dot);
  }
  const pickup = new Date(today);
  pickup.setUTCDate(pickup.getUTCDate() + 1);
  if (pickup.getUTCDay() === 1) pickup.setUTCDate(pickup.getUTCDate() + 1);
  const label = pickup.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  return { label, open: pickup.getUTCDay() === 0 ? 8 : 7, date: pickup.toISOString().slice(0, 10) };
}
const pickup = nextBake();
$('.slots legend').textContent = 'Pickup on ' + pickup.label;
$('#ticket-title').textContent = 'Your bakery order';
function save() {
  try {
    sessionStorage.setItem(
      orderKey,
      JSON.stringify({
        day: pickup.date,
        qty: rows.map((r) => r.qty),
        slot: slots.find((s) => s.checked)?.value,
      }),
    );
  } catch {}
}
try {
  const data = JSON.parse(sessionStorage.getItem(orderKey));
  if (data?.day === pickup.date && Array.isArray(data.qty)) {
    rows.forEach((r, i) => {
      if (Number.isInteger(data.qty[i]) && data.qty[i] >= 0 && data.qty[i] <= 12) r.qty = data.qty[i];
    });
    slots.forEach((s) => (s.checked = s.value === data.slot));
  }
} catch {}

const reviewTotals = $$('[data-bar-total]');
function updateSummary() {
  const n = count();
  $('[data-bar-count]').textContent = n === 1 ? '1 item' : n + ' items';
  for (const spot of reviewTotals) spot.textContent = gbp(cost());
}
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function drawLines(container, edit) {
  container.replaceChildren(
    ...selected().map((item) => {
      const li = make('li', '');
      const n = make('span', item.qty);
      if (edit) {
        const adjust = make('div', '', 'adjust');
        for (const step of [-1, 1]) {
          const b = make('button', step < 0 ? '−' : '+');
          b.type = 'button';
          b.dataset.ref = item.id;
          b.dataset.step = step;
          b.setAttribute('aria-label', (step < 0 ? 'Decrease ' : 'Increase ') + item.name);
          b.disabled = step > 0 && item.qty >= 12;
          b.onclick = () => {
            change(item, step);
            (
              $(`[data-ref="${item.id}"][data-step="${step}"]:enabled`) ||
              $('[data-ref]:enabled') ||
              ticket
            ).focus({ preventScroll: true });
          };
          adjust.append(b);
          if (step < 0) adjust.append(n);
        }
        li.append(adjust);
      } else li.append(n);
      li.append(make('span', item.name), make('span', gbp(item.pence * item.qty)));
      return li;
    }),
  );
}
function render() {
  for (const item of rows) {
    const { row, qty, add } = item;
    row.querySelector('[data-qty]').value = qty;
    row.querySelector('[data-dec]').disabled = !qty;
    row.querySelector('[data-inc]').disabled = qty === 12;
    row.classList.toggle('has', !!qty);
    if (add) {
      add.textContent = qty ? `${qty} in bag${qty < 12 ? '  +' : ''}` : 'Add';
      add.disabled = qty === 12;
      add.classList.toggle('added', !!qty);
    }
  }
  const start = selected().some((item) => item.late) ? 9 : pickup.open;
  for (const slot of slots) {
    slot.disabled = parseInt(slot.value, 10) < start;
    if (slot.disabled && slot.checked) slot.checked = false;
  }
  $('.slots legend').textContent =
    'Pickup on ' + pickup.label + (start === 9 ? ' · Savouries from 9' : '');
  $('[data-empty]').hidden = count() > 0;
  $('[data-total]').textContent = gbp(cost());
  drawLines($('[data-lines]'), true);
  updateSummary();
  save();
}
function change(item, amount) {
  item.qty = Math.max(0, Math.min(12, item.qty + amount));
  if (!done.hidden) {
    done.hidden = true;
    form.hidden = false;
  }
  error.textContent = '';
  render();
  $('[data-announce]').textContent = `${item.name}, ${item.qty}. Total ${gbp(cost())}.`;
}
for (const item of rows) {
  for (const [sel, n] of [
    ['[data-inc]', 1],
    ['[data-dec]', -1],
  ]) {
    const btn = item.row.querySelector(sel);
    btn.onclick = () => {
      change(item, n);
      if (btn.disabled) item.row.querySelector('button:enabled').focus({ preventScroll: true });
    };
  }
  if (item.add) item.add.onclick = () => change(item, 1);
}
form.oninput = () => {
  nameField.removeAttribute('aria-invalid');
  error.textContent = '';
  save();
};
form.onsubmit = (e) => {
  e.preventDefault();
  const slot = slots.find((s) => s.checked && !s.disabled);
  const name = nameField.value.trim();
  if (!count()) {
    error.textContent = 'Choose a loaf or pastry on the menu first.';
    return;
  }
  if (!slot) {
    error.textContent = 'Choose a pickup time.';
    slots.find((s) => !s.disabled)?.focus();
    return;
  }
  if (!name) {
    error.textContent = 'Add a name for the bag.';
    nameField.setAttribute('aria-invalid', 'true');
    nameField.focus();
    return;
  }
  $('[data-done-title]').textContent = 'See you at ' + slot.value + ', ' + name + '.';
  $('[data-done-ref]').textContent = '#' + Math.floor(1000 + Math.random() * 9000);
  $('[data-done-slot]').textContent = slot.value + ' on ' + pickup.label;
  $('[data-done-total]').textContent = gbp(cost());
  drawLines($('[data-done-lines]'), false);
  form.hidden = true;
  done.hidden = false;
  done.focus({ preventScroll: true });
  done.scrollIntoView({ block: 'start' });
};
$('[data-edit]').onclick = () => {
  done.hidden = true;
  form.hidden = false;
  ticket.focus();
  ticket.scrollIntoView({ block: 'start' });
};
// A long ticket scrolls with the page, with no inner scroll area or clipped controls.
function fitTicket() {
  ticket.classList.toggle('fits', ticket.offsetHeight + 108 <= window.innerHeight);
}
new ResizeObserver(fitTicket).observe(ticket);
window.addEventListener('resize', fitTicket, { passive: true });
render();
