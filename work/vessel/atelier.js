import { goToSection } from './navigation.js';
import { collection, bottle, renderGlass, inspectGlass, paintBag } from './collection.js?v=7';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const notes = [
  ['Ripe fig', 'Jammy flesh and a green snap of fig leaf.'],
  ['Sea salt', 'The cool mineral tang of salt drying on skin.'],
  ['Driftwood', 'Pale, dry wood warmed by the sun.'],
  ['Marshmallow', 'A cloud of icing sugar with a toasted edge.'],
  ['Vanilla', 'A warm, buttery sweetness that lingers.'],
  ['Chocolate', 'Bittersweet cocoa with a dark, roasted finish.'],
  ['Rose', 'Velvety petals with a hint of pepper.'],
  ['Bergamot', 'Sparkling citrus peel and a touch of bitterness.'],
  ['Black tea', 'A dry, smoky warmth that softens sweeter notes.'],
];
const recipes = [
  [
    'Salt Fig',
    [5, 2, 3, 0, 0, 0, 0, 0, 0],
    'A fig split open on a warm, salt-streaked board. Sweet at first, with a dry, woody finish.',
  ],
  [
    'Cloud Milk',
    [0, 0, 0, 4, 4, 2, 0, 0, 0],
    'Marshmallow melting into vanilla cream, with a curl of dark chocolate underneath.',
  ],
  [
    'Rose Tea',
    [0, 0, 0, 0, 0, 0, 5, 3, 2],
    'A bright twist of bergamot over rose petals, settling into the warmth of black tea.',
  ],
];
const caps = { brass: 'Brass', black: 'Black', porcelain: 'Porcelain' };
const sizes = { 30: 68, 50: 96, 100: 145 };
const key = 'vessel-studio-v1';
const blank = () => ({ mix: [...recipes[0][1]], name: '', size: 50, shape: 'ribbed', cap: 'brass' });
const total = (p) => p.mix.reduce((a, b) => a + b, 0);
const price = (p) => sizes[p.size] + (p.cap === 'porcelain' ? 14 : 0);
const same = (a, b) => a.every((v, i) => v === b[i]);
const defaultName = (p) =>
  recipes.find((r) => same(p.mix, r[1]))?.[0] || (total(p) ? 'My blend' : 'Empty bottle');
const title = (p) => p.name.trim() || defaultName(p);
const spec = (p) =>
  `${p.size} ml · ${collection[p.shape][0]} glass · ${caps[p.cap]} cap`;
const formula = (p) => p.mix.flatMap((n, i) => (n ? [`${notes[i][0]} × ${n}`] : [])).join(' · ');
const art = (i) =>
  `<span class="art" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%" aria-hidden="true"></span>`;
const logo = $('.logo').innerHTML;
const valid = (p) =>
  p &&
  [30, 50, 100].includes(p.size) &&
  Object.hasOwn(collection, p.shape) &&
  Object.hasOwn(caps, p.cap) &&
  typeof p.name === 'string' &&
  p.name.length <= 18 &&
  Array.isArray(p.mix) &&
  p.mix.length === 9 &&
  p.mix.every((n) => Number.isInteger(n) && n >= 0 && n <= 9);
let draft = blank(),
  bag = [],
  editing = -1,
  recipe = 0;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (valid(stored?.draft)) draft = stored.draft;
  if (Array.isArray(stored?.bag))
    bag = stored.bag.filter(
      (p) => valid(p) && total(p) && Number.isInteger(p.qty) && p.qty > 0 && p.qty <= 99,
    );
} catch {}
function save() {
  $('#count').textContent = bag.reduce((n, p) => n + p.qty, 0);
  try {
    localStorage.setItem(key, JSON.stringify({ draft, bag }));
  } catch {}
}
function choose(i) {
  recipe = i;
  $$('[data-recipe]').forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  $('#trio').innerHTML = [0, 1, 2]
    .map(
      (n) =>
        `<button data-explore="${i * 3 + n}" aria-pressed="false">${art(i * 3 + n)}${notes[i * 3 + n][0]}</button>`,
    )
    .join('');
  $('#story').textContent = recipes[i][2];
  $('#use-recipe span').textContent = 'Blend ' + recipes[i][0];
}
$$('[data-recipe]').forEach((b) => (b.onclick = () => choose(+b.dataset.recipe)));
$('#trio').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const i = +b.dataset.explore,
    on = b.getAttribute('aria-pressed') !== 'true';
  $$('[data-explore]').forEach((el) => el.setAttribute('aria-pressed', String(el === b && on)));
  $('#story').textContent = on
    ? notes[i][1] + ' ' + recipes[recipe][1][i] + ' drops in this recipe.'
    : recipes[recipe][2];
};
choose(0);
const stepper = (kind, index, label) => `<div class="steps">
  <button data-${kind}="${index}" data-step="-1" aria-label="Decrease ${label}">−</button>
  <output>0</output><button data-${kind}="${index}" data-step="1" aria-label="Increase ${label}">+</button>
</div>`;
$('#notes').innerHTML = notes
  .map(
    ([name], i) =>
      `<div class="note"><button data-note="${i}" data-step="1" aria-label="Add a drop of ${name}">${art(i)}${name}</button>${stepper('note', i, name)}</div>`,
  )
  .join('');
const tiles = $$('.note');
function update(message = '') {
  const p = draft,
    n = total(p);
  $('#drops').textContent = n === 1 ? '1 drop' : n + ' drops';
  $('#clear').disabled = !n;
  $('#detail').textContent =
    message ||
    (n ? 'Each note can have up to nine drops.' : 'Choose your first note to start a perfume.');
  $('#engraving').placeholder = defaultName(p);
  $('#letters').textContent = p.name.length + ' / 18';
  $('#current').textContent = title(p);
  $('#amount').textContent = $('#price').textContent = '€' + price(p);
  $('#formula').textContent = formula(p) || 'Choose a note to fill the bottle.';
  $('#spec').textContent = spec(p);
  $('#add').disabled = !n;
  $('#add span').textContent = editing >= 0 ? 'Save changes' : 'Add to bag';
  $('#cancel').hidden = editing < 0;
  tiles.forEach((tile, i) => {
    const value = p.mix[i];
    tile.classList.toggle('active', value > 0);
    tile.querySelector('output').value = value;
    tile
      .querySelectorAll('button')
      .forEach((b) => (b.disabled = b.dataset.step === '1' ? value >= 9 : !value));
  });
  renderGlass(p, title(p));
  save();
}
function restore() {
  $('#engraving').value = draft.name;
  $$('fieldset input').forEach((el) => (el.checked = String(draft[el.name]) === el.value));
  update();
}
function begin(i) {
  draft.mix = i < 0 ? Array(9).fill(0) : [...recipes[i][1]];
  draft.name = '';
  restore();
}
$('#use-recipe').onclick = () => begin(recipe);
$$('[data-begin]').forEach((b) => (b.onclick = () => begin(+b.dataset.begin)));
$('#clear').onclick = () => {
  draft.mix.fill(0);
  update();
};
$('#notes').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const i = +b.dataset.note;
  draft.mix[i] = Math.max(0, Math.min(9, draft.mix[i] + Number(b.dataset.step)));
  update(notes[i][0] + ' · ' + notes[i][1] + (draft.mix[i] === 9 ? ' Maximum reached.' : ''));
};
$('#engraving').oninput = (e) => {
  draft.name = e.target.value;
  update();
};
$$('fieldset input').forEach(
  (el) =>
    (el.onchange = () => {
      draft[el.name] = el.name === 'size' ? Number(el.value) : el.value;
      update();
    }),
);
$('#cancel').onclick = () => {
  draft = blank();
  editing = -1;
  restore();
};
restore();

inspectGlass(() => ({...draft, label: title(draft)}), shape => {
  draft.shape = shape;
  restore();
});

const menu = $('#navigation'),
  toggle = $('#toggle');
window.matchMedia('(min-width:881px)').addEventListener('change', () => nav(false));
function nav(open) {
  toggle.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
}
toggle.onclick = () => nav(menu.hidden);
document.addEventListener('click', (e) => {
  if (!toggle.contains(e.target)) nav(false);
});
document.addEventListener('keydown', (e) => {
  if (!menu.hidden && e.key === 'Escape') {
    nav(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', (e) => {
  if (!menu.hidden && !menu.contains(e.target) && e.target !== toggle) nav(false);
});

const drawer = $('#drawer'),
  content = $('#content');
function panel(heading, body, keep = false) {
  const y = drawer.scrollTop;
  $('#drawer-title').textContent = heading;
  content.innerHTML = body;
  if (!drawer.open) drawer.showModal();
  content.querySelectorAll('.item .thumb').forEach((el,i)=>paintBag(el,bag[i],title(bag[i])));
  if (!keep) $('#drawer-title').focus({ preventScroll: true });
  drawer.scrollTop = keep ? y : 0;
}
$('#bag').onclick = () => showBag();
$('#close').onclick = () => drawer.close();
drawer.onclick = (e) => {
  if (e.target === drawer && e.clientX < drawer.getBoundingClientRect().left) drawer.close();
};
function summary() {
  const sub = bag.reduce((n, p) => n + p.qty * price(p), 0),
    delivery = sub >= 80 ? 0 : 6;
  return { sub, delivery, full: sub + delivery };
}
function showBag(review = false, keep = false) {
  if (!bag.length)
    return panel(
      'Your bag',
      `<div class="empty">${logo}<h3>Your bag is empty.</h3><p>Start with a house recipe or blend a perfume from the first drop.</p><a href="#make" data-action="leave" class="action">Visit the blending table</a></div>`,
    );
  const { sub, delivery, full } = summary();
  const rows = bag
    .map(
      (p, i) => `<article class="item">
 <div class="thumb">${bottle(p, title(p))}</div>
 <div><h3>${escape(title(p))}</h3><p>${spec(p)}</p><small>${formula(p)
   .split(' · ')
   .map((note) => '<span style="white-space:nowrap">' + note + '</span>')
   .join(' · ')}</small>
 <small>€${price(p)} each · Engraving included</small>
 <div class="item-buttons">
 ${
   review
     ? 'Qty ' + p.qty
     : stepper('qty', i, 'quantity for ' + escape(title(p))) +
       `<button class="line" data-edit="${i}">Edit</button><button class="line" data-remove="${i}">Remove</button>`
 }
 <strong>€${p.qty * price(p)}</strong></div></div></article>`,
    )
    .join('');
  panel(
    review ? 'Order review' : 'Your bag',
    rows +
      `<div class="totals"><div>Bottles <span>€${sub}</span></div><div>Delivery <span>${delivery ? '€' + delivery : 'Free'}</span></div><div>Total <span>€${full}</span></div></div>
 ${review ? '<p>Each perfume comes in a lined presentation case with its own recipe card. Allow 7–9 working days including delivery.</p>' : ''}
 <p class="hint">This is a concept shop. No payment is taken and nothing will be shipped.</p>
 <button class="action" data-action="${review ? 'confirm' : 'review'}">${review ? 'Complete demo order' : 'Review order'}</button>
 <button class="line" data-action="${review ? 'back' : 'continue'}">${review ? 'Back to bag' : 'Blend another perfume'}</button>`,
    keep,
  );
  if (!review)
    $$('.item .steps').forEach((s, i) => {
      s.querySelector('output').value = bag[i].qty;
      s.querySelector('button').disabled = bag[i].qty === 1;
      s.querySelector('button:last-child').disabled = bag[i].qty === 99;
    });
}
function compose() {
  drawer.close();
  restore();
  goToSection($('#make'));
}
let receipt = '';
content.onclick = (e) => {
  const b = e.target.closest('button,a');
  if (!b) return;
  const d = b.dataset;
  if (d.qty != null) {
    const i = +d.qty;
    bag[i].qty = Math.max(1, Math.min(99, bag[i].qty + Number(d.step)));
    save();
    showBag(false, true);
    const btn = content.querySelector(`[data-qty="${i}"][data-step="${d.step}"]`);
    (btn.disabled ? btn.parentElement.querySelector('button:enabled') : btn).focus({
      preventScroll: true,
    });
  } else if (d.edit != null) {
    editing = +d.edit;
    draft = structuredClone(bag[editing]);
    delete draft.qty;
    compose();
  } else if (d.remove != null) {
    const i = +d.remove;
    bag.splice(i, 1);
    if (editing === i) editing = -1;
    else if (editing > i) editing--;
    update();
    showBag();
  } else if (d.action === 'continue') {
    editing = -1;
    draft = blank();
    draft.mix.fill(0);
    compose();
  } else if (d.action === 'leave') drawer.close();
  else if (d.action === 'review') showBag(true);
  else if (d.action === 'back') showBag();
  else if (d.action === 'confirm') {
    const { full, delivery } = summary();
    receipt =
      'VESSEL   /   Demo order\n\n' +
      bag
        .map(
          (p) =>
            title(p) +
            '\n' +
            spec(p) +
            '\n' +
            formula(p) +
            '\n' +
            p.qty +
            ' × €' +
            price(p) +
            ' = €' +
            p.qty * price(p),
        )
        .join('\n\n') +
      `\n\nDelivery €${delivery}\nTotal €${full}\nNo payment taken. No order transmitted.`;
    panel(
      'Your recipe card',
      `<div class="receipt"><h3>Demo complete.</h3><p>${bag.map((p) => escape(title(p))).join(' · ')}</p><p>Save the notes, measurements and bottle choices for every perfume in your order.</p><p class="hint">Nothing was sent or charged.</p><button class="action" data-action="download">Download recipe card</button><button class="line" data-action="leave">Return to the studio</button></div>`,
    );
    bag = [];
    editing = -1;
    update();
  } else if (d.action === 'download') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([receipt], { type: 'text/plain;charset=utf-8' }));
    a.download = 'Vessel-recipes.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
};

$('#add').onclick = () => {
  if (!total(draft)) return;
  const p = structuredClone(draft);
  if (editing >= 0) bag[editing] = { ...p, qty: bag[editing].qty };
  else {
    const match = bag.find(
      (a) =>
        same(a.mix, p.mix) &&
        a.name === p.name &&
        a.shape === p.shape &&
        a.size === p.size &&
        a.cap === p.cap &&
        a.qty < 99,
    );
    if (match) match.qty++;
    else bag.push({ ...p, qty: 1 });
  }
  editing = -1;
  update();
  showBag();
};
$$('button.contact').forEach(
  (el) =>
    (el.onclick = () => {
      panel(
        'Contact the studio',
        `<div class="journey"><h3>The old bottle works</h3><p>Studio 4, by the river<br>Saturdays, 10 am to 4 pm</p><p>Try a note on paper, compare the glass shapes or bring your bottle for a refill.</p>
 <form><label for="question">Your question</label><textarea id="question" required maxlength="600" placeholder="I’d like to try…"></textarea>
 <p class="hint">Vessel is a fictional studio. This demo keeps your message on this screen.</p>
 <button type="submit" class="action">Preview enquiry</button></form>
 <a href="/?from=vessel#contact" class="line">Contact Refract about a website</a></div>`,
      );
      $('#content form').onsubmit = (e) => {
        e.preventDefault();
        const text = $('#question').value.trim();
        if (!text) {
          $('#question').value = '';
          $('#question').reportValidity();
          return;
        }
        panel(
          'Enquiry preview',
          `<div class="receipt"><h3>To the Vessel studio</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">${escape(text)}</p><p class="hint">Demo only. Your message hasn’t been sent.</p><button class="action" data-action="leave">Done</button></div>`,
        );
      };
    }),
);
window.addEventListener('hashchange', () => {
  if (location.hash === '#scents') $('#smell').scrollIntoView();
});
if (location.hash === '#scents') $('#smell').scrollIntoView();
