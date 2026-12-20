// The Lab's compiled module also boots its page navigation. Keep that code and
// its scroll-driven camera in their own viewport, separate from the homepage.
const link = document.querySelector('#perform .lab-teaser');
const box = link.querySelector('.teaser-glass');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let frame, canvas, near = false, visible = false;

// The renderer observes its own stage inside the embedded viewport. Move that
// stage out of view to pause its simulation when the homepage scrolls away.
function visibility() {
  frame?.contentDocument?.documentElement.classList.toggle('paused', !visible);
}

function mount() {
  if (reduced.matches) {
    frame?.remove();
    frame = canvas = null;
    return;
  }
  if (!near || frame) return;
  const pane = document.createElement('iframe');
  pane.title = 'Vessel particle preview';
  pane.tabIndex = -1;
  pane.inert = true;
  pane.src = '/studio/teaser.html?v=3';
  pane.addEventListener('load', () => {
    if (pane !== frame) return;
    visibility();
    const surface = pane.contentDocument.querySelector('canvas');
    if (!surface) return;
    const check = () => {
      if (!surface.classList.contains('ready')) return;
      observer.disconnect();
      canvas = surface;
      canvas.tabIndex = -1;
      pane.classList.add('live');
      if (link.matches(':focus-visible')) pulse();
    };
    const observer = new MutationObserver(check);
    observer.observe(surface, {attributes:true,attributeFilter:['class']});
    check();
  });
  frame = pane;
  box.append(pane);
}

new IntersectionObserver(([entry]) => {
  near = entry.isIntersecting;
  mount();
}, {rootMargin:'35% 0px'}).observe(box);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  visibility();
}).observe(box);
reduced.addEventListener('change',mount);

// The outer link keeps native taps, scrolling and keyboard navigation. Forward
// only the coordinates needed by the very same ray interaction as the Lab.
function send(type, clientX, clientY, pointerType) {
  if (!canvas) return;
  const rect = box.getBoundingClientRect();
  canvas.dispatchEvent(new PointerEvent(type, {
    clientX: clientX - rect.left, clientY: clientY - rect.top, pointerType,
  }));
}
for (const type of ['pointerdown','pointermove','pointerleave']) {
  box.addEventListener(type,e=>send(type,e.clientX,e.clientY,e.pointerType),{passive:true});
}
function pulse() {
  if (!link.matches(':focus-visible')) return;
  const rect = box.getBoundingClientRect();
  send('pointerdown',rect.left + rect.width*.39,rect.top + rect.height*.47,'keyboard');
}
link.addEventListener('focus',pulse);
