// "What happens next": pick an emissions path and a year; the projection and its likely range redraw.
import { gsap, prefersReducedMotion } from '../../../scripts/smooth';
import { scenarioChart, scenarioPaths, scenarioScales, type Proj } from './charts';
import { projection, scenarios, fmt, type ScenarioId } from './data';

export function initScenario(root: HTMLElement) {
  const fig = root.querySelector<HTMLElement>('[data-scn]')!;
  const svg = fig.querySelector<SVGSVGElement>('svg')!;
  const range = root.querySelector<HTMLInputElement>('[data-year]')!;
  const yearOut = root.querySelector<HTMLElement>('[data-year-out]')!;
  const readout = root.querySelector<HTMLElement>('[data-scn-read]')!;
  const blurb = root.querySelector<HTMLElement>('[data-scn-blurb]')!;
  const reduce = prefersReducedMotion();
  let id: ScenarioId = (root.querySelector<HTMLInputElement>('input[name="tw-scn"]:checked')?.value as ScenarioId) || 'medium';
  let cur: Proj = projection(id).map((d) => ({ ...d }));
  let W = 0, H = 0;

  const draw = () => {
    const r = svg.getBoundingClientRect();
    if (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 2) return;
    W = Math.round(r.width); H = Math.round(r.height);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = scenarioChart(W, H, id);
    paint();
  };

  function paint() {
    const { band, mid } = scenarioPaths(W, H, cur);
    svg.querySelector('.band')?.setAttribute('d', band);
    svg.querySelector('.mid')?.setAttribute('d', mid);
    const year = Number(range.value);
    const p = cur.find((d) => d.year === year) ?? cur[cur.length - 1];
    const { xs, ys } = scenarioScales(W, H);
    const m = svg.querySelector('.marker');
    if (m) {
      const x = String(xs(p.year));
      m.querySelector('.mx')!.setAttribute('x1', x); m.querySelector('.mx')!.setAttribute('x2', x);
      const rl = m.querySelector('.range')!;
      rl.setAttribute('x1', x); rl.setAttribute('x2', x); rl.setAttribute('y1', String(ys(p.lo))); rl.setAttribute('y2', String(ys(p.hi)));
      m.querySelector('.mdot')!.setAttribute('cx', x); m.querySelector('.mdot')!.setAttribute('cy', String(ys(p.mid)));
    }
  }

  function text() {
    const year = Number(range.value);
    const p = projection(id).find((d) => d.year === year)!;
    yearOut.textContent = String(year);
    readout.textContent = `In ${year}, on the ${scenarios[id].name.toLowerCase()} path: ${fmt(p.mid)}, likely between ${fmt(p.lo)} and ${fmt(p.hi)}.`;
    blurb.textContent = scenarios[id].blurb;
    fig.dataset.scn = id;
  }

  function go(next: ScenarioId) {
    id = next;
    text();
    const target = projection(id);
    if (reduce) { cur = target.map((d) => ({ ...d })); paint(); return; }
    // tween each point; the first tween repaints the whole chart on every tick
    cur.forEach((d, i) => gsap.to(d, { mid: target[i].mid, lo: target[i].lo, hi: target[i].hi, duration: 0.9, ease: 'power3.inOut', overwrite: true, onUpdate: i === 0 ? paint : undefined }));
  }

  root.querySelectorAll<HTMLInputElement>('input[name="tw-scn"]').forEach((r) => r.addEventListener('change', () => go(r.value as ScenarioId)));
  range.addEventListener('input', () => { text(); paint(); });
  new ResizeObserver(draw).observe(svg);
  draw();
  text();
}
