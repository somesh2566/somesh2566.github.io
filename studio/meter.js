const trigger = document.getElementById('response-test');
const result = document.getElementById('response-time');
const touch = matchMedia('(pointer: coarse)');
const syncPrompt = () => {
  trigger.querySelector('span').textContent = touch.matches ? 'Tap anywhere' : 'Click anywhere';
};
syncPrompt();
touch.addEventListener('change', syncPrompt);

// Cue the first action when the prompt itself arrives, even on a short screen.
const arrival = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.intersectionRatio >= 0.9)) return;
    arrival.disconnect();
    trigger.classList.add('in-view');
    // Scrolling or clicking before the first paint can leave LCP without
    // a sample. The buffered observer can still replace this if one arrives.
    const paint = document.querySelector('[data-vital="lcp"] output');
    if (paint.value === 'Measuring') paint.value = 'Unavailable';
  },
  { threshold: 0.9 },
);
arrival.observe(trigger);

// Time this input to the frame in which we display the result. The Event
// Timing API omits quick clicks, so this is a direct frame measurement.
document.addEventListener(
  'click',
  (event) => {
    if (!event.isTrusted) return;
    if (!trigger.contains(event.target)) {
      const { top, bottom } = trigger.getBoundingClientRect();
      if (top < 0 || bottom > innerHeight) return;
    }
    const now = performance.now();
    const start = event.timeStamp > 0 && event.timeStamp <= now ? event.timeStamp : now;
    requestAnimationFrame(() => {
      const elapsed = performance.now() - start;
      result.value = elapsed.toFixed(1) + ' ms';
      trigger.classList.add('measured');
      trigger.setAttribute('aria-label', 'Measure response again');
    });
  },
  { capture: true, passive: true },
);
