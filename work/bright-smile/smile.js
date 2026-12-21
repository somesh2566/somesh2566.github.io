// An invisible native range over the entire photo handles drag, tap and keyboard input.
const stage = document.querySelector('[data-smile] [data-stage]');
const slider = stage.querySelector('[data-knob]');
function compare() {
  const p = slider.valueAsNumber;
  stage.style.setProperty('--split', p + '%');
  slider.setAttribute('aria-valuetext', p === 0 ? 'All after' : p === 100 ? 'All before' : p + '% before, ' + (100 - p) + '% after');
  stage.querySelector('.tag-before').hidden = p === 0;
  stage.querySelector('.tag-after').hidden = p === 100;
}
slider.addEventListener('input', compare);
compare();
