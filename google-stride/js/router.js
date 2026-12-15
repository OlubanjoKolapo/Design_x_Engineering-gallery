// Routes come from Valhalla (OpenStreetMap data). Popular ones are baked into data/routes.json; the rest are fetched live.
import { decode, encode, cumulative, smooth, climb, runTime, STEP } from './geo.js';

const API = 'https://valhalla1.openstreetmap.de';
export const BASE_PACE = 345; // 5:45 per km on the flat

const call = async (path, body, signal) => {
  const r = await fetch(`${API}/${path}?json=${encodeURIComponent(JSON.stringify(body))}`, { signal });
  if (!r.ok) throw new Error(`Routing failed (${r.status})`);
  return r.json();
};

/** Evenly spaced, smoothed heights along a line. */
async function heights(pts, total, signal) {
  const res = Math.max(STEP, Math.ceil(total / 900));
  const h = await call('height', { range: false, resample_distance: res, encoded_polyline: encode(pts), shape_format: 'polyline6' }, signal);
  return smooth(h.height.map((v) => v ?? 0));
}

function shape(trip, mode) {
  const legs = trip.legs, pts = [], steps = [];
  let base = 0;
  for (const leg of legs) {
    const p = decode(leg.shape), cum = cumulative(p);
    for (const m of leg.maneuvers) {
      const last = leg === legs.at(-1);
      if (m.type >= 4 && m.type <= 6 && !last) continue;       // arriving at a waypoint isn't an arrival
      if (m.type >= 1 && m.type <= 3 && base > 0) continue;
      steps.push({ m: Math.round(base + cum[m.begin_shape_index]), type: m.type, street: (m.street_names || []).find((n) => /^K[NGK] /.test(n)) || (m.street_names || [])[0] || '', text: m.instruction });
    }
    pts.push(...(pts.length ? p.slice(1) : p));
    base += cum.at(-1);
  }
  return { mode, dist: Math.round(base), time: Math.round(trip.summary.time), line: encode(pts), steps };
}

const COSTING = { drive: 'auto', moto: 'motorcycle', walk: 'pedestrian', run: 'pedestrian' };

/** @returns routes for one mode, best first. Running returns the quickest and, when it differs, the flattest. */
export async function fetchRoutes(points, mode, signal) {
  const locations = points.map(([lon, lat], i) => ({ lon, lat, type: i && i < points.length - 1 ? 'through' : 'break' }));
  const body = (use_hills, alternates) => ({ locations, costing: COSTING[mode], units: 'kilometers', alternates, ...(COSTING[mode] === 'pedestrian' ? { costing_options: { pedestrian: { use_hills, walkway_factor: .9 } } } : {}) });
  if (mode !== 'run') {
    const j = await call('route', body(.5, 0), signal);
    const r = shape(j.trip, mode);
    if (mode === 'walk') { r.ele = await heights(decode(r.line), r.dist, signal); Object.assign(r, climb(r.ele)); }
    return [r];
  }
  const alt = points.length === 2 ? 2 : 0;
  const found = await Promise.all([body(.5, alt), body(0, alt)].map((b) => call('route', b, signal)));
  const trips = found.flatMap((j) => [j.trip, ...(j.alternates || []).map((a) => a.trip)]);
  const seen = new Set(), all = [];
  for (const t of trips) {
    const r = shape(t, 'run');
    if (seen.has(r.line)) continue;
    seen.add(r.line);
    r.ele = await heights(decode(r.line), r.dist, signal);
    Object.assign(r, climb(r.ele));
    r.time = Math.round(runTime(r.ele, r.dist, BASE_PACE));
    all.push(r);
  }
  all.sort((a, b) => a.time - b.time);
  const quick = { ...all[0], label: 'Quickest' };
  const flat = all.slice(1).filter((r) => r.up <= quick.up - 8 && r.dist < quick.dist * 1.35).sort((a, b) => a.up - b.up)[0];
  const other = flat ? { ...flat, label: 'Flatter' } : all[1] && Math.abs(all[1].dist - quick.dist) > 60 ? { ...all[1], label: 'Another way' } : null;
  return other ? [quick, other] : [quick];
}
