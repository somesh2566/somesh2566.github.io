// The generated quiz module inserts its choice after visitors answer all three questions.
const result = document.querySelector('.qz-result');
if (result) {
  new MutationObserver(() => {
    const link = result.querySelector('a');
    const name = result.querySelector('.qz-name')?.textContent;
    if (link && name && link.textContent !== 'Prepare a brief') {
      link.textContent = 'Prepare a brief';
      link.href = '/?package=' + encodeURIComponent(name) + '#contact';
    }
  }).observe(result, { childList: true, subtree: true });
}
const home = document.querySelector('[data-hero]');
if (home) {
  const header = document.querySelector('.site-header');
  const check = () =>
    document.body.classList.toggle(
      'header-solid',
      window.scrollY > 42 || home.getBoundingClientRect().bottom < header.offsetHeight + 8,
    );
  check();
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
}

const preview = document.querySelector('.lab-preview');
if (preview) {
  const links = Array.from(document.querySelectorAll('.hero-match a'));
  const images = {
    '#walk-around': '/lab/lounge/preview.webp?v=2',
    '#hand-control': '/lab/hand/poster-800.webp',
    '#particle-product': '/lab/particles/poster.webp',
    '#living-fabric': '/lab/cloth/poster.webp?v=4',
    '#depth-photo': '/lab/depth/terrace-lanterns-900.webp',
    '#in-your-room': '/lab/ar/poster-600.webp',
    '#list-to-detail': '/media/grain-and-ground/bread-loaf-800.webp',
    '#liquid-image': '/media/tidewatch/ocean-teal-800.webp',
    '#before-after': '/media/maison-lumen/dinner-sunset-800.webp',
    '#site-quiz': '/studio/quiz.webp',
  };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggles = Array.from(document.querySelectorAll('[data-motion-toggle]'));
  const stopped = () =>
    motion.matches || toggles.some((b) => b.getAttribute('aria-pressed') === 'true');
  const reflect = () => {
    document.body.classList.toggle('lab-paused', stopped());
    for (const b of toggles) b.textContent = stopped() ? 'Resume motion' : 'Pause motion';
  };
  const observer = new MutationObserver(reflect);
  toggles.forEach((b) =>
    observer.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] }),
  );
  reflect();
  motion.addEventListener('change', reflect);
  const filters = document.querySelector('.lab-filters');
  const step = document.querySelector('.preview-step');
  const introLink = document.querySelector('.lab-intro .btn');
  const question = step.querySelector('span');
  filters.hidden = step.hidden = false;
  let sequence = 0,
    selected = 0;
  const available = () => links.filter((link) => !link.parentElement.hidden);
  function move(dir) {
    const list = available();
    const link = list[(list.indexOf(links[selected]) + dir + list.length) % list.length];
    select(link, links.indexOf(link));
  }
  step
    .querySelectorAll('button')
    .forEach((b) => b.addEventListener('click', () => move(Number(b.dataset.dir))));
  filters.querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => {
      filters
        .querySelectorAll('button')
        .forEach((el) => el.setAttribute('aria-pressed', String(el === b)));
      for (const link of links)
        link.parentElement.hidden =
          b.dataset.goal !== 'all' && link.dataset.goal !== b.dataset.goal;
      const link = available()[0];
      select(link, links.indexOf(link));
    }),
  );
  preview.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    move(e.key === 'ArrowRight' ? 1 : -1);
  });
  async function select(link, i) {
    selected = i;
    question.textContent = link.dataset.question;
    introLink.href = link.hash;
    introLink.firstChild.nodeValue = i === 0 ? 'Try the tour ' : 'Try this idea ';
    const ticket = ++sequence;
    preview.href = link.hash;
    const img = new Image();
    img.alt = '';
    img.src = images[link.hash];
    try {
      await img.decode();
    } catch {
      return;
    }
    if (ticket !== sequence) return;
    preview.querySelector('.preview-label').textContent =
      link.querySelector('.m-no').textContent + ' / ' + link.querySelector('.m-fx').textContent;
    links.forEach((l) => l.classList.toggle('is-preview', l === link));
    const old = preview.querySelector('img:last-of-type');
    old.after(img);
    if (!stopped())
      await img
        .animate(
          [
            { opacity: 0, transform: 'scale(1.045)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 380, easing: 'cubic-bezier(.22,.7,.25,1)' },
        )
        .finished.catch(() => {});
    old.remove();
  }
  links[0].classList.add('is-preview');
  links.forEach((link, i) => {
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') select(link, i);
    });
    link.addEventListener('focus', () => select(link, i));
  });

  // The small-screen index stays within reach while trying an experiment.
  const bar = document.createElement('div');
  bar.className = 'lab-jump';
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'Jump to an experiment');
  picker.add(new Option('Experiments', '#experiments'));
  for (const link of links)
    picker.add(
      new Option(
        link.querySelector('.m-no').textContent + '  ' + link.querySelector('.m-fx').textContent,
        link.hash,
      ),
    );
  picker.addEventListener('change', () => {
    const target = document.getElementById(picker.value.slice(1));
    if (!target) return;
    history.pushState(null, '', picker.value);
    target.scrollIntoView({ behavior: 'instant' });
    holdAnchor(target);
  });
  bar.append(picker);
  document.querySelector('.lab-body').prepend(bar);
  const current = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) picker.value = '#' + entry.target.id;
    },
    { rootMargin: '-24% 0px -65% 0px' },
  );
  document.querySelectorAll('.exhibit, #experiments').forEach((el) => current.observe(el));
  // Some demos replace their posters asynchronously. Keep the chosen
  // heading aligned as those embeds settle, yielding to any fresh input.
  let releaseAnchor = () => {};
  function holdAnchor(section) {
    releaseAnchor();
    let previous = section.offsetTop;
    const changes = new ResizeObserver(() => {
      const next = section.offsetTop;
      if (Math.abs(previous - next) > 1) section.scrollIntoView({ behavior: 'instant' });
      previous = next;
    });
    const controller = new AbortController();
    const timeout = setTimeout(() => stop(), 1450);
    function stop() {
      clearTimeout(timeout);
      changes.disconnect();
      controller.abort();
    }
    for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
      window.addEventListener(event, stop, { signal: controller.signal, passive: true });
    }
    for (const el of document.querySelectorAll('.lab-hero,.exhibit,.part')) changes.observe(el);
    releaseAnchor = stop;
  }
  // Respond to short and long page jumps consistently, including history.
  document.addEventListener(
    'click',
    (event) => {
      if (
        event.defaultPrevented ||
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = event.target.closest(
        '.lab-preview,.hero-match a,.lab-index [data-index-link],.lab-intro .btn',
      );
      if (!link) return;
      const section = document.getElementById(link.hash.slice(1));
      if (!section) return;
      event.preventDefault();
      event.stopPropagation();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      section.focus({ preventScroll: true });
      const far = Math.abs(section.getBoundingClientRect().top) > innerHeight * 3;
      section.scrollIntoView({ behavior: stopped() || far ? 'instant' : 'smooth' });
      releaseAnchor();
      if (far) holdAnchor(section);
      if (far && !stopped())
        section.querySelector('.label').animate(
          [
            { opacity: 0.45, transform: 'translateY(14px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 400, easing: 'cubic-bezier(.2,.75,.25,1)' },
        );
    },
    true,
  );
}
