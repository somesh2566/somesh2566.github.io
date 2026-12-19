// Heatwave bars: re-rendered at real size, grow from the baseline when scrolled into view.
import { gsap, ScrollTrigger, prefersReducedMotion } from '../../../scripts/smooth';
import { barsChart } from './charts';

export function initBars(fig: HTMLElement) {
  const svg = fig.querySelector<SVGSVGElement>('svg')!;
  const out = fig.querySelector<HTMLElement>('[data-bar-read]');
  let W = 0, built = false;
  const reduce = prefersReducedMotion();

  const draw = () => {
    const r = svg.getBoundingClientRect();
    if (Math.abs(r.width - W) < 2) return;
    W = Math.round(r.width);
    const H = Math.round(r.height);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = barsChart(W, H);
    wire();
    if (!built && !reduce) {
      gsap.set(svg.querySelectorAll('.col'), { scaleY: 0 });
      gsap.set(svg.querySelectorAll('.val'), { opacity: 0 });
    }
  };

  function wire() {
    svg.querySelectorAll<SVGGElement>('.bar').forEach((g) => {
      const show = () => { svg.querySelectorAll('.bar').forEach((b) => b.classList.toggle('on', b === g)); if (out) out.textContent = g.getAttribute('aria-label'); };
      g.addEventListener('pointerenter', show);
      g.addEventListener('focus', show);
      g.addEventListener('pointerleave', () => g.classList.remove('on'));
      g.addEventListener('blur', () => g.classList.remove('on'));
    });
  }

  new ResizeObserver(draw).observe(svg);
  draw();
  if (reduce) return;

  ScrollTrigger.create({
    trigger: fig,
    start: 'top 70%',
    once: true,
    onEnter: () => {
      built = true;
      const cols = svg.querySelectorAll('.col'), vals = svg.querySelectorAll<SVGTextElement>('.val');
      gsap.to(cols, { scaleY: 1, duration: 1.1, ease: 'power3.out', stagger: 0.12 });
      vals.forEach((v, i) => {
        const end = Number(v.dataset.v), o = { n: 0 };
        gsap.to(v, { opacity: 1, duration: 0.3, delay: 0.12 * i + 0.3 });
        gsap.to(o, { n: end, duration: 1.1, delay: 0.12 * i, ease: 'power3.out', onUpdate: () => (v.textContent = String(Math.round(o.n))) });
      });
    },
  });
}
