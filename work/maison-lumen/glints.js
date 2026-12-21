// Reuse the four-point glint from the Maison Lumen wordmark.
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const ns = 'http://www.w3.org/2000/svg';
const template = document.createElementNS(ns, 'svg');
template.setAttribute('viewBox', '-1.15 -1.15 2.3 2.3');
template.setAttribute('aria-hidden', 'true');
template.setAttribute('focusable', 'false');
template.style.cssText = 'position:fixed;z-index:5;pointer-events:none;overflow:visible;filter:drop-shadow(0 0 4px #fbc67499)';
const star = document.createElementNS(ns, 'use');
star.setAttribute('href', '#lumen-glint');
template.append(star);

const active = new Set();
let last = null;

function glint(x, y, size, color) {
  const spark = template.cloneNode(true);
  spark.setAttribute('width', size);
  spark.setAttribute('height', size);
  spark.setAttribute('fill', color);
  spark.style.left = (x - size / 2) + 'px';
  spark.style.top = (y - size / 2) + 'px';
  document.body.append(spark);
  active.add(spark);
  const animation = spark.animate([
    { opacity: 0, transform: 'scale(.12) rotate(-18deg)' },
    { opacity: 1, transform: 'translateY(-2px) scale(1)', offset: .24 },
    { opacity: 0, transform: 'translateY(-15px) scale(.08) rotate(28deg)' },
  ], { duration: 550 + Math.random() * 140, easing: 'ease-out' });
  animation.onfinish = () => {
    active.delete(spark);
    spark.remove();
  };
}

function sparkle(event) {
  if (event.pointerType !== 'mouse' || event.buttons || active.size >= 8) return;
  const {clientX: x, clientY: y, timeStamp: now} = event;
  if (last && (now - last.now < 65 ||
      (now - last.now < 400 && Math.hypot(x - last.x, y - last.y) < 24))) return;
  if (event.target.closest('button, a, form, nav, .booking, .behind, [role="button"]')) return;
  const first = !last || now - last.now > 450;
  last = { x, y, now };
  glint(x - 5, y + 6, 15 + Math.random() * 7, '#ffda91');
  if (active.size < 8 && (first || Math.random() < .35)) {
    glint(x + 8, y - 5, 8 + Math.random() * 3, '#fff5db');
  }
}

function clear() {
  for (const spark of active) spark.remove();
  active.clear();
  last = null;
}
function sync() {
  if (motion.matches && !document.hidden) {
    document.addEventListener('pointermove', sparkle, { passive: true });
  } else {
    document.removeEventListener('pointermove', sparkle);
    clear();
  }
}
motion.addEventListener('change', sync);
document.addEventListener('visibilitychange', sync);
window.addEventListener('pagehide', clear);
sync();
