// Turns hand positions into where the bottle should be. Pure logic, no DOM, so it can be checked with made-up hands.
//   Open hand: moving it left and right turns the bottle, up and down tilts it. The hand works like a clutch: the
//   bottle carries on from where it is when the hand appears, so it never jumps.
//   Pinch: bringing thumb and index finger together starts zooming; spreading them zooms in, closing them zooms out.
//   Hold the spread still for a moment (or drop the hand) and turning takes over again, keeping the zoom.
import type { Gesture } from './tracker';

export type Targets = { yaw: number; tilt: number; zoom: number };
export type Mode = 'none' | 'turn' | 'zoom';

const YAW_GAIN = Math.PI * 2.2; // half the frame = a little over a full half turn
const TILT_GAIN = 2.2;
const TILT_MAX = 0.55;
const PINCH_IN = 0.28;
const LOST_MS = 350;
const SETTLE_MS = 900;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export class HandControl {
  mode: Mode = 'none';
  private sx = 0.5;
  private sy = 0.5;
  private ss = 1;
  private ax = 0.5;
  private ay = 0.5;
  private aYaw = 0;
  private aTilt = 0;
  private lostAt = -1;
  private steadyFrom = 0;
  private steadyRef = 0;

  /** Feed one detection. Mutates `t` (the targets the springs follow) and returns the current mode. */
  update(g: Gesture, now: number, t: Targets): Mode {
    if (g.kind === 'none') {
      if (this.mode !== 'none') {
        if (this.lostAt < 0) this.lostAt = now;
        if (now - this.lostAt > LOST_MS) this.mode = 'none';
      }
      if (this.mode === 'none') t.tilt = 0; // settle upright when the hand goes
      return this.mode;
    }
    this.lostAt = -1;
    // Light smoothing on top of the springs: removes landmark jitter without adding lag you can feel
    const first = this.mode === 'none';
    const k = first ? 1 : 0.5;
    this.sx += (g.x - this.sx) * k;
    this.sy += (g.y - this.sy) * k;
    this.ss += (g.spread - this.ss) * (first ? 1 : 0.6);

    if (first) {
      this.mode = 'turn';
      this.anchor(t);
    }
    if (this.mode === 'turn' && this.ss < PINCH_IN) {
      this.mode = 'zoom';
      this.steadyFrom = now;
      this.steadyRef = this.ss;
    }
    if (this.mode === 'turn') {
      t.yaw = this.aYaw + (this.sx - this.ax) * YAW_GAIN;
      t.tilt = clamp(this.aTilt + (this.sy - this.ay) * TILT_GAIN, -TILT_MAX, TILT_MAX);
    } else if (this.mode === 'zoom') {
      t.zoom = smoothstep(0.3, 1.15, this.ss);
      if (Math.abs(this.ss - this.steadyRef) > 0.06) {
        this.steadyRef = this.ss;
        this.steadyFrom = now;
      } else if (this.ss > 0.45 && now - this.steadyFrom > SETTLE_MS) {
        this.mode = 'turn';
        this.anchor(t);
      }
    }
    return this.mode;
  }

  private anchor(t: Targets) {
    this.ax = this.sx;
    this.ay = this.sy;
    this.aYaw = t.yaw;
    this.aTilt = t.tilt;
  }

  reset() {
    this.mode = 'none';
    this.lostAt = -1;
  }
}
