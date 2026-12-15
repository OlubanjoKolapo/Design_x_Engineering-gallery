// One frame loop for every spring. Springs keep their velocity when they're redirected, so nothing ever restarts.
export const still = matchMedia('(prefers-reduced-motion: reduce)');
/** How much the phone frame is scaled on a computer. Finger distances are divided by it, so drags follow the pointer exactly. */
export const view = { get k() { return window.__k || 1; } };

const jobs = new Set();
let raf = 0, last = 0;
function tick(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
  last = now;
  for (const j of [...jobs]) if (j(dt, now) === false) jobs.delete(j);
  raf = jobs.size ? requestAnimationFrame(tick) : 0;
}
/** Run fn(dt) every frame until it returns false. Returns a stop function. */
export function frame(fn) {
  jobs.add(fn);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  return () => jobs.delete(fn);
}

export class Spring {
  /** response: seconds to get there. damping: 1 settles without overshoot, lower bounces. */
  constructor(x, { response = .42, damping = 1, eps = .01, onChange, onRest } = {}) {
    Object.assign(this, { x, t: x, v: 0, eps, onChange, onRest, busy: false });
    this.tune(response, damping);
  }
  tune(response, damping = 1) { const w = 2 * Math.PI / response; this.k = w * w; this.c = 2 * damping * w; return this; }
  /** Go to t, optionally with a starting velocity (units per second). */
  to(t, v) {
    this.t = t;
    if (v !== undefined) this.v = v;
    if (still.matches) return this.jump(t);
    if (!this.busy) { this.busy = true; frame((dt) => this.step(dt)); }
    return this;
  }
  jump(x) { this.x = this.t = x; this.v = 0; this.onChange?.(x); if (!this.busy) this.onRest?.(x); return this; }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (this.k * (this.t - this.x) - this.c * this.v) * h; this.x += this.v * h; }
    const done = Math.abs(this.t - this.x) < this.eps && Math.abs(this.v) < this.eps * 20;
    if (done) { this.x = this.t; this.v = 0; this.busy = false; }
    this.onChange?.(this.x);
    if (done) { this.onRest?.(this.x); return false; }
  }
}

/** The same spring sampled into a CSS easing, for transitions that never need interrupting. */
export function springEase(response, damping) {
  const w = 2 * Math.PI / response, k = w * w, c = 2 * damping * w, pts = [];
  let x = 0, v = 0, t = 0;
  while (t < 2) { for (let i = 0; i < 4; i++) { v += (k * (1 - x) - c * v) / 240; x += v / 240; t += 1 / 240; } pts.push(+x.toFixed(4)); if (Math.abs(1 - x) < .001 && Math.abs(v) < .02) break; }
  return { easing: `linear(0, ${pts.join(', ')}, 1)`, ms: Math.round(t * 1000) };
}
export const EASE = springEase(.42, 1), POP = springEase(.45, .68);
