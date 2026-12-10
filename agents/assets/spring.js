// @ts-check
// Damped spring sampled into a CSS linear() easing. Mass-aware: a = (k(1 - x) - c v) / m.
// Isomorphic: the build uses it to bake springs into CSS, the pages use it at runtime.

/** @param {number} k stiffness @param {number} c damping @param {number} [m] mass */
export function springCurve(k, c, m = 1) {
  let x = 0, v = 0, t = 0;
  const dt = 1 / 240, pts = [0];
  while (t < 3) {
    for (let i = 0; i < 4; i++) { v += ((k * (1 - x) - c * v) / m) * dt; x += v * dt; t += dt; }
    pts.push(x);
    if (Math.abs(1 - x) < 0.001 && Math.abs(v) < 0.01) break;
  }
  const n = Math.max(1, Math.floor(pts.length / 48)), out = [];
  for (let i = 0; i < pts.length; i += n) out.push(+pts[i].toFixed(4));
  out.push(1);
  return { easing: `linear(${out.join(', ')})`, ms: Math.round(t * 1000) };
}
