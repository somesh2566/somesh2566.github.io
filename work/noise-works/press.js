// The hero browses real sleeves from the catalogue. Keep their titles, prices and links in one place.
const fan = document.querySelector('.record-fan');
const feature = document.querySelector('.featured-record');
const releases = [...document.querySelectorAll('.releases .rel')];
const albums = releases.map((release, index) => {
  const album = index === 0 ? fan.firstElementChild : document.createElement('div');
  if (index > 0) {
    album.className = 'album';
    album.append(release.querySelector('.sleeve').cloneNode(true));
    fan.append(album);
  }
  return album;
});
let active = 0;
function show(index) {
  active = (index + releases.length) % releases.length;
  albums.forEach((album, i) => {
    const distance = (i - active + albums.length) % albums.length;
    album.dataset.place = distance === 0 ? 'front' : distance === 1 ? 'right' : distance === albums.length - 1 ? 'left' : 'away';
  });
  const record = releases[active];
  feature.querySelector('strong').textContent = record.querySelector('.rel-title').textContent;
  feature.querySelector('span').textContent = record.querySelector('.rel-artist').textContent;
  feature.href = active === 0 ? '#latest' : '#' + record.id;
}
show(0);
document.querySelectorAll('.flip-controls button').forEach(button => {
  button.hidden = false;
  button.addEventListener('click', () => show(active + Number(button.dataset.dir)));
});
document.querySelector('.flip-controls').addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    show(active + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
let start;
fan.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  start = e.clientX;
  fan.setPointerCapture(e.pointerId);
});
fan.addEventListener('pointercancel', () => { start = undefined; });
fan.addEventListener('pointerup', e => {
  if (!e.isPrimary || start === undefined) return;
  const delta = e.clientX - start;
  start = undefined;
  if (Math.abs(delta) > 24) show(active + Math.sign(-delta));
  else {
    const rect = fan.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (x < .2 || x > .74) show(active + (x < .2 ? -1 : 1));
    else feature.click();
  }
});

const header = document.querySelector('.nw .top');
const links = [...header.querySelectorAll('nav a')];
new ResizeObserver(() => {
  header.closest('.nw').style.setProperty('--header', header.offsetHeight + 'px');
}).observe(header);

const sections = links.map(link => document.querySelector(link.hash));
let pending = false;
function updateNav() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    const line = header.offsetHeight + 28;
    const visible = sections.findIndex(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= line && rect.bottom > line;
    });
    links.forEach((link, i) => {
      if (visible === i && !link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      else if (visible !== i && link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
    });
    pending = false;
  });
}
window.addEventListener('scroll', updateNav, { passive:true });
window.addEventListener('resize', updateNav);
updateNav();
