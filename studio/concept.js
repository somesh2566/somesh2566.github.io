const bar = document.querySelector('.concept-bar');
const back = bar.querySelector('.to-work');
const next = bar.querySelector('.to-next');
const slug = location.pathname.split('/')[2];
const projects = [
  ['maison-lumen', 'Maison Lumen'],
  ['vessel', 'Vessel'],
  ['fieldnote', 'Fieldnote'],
  ['ossature', 'Ossature'],
  ['noise-works', 'Noise Works'],
  ['bright-smile', 'Bright Smile Dental'],
  ['atelier-vela', 'Atelier Vela'],
  ['grain-and-ground', 'Grain & Ground'],
  ['pop-fizz', 'Pop Fizz'],
  ['tidewatch', 'Tidewatch'],
];

// Preserve the link back to the open card, even without the project switcher.
const menu = document.createElement('details');
menu.className = 'project-menu';
const trigger = document.createElement('summary');
trigger.textContent = 'Menu';
const panel = document.createElement('div');
panel.className = 'project-list';
panel.setAttribute('data-lenis-prevent', '');
back.href = '/?work=' + encodeURIComponent(slug) + '#range';
back.lastChild.textContent = ' Selected work';
back.before(menu);
menu.append(trigger, panel);
panel.append(back);
for (const [id, name] of projects) {
  const a = document.createElement('a');
  a.href = '/work/' + id + '/';
  a.textContent = name;
  if (id === slug) a.setAttribute('aria-current', 'page');
  panel.append(a);
}
menu.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !menu.open) return;
  event.preventDefault();
  menu.open = false;
  trigger.focus({preventScroll: true});
});
function dismiss(event) {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
}
document.addEventListener('pointerdown', dismiss);
document.addEventListener('focusin', dismiss);
window.addEventListener('pagehide', () => { menu.open = false; });
next.setAttribute('aria-label', 'Next concept: ' + next.textContent.trim());

// Finish each brief with a visual link, using the deck's existing poster.
const story = document.querySelector('.behind-inner');
if (story && next) {
  const destination = next.pathname.split('/')[2];
  const name = next.textContent.trim();
  const feature = document.createElement('a');
  feature.className = 'concept-end';
  feature.href = next.href;
  feature.innerHTML =
    '<span><small>Next project</small><strong></strong></span><img alt="" loading="lazy" decoding="async" width="640" height="360"><span aria-hidden="true"><svg class="rf-arrow" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><use href="/studio/arrows.svg#out"/></svg></span>';
  feature.querySelector('strong').textContent = name;
  feature.querySelector('img').src = '/posters/' + destination + '-640.webp?v=6';
  story.append(feature);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (!reduce.matches) entry.target.classList.add('in-view');
    }
  });
  for (const el of story.children) reveal.observe(el);
}
