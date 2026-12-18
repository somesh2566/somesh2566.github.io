const section = document.querySelector('[data-deck-section]');

const deck = section.querySelector('[data-deck]');
const cards = Array.from(deck.children);
const jumps = Array.from(section.querySelectorAll('[data-jump]'));
const steps = Array.from(section.querySelectorAll('[data-step]'));
const hint = section.querySelector('[data-deck-hint]');
const count = section.querySelector('[data-deck-count]');
const toggle = section.querySelector('[data-deck-toggle]');
const clips = section.querySelector('[data-clip-toggle]');
const index = section.querySelector('[data-deck-index]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 1000px), (max-height: 675px), (pointer: coarse)');
const save = navigator.connection?.saveData;
const last = cards.length - 1;
const clamp = (n) => Math.min(last, Math.max(0, n));
let grid = false,
  mode,
  visible = false,
  paused = false;
let active = -1,
  hovered = -1,
  drag;
let currentVideo;
const videos = cards.map((c) => c.querySelector('video'));
function playback() {
  const video =
    visible && !document.hidden && !paused && !reduced.matches && !save
      ? videos[mode === 'grid' ? hovered : active]
      : null;
  if (video === currentVideo) return;
  currentVideo?.pause();
  currentVideo = video;
  if (!video) return;
  if (!video.hasAttribute('src')) {
    video.addEventListener('playing', () => video.classList.add('is-playing'), { once: true });
    video.muted = true;
    video.src = video.dataset.src;
  }
  video.play().catch(() => {}); // An autoplay restriction leaves the still in place.
}
document.addEventListener('visibilitychange', playback);
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (visible) section.classList.add('fonts-on');
  playback();
}).observe(deck);

function render(n, force = false) {
  n = clamp(n);
  if (n === active && !force) return;
  const direction = n > active ? 1 : -1;
  active = n;
  const stacked = mode !== 'grid';
  cards.forEach((el, i) => {
    const layer = (i - n + cards.length) % cards.length;
    el.inert = stacked && layer !== 0;
    if (layer !== 0)
      el.getAnimations()
        .filter((a) => a.id === 'turn')
        .forEach((a) => a.cancel());
    el.style.setProperty('--layer', Math.min(layer, 3));
    el.classList.toggle('behind', layer > 2);
    el.classList.toggle('front', layer === 0);
    jumps[i].setAttribute('aria-current', String(n === i));
  });
  if (stacked) {
    const card = cards[n];
    if (!force && !reduced.matches) {
      card
        .getAnimations()
        .filter((a) => a.id === 'turn')
        .forEach((a) => a.cancel());
      card.animate(
        [
          { transform: 'translate3d(' + direction * 1.4 + '%,0,0)', opacity: 0.45 },
          { transform: 'none', opacity: 1 },
        ],
        { id: 'turn', duration: 470, easing: 'cubic-bezier(.18,.74,.21,1)' },
      );
    }
  }
  count.textContent = String(n + 1).padStart(2, '0') + ' / ' + cards.length;
  steps[0].disabled = n === 0;
  steps[1].disabled = n === last;
  playback();
}
function setMode() {
  mode = grid || reduced.matches ? 'grid' : small.matches ? 'touch' : 'desktop';
  section.classList.toggle('deck-on', mode !== 'grid');
  deck.setAttribute(
    'aria-label',
    mode === 'grid'
      ? 'All concept sites'
      : 'Concept sites. Use left and right arrows to change projects.',
  );
  section.classList.toggle('deck-desktop', mode === 'desktop');
  section.classList.toggle('deck-touch', mode === 'touch');
  index.hidden = mode !== 'desktop';
  hint.hidden = mode === 'grid';
  hint.textContent = mode === 'desktop' ? 'Choose a project.' : 'Swipe to browse the sites.';
  toggle.hidden = reduced.matches;
  toggle.textContent = grid ? 'Focus view' : 'Grid view';
  clips.hidden = !!save || reduced.matches;
  render(Math.max(active, 0), true);
}
function go(n) {
  render(n);
}
small.addEventListener('change', setMode);
reduced.addEventListener('change', setMode);
jumps.forEach((b, i) => b.addEventListener('click', () => go(i)));
steps.forEach((b) => b.addEventListener('click', () => go(active + Number(b.dataset.step))));
section.addEventListener('keydown', (e) => {
  if (mode === 'grid' || e.altKey || e.metaKey || e.ctrlKey) return;
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  go(e.key === 'Home' ? 0 : e.key === 'End' ? last : active + (e.key === 'ArrowRight' ? 1 : -1));
  if (e.target.matches('[data-jump]')) jumps[active].focus({ preventScroll: true });
  if (e.target.closest('[data-card]'))
    cards[active].querySelector('a').focus({ preventScroll: true });
});
toggle.addEventListener('click', () => {
  grid = !grid;
  hovered = -1;
  setMode();
  section.scrollIntoView({ block: 'start', behavior: 'instant' });
});
clips.addEventListener('click', () => {
  paused = !paused;
  clips.setAttribute('aria-pressed', String(paused));
  clips.textContent = paused ? 'Play clips' : 'Pause clips';
  playback();
});
cards.forEach((card, i) => {
  for (const type of ['pointerenter', 'focusin', 'pointerleave', 'focusout']) {
    card.addEventListener(type, () => {
      if (mode !== 'grid') return;
      hovered = type === 'pointerenter' || type === 'focusin' ? i : -1;
      playback();
    });
  }
});
let ignoreClick = false;
deck.addEventListener('pointerdown', (e) => {
  ignoreClick = false;
  if (mode === 'grid' || e.button || !e.isPrimary) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, card: cards[active] };
});
deck.addEventListener('dragstart', (e) => {
  if (mode !== 'grid') e.preventDefault();
});
deck.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const x = e.clientX - drag.x;
  if (!drag.moving) {
    if (Math.abs(x) < 9 || Math.abs(x) < Math.abs(e.clientY - drag.y)) return;
    deck.setPointerCapture(e.pointerId);
    drag.moving = true;
    drag.card.classList.add('dragged');
  }
  drag.card.style.transform = 'translate3d(' + x * 0.56 + 'px,0,0) rotate(' + x * 0.017 + 'deg)';
});
function release(e) {
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.moving) {
    ignoreClick = true;
    drag.card.classList.remove('dragged');
    drag.card.style.transform = '';
    const delta = e.clientX - drag.x;
    if (e.type === 'pointerup' && Math.abs(delta) > Math.min(60, deck.clientWidth * 0.13))
      go(active - Math.sign(delta));
  }
  drag = null;
}
deck.addEventListener('pointerup', release);
deck.addEventListener('pointercancel', release);
deck.addEventListener('lostpointercapture', release);
deck.addEventListener(
  'click',
  (e) => {
    if (ignoreClick && e.detail) {
      e.preventDefault();
      e.stopPropagation();
      ignoreClick = false;
    }
  },
  true,
);
setMode();
const back = new URLSearchParams(location.search).get('work');
if (back && location.hash === '#range') {
  const n = cards.findIndex((c) => c.querySelector('a').pathname.split('/')[2] === back);
  if (n >= 0)
    window.addEventListener(
      'load',
      () =>
        requestAnimationFrame(() => {
          if (mode === 'grid') cards[n].scrollIntoView();
          else {
            section.scrollIntoView({ block: 'start', behavior: 'instant' });
            render(n);
          }
        }),
      { once: true },
    );
}
