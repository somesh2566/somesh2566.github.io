// The shared demo script owns playback. Start the orbit paused for reduced motion,
// leaving its play button available for people who choose to start it.
const orbit = document.querySelector('#demo-orbit');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
function respectMotion() {
  if (!preference.matches) return;
  orbit.classList.add('paused');
  orbit.querySelector('[data-orbit-toggle]').textContent = 'Play animation';
}
respectMotion();
preference.addEventListener('change', respectMotion);
