// Hand-written SVG chart builders. Pure functions returning markup, so Astro can server-render them
// (readable with JS off) and the client can re-render them at the real width on resize.
import { sst, decades, record, heatwaveDays, projection, fmt, fmt2, type ScenarioId } from './data';

export type Box = { w: number; h: number; l: number; r: number; t: number; b: number };
export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
const n = (v: number) => v.toFixed(1);
export const linePath = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');

export function box(w: number, h: number, compact = w < 560): Box {
  return { w, h, l: compact ? 40 : 56, r: compact ? 14 : 28, t: compact ? 44 : 48, b: compact ? 40 : 46 };
}

function yGrid(b: Box, ys: (v: number) => number, ticks: number[], label: (v: number) => string) {
  return ticks.map((v) => `<line class="gl" x1="${b.l}" x2="${b.w - b.r}" y1="${n(ys(v))}" y2="${n(ys(v))}"/><text class="tick" x="${b.l - 8}" y="${n(ys(v))}" text-anchor="end" dominant-baseline="middle">${label(v)}</text>`).join('');
}
function xTicks(b: Box, xs: (v: number) => number, ticks: number[]) {
  return ticks.map((v) => `<line class="tk" x1="${n(xs(v))}" x2="${n(xs(v))}" y1="${b.h - b.b}" y2="${b.h - b.b + 5}"/><text class="tick" x="${n(xs(v))}" y="${b.h - b.b + 20}" text-anchor="middle">${v}</text>`).join('');
}
const tickLabel = (v: number) => (v === 0 ? '0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`);

// ---------- (a) sea surface temperature anomaly, the scrollytelling chart
// Layout in four separate lanes, so text never sits on the data:
//   1. header lane (above the plot): the unit on the left, the record note on the right, on two rows
//   2. the plot: line, threshold, decade-average segments, nothing written over the line
//   3. the year axis
//   4. the decade lane (below the years): each decade's average, centred under its own segment
export const sstBox = (w: number, h: number): Box => {
  const compact = w < 560;
  return { w, h, l: compact ? 36 : 64, r: compact ? 10 : 20, t: compact ? 58 : 66, b: compact ? 66 : 74 };
};
export const sstScales = (w: number, h: number) => {
  const b = sstBox(w, h);
  return { b, xs: scale(1959.5, 2025.5, b.l, w - b.r), ys: scale(-0.4, 1.2, h - b.b, b.t) };
};
export function sstChart(w: number, h: number) {
  const { b, xs, ys } = sstScales(w, h);
  const compact = w < 560;
  const plotB = h - b.b;
  const pts = sst.map((p) => [xs(p.year), ys(p.value)] as [number, number]);
  const warm = sst.filter((p) => p.value >= 0.6);
  const decTicks = [1960, 1970, 1980, 1990, 2000, 2010, 2020];
  const rx = xs(record.year), ry = ys(record.value);
  const laneY = plotB + (compact ? 50 : 54);
  return `
  <g class="grid"><line class="gl" x1="${b.l}" x2="${w - b.r}" y1="${n(ys(-0.4))}" y2="${n(ys(-0.4))}"/>${yGrid(b, ys, [0, 0.4, 0.8, 1.2], tickLabel)}</g>
  <text class="axis-title" x="0" y="14">${compact ? '°C against 1961–1990' : '°C above or below the 1961–1990 average'}</text>
  <g class="xaxis">${decTicks.map((v) => `<line class="tk" x1="${n(xs(v))}" x2="${n(xs(v))}" y1="${plotB}" y2="${plotB + 5}"/><text class="tick" x="${n(xs(v))}" y="${plotB + 20}" text-anchor="middle">${compact ? `’${String(v).slice(2)}` : v}</text>`).join('')}</g>
  <g class="s-base"><rect class="base-band" x="${n(xs(1961))}" y="${b.t}" width="${n(xs(1990) - xs(1961))}" height="${plotB - b.t}"/>
    <text class="lbl dim" x="${n(xs(1961) + 8)}" y="${b.t + 18}">${compact ? 'Baseline' : 'Baseline, 1961–1990'}</text></g>
  <line class="zero" x1="${b.l}" x2="${w - b.r}" y1="${n(ys(0))}" y2="${n(ys(0))}"/>
  <g class="s-warm"><line class="thresh" x1="${b.l}" x2="${w - b.r}" y1="${n(ys(0.6))}" y2="${n(ys(0.6))}"/>
    <text class="lbl warm-lbl" x="${b.l + 8}" y="${n(ys(0.6) - 10)}">${warm.length} years above +0.6°C</text></g>
  <path class="s-line" pathLength="1" d="${linePath(pts)}"/>
  <g class="s-warm">${warm.map((p) => `<circle class="wdot" cx="${n(xs(p.year))}" cy="${n(ys(p.value))}" r="${compact ? 3.5 : 4.5}"/>`).join('')}</g>
  <g class="s-dec">${decades.map((d) => {
    const x0 = xs(d.decade - 0.5) + 3, x1 = xs(Math.min(d.decade + 9.5, 2025.5)) - 3, y = ys(d.mean);
    const cx = (x0 + x1) / 2;
    const label = compact ? fmt(d.mean).replace('°C', '') : fmt2(d.mean);
    return `<g class="dec" data-dec="${d.decade}"><line x1="${n(x0)}" x2="${n(x1)}" y1="${n(y)}" y2="${n(y)}"/><text class="dec-val" x="${n(cx)}" y="${n(laneY)}" text-anchor="middle">${label}</text></g>`;
  }).join('')}
    <text class="dec-key" x="${b.l - 8}" y="${n(laneY)}" text-anchor="end">${compact ? 'Avg' : 'Decade avg'}</text></g>
  <g class="s-note"><line class="leader" x1="${n(rx)}" y1="${n(ry - 7)}" x2="${n(rx)}" y2="${n(b.t - 12)}"/><circle class="rdot" cx="${n(rx)}" cy="${n(ry)}" r="4.5"/>
    <text class="lbl note-lbl" x="${n(Math.min(rx + 6, w))}" y="${n(b.t - 18)}" text-anchor="end">${compact ? `${record.year}, the record: ${fmt2(record.value)}` : `${record.year} is the warmest year in this record: ${fmt2(record.value)}`}</text></g>
  <g class="cursor" aria-hidden="true"><line class="cx" y1="${b.t}" y2="${plotB}"/><circle class="cdot" r="5"/></g>`;
}

// ---------- (b) heatwave days per decade, bars that build on scroll
export function barsChart(w: number, h: number) {
  const b = box(w, h);
  const band = (w - b.l - b.r) / heatwaveDays.length;
  const bw = Math.min(24, band * 0.5);
  const ys = scale(0, 100, h - b.b, b.t);
  return `
  <g class="grid">${yGrid(b, ys, [0, 25, 50, 75, 100], String)}</g>
  <text class="axis-title" x="${b.l - (w < 560 ? 34 : 50)}" y="${b.t - 26}">Days a year in heatwave conditions</text>
  ${heatwaveDays.map((d, i) => {
    const cx = b.l + band * (i + 0.5), y = ys(d.value), base = h - b.b, r = Math.min(4, base - y);
    const x0 = cx - bw / 2, x1 = cx + bw / 2;
    return `<g class="bar" data-i="${i}" tabindex="0" role="img" aria-label="${d.label}: ${d.value} days a year">
      <rect class="hit" x="${n(cx - band / 2)}" y="${b.t}" width="${n(band)}" height="${h - b.t - b.b}"/>
      <path class="col${i >= heatwaveDays.length - 2 ? ' warm' : ''}" d="M${n(x0)} ${base}V${n(y + r)}Q${n(x0)} ${n(y)} ${n(x0 + r)} ${n(y)}H${n(x1 - r)}Q${n(x1)} ${n(y)} ${n(x1)} ${n(y + r)}V${base}Z" style="transform-origin:${n(cx)}px ${base}px"/>
      <text class="val" x="${n(cx)}" y="${n(y - 9)}" text-anchor="middle" data-v="${d.value}">${d.value}</text>
      <text class="tick" x="${n(cx)}" y="${h - b.b + 20}" text-anchor="middle">${w < 560 ? d.label.slice(2) : d.label}</text></g>`;
  }).join('')}
  <line class="zero" x1="${b.l}" x2="${w - b.r}" y1="${h - b.b}" y2="${h - b.b}"/>
  <text class="axis-title" x="${w - b.r}" y="${h - 4}" text-anchor="end">Decade</text>`;
}

// ---------- (c) scenario explorer
export const scenarioScales = (w: number, h: number) => {
  const b = box(w, h);
  return { b, xs: scale(1960, 2100, b.l, w - b.r), ys: scale(-0.5, 4, h - b.b, b.t) };
};
export type Proj = { year: number; mid: number; lo: number; hi: number }[];
export function scenarioPaths(w: number, h: number, p: Proj) {
  const { xs, ys } = scenarioScales(w, h);
  const band = linePath(p.map((d) => [xs(d.year), ys(d.hi)])) + p.slice().reverse().map((d) => `L${n(xs(d.year))} ${n(ys(d.lo))}`).join('') + 'Z';
  const mid = linePath(p.map((d) => [xs(d.year), ys(d.mid)]));
  return { band, mid };
}
export function scenarioChart(w: number, h: number, id: ScenarioId) {
  const { b, xs, ys } = scenarioScales(w, h);
  const compact = w < 560;
  const hist = linePath(sst.map((p) => [xs(p.year), ys(p.value)]));
  const { band, mid } = scenarioPaths(w, h, projection(id));
  const xt = compact ? [1960, 2000, 2050, 2100] : [1960, 1980, 2000, 2020, 2040, 2060, 2080, 2100];
  return `
  <g class="grid">${yGrid(b, ys, [0, 1, 2, 3, 4], (v) => (v ? `+${v}` : '0'))}</g>
  <text class="axis-title" x="${b.l - (compact ? 34 : 50)}" y="${b.t - 26}">°C above or below the 1961–1990 average</text>
  <g class="xaxis">${xTicks(b, xs, xt)}<text class="axis-title" x="${w - b.r}" y="${h - 4}" text-anchor="end">Year</text></g>
  <rect class="future" x="${n(xs(2025))}" y="${b.t}" width="${n(w - b.r - xs(2025))}" height="${h - b.t - b.b}"/>
  <text class="lbl dim" x="${n(xs(2025) - 8)}" y="${b.t + 16}" text-anchor="end">Recorded</text>
  <text class="lbl dim" x="${n(xs(2025) + 8)}" y="${b.t + 16}">Projected</text>
  <line class="zero" x1="${b.l}" x2="${w - b.r}" y1="${n(ys(0))}" y2="${n(ys(0))}"/>
  <path class="hist" d="${hist}"/>
  <path class="band" d="${band}"/>
  <path class="mid" d="${mid}"/>
  <g class="marker" aria-hidden="true"><line class="mx" y1="${b.t}" y2="${h - b.b}"/><line class="range"/><circle class="mdot" r="5"/></g>
  <text class="illus" x="${w - b.r}" y="${b.t - 26}" text-anchor="end">${compact ? '' : 'Illustrative data for this concept'}</text>`;
}
