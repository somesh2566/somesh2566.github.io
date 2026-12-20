// Reuse the item image and size selected in the existing shop.
// The original form handlers own validation, count, total and feedback.
const shop = document.querySelector('#shop');
const pieces = document.createElement('ul');
pieces.setAttribute('aria-label', 'Pieces in your bag');
pieces.className = 'basket-pieces';
shop.querySelector('.shop-head').append(pieces);
const lines = new Map();
shop.addEventListener('submit', event => {
  const form = event.target;
  if (!form.matches('form[data-item]') || !event.defaultPrevented) return;
  const size = new FormData(form).get('size');
  if (!size) return;
  const item = form.closest('.item');
  const key = item.id + '/' + size;
  if (!lines.has(key)) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    const photo = item.querySelector('img').cloneNode();
    const name = document.createElement('span');
    const details = document.createElement('small');
    photo.sizes = '56px';
    photo.alt = '';
    name.append(form.dataset.name, details);
    link.href = '#' + item.id;
    link.append(photo, name);
    row.append(link);
    pieces.append(row);
    lines.set(key, { details, quantity: 0 });
  }
  const line = lines.get(key);
  line.quantity++;
  const amount = (line.quantity * Number(form.dataset.price)).toLocaleString('en-IE');
  line.details.textContent = size + ' · ' + line.quantity + ' × €' + form.dataset.price + (line.quantity > 1 ? ' = €' + amount : '');
});
