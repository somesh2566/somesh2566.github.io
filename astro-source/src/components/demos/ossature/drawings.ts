// Architectural drawings generated in code: axonometrics, a section, a plan and an elevation.
// Each call returns a self-contained SVG string. `uid` keeps pattern ids unique per instance on the page.

const W = 1200;
const H = 800;
const INK = '#111111';
const PAPER = '#ECEBE6';
const CONC_TOP = '#F7F6F2';
const CONC_LEFT = '#DDDBD4';
const TIMBER = '#CFAA7E';
const TIMBER_SHADE = '#A88159';
const GLASS = '#BCC8CA';

type P2 = [number, number];
type P3 = [number, number, number];
type Proj = (x: number, y: number, z: number) => P2;

const f = (n: number) => (Math.round(n * 10) / 10).toString();
const pts = (a: P2[]) => a.map((p) => `${f(p[0])},${f(p[1])}`).join(' ');
const poly = (a: P2[], attrs: string) => `<polygon points="${pts(a)}" ${attrs}/>`;
const line = (a: P2, b: P2, attrs: string) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" ${attrs}/>`;

function defs(u: string) {
  return `<defs>
  <pattern id="${u}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#CFCDC5"/><line x1="0" y1="0" x2="0" y2="7" stroke="${INK}" stroke-width="0.7" opacity="0.5"/></pattern>
  <pattern id="${u}-sh" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="${INK}" stroke-width="0.9" opacity="0.6"/></pattern>
  <pattern id="${u}-dk" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="3.2" fill="#8E8B83"/><line x1="0" y1="0" x2="0" y2="3.2" stroke="${INK}" stroke-width="0.9" opacity="0.55"/></pattern>
  <pattern id="${u}-earth" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="10" stroke="${INK}" stroke-width="0.7" opacity="0.4"/><line x1="5" y1="0" x2="5" y2="4" stroke="${INK}" stroke-width="0.7" opacity="0.4"/></pattern>
  <pattern id="${u}-tb" width="5" height="40" patternUnits="userSpaceOnUse"><rect width="5" height="40" fill="${TIMBER}"/><line x1="0.5" y1="0" x2="0.5" y2="40" stroke="#8C6844" stroke-width="0.5" opacity="0.6"/></pattern>
  <pattern id="${u}-water" width="18" height="6" patternUnits="userSpaceOnUse"><rect width="18" height="6" fill="${GLASS}"/><line x1="2" y1="3" x2="11" y2="3" stroke="#5E6E72" stroke-width="0.7" opacity="0.6"/></pattern>
  <pattern id="${u}-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.8" fill="${INK}" opacity="0.35"/><circle cx="6.5" cy="6" r="0.6" fill="${INK}" opacity="0.3"/></pattern>
  <pattern id="${u}-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="${INK}" stroke-width="0.5" opacity="0.22"/></pattern>
</defs>`;
}

function wrap(u: string, body: string, label: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">${defs(u)}<rect width="${W}" height="${H}" fill="${PAPER}"/>${body}</svg>`;
}

// --- axonometric helpers (30 degree isometric, z up) ---
function fit(points: P3[], margin = 80): Proj {
  const c = Math.cos(Math.PI / 6);
  const raw = (x: number, y: number, z: number): P2 => [(x - y) * c, (x + y) * 0.5 - z];
  const pr = points.map((p) => raw(...p));
  const xs = pr.map((p) => p[0]);
  const ys = pr.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = Math.min((W - margin * 2) / (x1 - x0), (H - margin * 2) / (y1 - y0));
  const ox = (W - (x1 - x0) * s) / 2 - x0 * s;
  const oy = (H - (y1 - y0) * s) / 2 - y0 * s;
  return (x, y, z) => {
    const r = raw(x, y, z);
    return [ox + r[0] * s, oy + r[1] * s];
  };
}

type Faces = { top: string; left: string; right: string; sw?: number };
function box(P: Proj, [x, y, z]: P3, [dx, dy, dz]: P3, st: Faces) {
  const [x1, y1, z1] = [x + dx, y + dy, z + dz];
  const a = `stroke="${INK}" stroke-width="${st.sw ?? 1.1}" stroke-linejoin="round"`;
  return (
    poly([P(x, y1, z), P(x1, y1, z), P(x1, y1, z1), P(x, y1, z1)], `fill="${st.left}" ${a}`) +
    poly([P(x1, y, z), P(x1, y1, z), P(x1, y1, z1), P(x1, y, z1)], `fill="${st.right}" ${a}`) +
    poly([P(x, y, z1), P(x1, y, z1), P(x1, y1, z1), P(x, y1, z1)], `fill="${st.top}" ${a}`)
  );
}

// light falls toward +y and slightly -x so shadows land in the visible foreground
const L: P2 = [-0.35, 0.85];
function hull(p: P2[]): P2[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [];
  for (const q of s) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up: P2[] = [];
  for (const q of s.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function shadow(P: Proj, u: string, [x, y]: P3, [dx, dy, dz]: P3, zTop?: number) {
  const h = zTop ?? dz;
  const foot: P2[] = [[x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy]];
  const all = foot.concat(foot.map(([a, b]) => [a + L[0] * h, b + L[1] * h] as P2));
  return poly(hull(all).map(([a, b]) => P(a, b, 0)), `fill="url(#${u}-sh)"`);
}
function person(P: Proj, x: number, y: number, k = 1) {
  const [a, b] = [P(x, y, 0), P(x, y, 1.75 * k)];
  const r = Math.abs(b[1] - a[1]) * 0.11;
  return `<g stroke="${INK}" stroke-width="1.3" stroke-linecap="round"><line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1] + r * 2)}"/></g><circle cx="${f(b[0])}" cy="${f(b[1] + r)}" r="${f(r)}" fill="${INK}"/>`;
}
function tree(P: Proj, u: string, x: number, y: number, hgt: number, r: number) {
  const base = P(x, y, 0);
  const top = P(x, y, hgt);
  const sc = Math.hypot(P(r, 0, 0)[0] - P(0, 0, 0)[0], P(r, 0, 0)[1] - P(0, 0, 0)[1]);
  const sh = P(x + L[0] * hgt, y + L[1] * hgt, 0);
  const [cx, cy] = top;
  // canopy as a sphere: paper disc, hatched shade on the lower right, a lighter inner contour
  const shade = `M${f(cx + sc * 0.2)} ${f(cy - sc * 0.98)} A${f(sc)} ${f(sc)} 0 0 1 ${f(cx - sc * 0.6)} ${f(cy + sc * 0.8)} A${f(sc * 0.95)} ${f(sc * 0.95)} 0 0 0 ${f(cx + sc * 0.2)} ${f(cy - sc * 0.98)}Z`;
  return `<ellipse cx="${f(sh[0])}" cy="${f(sh[1])}" rx="${f(sc * 1.05)}" ry="${f(sc * 0.6)}" fill="url(#${u}-sh)"/>${line(base, [cx, cy + sc * 0.6], `stroke="${INK}" stroke-width="1.3"`)}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(sc)}" fill="${CONC_TOP}"/><path d="${shade}" fill="url(#${u}-sh)"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(sc)}" fill="none" stroke="${INK}" stroke-width="1"/><circle cx="${f(cx - sc * 0.25)}" cy="${f(cy - sc * 0.2)}" r="${f(sc * 0.5)}" fill="none" stroke="${INK}" stroke-width="0.5" opacity="0.45"/>`;
}
function ground(P: Proj, x0: number, y0: number, x1: number, y1: number, step: number) {
  let s = poly([P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)], `fill="none" stroke="${INK}" stroke-width="0.8" opacity="0.55"`);
  for (let x = x0 + step; x < x1; x += step) s += line(P(x, y0, 0), P(x, y1, 0), `stroke="${INK}" stroke-width="0.45" opacity="0.22"`);
  for (let y = y0 + step; y < y1; y += step) s += line(P(x0, y, 0), P(x1, y, 0), `stroke="${INK}" stroke-width="0.45" opacity="0.22"`);
  return s;
}

// 1. The Long Library: axonometric
export function longLibrary(u: string) {
  const P = fit([[-4, -4, 0], [68, -4, 0], [68, 28, 0], [-4, 28, 0], [46, 4, 17], [0, 0, 10]], 60);
  let s = ground(P, -4, -4, 68, 28, 4);
  s += shadow(P, u, [4, 3, 0], [52, 12, 9]) + shadow(P, u, [44, 3, 0], [8, 8, 16]);
  s += box(P, [0, 0, 0], [62, 19, 1], { top: CONC_TOP, left: `url(#${u}-hatch)`, right: CONC_LEFT, sw: 0.9 });
  s += box(P, [4, 3, 1], [52, 12, 8], { top: CONC_TOP, left: `url(#${u}-hatch)`, right: CONC_LEFT });
  // clerestory band along the long face
  s += poly([P(6, 15, 6.6), P(54, 15, 6.6), P(54, 15, 7.6), P(6, 15, 7.6)], `fill="${GLASS}" stroke="${INK}" stroke-width="0.7"`);
  // entrance cut
  s += poly([P(10, 15, 1), P(15, 15, 1), P(15, 15, 4.2), P(10, 15, 4.2)], `fill="url(#${u}-dk)" stroke="${INK}" stroke-width="0.9"`);
  // timber fins in front of the long face
  for (let x = 6; x <= 54; x += 1.6) {
    if (x > 9.5 && x < 15.5) continue;
    s += box(P, [x, 15.1, 1], [0.35, 0.9, 6.4], { top: TIMBER, left: TIMBER_SHADE, right: TIMBER, sw: 0.5 });
  }
  // reading tower
  s += box(P, [44, 3, 9], [8, 8, 7], { top: CONC_TOP, left: `url(#${u}-hatch)`, right: CONC_LEFT });
  s += poly([P(44.6, 11, 14.2), P(51.4, 11, 14.2), P(51.4, 11, 15.2), P(44.6, 11, 15.2)], `fill="${GLASS}" stroke="${INK}" stroke-width="0.7"`);
  // roof lights
  for (let x = 8; x < 42; x += 6) s += box(P, [x, 6, 9], [3, 6, 0.5], { top: GLASS, left: CONC_LEFT, right: CONC_LEFT, sw: 0.6 });
  s += tree(P, u, 2, 23, 7, 2.6) + tree(P, u, 60, 24, 8, 3) + tree(P, u, 65, 8, 6, 2.2);
  s += person(P, 18, 22) + person(P, 19.4, 23) + person(P, 34, 21.5) + person(P, 47, 24);
  return wrap(u, s, 'Axonometric drawing of a long, low concrete library with timber fins and a reading tower');
}

// 2. Public Baths: long section
export function publicBaths(u: string) {
  const g = 500;
  let s = `<rect x="0" y="${g}" width="${W}" height="${H - g}" fill="url(#${u}-earth)"/>`;
  s += line([0, g], [W, g], `stroke="${INK}" stroke-width="1.4"`);
  const vaults = [300, 600, 900];
  const r = 150;
  const spring = 330;
  // beyond-the-cut surfaces, light cones, pools
  vaults.forEach((cx) => {
    s += `<path d="M${cx - r} ${g} V${spring} A${r} ${r} 0 0 1 ${cx + r} ${spring} V${g} Z" fill="#D9D6CE"/>`;
    for (let k = 1; k < 4; k++) s += `<path d="M${cx - r + k * 30} ${g} V${spring + 10} A${r - k * 30} ${r - k * 30} 0 0 1 ${cx + r - k * 30} ${spring + 10} V${g}" fill="none" stroke="${INK}" stroke-width="0.5" opacity="0.25"/>`;
    s += poly([[cx - 12, spring - r + 10], [cx + 12, spring - r + 10], [cx + 95, g - 8], [cx - 95, g - 8]], `fill="#FBFAF5" opacity="0.92"`);
    for (let k = -3; k <= 3; k++) s += line([cx + k * 3, spring - r + 14], [cx + k * 30, g - 10], `stroke="${INK}" stroke-width="0.4" opacity="0.2"`);
    s += `<rect x="${cx - 110}" y="${g}" width="220" height="58" fill="url(#${u}-water)" stroke="${INK}" stroke-width="1"/>`;
  });
  // poché: vault shells with oculi, walls, floor slab
  vaults.forEach((cx) => {
    const ro = r + 14;
    const a = Math.asin(16 / r);
    const xi = (rr: number, sgn: number) => cx + sgn * rr * Math.sin(a);
    const yi = (rr: number) => spring - rr * Math.cos(a);
    s += `<path d="M${cx - ro} ${spring} A${ro} ${ro} 0 0 1 ${f(xi(ro, -1))} ${f(yi(ro))} L${f(xi(r, -1))} ${f(yi(r))} A${r} ${r} 0 0 0 ${cx - r} ${spring} Z" fill="${INK}"/>`;
    s += `<path d="M${f(xi(ro, 1))} ${f(yi(ro))} A${ro} ${ro} 0 0 1 ${cx + ro} ${spring} L${cx + r} ${spring} A${r} ${r} 0 0 0 ${f(xi(r, 1))} ${f(yi(r))} Z" fill="${INK}"/>`;
  });
  [150, 450, 750, 1050].forEach((x) => (s += `<rect x="${x - 14}" y="${spring}" width="28" height="${g - spring}" fill="${INK}"/>`));
  s += `<rect x="136" y="${g}" width="928" height="10" fill="${INK}"/>`;
  vaults.forEach((cx) => (s += `<path d="M${cx - 114} ${g} V${g + 62} H${cx + 114} V${g}" fill="none" stroke="${INK}" stroke-width="6"/>`));
  s += `<rect x="136" y="${g + 62}" width="928" height="10" fill="${INK}" opacity="0.9"/>`;
  // terrace and landscape
  s += `<rect x="30" y="${g - 4}" width="106" height="4" fill="${INK}"/><rect x="1064" y="${g - 4}" width="110" height="4" fill="${INK}"/>`;
  for (let x = 20; x < 130; x += 9) s += line([x, g], [x + 3, g - 10 - (x % 3) * 4], `stroke="${INK}" stroke-width="0.6" opacity="0.6"`);
  for (let x = 1075; x < 1190; x += 8) s += line([x, g], [x - 2, g - 9 - (x % 4) * 3], `stroke="${INK}" stroke-width="0.6" opacity="0.6"`);
  // bathers
  const fig = (x: number, y: number, hgt = 64) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - hgt + 10}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${x}" cy="${y - hgt + 4}" r="6" fill="${INK}"/>`;
  s += fig(225, g) + fig(392, g) + fig(560, g + 30, 40) + fig(640, g + 34, 40) + fig(860, g) + fig(985, g) + fig(1110, g - 4);
  return wrap(u, s, 'Long section through public baths: three concrete vaults with oculi letting light fall onto the pools');
}

// 3. School of Two Courts: plan
export function twoCourts(u: string) {
  const [x0, y0, x1, y1] = [110, 110, 1090, 690];
  let s = `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${CONC_TOP}"/>`;
  const courts = [[230, 220, 520, 580], [640, 220, 970, 580]];
  courts.forEach(([a, b, c, d]) => {
    s += `<rect x="${a}" y="${b}" width="${c - a}" height="${d - b}" fill="#DEDBD3"/><rect x="${a}" y="${b}" width="${c - a}" height="${d - b}" fill="url(#${u}-grid)"/>`;
  });
  // classroom partitions
  for (let x = x0 + 120; x < x1; x += 122) {
    s += `<rect x="${x - 3}" y="${y0}" width="6" height="${courts[0][1] - 40 - y0}" fill="${INK}"/>`;
    s += `<rect x="${x - 3}" y="${courts[0][3] + 40}" width="6" height="${y1 - courts[0][3] - 40}" fill="${INK}"/>`;
  }
  // corridor lines (cloister edge)
  courts.forEach(([a, b, c, d]) => {
    s += `<rect x="${a - 40}" y="${b - 40}" width="${c - a + 80}" height="${d - b + 80}" fill="none" stroke="${INK}" stroke-width="0.8" stroke-dasharray="6 5" opacity="0.6"/>`;
    // glazing on court edge
    s += `<rect x="${a}" y="${b}" width="${c - a}" height="${d - b}" fill="none" stroke="${INK}" stroke-width="2.6"/>`;
    s += `<rect x="${a + 4}" y="${b + 4}" width="${c - a - 8}" height="${d - b - 8}" fill="none" stroke="${INK}" stroke-width="0.6"/>`;
    // timber columns
    for (let x = a - 20; x <= c + 20; x += 36.25) {
      s += `<rect x="${f(x - 4)}" y="${b - 24}" width="8" height="8" fill="${TIMBER_SHADE}" stroke="${INK}" stroke-width="0.6"/><rect x="${f(x - 4)}" y="${d + 16}" width="8" height="8" fill="${TIMBER_SHADE}" stroke="${INK}" stroke-width="0.6"/>`;
    }
    // trees
    const tc = [[a + (c - a) * 0.32, b + (d - b) * 0.35, 46], [a + (c - a) * 0.68, b + (d - b) * 0.7, 36]];
    tc.forEach(([cx, cy, rr]) => {
      s += `<circle cx="${f(cx + 10)}" cy="${f(cy + 12)}" r="${rr}" fill="url(#${u}-sh)"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${rr}" fill="${CONC_TOP}" stroke="${INK}" stroke-width="1"/>`;
      for (let k = 0; k < 14; k++) {
        const an = (k / 14) * Math.PI * 2;
        s += line([cx + Math.cos(an) * 6, cy + Math.sin(an) * 6], [cx + Math.cos(an) * rr * 0.85, cy + Math.sin(an) * rr * 0.85], `stroke="${INK}" stroke-width="0.5" opacity="0.55"`);
      }
    });
  });
  // outer walls with openings
  const t = 14;
  s += `<path d="M${x0} ${y0}H${x1}V${y1}H${x0}Z M${x0 + t} ${y0 + t}V${y1 - t}H${x1 - t}V${y0 + t}Z" fill="${INK}" fill-rule="evenodd"/>`;
  // entrance gap and doors
  s += `<rect x="572" y="${y1 - t - 1}" width="56" height="${t + 2}" fill="${CONC_TOP}"/>`;
  s += `<path d="M572 ${y1 - t} A56 56 0 0 1 628 ${y1 - t - 56}" fill="none" stroke="${INK}" stroke-width="0.7"/>` + line([628, y1 - t], [628, y1 - t - 56], `stroke="${INK}" stroke-width="1.4"`);
  for (let x = x0 + 60; x < x1; x += 122) {
    s += `<path d="M${x} ${courts[0][1] - 40} a28 28 0 0 1 28 -28" fill="none" stroke="${INK}" stroke-width="0.6" opacity="0.7"/>`;
  }
  // windows on outer wall
  for (let x = x0 + 30; x < x1 - 40; x += 61) {
    s += `<rect x="${x}" y="${y0 + 3}" width="30" height="8" fill="${CONC_TOP}" stroke="${INK}" stroke-width="0.5"/>`;
  }
  // north arrow + scale bar
  s += `<g transform="translate(1135 130)"><circle r="20" fill="none" stroke="${INK}" stroke-width="0.8"/><path d="M0 -28 L7 8 L0 3 L-7 8Z" fill="${INK}"/></g>`;
  s += `<g transform="translate(110 740)">${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * 40}" y="0" width="40" height="7" fill="${i % 2 ? PAPER : INK}" stroke="${INK}" stroke-width="0.8"/>`).join('')}</g>`;
  return wrap(u, s, 'Ground floor plan of a school arranged around two planted courtyards with timber cloisters');
}

// 4. Civic Hall: elevation
export function civicHall(u: string) {
  const g = 640;
  let s = line([40, g], [1160, g], `stroke="${INK}" stroke-width="1.6"`);
  s += `<rect x="40" y="${g}" width="1120" height="${H - g}" fill="url(#${u}-earth)"/>`;
  // attic
  s += `<rect x="330" y="190" width="540" height="100" fill="${CONC_TOP}" stroke="${INK}" stroke-width="1.2"/>`;
  for (let x = 342; x < 870; x += 12) s += line([x, 190], [x, 290], `stroke="${INK}" stroke-width="0.4" opacity="0.28"`);
  // recess behind colonnade
  s += `<rect x="150" y="352" width="900" height="250" fill="url(#${u}-dk)"/>`;
  for (let x = 190; x < 1050; x += 110) s += `<rect x="${x}" y="430" width="70" height="172" fill="${GLASS}" stroke="${INK}" stroke-width="0.8"/>` + line([x + 35, 430], [x + 35, 602], `stroke="${INK}" stroke-width="0.6"`);
  // roof slab with fascia shadow
  s += `<rect x="96" y="290" width="1008" height="50" fill="${CONC_TOP}" stroke="${INK}" stroke-width="1.4"/>`;
  s += `<rect x="150" y="340" width="900" height="12" fill="url(#${u}-sh)"/>`;
  // columns and their shadows
  const n = 15;
  for (let i = 0; i < n; i++) {
    const x = 160 + i * ((1040 - 160) / (n - 1)) - 8;
    s += poly([[x + 16, 352], [x + 38, 352], [x + 38, 602], [x + 16, 602]], `fill="${INK}" opacity="0.35"`);
    s += `<rect x="${f(x)}" y="340" width="16" height="262" fill="url(#${u}-tb)" stroke="${INK}" stroke-width="0.9"/>`;
    s += line([x + 12, 342], [x + 12, 600], `stroke="${TIMBER_SHADE}" stroke-width="3"`);
  }
  // plinth and steps
  s += `<rect x="120" y="602" width="960" height="14" fill="${CONC_LEFT}" stroke="${INK}" stroke-width="1.2"/>`;
  for (let k = 0; k < 3; k++) s += `<rect x="${430 - k * 26}" y="${616 + k * 8}" width="${340 + k * 52}" height="8" fill="${CONC_TOP}" stroke="${INK}" stroke-width="0.8"/>`;
  // trees in elevation
  const tr = (x: number, h: number, r: number) => {
    let t = line([x, g], [x, g - h], `stroke="${INK}" stroke-width="2"`);
    for (let k = 0; k < 5; k++) t += `<circle cx="${x + Math.sin(k * 2.1) * r * 0.4}" cy="${g - h - Math.cos(k * 1.7) * r * 0.3}" r="${r * (0.55 + (k % 2) * 0.2)}" fill="${PAPER}" fill-opacity="0.55" stroke="${INK}" stroke-width="0.7"/>`;
    return t;
  };
  s += tr(70, 170, 58) + tr(1125, 210, 70);
  // figures
  const fig = (x: number, hgt = 64) => `<line x1="${x}" y1="${g}" x2="${x}" y2="${g - hgt + 10}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="${x}" cy="${g - hgt + 4}" r="6.5" fill="${INK}"/>`;
  s += fig(250) + fig(268, 60) + fig(560, 66) + fig(712) + fig(930, 62) + fig(1010);
  return wrap(u, s, 'South elevation of a civic hall: a deep roof slab carried on fifteen timber columns above a stepped plinth');
}

// 5. Covered Market: axonometric of a sawtooth timber roof
export function coveredMarket(u: string) {
  const P = fit([[-6, -6, 0], [54, -6, 0], [54, 26, 0], [-6, 26, 0], [48, 0, 10], [0, 0, 10]], 70);
  let s = ground(P, -6, -6, 54, 26, 3);
  s += shadow(P, u, [0, 0, 0], [48, 18, 9]);
  s += box(P, [-1, -1, 0], [50, 20, 0.4], { top: CONC_TOP, left: CONC_LEFT, right: CONC_LEFT, sw: 0.8 });
  // stalls
  for (let x = 4; x < 44; x += 8) s += box(P, [x, 7, 0.4], [3, 4, 1.1], { top: TIMBER, left: CONC_LEFT, right: TIMBER_SHADE, sw: 0.6 });
  // columns
  for (let x = 0; x <= 48; x += 8) for (let y = 0; y <= 18; y += 6) s += box(P, [x - 0.25, y - 0.25, 0.4], [0.5, 0.5, 5.6], { top: TIMBER, left: TIMBER_SHADE, right: TIMBER, sw: 0.5 });
  // roof bays, back to front along x
  for (let i = 0; i < 6; i++) {
    const [a, b] = [i * 8, i * 8 + 8];
    const z0 = 6, z1 = 9;
    s += poly([P(b, 0, z0), P(b, 18, z0), P(b, 18, z1), P(b, 0, z1)], `fill="${GLASS}" stroke="${INK}" stroke-width="0.8"`);
    for (let y = 2; y < 18; y += 2) s += line(P(b, y, z0), P(b, y, z1), `stroke="${INK}" stroke-width="0.5" opacity="0.6"`);
    s += poly([P(a, 18, z0), P(b, 18, z1), P(b, 18, z0)], `fill="${TIMBER_SHADE}" stroke="${INK}" stroke-width="0.9"`);
    s += poly([P(a, 0, z0), P(b, 0, z1), P(b, 18, z1), P(a, 18, z0)], `fill="${TIMBER}" stroke="${INK}" stroke-width="1"`);
    for (let k = 1; k < 8; k++) s += line(P(a + k, 0, z0 + (3 * k) / 8), P(a + k, 18, z0 + (3 * k) / 8), `stroke="#7A5A39" stroke-width="0.45" opacity="0.55"`);
  }
  s += tree(P, u, -3, 22, 6, 2.4) + tree(P, u, 51, 23, 7, 2.8);
  s += person(P, 10, 20) + person(P, 11.3, 21) + person(P, 22, 22.5) + person(P, 30, 19.5) + person(P, 41, 21);
  return wrap(u, s, 'Axonometric drawing of a covered market: a sawtooth timber roof with north-light glazing on a grid of timber columns');
}

// 6. Chapel of Rest: axonometric of a cube in a walled garden
export function chapel(u: string) {
  const P = fit([[-4, -4, 0], [30, -4, 0], [30, 30, 0], [-4, 30, 0], [11, 5, 12], [0, 0, 3]], 80);
  let s = poly([P(0, 0, 0), P(26, 0, 0), P(26, 26, 0), P(0, 26, 0)], `fill="url(#${u}-dots)" stroke="none"`);
  s += ground(P, -4, -4, 30, 30, 2);
  s += shadow(P, u, [10, 4, 0], [10, 10, 10]);
  const wall = (o: P3, d: P3) => box(P, o, d, { top: CONC_TOP, left: `url(#${u}-hatch)`, right: CONC_LEFT, sw: 0.9 });
  // back walls first
  s += wall([0, 0, 0], [26, 0.6, 2.6]) + wall([0, 0.6, 0], [0.6, 25.4, 2.6]);
  s += box(P, [10, 4, 0], [10, 10, 10], { top: CONC_TOP, left: `url(#${u}-hatch)`, right: CONC_LEFT });
  // light slot on the east face and a thin roof light
  s += poly([P(20, 8.4, 1), P(20, 9, 1), P(20, 9, 9.2), P(20, 8.4, 9.2)], `fill="${INK}"`);
  s += poly([P(12, 6, 10), P(18, 6, 10), P(18, 6.6, 10), P(12, 6.6, 10)], `fill="${GLASS}" stroke="${INK}" stroke-width="0.6"`);
  // timber porch
  s += box(P, [11, 14, 0], [8, 3.5, 0.2], { top: CONC_TOP, left: CONC_LEFT, right: CONC_LEFT, sw: 0.6 });
  for (const x of [11.2, 18.4]) s += box(P, [x, 17, 0.2], [0.4, 0.4, 3.4], { top: TIMBER, left: TIMBER_SHADE, right: TIMBER, sw: 0.5 });
  s += box(P, [10.6, 14, 3.6], [9, 3.9, 0.35], { top: TIMBER, left: TIMBER_SHADE, right: TIMBER_SHADE, sw: 0.7 });
  s += poly([P(13.5, 14, 0.2), P(16.5, 14, 0.2), P(16.5, 14, 3.2), P(13.5, 14, 3.2)], `fill="url(#${u}-dk)" stroke="${INK}" stroke-width="0.6"`);
  s += tree(P, u, 5, 8, 6, 2.6);
  // front walls with gate gap
  s += wall([25.4, 0.6, 0], [0.6, 25.4, 2.6]) + wall([0, 25.4, 0], [12, 0.6, 2.6]) + wall([18, 25.4, 0], [8, 0.6, 2.6]);
  s += person(P, 15, 22) + person(P, 16.2, 23);
  return wrap(u, s, 'Axonometric drawing of a small concrete chapel with a timber porch inside a walled gravel garden');
}

export const drawings = { longLibrary, publicBaths, twoCourts, civicHall, coveredMarket, chapel };
export type DrawingKey = keyof typeof drawings;
