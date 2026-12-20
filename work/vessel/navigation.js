const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('.vs .top');
let frame = 0;

function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
}

// Only a deliberate link activation starts motion. Never consume scrolling input.
for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate', 'pagehide']) {
  window.addEventListener(event, stop, { capture: true, passive: true });
}
reduce.addEventListener('change', stop);

export function goToSection(el) {
  if (!el?.id) return;
  stop();
  const hash = '#' + el.id;
  if (location.hash !== hash) history.pushState(history.state, '', hash);

  // Set the reading and tab position now, without an extra browser scroll.
  if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) {
    el.tabIndex = -1;
    el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
  }
  el.focus({ preventScroll: true });
  const start = window.scrollY;
  const offset = header.getBoundingClientRect().height;
  const limit = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  const end = Math.max(0, Math.min(limit, start + el.getBoundingClientRect().top - offset));
  const delta = end - start;
  const move = (top) => window.scrollTo({ top, behavior: 'instant' });
  if (reduce.matches || Math.abs(delta) < 4) return move(end);

  const duration = Math.min(850, 280 + 12 * Math.sqrt(Math.abs(delta)));
  const started = performance.now();
  function tick(now) {
    const t = Math.min(1, Math.max(0, (now - started) / duration));
    move(start + delta * t * t * (3 - 2 * t));
    frame = t < 1 ? requestAnimationFrame(tick) : 0;
  }
  frame = requestAnimationFrame(tick);
}

// Bubble after recipe, menu and bag actions. Preserve modified and external links.
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
      event.altKey || event.shiftKey) return;
  const link = event.target.closest('.vs a[href^="#"]:not([download])');
  if (!link || (link.target && link.target !== '_self')) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  goToSection(target);
});

// Use the existing, synchronous recipe and note handlers as the source of truth.
const discovery = document.getElementById('smell');
const story = document.getElementById('story');
const blend = document.querySelector('#use-recipe span');
story.setAttribute('aria-atomic', 'true');
const ease = 'cubic-bezier(.2,.66,.26,1)';
function reveal(node, y, duration, delay = 0) {
  node.getAnimations().forEach((animation) => animation.cancel());
  node.animate(
    [{ opacity: 0, translate: '0 ' + y + 'px' }, { opacity: 1, translate: '0 0' }],
    { duration, delay, easing: ease, fill: 'backwards' },
  );
}
discovery.addEventListener('click', (event) => {
  const button = event.target.closest('[data-recipe],[data-explore]');
  if (!button || reduce.matches || !story.animate) return;
  const label = blend.textContent;
  const text = story.textContent;
  discovery.addEventListener('click', () => {
    const recipeChanged = label !== blend.textContent;
    if (recipeChanged) {
      discovery.querySelectorAll('[data-explore]').forEach((note, i) => {
        reveal(note, 12, 450, i * 55);
      });
      reveal(blend, 3, 300);
    }
    if (text !== story.textContent) reveal(story, 5, 320, recipeChanged ? 80 : 0);
  }, { once: true });
}, true);
