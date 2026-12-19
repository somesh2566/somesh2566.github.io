// Cloth simulation and weave textures for the "living-fabric" exhibit. No DOM and no three.js here, so the same
// code runs in a Web Worker (cloth/worker.ts) or, if workers are unavailable, on the main thread.
//
// About 80 x 60 particles hang from brass rings on a rail. Small-step position-based dynamics (one Gauss-Seidel
// pass per substep): structural, shear and bend distance constraints; long-range tethers to the rings so a long drop
// does not stretch; a normal-based air model (drag and breeze in one term); collisions with the rail and the wall.
// The top row is a stiff header tape pleated between the rings; the rings slide along the rail with friction.

export type FabricKey = 'linen' | 'silk' | 'wool';
type Weave = 'plain' | 'twill' | 'satin';
export interface Fabric {
  color: string; sheen: number; sheenColor: string; sheenRoughness: number;
  rough: [number, number]; normalScale: number; anisotropy: number; envIntensity: number;
  weave: Weave; threads: number; tile: number; slub: number; fuzz: number; heather: number; ao: number;
  gather: number; // rail span / cloth width: how tightly the fabric is gathered on the rings
  stretch: number; shear: number; bend: number; // per-substep stiffness, 0..1
  damping: number; // velocity loss per second
  aero: number; // air response (area over mass): high for light silk, low for heavy wool
  plastic: number; // crease memory (linen keeps a crease for a while)
  hem: number; // extra weight in the hem
}

export const FABRICS: Record<FabricKey, Fabric> = {
  linen: {
    color: '#cfc0a2', sheen: 0.35, sheenColor: '#fff3df', sheenRoughness: 0.55, rough: [0.8, 0.97], normalScale: 1.1,
    anisotropy: 0, envIntensity: 0.55, weave: 'plain', threads: 44, tile: 0.075, slub: 0.55, fuzz: 0.05, heather: 0.03, ao: 0.36,
    gather: 0.8, stretch: 1, shear: 0.55, bend: 0.32, damping: 0.55, aero: 1.7, plastic: 1, hem: 1.6,
  },
  silk: {
    color: '#252f8c', sheen: 1, sheenColor: '#b4bcff', sheenRoughness: 0.42, rough: [0.34, 0.48], normalScale: 0.25,
    anisotropy: 0.35, envIntensity: 0.75, weave: 'satin', threads: 90, tile: 0.045, slub: 0.04, fuzz: 0.01, heather: 0.015, ao: 0.18,
    gather: 0.7, stretch: 1, shear: 0.22, bend: 0.025, damping: 0.16, aero: 4.2, plastic: 0, hem: 1.2,
  },
  wool: {
    color: '#58604c', sheen: 0.85, sheenColor: '#a3a98f', sheenRoughness: 0.85, rough: [0.93, 1], normalScale: 1.35,
    anisotropy: 0, envIntensity: 0.4, weave: 'twill', threads: 48, tile: 0.06, slub: 0.08, fuzz: 0.3, heather: 0.16, ao: 0.5,
    gather: 0.86, stretch: 1, shear: 0.7, bend: 0.7, damping: 1.1, aero: 0.55, plastic: 0, hem: 2.4,
  },
};

// ---------- procedural weave ----------

function hash(n: number) {
  n = (n ^ 61) ^ (n >>> 16);
  n = n + (n << 3);
  n = n ^ (n >>> 4);
  n = Math.imul(n, 0x27d4eb2d);
  n = n ^ (n >>> 15);
  return (n >>> 0) / 4294967296;
}
const smooth = (f: number) => f * f * (3 - 2 * f);
// Periodic 1D value noise: x in lattice units, period P (integer)
function vn1(x: number, P: number, seed: number) {
  const i = Math.floor(x), f = x - i;
  const a = hash((((i % P) + P) % P) + seed * 7919), b = hash(((((i + 1) % P) + P) % P) + seed * 7919);
  return a + (b - a) * smooth(f);
}
// Periodic 2D value noise
function vn2(x: number, y: number, P: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(y), fx = smooth(x - i), fy = smooth(y - j);
  const i0 = ((i % P) + P) % P, j0 = ((j % P) + P) % P, i1 = (i0 + 1) % P, j1 = (j0 + 1) % P;
  const h = (a: number, b: number) => hash(a * 374761 + b * 668265 + seed * 1013);
  const a = h(i0, j0), b = h(i1, j0), c = h(i0, j1), d = h(i1, j1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function over(weave: Weave, i: number, j: number) {
  if (weave === 'plain') return ((i + j) & 1) === 0;
  if (weave === 'twill') return ((((i - j) % 4) + 4) % 4) < 2; // 2/2 twill: diagonal ribs
  return ((i * 2 + j) % 5) !== 0; // 5-shaft warp-faced satin: long floats, smooth face
}

export function makeWeave(f: Fabric, S: number, seed: number) {
  const T = f.threads, p = S / T;
  const H = new Float32Array(S * S);
  const tone = new Float32Array(S * S);
  const hue = new Float32Array(S * S);
  const warpTone = new Float32Array(T), weftTone = new Float32Array(T);
  for (let i = 0; i < T; i++) { warpTone[i] = hash(i * 13 + seed * 101) - 0.5; weftTone[i] = hash(i * 29 + seed * 211 + 7) - 0.5; }
  const slubP = 6;
  const prof = (d: number, t: number) => { if (d >= t) return 0; const q = d / t; return Math.sqrt(1 - q * q); };
  for (let y = 0; y < S; y++) {
    const gy = y / p, j = Math.floor(gy) % T, v = gy - Math.floor(gy);
    const sv = Math.sin(Math.PI * v);
    for (let x = 0; x < S; x++) {
      const gx = x / p, i = Math.floor(gx) % T, u = gx - Math.floor(gx);
      const su = Math.sin(Math.PI * u);
      // Thread thickness varies along its length: slubs, the irregular thick spots of linen yarn
      const sw = vn1((y / S) * slubP * 2, slubP * 2, i * 7 + seed);
      const sf = vn1((x / S) * slubP * 2, slubP * 2, j * 11 + seed + 500);
      const tw = 0.74 + f.slub * Math.max(0, sw - 0.62) * 2.2;
      const tf = 0.74 + f.slub * Math.max(0, sf - 0.62) * 2.2;
      const hw = prof(Math.abs(u - 0.5) * 2, Math.min(tw, 1));
      const hf = prof(Math.abs(v - 0.5) * 2, Math.min(tf, 1));
      const o = over(f.weave, i, j);
      let h = o ? Math.max(hw * (0.62 + 0.38 * sv), hf * 0.42) : Math.max(hf * (0.62 + 0.38 * su), hw * 0.42);
      const top = o ? hw * (0.62 + 0.38 * sv) >= hf * 0.42 : hf * (0.62 + 0.38 * su) < hw * 0.42;
      // Fibre fuzz: soft noise on top of the weave (strong for wool)
      const fz = vn2(x / 4, y / 4, S / 4, seed + 3) - 0.5;
      const fz2 = vn2(x / 1.5, y / 1.5, Math.round(S / 1.5), seed + 9) - 0.5;
      h += f.fuzz * (fz * 0.7 + fz2 * 0.5);
      const k = y * S + x;
      H[k] = h;
      // Albedo: per-thread tone, slub tone, heather mottling, crevice darkening
      const threadT = top ? warpTone[i] : weftTone[j];
      const slubT = top ? Math.max(0, sw - 0.62) : Math.max(0, sf - 0.62);
      const mott = vn2(x / 24, y / 24, S / 24, seed + 17) - 0.5;
      let t = 1 + threadT * (f.heather * 1.4) + slubT * 0.35 * (f.slub > 0.3 ? 1 : 0) + mott * f.heather;
      t *= 1 - f.ao * (1 - Math.min(1, Math.max(0, h)));
      tone[k] = t;
      hue[k] = f.heather > 0.1 ? (vn2(x / 3, y / 3, Math.round(S / 3), seed + 21) - 0.5) : 0;
    }
  }
  const col = new Uint8Array(S * S * 4), nor = new Uint8Array(S * S * 4), rgh = new Uint8Array(S * S * 4);
  const ks = 2.2;
  for (let y = 0; y < S; y++) {
    const ym = ((y - 1 + S) % S) * S, yp = ((y + 1) % S) * S, y0 = y * S;
    for (let x = 0; x < S; x++) {
      const xm = (x - 1 + S) % S, xp = (x + 1) % S, k = y0 + x;
      let nx = (H[y0 + xm] - H[y0 + xp]) * ks, ny = (H[ym + x] - H[yp + x]) * ks, nz = 1;
      const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l;
      const o = k * 4;
      nor[o] = (nx * 0.5 + 0.5) * 255; nor[o + 1] = (ny * 0.5 + 0.5) * 255; nor[o + 2] = (nz * 0.5 + 0.5) * 255; nor[o + 3] = 255;
      const t = Math.min(1.15, Math.max(0, tone[k])) / 1.15, hu = hue[k] * 0.16;
      col[o] = Math.min(255, t * (1 + hu) * 255); col[o + 1] = t * 255; col[o + 2] = Math.min(255, t * (1 - hu) * 255); col[o + 3] = 255;
      const hc = Math.min(1, Math.max(0, H[k]));
      const r = f.rough[0] + (f.rough[1] - f.rough[0]) * (1 - hc);
      rgh[o] = 255; rgh[o + 1] = r * 255; rgh[o + 2] = 255; rgh[o + 3] = 255;
    }
  }
  return { col, nor, rgh, S };
}

// ---------- the cloth ----------

export const RAIL_Y = 0, RAIL_Z = 0, RAIL_R = 0.011, RING_R = 0.02, DROP = 0.046;
export const RING_Y = RAIL_Y + RAIL_R - RING_R + 0.0015; // ring centre: the rail rests in the top of the ring
export const CLIP_TOP = RING_Y - RING_R, CLIP_LEN = CLIP_TOP - (RAIL_Y - DROP);
export const WALL_Z = -0.13, RAIL_HALF = 0.97, BRACKET_X = 0.885, CLOTH_W = 2.0;

export class Cloth {
  NX: number; NY: number; N: number; d: number; R: number;
  pos: Float32Array; prev: Float32Array; vel: Float32Array; inv: Float32Array; nrm: Float32Array; wind: Float32Array;
  isRing: Uint8Array; // 1: ring, 2: header tape (kinematic, follows the rings)
  ringIdx: Int32Array; ringCol: Int32Array; ringHome: Float32Array; ringX0: Float32Array;
  headSeg: Int32Array; headT: Float32Array; segL: Float32Array;
  // constraint groups: particle pairs, rest lengths, and per-end correction weights (stiffness x mass share)
  sA: Int32Array; sB: Int32Array; sR: Float32Array; sN: number; sWa: Float32Array; sWb: Float32Array;
  hA: Int32Array; hB: Int32Array; hR: Float32Array; hN: number; hWa: Float32Array; hWb: Float32Array;
  bA: Int32Array; bB: Int32Array; bR: Float32Array; bR0: Float32Array; bN: number; bWa: Float32Array; bWb: Float32Array;
  sub = 0;
  tR: Int32Array; tL: Float32Array;
  f: Fabric;
  homePull = 0; homeRate = 0.0025; drift = true; extraDamp = 0;
  grabIdx = new Int32Array(0); grabW = new Float32Array(0); grabOff = new Float32Array(0);
  grabbing = false; target = { x: 0, y: 0, z: 0 };
  maxV = 0;
  start: Float32Array;

  constructor(NX: number, NY: number, rings: number, f: Fabric) {
    this.NX = NX; this.NY = NY; this.N = NX * NY; this.R = rings; this.f = f;
    const d = (this.d = CLOTH_W / (NX - 1));
    const N = this.N;
    this.pos = new Float32Array(N * 3); this.prev = new Float32Array(N * 3); this.vel = new Float32Array(N * 3);
    this.inv = new Float32Array(N); this.nrm = new Float32Array(N * 3); this.wind = new Float32Array(N * 3);
    this.isRing = new Uint8Array(N); this.start = new Float32Array(N * 3);
    this.ringIdx = new Int32Array(rings); this.ringCol = new Int32Array(rings);
    this.ringHome = new Float32Array(rings); this.ringX0 = new Float32Array(rings);
    for (let k = 0; k < rings; k++) {
      const c = Math.round((k * (NX - 1)) / (rings - 1));
      this.ringCol[k] = c; this.ringIdx[k] = c; this.isRing[c] = 1;
    }
    // The top row is a stiff header tape: pleated between the rings, alternately in front of and behind the rail
    this.headSeg = new Int32Array(NX); this.headT = new Float32Array(NX); this.segL = new Float32Array(rings - 1);
    for (let k = 0; k < rings - 1; k++) this.segL[k] = (this.ringCol[k + 1] - this.ringCol[k]) * d;
    for (let c = 0; c < NX; c++) {
      let k = 0;
      while (k < rings - 2 && c >= this.ringCol[k + 1]) k++;
      this.headSeg[c] = k;
      this.headT[c] = (c - this.ringCol[k]) / (this.ringCol[k + 1] - this.ringCol[k]);
      if (!this.isRing[c]) this.isRing[c] = 2;
    }
    // constraints
    const sA: number[] = [], sB: number[] = [], sR: number[] = [];
    const hA: number[] = [], hB: number[] = [], hR: number[] = [];
    const bA: number[] = [], bB: number[] = [], bR: number[] = [];
    const id = (r: number, c: number) => r * NX + c;
    for (let r = 0; r < NY; r++) {
      for (let c = 0; c < NX; c++) {
        if (c < NX - 1 && r > 0) { sA.push(id(r, c)); sB.push(id(r, c + 1)); sR.push(d); }
        if (r < NY - 1) { sA.push(id(r, c)); sB.push(id(r + 1, c)); sR.push(d); }
        if (r < NY - 1 && c < NX - 1) {
          hA.push(id(r, c)); hB.push(id(r + 1, c + 1)); hR.push(d * Math.SQRT2);
          hA.push(id(r, c + 1)); hB.push(id(r + 1, c)); hR.push(d * Math.SQRT2);
        }
        if (c < NX - 2 && r > 0) { bA.push(id(r, c)); bB.push(id(r, c + 2)); bR.push(2 * d); }
        if (r < NY - 2) { bA.push(id(r, c)); bB.push(id(r + 2, c)); bR.push(2 * d); }
      }
    }
    this.sA = Int32Array.from(sA); this.sB = Int32Array.from(sB); this.sR = Float32Array.from(sR); this.sN = sA.length;
    this.hA = Int32Array.from(hA); this.hB = Int32Array.from(hB); this.hR = Float32Array.from(hR); this.hN = hA.length;
    this.bA = Int32Array.from(bA); this.bB = Int32Array.from(bB); this.bR = Float32Array.from(bR); this.bR0 = Float32Array.from(bR); this.bN = bA.length;
    this.sWa = new Float32Array(this.sN); this.sWb = new Float32Array(this.sN);
    this.hWa = new Float32Array(this.hN); this.hWb = new Float32Array(this.hN);
    this.bWa = new Float32Array(this.bN); this.bWb = new Float32Array(this.bN);
    // tethers: every particle to its two nearest rings, never further than the flat cloth allows
    this.tR = new Int32Array(N * 2); this.tL = new Float32Array(N * 2);
    for (let r = 0; r < NY; r++) {
      for (let c = 0; c < NX; c++) {
        const i = id(r, c);
        const order = Array.from(this.ringCol, (rc, k) => [Math.abs(rc - c), k]).sort((a, b) => a[0] - b[0]);
        for (let t = 0; t < 2; t++) {
          const k = order[t][1];
          this.tR[i * 2 + t] = this.ringIdx[k];
          this.tL[i * 2 + t] = d * Math.hypot(c - this.ringCol[k], r) * 1.01;
        }
      }
    }
    this.setFabric(f, true);
  }

  homes(gather: number) {
    const span = CLOTH_W * gather;
    for (let k = 0; k < this.R; k++) this.ringHome[k] = -span / 2 + (span * k) / (this.R - 1);
  }

  setFabric(f: Fabric, reset = false) {
    this.f = f;
    const { NX, NY, inv } = this;
    for (let r = 0; r < NY; r++) {
      const w = r === NY - 1 ? 1 / f.hem : r === NY - 2 ? 1 / Math.sqrt(f.hem) : 1;
      for (let c = 0; c < NX; c++) inv[r * NX + c] = w;
    }
    for (let c = 0; c < NX; c++) inv[c] = 0;
    for (let k = 0; k < this.R; k++) inv[this.ringIdx[k]] = 0.6;
    const weights = (A: Int32Array, B: Int32Array, Wa: Float32Array, Wb: Float32Array, s: number) => {
      for (let k = 0; k < A.length; k++) {
        const wa = inv[A[k]], wb = inv[B[k]], w = wa + wb;
        Wa[k] = w > 0 ? (s * wa) / w : 0; Wb[k] = w > 0 ? (s * wb) / w : 0;
      }
    };
    weights(this.sA, this.sB, this.sWa, this.sWb, f.stretch);
    weights(this.hA, this.hB, this.hWa, this.hWb, f.shear);
    weights(this.bA, this.bB, this.bWa, this.bWb, f.bend);
    this.bR.set(this.bR0);
    this.homes(f.gather);
    if (reset) this.layout();
    else this.homePull = 1;
  }

  // Header tape: each top particle sits on a half-sine pleat between its two rings, arc length kept
  header(rowOffset = 0) {
    const { NX, pos, ringIdx, headSeg, headT, segL, isRing } = this;
    for (let c = 0; c < NX; c++) {
      if (isRing[c] !== 2) continue;
      const k = headSeg[c], t = headT[c];
      const x0 = pos[ringIdx[k] * 3], x1 = pos[ringIdx[k + 1] * 3];
      const C = x1 - x0, L = segL[k];
      const A = (2 / Math.PI) * Math.sqrt(Math.max(0, C * (L - C)));
      const i3 = (rowOffset + c) * 3;
      pos[i3] = x0 + C * t;
      pos[i3 + 1] = RAIL_Y - DROP;
      pos[i3 + 2] = RAIL_Z + (k % 2 ? -1 : 1) * A * Math.sin(Math.PI * t);
    }
  }

  // Initial pose: the header pleats carried straight down the drop
  layout() {
    const { NX, NY, d, pos, prev, vel } = this;
    for (let k = 0; k < this.R; k++) {
      const i3 = this.ringIdx[k] * 3;
      pos[i3] = this.ringHome[k]; pos[i3 + 1] = RAIL_Y - DROP; pos[i3 + 2] = RAIL_Z;
    }
    this.header();
    for (let c = 0; c < NX; c++) {
      for (let r = 1; r < NY; r++) {
        const i = (r * NX + c) * 3;
        pos[i] = pos[c * 3]; pos[i + 1] = RAIL_Y - DROP - r * d; pos[i + 2] = pos[c * 3 + 2] * 0.97 + 0.004;
      }
    }
    prev.set(pos); vel.fill(0);
  }

  // Air: wind and drag in one term, along the surface normal (normals from the last frame)
  setWind(t: number, amount: number) {
    const { NX, NY, wind, pos } = this;
    if (amount <= 0) { wind.fill(0); return; }
    const gust = (0.55 + 0.45 * Math.sin(t * 0.31) * Math.sin(t * 0.17 + 1.3)) * amount;
    for (let r = 0; r < NY; r++) {
      for (let c = 0; c < NX; c++) {
        const i = (r * NX + c) * 3, x = pos[i], y = pos[i + 1];
        wind[i] = gust * 0.25 * Math.sin(t * 0.43 + x * 1.7);
        wind[i + 1] = gust * 0.05 * Math.sin(t * 0.9 + x * 3.1);
        wind[i + 2] = gust * (0.62 * Math.sin(t * 1.05 + x * 2.4 - y * 1.1) + 0.38 * Math.sin(t * 2.1 - x * 3.7 + 0.8));
      }
    }
  }

  grab(center: number, tx: number, ty: number, tz: number, radius: number) {
    const { NX, NY, pos } = this;
    const r0 = Math.floor(center / NX), c0 = center % NX;
    const idx: number[] = [], w: number[] = [], off: number[] = [];
    const rad = Math.ceil(radius);
    for (let r = Math.max(0, r0 - rad); r <= Math.min(NY - 1, r0 + rad); r++) {
      for (let c = Math.max(0, c0 - rad); c <= Math.min(NX - 1, c0 + rad); c++) {
        const dd = Math.hypot(r - r0, c - c0);
        if (dd > radius) continue;
        const i = r * NX + c;
        if (this.isRing[i]) continue;
        idx.push(i); w.push(Math.exp(-(dd * dd) / (radius * radius * 0.5)));
        off.push(pos[i * 3] - pos[center * 3], pos[i * 3 + 1] - pos[center * 3 + 1], pos[i * 3 + 2] - pos[center * 3 + 2]);
      }
    }
    this.grabIdx = Int32Array.from(idx); this.grabW = Float32Array.from(w); this.grabOff = Float32Array.from(off);
    this.target.x = tx; this.target.y = ty; this.target.z = tz; this.grabbing = true;
  }
  release() { this.grabbing = false; }

  impulse(fn: (r: number, c: number, v: Float32Array, i: number) => void) {
    const { NX, NY, vel } = this;
    for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) { const i = r * NX + c; if (!this.isRing[i]) fn(r, c, vel, i * 3); }
  }

  private solve(A: Int32Array, B: Int32Array, Rl: Float32Array, Wa: Float32Array, Wb: Float32Array, n: number) {
    const pos = this.pos;
    for (let k = 0; k < n; k++) {
      const a3 = A[k] * 3, b3 = B[k] * 3;
      const dx = pos[b3] - pos[a3], dy = pos[b3 + 1] - pos[a3 + 1], dz = pos[b3 + 2] - pos[a3 + 2];
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len < 1e-9) continue;
      const g = (len - Rl[k]) / len, ga = Wa[k] * g, gb = Wb[k] * g;
      pos[a3] += ga * dx; pos[a3 + 1] += ga * dy; pos[a3 + 2] += ga * dz;
      pos[b3] -= gb * dx; pos[b3 + 1] -= gb * dy; pos[b3 + 2] -= gb * dz;
    }
  }

  // Bend with crease memory: a sharp fold resets the rest shape a little, and it relaxes back slowly (linen)
  private solvePlastic(rate: number) {
    const { pos, bA, bB, bR, bR0, bWa, bWb, bN } = this;
    for (let k = 0; k < bN; k++) {
      const a3 = bA[k] * 3, b3 = bB[k] * 3;
      const dx = pos[b3] - pos[a3], dy = pos[b3 + 1] - pos[a3 + 1], dz = pos[b3 + 2] - pos[a3 + 2];
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len < 1e-9) continue;
      const r0 = bR0[k];
      let rest = bR[k];
      if (len < rest - 0.12 * r0) rest += (len - rest) * rate;
      rest += (r0 - rest) * 0.0005;
      if (rest < 0.6 * r0) rest = 0.6 * r0;
      bR[k] = rest;
      const g = (len - rest) / len, ga = bWa[k] * g, gb = bWb[k] * g;
      pos[a3] += ga * dx; pos[a3 + 1] += ga * dy; pos[a3 + 2] += ga * dz;
      pos[b3] -= gb * dx; pos[b3 + 1] -= gb * dy; pos[b3 + 2] -= gb * dz;
    }
  }

  step(h: number) {
    const { N, pos, prev, vel, nrm, wind, inv, isRing, f } = this;
    const damp = Math.exp(-(f.damping + this.extraDamp) * h);
    const k = f.aero, g = 9.81;
    for (let k2 = 0; k2 < this.R; k2++) this.ringX0[k2] = pos[this.ringIdx[k2] * 3];
    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      prev[i3] = pos[i3]; prev[i3 + 1] = pos[i3 + 1]; prev[i3 + 2] = pos[i3 + 2];
      if (isRing[i]) continue;
      let vx = vel[i3], vy = vel[i3 + 1], vz = vel[i3 + 2];
      const nx = nrm[i3], ny = nrm[i3 + 1], nz = nrm[i3 + 2];
      const a = k * ((wind[i3] - vx) * nx + (wind[i3 + 1] - vy) * ny + (wind[i3 + 2] - vz) * nz) * h * inv[i];
      vx = (vx + a * nx) * damp; vy = (vy + a * ny - g * h) * damp; vz = (vz + a * nz) * damp;
      vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
      pos[i3] += vx * h; pos[i3 + 1] += vy * h; pos[i3 + 2] += vz * h;
    }
    this.header();
    if (this.grabbing) {
      const { grabIdx, grabW, grabOff, target } = this;
      for (let j = 0; j < grabIdx.length; j++) {
        const i3 = grabIdx[j] * 3, s = 0.22 * grabW[j], j3 = j * 3;
        pos[i3] += (target.x + grabOff[j3] - pos[i3]) * s;
        pos[i3 + 1] += (target.y + grabOff[j3 + 1] - pos[i3 + 1]) * s;
        pos[i3 + 2] += (target.z + grabOff[j3 + 2] - pos[i3 + 2]) * s;
      }
    }
    // Stretch every substep; shear and bend take turns (their stiffness is tuned for that)
    this.solve(this.sA, this.sB, this.sR, this.sWa, this.sWb, this.sN);
    if (this.sub++ & 1) {
      if (f.plastic > 0) this.solvePlastic(0.008 * f.plastic);
      else this.solve(this.bA, this.bB, this.bR, this.bWa, this.bWb, this.bN);
    } else this.solve(this.hA, this.hB, this.hR, this.hWa, this.hWb, this.hN);
    // tethers, collisions and new velocities in one pass
    const { tR, tL } = this;
    const RR = RAIL_R + 0.007, RR2 = RR * RR, wallMin = WALL_Z + 0.006, ih = 1 / h;
    for (let i = 0; i < N; i++) {
      if (isRing[i]) continue;
      const i3 = i * 3;
      for (let t = 0; t < 2; t++) {
        const r3 = tR[i * 2 + t] * 3, L = tL[i * 2 + t];
        const dx = pos[i3] - pos[r3], dy = pos[i3 + 1] - pos[r3 + 1], dz = pos[i3 + 2] - pos[r3 + 2];
        const l2 = dx * dx + dy * dy + dz * dz;
        if (l2 > L * L) {
          const l = Math.sqrt(l2), s = (l - L) / l;
          pos[i3] -= dx * s; pos[i3 + 1] -= dy * s; pos[i3 + 2] -= dz * s;
        }
      }
      if (pos[i3 + 2] < wallMin) pos[i3 + 2] = wallMin;
      const dy = pos[i3 + 1] - RAIL_Y, dz = pos[i3 + 2] - RAIL_Z, r2 = dy * dy + dz * dz;
      if (r2 < RR2 && Math.abs(pos[i3]) < RAIL_HALF) {
        const r = Math.sqrt(r2) || 1e-6, s = RR / r;
        pos[i3 + 1] = RAIL_Y + (r2 > 1e-12 ? dy * s : RR); pos[i3 + 2] = RAIL_Z + dz * s;
      }
      vel[i3] = (pos[i3] - prev[i3]) * ih; vel[i3 + 1] = (pos[i3 + 1] - prev[i3 + 1]) * ih; vel[i3 + 2] = (pos[i3 + 2] - prev[i3 + 2]) * ih;
    }
    // rings: slide along the rail with friction, keep their spacing, stop at the brackets
    const { ringIdx, ringX0, ringHome, R } = this;
    const pull = this.homePull > 0 ? 0.03 * this.homePull : (!this.grabbing && this.drift ? this.homeRate : 0);
    for (let q = 0; q < R; q++) {
      const i3 = ringIdx[q] * 3;
      let x = ringX0[q] + (pos[i3] - ringX0[q]) * 0.35;
      x += (ringHome[q] - x) * pull;
      pos[i3] = x; pos[i3 + 1] = RAIL_Y - DROP; pos[i3 + 2] = RAIL_Z;
    }
    const gap = 0.032, lim = BRACKET_X - 0.03, segL = this.segL;
    for (let q = 0; q < R; q++) {
      const i3 = ringIdx[q] * 3;
      let x = pos[i3];
      if (q > 0) { const xp = pos[ringIdx[q - 1] * 3]; x = Math.min(Math.max(x, xp + gap), xp + segL[q - 1] * 0.985); }
      pos[i3] = Math.min(x, lim - (R - 1 - q) * gap);
    }
    for (let q = R - 1; q >= 0; q--) {
      const i3 = ringIdx[q] * 3;
      let x = pos[i3];
      if (q < R - 1) { const xn = pos[ringIdx[q + 1] * 3]; x = Math.max(Math.min(x, xn - gap), xn - segL[q] * 0.985); }
      pos[i3] = Math.max(x, -lim + q * gap);
    }
    this.header();
  }

  // One display frame. Speed is measured over the whole frame: shear and bend alternate between substeps,
  // which leaves a tiny substep-to-substep wobble that cancels out by the end of the frame.
  frame(substeps: number, dt: number) {
    const h = dt / substeps, { pos, start } = this;
    start.set(pos);
    for (let s = 0; s < substeps; s++) this.step(h);
    let mv = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const dx = pos[i] - start[i], dy = pos[i + 1] - start[i + 1], dz = pos[i + 2] - start[i + 2];
      const q = dx * dx + dy * dy + dz * dz;
      if (q > mv) mv = q;
    }
    this.maxV = Math.sqrt(mv) / dt;
    if (this.homePull > 0) this.homePull = Math.max(0, this.homePull - dt * 0.9);
  }

  normals() {
    const { NX, NY, pos, nrm } = this;
    for (let r = 0; r < NY; r++) {
      const up = r > 0 ? -NX : 0, dn = r < NY - 1 ? NX : 0;
      for (let c = 0; c < NX; c++) {
        const i = r * NX + c;
        const L = (c > 0 ? i - 1 : i) * 3, Rr = (c < NX - 1 ? i + 1 : i) * 3, U = (i + up) * 3, D = (i + dn) * 3;
        const ax = pos[Rr] - pos[L], ay = pos[Rr + 1] - pos[L + 1], az = pos[Rr + 2] - pos[L + 2];
        const bx = pos[U] - pos[D], by = pos[U + 1] - pos[D + 1], bz = pos[U + 2] - pos[D + 2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= l; ny /= l; nz /= l;
        const i3 = i * 3;
        nrm[i3] = nx; nrm[i3 + 1] = ny; nrm[i3 + 2] = nz;
      }
    }
  }
}

// ---------- host: the message protocol shared by the worker and the inline fallback ----------

export type ToSim =
  | { type: 'init'; NX: number; NY: number; rings: number; fabric: FabricKey; reduced: boolean; tex: number; settle: number }
  | { type: 'step'; dt: number; pos?: Float32Array; nrm?: Float32Array }
  | { type: 'grab'; i: number; x: number; y: number; z: number; radius: number }
  | { type: 'target'; x: number; y: number; z: number }
  | { type: 'release' }
  | { type: 'tug'; dx: number; dy: number; dz: number }
  | { type: 'flick' }
  | { type: 'fabric'; fabric: FabricKey; sway: boolean }
  | { type: 'calm'; on: boolean };
export type FromSim =
  | { type: 'weave'; fabric: FabricKey; S: number; col: Uint8Array; nor: Uint8Array; rgh: Uint8Array }
  | { type: 'frame'; pos: Float32Array; nrm: Float32Array; maxV: number; busy: boolean; simMs: number; ready?: boolean };

export const SUB = 8;
const KEYS: FabricKey[] = ['linen', 'silk', 'wool'];

export function createHost(post: (m: FromSim, transfer?: Transferable[]) => void) {
  let sim: Cloth | null = null;
  let reduced = false, simT = 0, acc = 0, breeze = 0, tugUntil = -1;
  const sendWeave = (k: FabricKey, S: number) => {
    const w = makeWeave(FABRICS[k], S, KEYS.indexOf(k) + 1);
    post({ type: 'weave', fabric: k, S, col: w.col, nor: w.nor, rgh: w.rgh }, [w.col.buffer, w.nor.buffer, w.rgh.buffer]);
  };
  const frameOut = (pos: Float32Array | undefined, nrm: Float32Array | undefined, simMs: number, ready = false) => {
    const s = sim!;
    const p = pos && pos.length === s.pos.length ? pos : new Float32Array(s.pos.length);
    const n = nrm && nrm.length === s.nrm.length ? nrm : new Float32Array(s.nrm.length);
    p.set(s.pos); n.set(s.nrm);
    post({ type: 'frame', pos: p, nrm: n, maxV: s.maxV, busy: s.grabbing || s.homePull > 0 || tugUntil >= 0, simMs, ready }, [p.buffer, n.buffer]);
  };
  return (m: ToSim) => {
    if (m.type === 'init') {
      reduced = m.reduced;
      sim = new Cloth(m.NX, m.NY, m.rings, FABRICS[m.fabric]);
      sendWeave(m.fabric, m.tex);
      // Settle out of sight, with extra damping, so the first frame is already at rest
      sim.drift = false; sim.extraDamp = 4;
      for (let i = 0; i < m.settle; i++) { sim.normals(); sim.frame(SUB, 1 / 60); }
      sim.homePull = 0; sim.drift = !reduced; sim.extraDamp = reduced ? 2.4 : 0;
      sim.normals();
      frameOut(undefined, undefined, 0, true);
      for (const k of KEYS) if (k !== m.fabric) sendWeave(k, m.tex);
      return;
    }
    if (!sim) return;
    const s = sim;
    switch (m.type) {
      case 'step': {
        const t0 = performance.now();
        acc += Math.min(0.1, m.dt);
        let n = 0;
        while (acc >= 1 / 60 && n < 3) {
          simT += 1 / 60;
          if (!reduced) { breeze = Math.min(1, breeze + 1 / 180); s.setWind(simT, 0.9 * breeze); }
          if (tugUntil >= 0 && simT > tugUntil) { s.release(); tugUntil = -1; }
          s.frame(SUB, 1 / 60);
          s.normals();
          acc -= 1 / 60; n++;
        }
        if (n === 3) acc = 0;
        frameOut(m.pos, m.nrm, n ? (performance.now() - t0) / n : 0);
        break;
      }
      case 'grab': tugUntil = -1; s.grab(m.i, m.x, m.y, m.z, m.radius); break;
      case 'target': s.target.x = m.x; s.target.y = m.y; s.target.z = m.z; break;
      case 'release': s.release(); break;
      case 'tug': {
        // Arrow keys: pinch the cloth low in the middle, pull it for a moment, then let go
        const r = Math.round(s.NY * 0.72), c = Math.round(s.NX / 2), i = r * s.NX + c;
        if (tugUntil < 0 || !s.grabbing) s.grab(i, s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2], s.NX > 60 ? 4 : 3);
        s.target.x += m.dx; s.target.y += m.dy; s.target.z = Math.max(WALL_Z + 0.05, s.target.z + m.dz);
        tugUntil = simT + 0.26;
        break;
      }
      case 'flick': {
        const NY = s.NY;
        s.impulse((r, c, v, i3) => {
          const t = r / (NY - 1);
          v[i3 + 2] += 3.2 * t * t * (1 + 0.25 * Math.sin(c * 0.33));
          v[i3 + 1] += 1.4 * t * t * t;
        });
        break;
      }
      case 'calm': {
        // "Pause motion": no breeze, extra damping, so the cloth comes to rest and the page can sleep
        reduced = m.on; breeze = 0; s.setWind(simT, 0);
        s.drift = !m.on; s.extraDamp = m.on ? 2.4 : 0;
        break;
      }
      case 'fabric': {
        s.setFabric(FABRICS[m.fabric]);
        const NY = s.NY;
        // A small sway so the new fabric shows its character straight away
        if (m.sway) s.impulse((r, c, v, i3) => { const t = r / (NY - 1); v[i3] += 0.9 * t * t; v[i3 + 2] += 0.5 * t * Math.sin(c * 0.2); });
        break;
      }
    }
  };
}
