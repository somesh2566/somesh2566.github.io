// The chapter tracks reading progress. Some static hosts serve the entire MP4
// without byte ranges, which leaves an HTML video with a zero-length seek window.
const section = document.querySelector('[data-shore]');
const film = section.querySelector('video[data-scrub]');
let localSource;
let fetching = false;

async function ensureSeekable() {
  if (fetching || localSource || !film.currentSrc) return;
  if (film.seekable.length && film.seekable.end(0) >= film.duration - .1) return;
  fetching = true;
  try {
    const response = await fetch(film.currentSrc, {cache:'force-cache'});
    if (!response.ok) return;
    const bytes = await response.blob();
    if (!bytes.size) return;
    localSource = URL.createObjectURL(bytes);
    film.addEventListener('loadeddata', () => {
      // Resume the existing scroll controller at the reader's current position.
      window.dispatchEvent(new Event('scroll'));
    }, {once:true});
    film.src = localSource;
    film.load();
  } catch {
    // Leave the original source and the still image available on a slow link.
  } finally {
    fetching = false;
  }
}
film.addEventListener('canplay', ensureSeekable);
if (film.readyState >= 3) ensureSeekable();
window.addEventListener('pagehide', event => {
  if (localSource && !event.persisted) URL.revokeObjectURL(localSource);
});
