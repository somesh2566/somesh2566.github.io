// Sticky chart that changes state as narrative steps pass the middle of the viewport,
// plus the "guess the warmest decade" prompt and a keyboard/pointer year reader.
import { sstChart, sstScales } from './charts';
import { sst, decades, fmt2 } from './data';

export function initScrolly(root: HTMLElement) {
  const fig = root.querySelector<HTMLElement>('[data-sst]')!;
  const svg = fig.querySelector<SVGSVGElement>('svg')!;
  const reader = fig.querySelector<HTMLElement>('[data-reader]')!;
  const tip = fig.querySelector<HTMLElement>('[data-tip]')!;
  const live = root.querySelector<HTMLElement>('[data-sst-live]')!;
  let W = 0, H = 0, idx = -1;

  const draw = () => {
    const r = svg.getBoundingClientRect();
    if (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 2) return;
    W = Math.round(r.width); H = Math.round(r.height);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = sstChart(W, H);
    if (idx >= 0) place(idx);
  };
  new ResizeObserver(draw).observe(svg);
  draw();

  // steps
  fig.dataset.step = '0';
  const steps = Array.from(root.querySelectorAll<HTMLElement>('[data-step]'));
  // Each step's card (not the whole tall step) is watched, so the chart changes when the words you are reading arrive.
  // On phones the chart fills the top of the screen, so a card takes over in the band just below it.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const step = (e.target as HTMLElement).closest<HTMLElement>('[data-step]')!;
      steps.forEach((s) => s.classList.toggle('is-active', s === step));
      fig.dataset.step = step.dataset.step!;
    });
  }, { rootMargin: matchMedia('(max-width: 860px)').matches ? '-60% 0px -25% 0px' : '-20% 0px -30% 0px' });
  steps.forEach((s) => io.observe(s.querySelector('.card') ?? s));

  // guess the warmest decade
  const warmest = decades.reduce((a, b) => (b.mean > a.mean ? b : a));
  const feedback = root.querySelector<HTMLElement>('[data-guess-out]');
  root.querySelectorAll<HTMLButtonElement>('[data-guess]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = decades.find((x) => String(x.decade) === btn.dataset.guess)!;
      root.querySelectorAll<HTMLButtonElement>('[data-guess]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      fig.dataset.guessed = 'true';
      svg.querySelectorAll('.dec').forEach((g) => {
        g.classList.toggle('picked', (g as SVGElement).dataset.dec === btn.dataset.guess);
        g.classList.toggle('top', (g as SVGElement).dataset.dec === String(warmest.decade));
      });
      if (feedback) feedback.textContent = d === warmest
        ? `Yes. In this record the ${warmest.label} so far average ${fmt2(warmest.mean)}, the warmest decade on the chart.`
        : `Not quite. The ${d.label} averaged ${fmt2(d.mean)}. The ${warmest.label} so far average ${fmt2(warmest.mean)}, the warmest on the chart.`;
    });
  });

  // year reader: pointer and arrow keys
  const xsFor = () => sstScales(W, H);
  function place(i: number) {
    idx = i;
    const p = sst[i], { xs, ys } = xsFor();
    const x = xs(p.year), y = ys(p.value);
    const c = svg.querySelector('.cursor');
    if (!c) return;
    c.querySelector('.cx')!.setAttribute('x1', String(x)); c.querySelector('.cx')!.setAttribute('x2', String(x));
    c.querySelector('.cdot')!.setAttribute('cx', String(x)); c.querySelector('.cdot')!.setAttribute('cy', String(y));
    fig.classList.add('reading');
    tip.textContent = `${p.year}: ${fmt2(p.value)}`;
    tip.style.transform = `translate(${Math.min(W - 120, Math.max(0, x - 60))}px, ${Math.max(0, y - 48)}px)`;
  }
  const hide = () => { fig.classList.remove('reading'); };
  reader.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(), { xs } = xsFor();
    const px = e.clientX - r.left;
    let best = 0, bd = Infinity;
    sst.forEach((p, i) => { const d = Math.abs(xs(p.year) - px); if (d < bd) { bd = d; best = i; } });
    place(best);
  });
  reader.addEventListener('pointerleave', hide);
  reader.addEventListener('blur', hide);
  reader.addEventListener('focus', () => { place(idx < 0 ? sst.length - 1 : idx); live.textContent = `${sst[idx].year}: ${fmt2(sst[idx].value)}`; });
  reader.addEventListener('keydown', (e) => {
    const k = e.key;
    let i = idx < 0 ? sst.length - 1 : idx;
    if (k === 'ArrowLeft' || k === 'ArrowDown') i = Math.max(0, i - 1);
    else if (k === 'ArrowRight' || k === 'ArrowUp') i = Math.min(sst.length - 1, i + 1);
    else if (k === 'Home') i = 0;
    else if (k === 'End') i = sst.length - 1;
    else return;
    e.preventDefault();
    place(i);
    live.textContent = `${sst[i].year}: ${fmt2(sst[i].value)}`;
  });
}
