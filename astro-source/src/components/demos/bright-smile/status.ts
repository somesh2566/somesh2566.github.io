// Small live touches: "open now" status, today's row in the hours table, and tucking the sticky bar
// away while the hero button or the booking form is already on screen.
const HOURS: Record<number, [number, number] | null> = { 0: null, 1: [8, 20], 2: [8, 20], 3: [8, 20], 4: [8, 20], 5: [8, 20], 6: [9, 15] };
const fmt = (h: number) => (h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`);

export function initStatus() {
  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours() + now.getMinutes() / 60;
  document.querySelector(`tr[data-day="${day}"]`)?.classList.add('is-today');

  const status = document.querySelector<HTMLElement>('[data-open-status]');
  if (status) {
    const today = HOURS[day];
    if (today && hour >= today[0] && hour < today[1]) {
      status.textContent = `Open now until ${fmt(today[1])}`;
      status.dataset.state = 'open';
    } else {
      // find the next opening
      for (let i = today && hour < today[0] ? 0 : 1; i < 8; i++) {
        const h = HOURS[(day + i) % 7];
        if (!h) continue;
        status.textContent = `Closed now. Opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : 'on ' + new Date(now.getTime() + i * 864e5).toLocaleDateString('en-US', { weekday: 'long' })} at ${fmt(h[0])}`;
        break;
      }
      status.dataset.state = 'closed';
    }
  }

  const bar = document.querySelector<HTMLElement>('[data-sticky]');
  const watch = Array.from(document.querySelectorAll<HTMLElement>('[data-hide-sticky]'));
  if (!bar || !watch.length) return;
  const visible = new Set<Element>();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    const tucked = visible.size > 0;
    bar.classList.toggle('is-tucked', tucked);
    bar.inert = tucked; // hidden links should not take focus
  });
  watch.forEach((el) => io.observe(el));
}
