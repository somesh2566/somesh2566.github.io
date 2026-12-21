const timeLinks = [...document.querySelectorAll('.times [data-nav]')];
const prints = [...document.querySelectorAll('.lumen-album .print')];
const period = document.querySelector('[data-day]');
const album = period.querySelector('.lumen-album');
const dialog = document.getElementById('lumen-photo');
const photo = dialog.querySelector('img');
const caption = dialog.querySelector('p');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const terrace = document.querySelector('.inc-a .see-photo');
if (terrace && !navigator.connection?.saveData) {
  const prepare = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || !motion.matches) return;
    prepare.disconnect();
    motion.removeEventListener('change', watch);
    import('./terrace.js').then(module => module.attach(terrace, terrace.previousElementSibling, motion))
      .catch(() => {}); // Keep the original photo and full-size view on unsupported devices.
  }, {rootMargin:'480px'});
  function watch() {
    if (motion.matches) prepare.observe(terrace);
    else prepare.disconnect();
  }
  motion.addEventListener('change', watch);
  watch();
}
if (motion.matches) {
  followDay();
} else {
  // The static scenes scroll separately. Each print stays in the space
  // reserved below its own text, including between adjacent chapters.
  const chapters = period.querySelectorAll('.chapter');
  prints.forEach((print, i) => {
    const slot = album.cloneNode(false);
    print.inert = false;
    print.classList.add('placed');
    slot.append(print);
    chapters[i].append(slot);
  });
  album.remove();
}

function followDay() {
  const chapters = [...period.querySelectorAll('.chapter')];
  const layers = chapters.map(chapter => chapter.querySelector('.chapter-layer'));
  let visible = false;
  let current = -1;

  // Fade the whole stack in place. Individual prints only shuffle between chapters.
  let frame = 0;
  let fadeFrame = 0;
  let lastTick = 0;
  let level = 0;
  let goal = 0;
  function blend(now) {
    const dt = lastTick ? Math.min(60,now-lastTick) : 16;
    const time = goal < level ? 165 : 110;
    level += (goal-level) * (1-Math.exp(-dt/time));
    if(Math.abs(level-goal)<.005) level=goal;
    album.style.setProperty('--album-reveal',level.toFixed(3));
    album.inert = level < .1 || goal === 0;
    lastTick = level === goal ? 0 : now;
    fadeFrame = level === goal ? 0 : requestAnimationFrame(blend);
  }
  function positionAlbum() {
    frame = 0;
    const scene = period.getBoundingClientRect();
    const height = album.offsetHeight;
    if (!height) return;
    // Once the chapter start returns below the header, fade the text where
    // it was resting. The layer holds it still until the fade is complete.
    const tops = chapters.map(chapter => chapter.getBoundingClientRect().top);
    layers.forEach((layer, i) => {
      const t = Math.max(0, Math.min(1, tops[i] / (height * .34)));
      layer.style.opacity = 1 - t*t*(3 - 2*t);
      layer.inert = t === 1;
    });
    const remaining = (scene.bottom - height) / height;
    // Keep the prints attached to the bottom of the photograph on fast scrolls.
    album.style.setProperty('--album-shift',Math.min(0,scene.bottom-height)+'px');
    const travel = period.closest('.is-cinematic') ? .37 : .22;
    const progress = Math.max(0,Math.min(1,(remaining+.025)/travel));
    goal = motion.matches ? progress*progress*(3-2*progress) : Number(remaining>-.08);
    if(!visible || !motion.matches || scene.top>0) level=goal;
    if(!fadeFrame) fadeFrame=requestAnimationFrame(blend);
  }
  function schedulePosition() {
    if (visible && !frame) frame = requestAnimationFrame(positionAlbum);
  }
  window.addEventListener('scroll', schedulePosition, {passive:true});
  window.addEventListener('resize', schedulePosition);
  motion.addEventListener('change', schedulePosition);
  new ResizeObserver(schedulePosition).observe(period);

  function updateAlbum() {
    const index = visible ? timeLinks.findIndex(link => link.getAttribute('aria-current') === 'true') : -1;
    if (index === current) return;
    current = index;
    prints.forEach((print, i) => {
      print.inert = i !== index;
      print.classList.toggle('placed', i <= index);
    });
  }

  // Use the time markers that already drive the scroll sequence and nav.
  const observer = new MutationObserver(updateAlbum);
  for (const link of timeLinks) observer.observe(link, {attributes:true, attributeFilter:['aria-current']});
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    positionAlbum();
    updateAlbum();
  }, {rootMargin:'-15% 0px -15%'}).observe(period);
}

for (const print of prints) {
  print.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !motion.matches) return;
    const box = print.getBoundingClientRect();
    print.style.setProperty('--ry', ((event.clientX-box.left)/box.width-.5)*12+'deg');
    print.style.setProperty('--rx', (.5-(event.clientY-box.top)/box.height)*12+'deg');
  });
  print.addEventListener('pointerleave', () => {
    print.style.removeProperty('--rx');
    print.style.removeProperty('--ry');
  });
}

for (const button of document.querySelectorAll('[data-open-photo]')) {
  button.addEventListener('click', () => {
    const original = button.querySelector('img') || button.previousElementSibling;
    photo.src = original.currentSrc || original.src;
    photo.srcset = original.srcset;
    photo.sizes = '94vw';
    photo.alt = original.alt;
    caption.textContent = button.dataset.openPhoto;
    dialog.showModal();
  });
}
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
