const section = document.querySelector('[data-deck-section]');

const deck = section.querySelector('[data-deck]');
const cards = Array.from(deck.children);
const jumps = Array.from(section.querySelectorAll('[data-jump]'));
const steps = Array.from(section.querySelectorAll('[data-step]'));
const hint = section.querySelector('[data-deck-hint]');
const count = section.querySelector('[data-deck-count]');
const clips = section.querySelector('[data-clip-toggle]');
const index = section.querySelector('[data-deck-index]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 639px)');
const save = navigator.connection?.saveData;
const last = cards.length - 1;
const clamp = (n) => Math.min(last, Math.max(0, n));
let visible = false,
  paused = false;
let active = -1,
  drag;
let currentVideo;
const videos = cards.map((c) => c.querySelector('video'));
// The same small, fixed per-card rotations used in the original Refract deck.
const angles = cards.map((_, i) => (((i * 37) % 9) - 4) * .5);
function playback() {
  const video =
    visible && !document.hidden && !paused && !reduced.matches && !save
      ? videos[active]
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
  playback();
}).observe(deck);

function render(n, force = false) {
  n = clamp(n);
  if (n === active && !force) return;
  const direction = n > active ? 1 : -1;
  const outgoing = cards[active];
  active = n;
  cards.forEach((el, i) => {
    const layer = (i - n + cards.length) % cards.length;
    el.inert = layer !== 0;
    el.getAnimations({subtree:true})
      .filter((a) => a.id === 'turn')
      .forEach((a) => a.cancel());
    el.style.setProperty('--layer', layer);
    el.style.setProperty('--tilt', (layer ? angles[i] : 0) + 'deg');
    el.classList.toggle('behind', layer > 3);
    el.classList.toggle('front', layer === 0);
    jumps[i].setAttribute('aria-current', String(n === i));
  });
  if (!force && !reduced.matches) {
    const card = cards[n];
    const distance = parseFloat(getComputedStyle(deck).marginTop) / 3;
    card.animate([
      { transform: `translateY(-${distance}px) rotate(${angles[n]}deg) scale(.955)` },
      { transform: 'none' }
    ], {id:'turn', duration:380, easing:'cubic-bezier(.2,.75,.25,1)'});
    if (outgoing) {
      const options = {id:'turn', duration:340, easing:'cubic-bezier(.32,.06,.21,1)'};
      outgoing.animate([
        { zIndex: 20, visibility:'visible', transform:'none', opacity:1 },
        { zIndex: 20, visibility:'visible', transform:`translate(${direction * 16}%, -15%) rotate(${direction * 7}deg)`, opacity:0 }
      ],options);
      for (const child of outgoing.querySelector('.card-face').children) {
        child.animate([{opacity:1},{opacity:1}], options);
      }
    }
  }
  count.textContent = String(n + 1).padStart(2, '0') + ' / ' + cards.length;
  steps[0].setAttribute('aria-disabled', String(n === 0));
  steps[1].setAttribute('aria-disabled', String(n === last));
  playback();
}
function setMode() {
  if (drag) {
    drag.card.classList.remove('dragged');
    drag.card.style.transform = '';
    drag = null;
  }
  section.classList.add('deck-on');
  deck.setAttribute('aria-label', 'Concept sites. Use left and right arrows to change projects.');
  section.classList.toggle('deck-desktop', !small.matches);
  section.classList.toggle('deck-touch', small.matches);
  index.hidden = small.matches;
  hint.hidden = false;
  hint.textContent = small.matches ? 'Swipe to browse the sites.' : 'Choose a project.';
  clips.hidden = !!save || reduced.matches;
  render(Math.max(active, 0), true);
}
function go(n) {
  render(n);
}
small.addEventListener('change', setMode);
reduced.addEventListener('change', setMode);
jumps.forEach((b, i) => b.addEventListener('click', () => go(i)));
steps.forEach((b) => b.addEventListener('click', () => {
  if (b.getAttribute('aria-disabled') !== 'true') go(active + Number(b.dataset.step));
}));
section.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  go(e.key === 'Home' ? 0 : e.key === 'End' ? last : active + (e.key === 'ArrowRight' ? 1 : -1));
  if (e.target.matches('[data-jump]')) jumps[active].focus({ preventScroll: true });
  if (e.target.closest('[data-card]'))
    cards[active].querySelector('a').focus({ preventScroll: true });
});
clips.addEventListener('click', () => {
  paused = !paused;
  clips.setAttribute('aria-pressed', String(paused));
  clips.textContent = paused ? 'Play clips' : 'Pause clips';
  playback();
});
let ignoreClick = false;
deck.addEventListener('pointerdown', (e) => {
  ignoreClick = false;
  if (e.button || !e.isPrimary) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, card: cards[active] };
});
deck.addEventListener('dragstart', (e) => e.preventDefault());
deck.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const x = e.clientX - drag.x;
  if (!drag.moving) {
    if (Math.abs(x) < 9 || Math.abs(x) < Math.abs(e.clientY - drag.y)) return;
    deck.setPointerCapture(e.pointerId);
    drag.moving = true;
    drag.card.classList.add('dragged');
  }
  if (!reduced.matches)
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
deck.addEventListener('lostpointercapture', (e) => {
  // A touch starts on the card link. Its capture loss bubbles up when the deck takes over.
  if (e.target === deck) release(e);
});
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
          section.scrollIntoView({ block: 'start', behavior: 'instant' });
          render(n, true);
        }),
      { once: true },
    );
}
