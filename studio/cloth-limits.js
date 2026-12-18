// Keep the sample on the rail and make each pull feasible for a hanging sheet.
// Distances are in metres. Update the particle history with each correction
// so the position solver doesn't turn a restraint into a new impulse.
export function constrainCloth(sheet, dt) {
  const { NX: w, NY: h, pos: p, prev: old, vel, ringIdx, ringHome, d } = sheet;
  const clamp = (a, b, c) => Math.max(b, Math.min(c, a));
  const relax = sheet.grabbing ? 0.00045 : 0.0013;
  for (let j = 0; j < ringIdx.length; j++) {
    const k = 3 * ringIdx[j];
    p[k] = ringHome[j] + clamp(p[k] - ringHome[j], -0.028, 0.028) * 0.97;
  }
  sheet.header();
  for (let row = 1; row < h; row++) {
    const depth = row / (h - 1);
    const reach = depth * 0.57;
    for (let col = 0; col < w; col++) {
      const k = 3 * (row * w + col),
        above = k - 3 * w;
      const restX = p[col * 3],
        restY = p[1] - row * d;
      let x = p[k] + (restX - p[k]) * relax;
      let y = p[k + 1] + (restY - p[k + 1]) * relax;
      let z = p[k + 2] + (p[col * 3 + 2] - p[k + 2]) * relax * 0.65;
      // Preserve the ordering of neighbouring warp and weft threads.
      x = clamp(x, restX - reach, restX + reach);
      x = clamp(x, p[above] - 0.65 * d, p[above] + 0.65 * d);
      y = clamp(y, p[above + 1] - 1.035 * d, p[above + 1] - 0.55 * d);
      if (col) {
        x = clamp(x, p[k - 3] + d * 0.39, p[k - 3] + d * 1.05);
        y = clamp(y, p[k - 2] - 0.31 * d, p[k - 2] + 0.31 * d);
      }
      z = clamp(z, -0.12, 0.49);
      p[k] = x;
      p[k + 1] = y;
      p[k + 2] = z;
      for (let a = k; a < k + 3; a++) vel[a] = clamp((p[a] - old[a]) / dt, -2.7, 2.7);
    }
  }
}
export function boundPull(sheet) {
  const { pos, grabIdx, grabW, target } = sheet;
  if (!sheet.grabbing || !grabIdx.length) return;
  const id = grabIdx[grabW.indexOf(1)];
  if (id === undefined) return;
  const row = Math.floor(id / sheet.NX),
    col = id % sheet.NX;
  const length = row * sheet.d;
  const cx = pos[3 * col];
  const dx = Math.min(0.48, length * 0.41);
  target.x = Math.max(cx - dx, Math.min(cx + dx, target.x));
  target.y = Math.min(-0.046 - length * 0.75, Math.max(-0.046 - length * 1.01, target.y));
  target.z = Math.min(0.41, Math.max(-0.04, target.z));
}
