// The run itself. GPS is simulated: the runner follows the real route at your pace, slowed by the real hills.
import { clamp, decode, cumulative, pointAt, bearing, turn, gradeAt, gradeFactor, sample, climb, lerp } from './geo.js';
import { BASE_PACE } from './router.js';
import { LOOPS } from './places.js';

const BUCKET = 25; // metres per pace sample

export class Run {
  constructor({ route, pace = BASE_PACE, to = '', from = '', title = '' }) {
    const pts = decode(route.line), cum = cumulative(pts);
    Object.assign(this, { route, pts, cum, total: cum.at(-1), ele: route.ele, base: pace, to, from, title, t: 0, d: 0, paces: [], splits: [], up: 0, now: pace, startedAt: Date.now(), kmAt: 0, kmM: 0, seed: Math.random() * 900 });
    this.avgPlan = pace * 1.07;
  }
  speedPace(d) {
    const wobble = 1 + .035 * Math.sin((d + this.seed) / 170) + .022 * Math.sin((d + this.seed) / 61);
    const warm = 1 + .16 * Math.exp(-d / 90), kick = 1 - .07 * clamp((d - this.total + 500) / 500, 0, 1);
    return this.base * gradeFactor(gradeAt(this.ele, this.total, d)) * wobble * warm * kick;
  }
  /** Move on by dt seconds. Returns the split that was just completed, if any. */
  advance(dt) {
    let left = dt, hit = null;
    while (left > 0 && this.d < this.total) {
      const step = Math.min(left, 1), p = this.speedPace(this.d);
      this.now += (p - this.now) * Math.min(1, step / 6);
      this.d = Math.min(this.total, this.d + (step * 1000) / this.now); this.t += step; left -= step;
      const b = Math.floor(this.d / BUCKET); for (let i = this.paces.length; i <= b; i++) this.paces.push(Math.round(this.now));
      if (this.d - this.kmM >= 1000) hit = this.split(this.kmM + 1000);
    }
    return hit;
  }
  split(end, part) {
    const s = { pace: ((this.t - this.kmAt) / (end - this.kmM)) * 1000, up: sample(this.ele, end, this.total) - sample(this.ele, this.kmM, this.total), ...(part ? { part } : {}) };
    this.splits.push(s); this.kmAt = this.t; this.kmM = end;
    return s;
  }
  get avg() { return this.d > 20 ? (this.t / this.d) * 1000 : 0; }
  get climbed() { const n = Math.max(2, Math.ceil((this.d / this.total) * this.ele.length)); return climb(this.ele.slice(0, n)).up; }
  paceAt(m) { return this.paces[clamp(Math.floor(m / BUCKET), 0, this.paces.length - 1)] || this.base; }
  at(d = this.d) { return pointAt(this.pts, this.cum, d); }
  heading(d = this.d) { const a = Math.min(d, this.total - 8); return bearing(this.at(a), this.at(Math.min(this.total, a + 28))); }

  /** What gets saved. */
  record() {
    const rest = this.d - this.kmM;
    if (rest > 120) this.split(this.d, (rest / 1000).toFixed(1));
    const part = clamp(this.d / this.total, 0, 1), done = part > .995;
    return {
      id: 'r' + Date.now().toString(36), title: this.title, from: this.from, to: this.to, at: this.startedAt,
      dist: Math.round(this.d), time: Math.round(this.t), up: this.climbed,
      line: this.route.line, part, total: this.total,
      ele: done ? this.ele : this.ele.slice(0, Math.max(2, Math.ceil(part * this.ele.length))),
      paces: this.paces, splits: this.splits,
    };
  }
}

/* ---------- turn-by-turn ---------- */
const ICON = { 9: 'turn_slight_right', 10: 'turn_right', 11: 'turn_sharp_right', 12: 'u_turn_left', 13: 'u_turn_left', 14: 'turn_sharp_left', 15: 'turn_left', 16: 'turn_slight_left', 18: 'turn_slight_right', 19: 'turn_slight_left', 20: 'turn_slight_right', 21: 'turn_slight_left', 23: 'turn_slight_right', 24: 'turn_slight_left', 4: 'flag_f', 5: 'flag_f', 6: 'flag_f' };
const short = (s) => s.replace(/\bRoad\b/, 'Rd').replace(/\bAvenue\b/, 'Ave').replace(/\bStreet\b/, 'St');
/** Keeps the turns worth calling out: a crossing between two footpaths isn't one. */
export function turns(steps, to) {
  const out = [];
  steps.forEach((s, i) => {
    if (!ICON[s.type]) return;
    const end = s.type >= 4 && s.type <= 6, next = steps[i + 1];
    if (!end && !s.street && next && next.m - s.m < 45) return;
    const prev = out.at(-1);
    if (!end && prev && s.m - prev.m < 18) { prev.street = short(s.street) || prev.street; return; }
    out.push({ m: s.m, icon: ICON[s.type], street: end ? to || 'Finish' : short(s.street) || 'Footpath', end });
  });
  return out;
}

/* ---------- track record ---------- */
const KEY = 'stride-runs';
export const store = {
  saved() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } },
  add(r) { try { localStorage.setItem(KEY, JSON.stringify([r, ...this.saved()].slice(0, 20))); return true; } catch { mem.unshift(r); return false; } },
  remove(id) { try { localStorage.setItem(KEY, JSON.stringify(this.saved().filter((r) => r.id !== id))); } catch {} },
};
const mem = [];
let samples = null;
/** Sample history, so the record isn't empty on a first visit. Real routes, made-up runs. */
export function history(loops) {
  samples ||= [['lake', 1, 6, 12, 338], ['easy', 3, 18, 5, 352], ['stadium', 5, 6, 30, 344], ['kiyovu', 9, 7, 2, 366], ['easy', 12, 17, 48, 358]].map(([id, ago, h, m, pace], i) => {
    const run = new Run({ route: loops[id], pace }); run.seed = i * 131;
    while (run.d < run.total) run.advance(5);
    const d = new Date(); d.setDate(d.getDate() - ago); d.setHours(h, m, 0, 0);
    return { ...run.record(), id: 's' + i, at: d.getTime(), title: LOOPS.find((l) => l.id === id).name, from: 'Kimihurura', to: 'Kimihurura', sample: true };
  });
  return [...mem, ...store.saved(), ...samples].sort((a, b) => b.at - a.at);
}

/* ---------- camera ---------- */
/** Follows the runner with a lag, so corners swing instead of snapping. */
export class Chase {
  constructor(map) { this.map = map; this.b = null; }
  reset() { const m = this.map, c = m.getCenter(); this.from = { lng: c.lng, lat: c.lat, zoom: m.getZoom(), pitch: m.getPitch(), bearing: m.getBearing() }; this.k = 0; if (this.b === null) this.b = this.from.bearing; }
  /** y: where the runner should sit, in px below the middle of the map. */
  step(dt, at, heading, y, { zoom = 16.9, pitch = 56, ease = 1 } = {}) {
    this.b = (this.b + turn(this.b, heading) * (1 - Math.exp(-dt * 2.6 * ease)) + 360) % 360;
    this.k = Math.min(1, this.k + dt / 1.5);
    const e = this.k < 1 ? 1 - (1 - this.k) ** 4 : 1, f = this.from;
    // easeTo with an offset keeps the runner at exactly y, even with the map tilted
    this.map.easeTo({ center: [lerp(f.lng, at[0], e), lerp(f.lat, at[1], e)], zoom: lerp(f.zoom, zoom, e), pitch: lerp(f.pitch, pitch, e), bearing: f.bearing + turn(f.bearing, this.b) * e, offset: [0, y * e], duration: 0 });
  }
}
