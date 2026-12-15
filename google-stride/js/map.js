// The map: real Kigali, OpenStreetMap vector tiles, styled to Google Maps' dark palette.
import * as maplibregl from '../vendor/maplibre/maplibre-gl.mjs';
import { PATHS } from './icons.js';
import { frame, still } from './spring.js';
import { bounds, decode, cumulative, pointAt, slice, clamp, lerp, turn } from './geo.js';
import { START } from './places.js';

const C = { land: '#1b2a3f', road: '#3f5a77', minor: '#33495f', campus: '#32384e', park: '#16393f', water: '#0f1c2c', building: '#213e6a', label: '#d3dbe4', sub: '#93a3b5' };
export const FONT = ['Google Sans'], FONT_M = ['Google Sans Medium', 'Google Sans'];

/** Run colours: steady blue, through teal, to volt when you're flying. t is 0–1. */
const RAMP = [[70, 130, 255], [64, 200, 224], [200, 245, 96]];
export function paceColor(t) {
  const x = clamp(t, 0, 1) * 2, i = Math.min(1, Math.floor(x)), f = x - i;
  return `rgb(${RAMP[i].map((v, k) => Math.round(lerp(v, RAMP[i + 1][k], f))).join(',')})`;
}
/** Pace (s/km) to 0–1, centred on the runner's own average. */
export const paceT = (pace, avg) => clamp(.5 + (avg - pace) / (avg * .4), 0, 1);

const w = (...s) => ['interpolate', ['exponential', 1.6], ['zoom'], ...s];
const road = (id, classes, color, width, minzoom = 5) => ({
  id, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom,
  filter: ['match', ['get', 'class'], classes, true, false],
  layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width },
});

const POI = {
  food: { color: '#e8894a', label: '#f0a878', icon: 'restaurant', match: ['restaurant', 'fast_food', 'bar', 'beer', 'food_court'] },
  coffee: { color: '#e8894a', label: '#f0a878', icon: 'local_cafe', match: ['cafe', 'bakery', 'ice_cream'] },
  hotel: { color: '#e48ab4', label: '#f0a6c8', icon: 'hotel', match: ['lodging'] },
  shop: { color: '#5b9bf5', label: '#9cc3ff', icon: 'shopping_bag', match: ['shop', 'clothing_store', 'mall', 'furniture'] },
  grocery: { color: '#5b9bf5', label: '#9cc3ff', icon: 'shopping_cart', match: ['grocery', 'supermarket', 'marketplace'] },
  park: { color: '#63b78b', label: '#8fd3ae', icon: 'park', match: ['park', 'garden', 'golf', 'zoo', 'campsite'] },
  sport: { color: '#63b78b', label: '#8fd3ae', icon: 'stadium', match: ['stadium', 'pitch', 'swimming', 'sports_centre'] },
  school: { color: '#8ea2b6', label: '#b6c5d4', icon: 'school', match: ['school', 'college', 'library'] },
  church: { color: '#8ea2b6', label: '#b6c5d4', icon: 'church', match: ['place_of_worship'] },
  health: { color: '#e57f7a', label: '#f2aaa5', icon: 'local_hospital', match: ['hospital', 'doctors', 'pharmacy'] },
  bank: { color: '#8ea2b6', label: '#b6c5d4', icon: 'account_balance', match: ['bank', 'town_hall', 'museum'] },
  art: { color: '#4fb3bf', label: '#8fd9e2', icon: 'palette', match: ['art_gallery', 'attraction', 'cinema', 'theatre', 'music'] },
};
export const POI_GROUPS = { Restaurants: ['food', 'coffee'], Hotels: ['hotel'], Shopping: ['shop'], Groceries: ['grocery'], Coffee: ['coffee'] };
const poiCase = (key, other) => ['match', ['get', 'class'], ...Object.values(POI).flatMap((p) => [p.match, key(p)]), other];
export const poiKind = (cls) => Object.keys(POI).find((k) => POI[k].match.includes(cls));
export const poiIcon = (cls) => POI[poiKind(cls)]?.icon || 'location_on';

const style = {
  version: 8,
  sources: {
    osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    route: geo(), alt: geo(), dots: geo(), trail: { ...geo(), lineMetrics: true }, aura: { ...geo(), lineMetrics: true }, all: geo(), pinned: geo(),
  },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': C.land } },
    { id: 'green', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['wood', 'grass', 'wetland'], true, false], paint: { 'fill-color': C.park, 'fill-opacity': .55 } },
    { id: 'campus', type: 'fill', source: 'osm', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['school', 'university', 'college', 'hospital', 'commercial', 'industrial', 'military', 'retail', 'stadium'], true, false], paint: { 'fill-color': C.campus } },
    { id: 'park', type: 'fill', source: 'osm', 'source-layer': 'park', paint: { 'fill-color': C.park } },
    { id: 'pitch', type: 'fill', source: 'osm', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['pitch', 'playground', 'cemetery'], true, false], paint: { 'fill-color': '#1b464a' } },
    { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', paint: { 'fill-color': C.water } },
    { id: 'river', type: 'line', source: 'osm', 'source-layer': 'waterway', minzoom: 12, paint: { 'line-color': C.water, 'line-width': 1.4 } },
    { id: 'building', type: 'fill', source: 'osm', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': C.building, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15.2, .8] } },
    { ...road('path', ['path', 'track'], '#34495f', w(14, .6, 18, 3), 14), layout: { 'line-cap': 'round' } },
    road('service', ['service'], C.minor, w(14, .6, 18, 7), 14),
    road('minor', ['minor'], C.minor, w(12, .5, 15, 2.6, 18, 13), 12),
    road('tertiary', ['tertiary', 'secondary'], C.road, w(10, .7, 14, 3, 18, 18), 10),
    road('major', ['primary', 'trunk', 'motorway'], C.road, w(8, .8, 13, 3.4, 18, 24)),
    { id: 'building-3d', type: 'fill-extrusion', source: 'osm', 'source-layer': 'building', minzoom: 15, layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': '#26487a', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 4], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': .62, 'fill-extrusion-vertical-gradient': true } },

    { id: 'all-glow', type: 'line', source: 'all', layout: { 'line-join': 'round' }, paint: { 'line-color': '#40c8e0', 'line-width': 12, 'line-blur': 12, 'line-opacity': .28 } },
    { id: 'all', type: 'line', source: 'all', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#7fe3ee', 'line-width': 2.6, 'line-opacity': .85 } },
    { id: 'alt', type: 'line', source: 'alt', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#61758d', 'line-width': w(11, 4, 18, 11) } },
    { id: 'alt-hit', type: 'line', source: 'alt', paint: { 'line-color': '#000', 'line-opacity': .01, 'line-width': 28 } },
    { id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#0e1f5c', 'line-width': w(11, 7, 18, 17) } },
    { id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#4a78ff', 'line-width': w(11, 4.6, 18, 12) } },
    { id: 'dots', type: 'circle', source: 'dots', paint: { 'circle-radius': 4.4, 'circle-color': '#4a78ff', 'circle-stroke-width': 1.4, 'circle-stroke-color': '#0e1f5c' } },
    { id: 'trail-glow', type: 'line', source: 'aura', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#40c8e0', 'line-width': w(11, 15, 15, 24, 18, 60), 'line-blur': w(11, 12, 15, 20, 18, 50), 'line-opacity': .62 } },
    { id: 'trail', type: 'line', source: 'trail', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#40c8e0', 'line-width': w(11, 4.6, 18, 12) } },

    { id: 'road-label', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 13.2,
      layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': FONT_M, 'text-size': w(13, 10.5, 18, 14.5), 'symbol-spacing': 320, 'text-max-angle': 32 },
      paint: { 'text-color': C.label, 'text-halo-color': C.land, 'text-halo-width': 1.6 } },
    { id: 'area-label', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 9, maxzoom: 15.6,
      filter: ['match', ['get', 'class'], ['suburb', 'neighbourhood', 'quarter', 'village', 'town', 'city'], true, false],
      layout: { 'text-field': ['upcase', ['coalesce', ['get', 'name:en'], ['get', 'name']]], 'text-font': FONT_M, 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 10, 15, 12.5], 'text-letter-spacing': .09, 'text-max-width': 8, 'text-padding': 14 },
      paint: { 'text-color': C.sub, 'text-halo-color': C.land, 'text-halo-width': 1.4 } },
    { id: 'poi', type: 'symbol', source: 'osm', 'source-layer': 'poi', minzoom: 14,
      filter: ['all', ['has', 'name'], ['<=', ['get', 'rank'], ['step', ['zoom'], 6, 15, 14, 16, 40, 17, 400]], ['!', ['match', ['get', 'class'], ['bus', 'parking', 'entrance', 'atm', 'toilets', 'waste_basket', 'bollard', 'gate', 'office'], true, false]]],
      layout: { 'icon-image': ['concat', 'poi-', poiCase((p) => Object.keys(POI).find((k) => POI[k] === p), 'dot')], 'icon-size': .5, 'icon-anchor': 'bottom', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': FONT_M, 'text-size': 12.5, 'text-variable-anchor': ['left', 'right'], 'text-radial-offset': 1.15, 'text-justify': 'auto', 'text-max-width': 8, 'text-optional': true, 'icon-padding': 6, 'text-padding': 5, 'symbol-sort-key': ['get', 'rank'] },
      paint: { 'text-color': poiCase((p) => p.label, '#b6c5d4'), 'text-halo-color': C.land, 'text-halo-width': 1.5, 'text-translate': [0, -13] } },
    { id: 'pin-label', type: 'symbol', source: 'pinned', // last layer wins the space, so other labels move out of its way
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Google Sans Semibold', 'Google Sans'], 'text-size': 15.5, 'text-variable-anchor': ['left', 'right'], 'text-radial-offset': 1.55, 'text-justify': 'auto', 'text-max-width': 9, 'text-padding': 10 },
      paint: { 'text-color': '#fff', 'text-halo-color': C.land, 'text-halo-width': 1.8, 'text-translate': [0, -28] } },
  ],
};
function geo() { return { type: 'geojson', data: empty() }; }
function empty() { return { type: 'FeatureCollection', features: [] }; }
const lineOf = (pts, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: pts } });

/** Teardrop pins, drawn once. */
function pin(color, icon) {
  const s = 2, W = 30 * s, H = 37 * s, c = new OffscreenCanvas(W, H), g = c.getContext('2d');
  g.scale(s, s); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 4; g.shadowOffsetY = 1.5;
  g.fillStyle = color; g.strokeStyle = '#101a28'; g.lineWidth = 1.4;
  g.beginPath(); g.arc(15, 14.5, 11.5, Math.PI * .82, Math.PI * .18); g.quadraticCurveTo(21.6, 27.5, 15, 34); g.quadraticCurveTo(8.4, 27.5, 4.6, 21.2); g.closePath(); g.fill();
  g.shadowColor = 'transparent'; g.stroke();
  g.fillStyle = '#0d1826';
  if (icon) { g.translate(15 - 7.5, 14.5 - 7.5); g.scale(15 / 960, 15 / 960); g.translate(0, 960); g.fill(new Path2D(PATHS[icon])); } else { g.beginPath(); g.arc(15, 14.5, 4, 0, 7); g.fill(); }
  return g.getImageData(0, 0, W, H);
}

const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };

export class MapView {
  constructor(container) {
    this.map = new maplibregl.Map({
      container, style, center: START.at, zoom: 14.6, minZoom: 9, maxZoom: 19, maxPitch: 66,
      attributionControl: false, pixelRatio: Math.min(devicePixelRatio, 2), fadeDuration: 180, dragRotate: true, pitchWithRotate: true, canvasContextAttributes: { antialias: true },
      maxBounds: [[29.2, -2.75], [30.95, -1.15]], // Kigali and around
    });
    const m = this.map;
    for (const [k, p] of Object.entries(POI)) m.on('style.load', () => m.hasImage('poi-' + k) || m.addImage('poi-' + k, pin(p.color, p.icon), { pixelRatio: 1 }));
    m.on('style.load', () => m.hasImage('poi-dot') || m.addImage('poi-dot', pin('#8ea2b6'), { pixelRatio: 1 }));
    m.on('zoom', () => { if (this.walk && Math.abs(m.getZoom() - this.walk.z) > .12) this.paintDots(); });
    this.ready = new Promise((r) => m.once('load', r));

    this.me = el('me', '<span class="me-pulse"></span><span class="me-cone"></span><span class="me-dot"></span><span class="me-nav"><svg viewBox="0 0 40 40"><path d="M20 5.5 32 33.2c.5 1.2-.7 2.3-1.8 1.7L20 29.4 9.800 34.900c-1.100.600-2.300-.500-1.800-1.700z" fill="#fff"/></svg></span>');
    this.meMarker = new maplibregl.Marker({ element: this.me, rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(START.at).addTo(m);
    this.scrub = new maplibregl.Marker({ element: el('scrub-dot', '<i></i>') }).setLngLat(START.at).addTo(m);
    this.markers = []; this.found = [];
    this.pos = START.at;
  }
  set(id, features) { this.map.getSource(id)?.setData({ type: 'FeatureCollection', features }); }

  /* ---------- pins ---------- */
  drop(at, { label = '' } = {}) {
    this.lift();
    const e = el('pin', `<div class="pin-in"><svg viewBox="0 0 44 58"><path d="M22 56c-1.500 0-2.300-1.100-2.800-2.700C16.600 44.800 2 38 2 22a20 20 0 0 1 40 0c0 16-14.600 22.800-17.200 31.300C24.300 54.900 23.500 56 22 56Z" fill="#ea4335" stroke="#8c1d18" stroke-width="1.500"/><circle cx="22" cy="22" r="7.500" fill="#5c0f0b"/></svg></div><i class="pin-shadow"></i>`);
    this.set('pinned', [{ type: 'Feature', properties: { name: label }, geometry: { type: 'Point', coordinates: at } }]);
    this.pin = new maplibregl.Marker({ element: e, anchor: 'bottom' }).setLngLat(at).addTo(this.map);
  }
  lift() { const p = this.pin; if (!p) return; this.pin = null; this.set('pinned', []); p.getElement().classList.add('gone'); setTimeout(() => p.remove(), 260); }

  flag(at, n) {
    const k = new maplibregl.Marker({ element: el('km', `<b>${n}</b>`), anchor: 'bottom' }).setLngLat(at).addTo(this.map);
    this.markers.push(k);
  }
  clearFlags() { this.markers.forEach((k) => k.remove()); this.markers = []; }

  showFound(list, onPick) {
    this.clearFound();
    this.map.setLayoutProperty('poi', 'visibility', list.length ? 'none' : 'visible');
    list.forEach((p, i) => {
      const e = el('found', `<svg viewBox="0 0 30 38"><path d="M15 36.500c-1 0-1.600-.800-2-2C11.500 29.600 2 25.500 2 15a13 13 0 0 1 26 0c0 10.500-9.500 14.600-11 19.500-.400 1.200-1 2-2 2Z" fill="${POI[p.group]?.color || '#8ea2b6'}"/><g transform="translate(7.500 22.500) scale(.015625)"><path d="${PATHS[p.icon]}" fill="#0d1826"/></g></svg>`);
      e.style.setProperty('--i', Math.min(i, 14)); e.title = p.name;
      e.addEventListener('click', (ev) => { ev.stopPropagation(); onPick(p); });
      this.found.push(new maplibregl.Marker({ element: e, anchor: 'bottom' }).setLngLat(p.at).addTo(this.map));
    });
  }
  clearFound() { if (!this.found.length) return; this.found.forEach((f) => f.remove()); this.found = []; this.map.setLayoutProperty('poi', 'visibility', 'visible'); }
  /** Real places in the loaded tiles, nearest first. */
  nearby(groups) {
    const seen = new Map();
    for (const f of this.map.querySourceFeatures('osm', { sourceLayer: 'poi', filter: ['has', 'name'] })) {
      const group = poiKind(f.properties.class);
      if (!group || (groups && !groups.includes(group)) || f.geometry.type !== 'Point') continue;
      const name = f.properties['name:en'] || f.properties.name, at = f.geometry.coordinates;
      if (!seen.has(name)) seen.set(name, { id: 'osm-' + name, name, at, group, icon: POI[group].icon, kind: (f.properties.subclass || f.properties.class).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), address: 'Kigali', area: 'Kigali', live: true });
    }
    return [...seen.values()];
  }

  /* ---------- routes ---------- */
  clearRoutes() { this.drawing?.(); this.walk = null; for (const s of ['route', 'alt', 'dots', 'trail', 'aura', 'all']) this.set(s, []); this.clearFlags(); this.line = null; }
  /** Draws the chosen route from you to the destination. Running is a solid line; walking keeps Google's dots. */
  showRoute(r, others = [], { animate = true } = {}) {
    this.drawing?.();
    const pts = decode(r.line), cum = cumulative(pts), total = cum.at(-1);
    this.line = { pts, cum, total };
    const walk = r.mode === 'walk'; this.walk = null; this.set('dots', []); this.set('route', []);
    const draw = (upTo) => { if (walk) { this.walk = { pts, cum, upTo }; this.paintDots(); } else this.set('route', [lineOf(slice(pts, cum, 0, upTo))]); };
    this.set('alt', others.map((o) => lineOf(decode(o.line), { i: o.i })));
    if (!animate || still.matches) { draw(total); return; }
    let t = 0;
    this.drawing = frame((dt) => {
      t = Math.min(1, t + dt / .85);
      const e = 1 - (1 - t) ** 3;
      draw(Math.max(2, total * e));
      return t < 1;
    });
  }
  /** Google's walking dots: evenly spaced on screen, so they're laid out again as you zoom. */
  paintDots() {
    const { pts, cum, upTo } = this.walk, z = this.walk.z = this.map.getZoom(), gap = Math.max(upTo / 1500, 13 * 78271.5 / 2 ** z), f = [];
    for (let m = gap; m < upTo; m += gap) f.push({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: pointAt(pts, cum, m) } });
    this.set('dots', f);
  }
  /** The painted trail: one line with a pace gradient along it. colorAt takes metres from the start. */
  paintTrail(pts, cum, upTo, colorAt) {
    if (upTo < 2) return;
    const n = Math.max(2, Math.min(64, Math.ceil(upTo / 50))), stops = [];
    for (let i = 0; i <= n; i++) stops.push(i / n, colorAt((i / n) * upTo));
    const g = ['interpolate', ['linear'], ['line-progress'], ...stops];
    this.set('trail', [lineOf(slice(pts, cum, 0, upTo))]);
    // the glow follows a softened copy of the route: a wide blur folds over itself on sharp corners
    const gap = Math.max(12, upTo / 400), raw = []; for (let m = 0; m < upTo; m += gap) raw.push(pointAt(pts, cum, m)); raw.push(pointAt(pts, cum, upTo));
    this.set('aura', [lineOf(raw.map((p, i) => { const r = Math.min(3, i, raw.length - 1 - i); let x = 0, y = 0; for (let j = i - r; j <= i + r; j++) { x += raw[j][0]; y += raw[j][1]; } return [x / (2 * r + 1), y / (2 * r + 1)]; }))]);
    for (const l of ['trail', 'trail-glow']) this.map.setPaintProperty(l, 'line-gradient', g);
  }
  showAll(lines) { this.set('all', lines.map((l) => lineOf(decode(l)))); }

  /* ---------- camera ---------- */
  fly(at, { zoom = 16, bottom = 0, top = 60, ms = 1100, pitch = 0, bearing = 0 } = {}) {
    this.map.easeTo({ center: at, zoom, pitch, bearing, offset: [0, (top - bottom) / 2], duration: still.matches ? 0 : ms, easing: (t) => 1 - (1 - t) ** 4 });
  }
  fitTo(pts, { bottom, top = 150, side = 48, ms = 1000, live = false, maxZoom = 16.5 }) {
    const H = this.map.getContainer().clientHeight;
    const padding = { top, bottom: Math.min(bottom + 24, H - top - 90), left: side, right: side };
    const cam = this.map.cameraForBounds(bounds(pts), { padding, maxZoom, bearing: 0, pitch: 0 });
    if (!cam) return;
    if (live) this.map.jumpTo({ center: cam.center, zoom: cam.zoom, bearing: 0, pitch: 0 });
    else this.map.easeTo({ center: cam.center, zoom: cam.zoom, bearing: 0, pitch: 0, duration: still.matches ? 0 : ms, easing: (t) => 1 - (1 - t) ** 4 });
  }
  buildings3d(on) { this.map.setLayoutProperty('building-3d', 'visibility', on ? 'visible' : 'none'); this.map.setLayoutProperty('building', 'visibility', on ? 'none' : 'visible'); }

  /* ---------- you ---------- */
  place(at, heading) {
    this.pos = at; this.meMarker.setLngLat(at);
    if (heading !== undefined) this.meMarker.setRotation(heading);
  }
  nav(on) { this.me.classList.toggle('is-nav', on); if (!on) this.meMarker.setRotation(0); }
  scrubTo(at, color) {
    const e = this.scrub.getElement();
    if (!at) { e.classList.remove('on'); return; }
    this.scrub.setLngLat(at); e.classList.add('on'); if (color) e.style.setProperty('--c', color);
  }
}
export { decode, cumulative, pointAt, turn };
