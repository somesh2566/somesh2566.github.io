const menu = document.querySelector('.menu-switch');
if (menu) {
  menu.hidden = false;
  const nav = document.getElementById('primary');
  const open = (value) => {
    document.body.classList.toggle('menu-open', value);
    menu.setAttribute('aria-expanded', String(value));
    menu.setAttribute('aria-label', value ? 'Close menu' : 'Open menu');
    if (value) nav.querySelector('a').focus({ preventScroll: true });
  };
  menu.addEventListener('click', () => open(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && document.body.classList.contains('menu-open')) open(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
      open(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.site-header')) open(false);
  });
  matchMedia('(max-width:760px)').addEventListener('change', () => open(false));
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if (document.querySelector('[data-hero]')) {
  // Keep native scrolling and history. Skip long forced scroll animations.
  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      event.ctrlKey
    )
      return;
    const link = event.target.closest('a[href]');
    if (
      !link ||
      !link.hash ||
      link.origin !== location.origin ||
      link.pathname !== '/' ||
      link.search !== location.search
    )
      return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    const far = Math.abs(target.getBoundingClientRect().top) > innerHeight * 3;
    target.scrollIntoView({ behavior: reduced.matches || far ? 'instant' : 'smooth' });
  });
  const steps = document.querySelectorAll('.notes li,.step,.pk,.lab-teaser,.meter,.manifesto');
  const appear = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          appear.unobserve(e.target);
          if (!reduced.matches) e.target.classList.add('entered');
        }
    },
    { rootMargin: '0px 0px -4%' },
  );
  steps.forEach((el) => appear.observe(el));
}

function meter(type, slug, onEntries) {
  const output = document.querySelector('[data-vital="' + slug + '"] output');
  if (!output) return;
  const set = (text) => {
    output.toggleAttribute('data-word', !/^[0-9]/.test(text));
    output.textContent = text;
  };
  set(output.textContent);
  const Observer = window.PerformanceObserver;
  if (!Observer?.supportedEntryTypes?.includes(type)) return set('Unavailable');
  const listener = new Observer((list) => onEntries(list.getEntries(), set));
  listener.observe({
    type,
    buffered: true,
    ...(type === 'event' ? { durationThreshold: 16 } : {}),
  });
  if (slug === 'cls') set('0.000');
}
meter('largest-contentful-paint', 'lcp', (entries, set) =>
  set((entries.at(-1).startTime / 1000).toFixed(2) + ' s'),
);
let first = 0,
  last = 0,
  score = 0,
  worst = 0,
  delay = 0;
meter('layout-shift', 'cls', (entries, set) => {
  for (const entry of entries) {
    if (entry.hadRecentInput) continue;
    if (!score || entry.startTime - last >= 1000 || entry.startTime - first >= 5000) {
      first = entry.startTime;
      score = 0;
    }
    last = entry.startTime;
    score += entry.value;
    worst = Math.max(score, worst);
  }
  set(worst.toFixed(3));
});
meter('event', 'inp', (entries, set) => {
  for (const e of entries) if (e.interactionId) delay = Math.max(delay, e.duration);
  if (delay) set(Math.round(delay) + ' ms');
});
document.addEventListener(
  'click',
  () => {
    const o = document.querySelector('[data-vital="inp"] output');
    if (o?.textContent === 'Waiting for input') o.textContent = 'No sample yet';
  },
  { once: true },
);

const form = document.querySelector('[data-form]');
if (form) {
  const fields = form.elements;
  const status = form.querySelector('[data-status]');
  const budget = fields.namedItem('budget');
  const params = new URLSearchParams(location.search);
  const packageNames = Array.from(document.querySelectorAll('.pk h3'), (h) => h.textContent);
  const pkg = packageNames.find((n) => n === params.get('package'));
  const inspiration = Array.from(document.querySelectorAll('.card-name')).find(
    (el) => el.id === 'card-' + params.get('from'),
  )?.textContent;
  const experiments = {
    'walk-around': 'A 360° room tour',
    'hand-control': 'Turn it with your hand',
    'particle-product': 'A million points of light',
    'living-fabric': 'Fabric you can touch',
    'depth-photo': 'A photo with real depth',
    'mood-match': 'Say it in your own words',
    'in-your-room': 'See it in your room',
    'list-to-detail': 'List to detail',
    'liquid-image': 'Liquid image',
    'before-after': 'Before and after',
    'site-quiz': 'Site quiz',
  };
  const key = params.get('idea');
  const idea = Object.hasOwn(experiments, key) ? experiments[key] : undefined;
  const note = form.querySelector('.brief-context');
  if (pkg || inspiration || idea) {
    note.hidden = false;
    note.textContent = idea
      ? 'Interaction lab · ' + idea
      : pkg
        ? 'Package · ' + pkg
        : 'Inspired by ' + inspiration;
    const type = fields.namedItem('type');
    if (pkg) type.selectedIndex = [1, 2, 0, 3][packageNames.indexOf(pkg)];
  }
  function updateBudget(currency) {
    const ranges =
      currency === 'inr'
        ? ['Under ₹1 lakh', '₹1–4 lakh', '₹4–10 lakh', '₹10 lakh or more']
        : ['Under $5k', '$5k to $15k', '$15k to $40k', '$40k or more'];
    budget.replaceChildren(...['Not sure yet', ...ranges].map((v) => new Option(v)));
    status.textContent = '';
  }
  // The existing currency selector runs after this module.
  const currency = document.querySelector('[data-cur="inr"]');
  const reflect = () =>
    updateBudget(currency.getAttribute('aria-pressed') === 'true' ? 'inr' : 'usd');
  new MutationObserver(reflect).observe(currency, {
    attributes: true,
    attributeFilter: ['aria-pressed'],
  });
  reflect();
  const brief = () => {
    const data = new FormData(form);
    return (
      [
        'Refract   /   Project brief',
        '',
        pkg && 'Package — ' + pkg,
        inspiration && 'Inspiration — ' + inspiration,
        idea && 'Interaction — ' + idea,
        'Name — ' + data.get('name').trim(),
        'Email — ' + data.get('email').trim(),
        'Project — ' + data.get('type'),
        'Budget — ' + data.get('budget'),
        data.get('feel').trim() && 'Desired first impression — ' + data.get('feel').trim(),
      ]
        .filter((v) => v !== undefined && v !== null)
        .join('\n')
        .trim() + '\n'
    );
  };
  form.addEventListener('input', () => {
    status.textContent = '';
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const file = new Blob([brief()], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'Refract-project-brief.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    status.textContent = 'Your brief is ready to save. No details were sent.';
  });
  form.querySelector('[data-copy]').addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(brief());
      status.textContent = 'Brief copied. No details were sent.';
    } catch {
      status.textContent = 'Clipboard access is unavailable. Download the brief instead.';
    }
  });
}
