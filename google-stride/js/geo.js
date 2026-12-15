// Geometry, elevation and the running-pace model. Pure functions: the bake script and the browser share them.
const R = 6371008.8, rad = Math.PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Metres between two [lng, lat] points. */
export function dist(a, b) {
  const dLat = (b[1] - a[1]) * rad, dLng = (b[0] - a[0]) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
/** Compass bearing from a to b, 0–360. */
export function bearing(a, b) {
  const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad);
  const x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
/** Shortest signed turn from a to b, in degrees. */
export const turn = (a, b) => ((b - a + 540) % 360) - 180;

export function decode(str, precision = 6) {
  const f = 10 ** precision, out = [];
  let i = 0, lat = 0, lng = 0;
  while (i < str.length) {
    for (const k of [0, 1]) {
      let b, shift = 0, res = 0;
      do { b = str.charCodeAt(i++) - 63; res |= (b & 31) << shift; shift += 5; } while (b >= 32);
      const d = res & 1 ? ~(res >> 1) : res >> 1;
      if (k) lng += d; else lat += d;
    }
    out.push([lng / f, lat / f]);
  }
  return out;
}
export function encode(pts, precision = 6) {
  const f = 10 ** precision;
  let out = '', pLat = 0, pLng = 0;
  const enc = (n) => { let v = n < 0 ? ~(n << 1) : n << 1; while (v >= 32) { out += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } out += String.fromCharCode(v + 63); };
  for (const [lng, lat] of pts) { const a = Math.round(lat * f), b = Math.round(lng * f); enc(a - pLat); enc(b - pLng); pLat = a; pLng = b; }
  return out;
}

/** Running distance at every vertex. */
export function cumulative(pts) {
  const c = [0];
  for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1], pts[i]));
  return c;
}
/** Index of the segment that holds distance m. */
export function segmentAt(cum, m) {
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= m) lo = mid; else hi = mid; }
  return lo;
}
export function pointAt(pts, cum, m) {
  const d = clamp(m, 0, cum.at(-1)), i = segmentAt(cum, d), L = cum[i + 1] - cum[i] || 1, t = (d - cum[i]) / L;
  return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)];
}
/** Part of a line between two distances. */
export function slice(pts, cum, from, to) {
  const out = [pointAt(pts, cum, from)];
  for (let i = segmentAt(cum, from) + 1; i < pts.length && cum[i] < to; i++) if (cum[i] > from) out.push(pts[i]);
  out.push(pointAt(pts, cum, to));
  return out;
}

export const STEP = 25; // metres between elevation samples
/** Value of an evenly spaced series at distance m. */
export function sample(series, m, total) {
  const x = clamp(m / total, 0, 1) * (series.length - 1), i = Math.min(series.length - 2, Math.floor(x));
  return lerp(series[i], series[i + 1], x - i);
}
/** Satellite heights are noisy: average over about 150 m before measuring climbs. */
export function smooth(a, w = 3) {
  return a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(a.length - 1, i + w); j++) { s += a[j]; n++; } return +(s / n).toFixed(1); });
}
/** Climb and descent, ignoring wobbles under 2 m. */
export function climb(ele) {
  let up = 0, down = 0, ref = ele[0];
  for (const e of ele) { if (e - ref > 2) { up += e - ref; ref = e; } else if (ref - e > 2) { down += ref - e; ref = e; } }
  return { up: Math.round(up), down: Math.round(down) };
}
/**
 * How much slower (or faster) a grade makes a runner. Uphill follows Minetti's energy cost of running (2002);
 * downhill gains are halved, because people brake.
 */
export function gradeFactor(g) {
  const i = clamp(g, -0.25, 0.25);
  const f = (155.4 * i ** 5 - 30.4 * i ** 4 - 43.3 * i ** 3 + 46.3 * i ** 2 + 19.5 * i + 3.6) / 3.6;
  return f >= 1 ? f : 1 - (1 - f) * 0.5;
}
/** Grade at distance m, measured over 100 m. */
export function gradeAt(ele, total, m) {
  const a = clamp(m - 50, 0, total), b = clamp(m + 50, 0, total);
  return b > a ? (sample(ele, b, total) - sample(ele, a, total)) / (b - a) : 0;
}
/** Seconds to run a route at a flat pace (seconds per km), hills included. */
export function runTime(ele, total, pace) {
  let t = 0; const n = Math.max(1, Math.round(total / 50)), d = total / n;
  for (let i = 0; i < n; i++) t += (d / 1000) * pace * gradeFactor(gradeAt(ele, total, (i + .5) * d));
  return t;
}
export function bounds(pts) {
  let [w, s, e, n] = [180, 90, -180, -90];
  for (const [x, y] of pts) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  return [[w, s], [e, n]];
}
