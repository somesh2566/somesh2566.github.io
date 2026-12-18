const bar = document.querySelector('.concept-bar');
const back = bar.querySelector('.to-work');
const next = bar.querySelector('a:last-child');
const slug = location.pathname.split('/')[2];
if (back) back.href = '/?work=' + encodeURIComponent(slug) + '#range';
next.setAttribute('aria-label', 'Next concept: ' + next.textContent.replace('→', '').trim());

// Accumulate small scroll deltas from trackpads before hiding the navigation.
let anchor = scrollY,
  pending = false;
window.addEventListener(
  'scroll',
  () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const y = Math.max(0, scrollY);
      const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 260;
      if (y < 96 || atEnd || Math.abs(y - anchor) > 26) {
        bar.classList.toggle('is-tucked', !atEnd && y > 96 && y > anchor);
        anchor = y;
      }
    });
  },
  { passive: true },
);

// Finish each brief with a visual link, using the deck's existing poster.
const story = document.querySelector('.behind-inner');
if (story && next) {
  const destination = next.pathname.split('/')[2];
  const name = next.textContent.replace('→', '').trim();
  const feature = document.createElement('a');
  feature.className = 'concept-end';
  feature.href = next.href;
  feature.innerHTML =
    '<span><small>Next project</small><strong></strong></span><img alt="" loading="lazy" decoding="async" width="640" height="400"><span aria-hidden="true">↗</span>';
  feature.querySelector('strong').textContent = name;
  feature.querySelector('img').src = '/posters/' + destination + '-640.webp';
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
