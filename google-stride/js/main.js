// Google Stride: one map, a handful of sheets. State lives here; motion lives in spring.js and sheet.js.
import { MapView, paceColor, paceT, POI_GROUPS, decode, cumulative, pointAt } from './map.js';
import { Sheet } from './sheet.js';
import { Spring, frame, still, view, EASE, POP } from './spring.js';
import { START, PLACES, HOME, LOOPS } from './places.js';
import { fetchRoutes, BASE_PACE } from './router.js';
import { Run, Chase, turns, history, store } from './run.js';
import { understand, listen, canListen } from './ask.js';
import { icon } from './icons.js';
import { clamp, dist, runTime } from './geo.js';
import { $, $$, esc, km, pace, clock, mins, hour, far, day, roll, glyph, hills, paceDial, splitBars, glider, toast, buzz } from './ui.js';

const root = document.documentElement, screen = $('#screen');
for (const [k, e] of [['ease', EASE], ['pop', POP]]) { root.style.setProperty(`--${k}`, e.easing); root.style.setProperty(`--${k}-t`, e.ms + 'ms'); }

const SPARK = '<svg class="spark" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 1.5C12.6 7.7 16.3 11.4 22.5 12 16.3 12.6 12.6 16.3 12 22.5 11.4 16.3 7.7 12.600 1.500 12 7.700 11.400 11.400 7.700 12 1.500Z" fill="currentColor"/></svg>';
const PHOTOS = {
  norrsken: [['cbd', 'Kigali city centre at dusk', 'Adrien K, CC BY 2.0'], ['street', 'A street in the city centre', 'Emmanuelkwizera, CC BY-SA 4.0']],
  nyandungu: [['park', 'A path through the park', 'Aline Ndacyayisenga, CC BY-SA 4.0'], ['parkentry', 'The park entrance', 'Fikiri-jenly, CC0'], ['parksun', 'Sunset in the park', 'Aline Ndacyayisenga, CC BY-SA 4.0']],
  kimironko: [['market', 'Stalls at Kimironko Market', 'François Terrier, CC BY 2.0'], ['bananas', 'Bananas at Kimironko Market', 'François Terrier, CC BY 2.0']],
};
const byId = (id) => PLACES.find((p) => p.id === id);

/* ---------- boot: the map draws its labels with the page's font, so the font has to be there first ---------- */
const params = new URLSearchParams(location.search);
const [baked] = await Promise.all([
  fetch(new URL('../data/routes.json', import.meta.url)).then((r) => r.json()),
  Promise.race([Promise.all([400, 500, 600].map((w) => document.fonts.load(`${w} 14px "Google Sans"`))), new Promise((r) => setTimeout(r, 2500))]),
]);
const map = new MapView($('#map')), gl = map.map;

let state = 'explore', trail = [], place = null, trip = null, run = null, speed = 20, sound = false, myPace = BASE_PACE, newest = null;
const saved = new Set(['nyandungu']);

const H = () => screen.clientHeight, TOP = () => $('#top').offsetTop;
const full = () => H() - TOP() - 8, TAB = () => $('#tabs').offsetHeight, SAFE = () => TAB() - 72;

/* ---------- sheets ---------- */
const MAIN = ['explore', 'you', 'contribute', 'profile'];
let userMoved = false, settling = false, focus = null, lastH = 0;

const setControls = (h) => {
  const c = $('#controls'), lim = H() * .56, o = clamp(1 - (h - lim + 20) / 60, 0, 1);
  const y = `translate3d(0, ${-Math.min(h, lim).toFixed(1)}px, 0)`;
  $('#locate').style.transform = $('#dirBtn').style.transform = $('#credit').style.transform = y;
  c.style.opacity = $('#credit').style.opacity = o; c.inert = o < .4 || !MAIN.includes(state);
};
const setTop = (h) => { $('#top').style.setProperty('--hide', clamp((h - H() * .7) / (H() * .14), 0, 1)); };

/** While a sheet is dragged, the map re-frames under your finger instead of waiting for you to let go. */
function follow(h, dragging) {
  if (userMoved || !(dragging || settling) || h > H() * .74) return;
  if (state === 'place') gl.panBy([0, (h - lastH) / 2], { duration: 0 });
  else if (focus) map.fitTo(focus.pts, { bottom: h, top: focus.top, live: true });
}
const s = {};
const mk = (key, id, snaps, o = {}) => {
  const sh = s[key] = new Sheet($(id), { snaps, ...o, onMove: (h, d) => { if (!s[key]?.shown) return; o.onMove?.(h, d); setControls(h); lastH = h; } });
  const release = sh.release.bind(sh), rest = sh.spring.onRest;
  sh.release = (v) => { settling = true; release(v); };
  sh.spring.onRest = (x) => { if (sh.shown) settling = false; rest(x); };
};
mk('home', '#sheetHome', () => [TAB() + 78, Math.round(H() * .54), full()], { onMove: setTop });
mk('place', '#sheetPlace', () => [168 + SAFE(), Math.min(Math.round(H() * .55), 500), full()], { onDismiss: () => back(), onMove: (h, d) => { setTop(h); follow(h, d); } });
mk('trip', '#sheetTrip', () => [246 + SAFE(), Math.min(438, H() * .6), Math.min(trip?.mode === 'run' ? 616 : 438, full() - 90)], { onDismiss: () => back(), onMove: follow });
mk('run', '#sheetRun', () => [run?.paused && !run.counting ? 192 + SAFE() : 120 + SAFE(), Math.min(540, H() * .64)], { onMove: (h) => { $('#runSide').style.transform = $('#recenter').style.transform = `translate3d(0, ${-h.toFixed(1)}px, 0)`; } });
mk('done', '#sheetDone', () => [244, Math.min(H() * .62, 560), full()], { onMove: follow });
mk('you', '#sheetYou', () => [TAB() + 78, full()], { onMove: setTop });
mk('give', '#sheetGive', () => [TAB() + 78, full()], { onMove: setTop });
mk('me', '#sheetMe', () => [TAB() + 78, full()], { onMove: setTop });
for (const ev of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) gl.on(ev, (e) => { if (!e.originalEvent) return; userMoved = true; if (state === 'run') unfollow(); });

/* ---------- moving between screens ---------- */
const only = (key) => { for (const k in s) if (k !== key) s[k].close(); };
function show(next) {
  state = next; screen.dataset.state = next; userMoved = false; settling = false;
  $('#trip').inert = next !== 'directions';
  for (const id of ['#turns', '#sim', '#runSide']) $(id).inert = next !== 'run';
  $('#tabs').inert = !MAIN.includes(next); $('#top').inert = !MAIN.includes(next) && next !== 'place';
  closeLayers(); map.scrubTo(null);
  if (next !== 'run') { $('#recenter').classList.remove('on'); $('#recenter').inert = true; }
  $('#barText').textContent = next === 'place' ? [place.name, place.address].join(', ') : 'Search here';
}
const go = (fn) => { trail.push(fn); fn(); };
function back() {
  if (state === 'run') return;
  trail.pop();
  const prev = trail.at(-1);
  if (prev) prev(); else explore();
}
function explore({ jump } = {}) {
  const away = ['directions', 'summary', 'profile'].includes(state);
  trail = []; place = trip = focus = null;
  show('explore'); only('home'); s.home.open(0, { jump });
  map.lift(); map.clearRoutes(); map.clearFound(); paintLayers();
  if ($('#chips .on')) renderHome();
  chipOn(null); tabOn('explore');
  if (away) goHome(1100);
}

/* ---------- bottom tabs ---------- */
const TABS = [['explore', 'Explore', 'location_on'], ['you', 'You', 'bookmark'], ['contribute', 'Contribute', 'add_circle']];
$('#tabs').innerHTML = '<i class="tab-pill"></i>' + TABS.map(([id, l, i]) => `<button type="button" data-tab="${id}"><span class="tab-ic">${icon(i, 24, 'line')}${icon(i + '_f', 24, 'solid')}</span>${l}</button>`).join('');
const tabX = new Spring(0, { response: .36, damping: .82, eps: .05, onChange: (x) => { $('.tab-pill').style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`; } });
let tabFirst = true;
function tabOn(id) {
  $$('#tabs button').forEach((b) => { const on = b.dataset.tab === id; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const b = $(`#tabs [data-tab="${id}"]`), x = b.offsetLeft + b.offsetWidth / 2 - 32;
  if (tabFirst) tabX.jump(x); else tabX.to(x);
  tabFirst = false;
}
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; buzz(6); ({ explore, you, contribute })[b.dataset.tab](); });

/* ---------- top bar and floating buttons ---------- */
$('#openSearch').addEventListener('click', () => openFinder());
$('#micBtn').innerHTML = icon('mic'); $('#micBtn').addEventListener('click', () => openAsk({ voice: true }));
$('#barClose').innerHTML = icon('close');
$('#avatarBtn').addEventListener('click', () => profile('record'));
$('#layersBtn').innerHTML = icon('layers', 22); $('#locate').innerHTML = icon('my_location', 22); $('#dirBtn').innerHTML = icon('directions', 26);
$('#locate').addEventListener('click', () => { userMoved = true; map.me.classList.add('ping'); setTimeout(() => map.me.classList.remove('ping'), 900); map.fly(START.at, { zoom: 16, bottom: s.home.shown ? s.home.h : s.place.h, top: 120 }); });
$('#dirBtn').addEventListener('click', () => openFinder('directions'));
$('#compass').addEventListener('click', () => gl.easeTo({ bearing: 0, pitch: 0, duration: still.matches ? 0 : 500 }));
gl.on('rotate', () => { const b = gl.getBearing(); $('#needle').setAttribute('transform', `rotate(${(-b).toFixed(1)} 20 20)`); $('#compass').classList.toggle('on', Math.abs(b) > 1); });

const CHIPS = [['Ask Maps', ''], ['Run', 'directions_run'], ['Home', 'home_f'], ['Restaurants', 'restaurant'], ['Hotels', 'hotel'], ['Shopping', 'shopping_bag'], ['Groceries', 'shopping_cart'], ['Coffee', 'local_cafe']];
$('#chips').innerHTML = CHIPS.map(([l, i]) => `<button type="button" class="chip${i ? '' : ' chip-ask'}" data-chip="${l}">${i ? icon(i, 20) : SPARK}<span>${l}</span></button>`).join('');
const chipOn = (l) => $$('#chips .chip').forEach((c) => c.classList.toggle('on', c.dataset.chip === l));
{ // the chip row scrolls with a mouse too
  const c = $('#chips'); let x = 0, from = 0, down = false, moved = false;
  c.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; x = e.clientX; from = c.scrollLeft; });
  addEventListener('pointermove', (e) => { if (!down) return; if (Math.abs(e.clientX - x) > 5) moved = true; if (moved) c.scrollLeft = from - (e.clientX - x) / view.k; });
  addEventListener('pointerup', () => { down = false; });
  c.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);
}
$('#chips').addEventListener('click', (e) => {
  const c = e.target.closest('[data-chip]'); if (!c) return;
  const l = c.dataset.chip;
  if (l === 'Ask Maps') return openAsk();
  if (l === 'Home') return go(() => openTrip(HOME, 'run'));
  if (c.classList.contains('on')) return explore();
  if (l === 'Run') { if (state !== 'explore') explore(); map.clearFound(); renderHome(); chipOn(l); s.home.open(1); return; }
  category(l);
});
async function category(l) {
  if (state !== 'explore') explore();
  chipOn(l);
  if (gl.getZoom() < 14) goHome(700);
  if (gl.isMoving() || !gl.areTilesLoaded()) { await Promise.race([gl.once('idle'), new Promise((r) => setTimeout(r, 4000))]); if (state !== 'explore') return; } // places only load close up, once the map settles
  const list = map.nearby(POI_GROUPS[l]).map((p) => ({ ...p, m: dist(START.at, p.at) })).sort((a, b) => a.m - b.m)
    .reduce((keep, p) => { if (!keep.some((q) => dist(q.at, p.at) < 110)) keep.push(p); return keep; }, []).slice(0, 16); // one per spot, so the pins don't pile up
  if (!list.length) { chipOn(null); return toast(`No ${l.toLowerCase()} on this part of the map. Move it and try again.`); }
  map.showFound(list, (p) => go(() => openPlace(p)));
  $('#homeBody').innerHTML = `<div class="sheet-head"><h2>${l}</h2><button class="ic soft" data-home type="button" aria-label="Clear">${icon('close', 22)}</button></div><div class="rows">${list.map((p, i) => row(p, `data-found="${i}"`, mins((p.m * 1.3 / 1000) * BASE_PACE))).join('')}</div><p class="fine">Running times here are rough. Open a place for the real route.</p>`;
  $$('[data-found]').forEach((b) => b.addEventListener('click', () => go(() => openPlace(list[+b.dataset.found]))));
  $('[data-home]').addEventListener('click', () => explore());
  s.home.open(1);
  map.fitTo([START.at, ...list.slice(0, 6).map((p) => p.at)], { bottom: s.home.snaps[1], top: TOP() + 120 });
}
const row = (p, attr, end, ic = p.icon) => `<button type="button" class="row" ${attr}><span class="row-ic">${icon(ic, 22)}</span><span class="row-tx"><b>${esc(p.name)}</b><small>${esc(p.kind)}${p.area && !p.live ? ` · ${esc(p.area)}` : ''}</small></span>${end ? `<span class="row-end">${icon('directions_run', 18)}${end}</span>` : ''}</button>`;

/* ---------- home sheet ---------- */
function renderHome() {
  $('#homeBody').innerHTML = `<div class="sheet-head"><h2>${START.area}</h2></div>
    <h3>Runs from here</h3>
    <div class="cards hscroll">${LOOPS.map((l) => { const r = baked.loops[l.id]; return `<button type="button" class="loop" data-loop="${l.id}"><span class="loop-map">${glyph(r.line, 148, { width: 3.2, pad: 26 })}</span><b>${esc(l.name)}</b><small>${km(r.dist)} km · ${climbs(r)}</small></button>`; }).join('')}</div>
    <h3>Places to run to</h3>
    <div class="cards hscroll">${['nyandungu', 'kimironko', 'norrsken'].map((id) => { const p = byId(id), [f, cap] = PHOTOS[id][0]; return `<button type="button" class="spot" data-place="${id}"><img src="img/${f}.webp" alt="${esc(cap)}" loading="lazy" draggable="false" /><b>${esc(p.name)}</b><small>${icon('directions_run', 16)}${mins(baked.to[id].run[0].time)}</small></button>`; }).join('')}</div>
    <p class="fine">An unofficial concept, not made by Google. GPS, sample runs and Ask Maps answers are simulated.</p>
    <p class="fine">Photos: Aline Ndacyayisenga (CC BY-SA 4.0), François Terrier and Adrien K (CC BY 2.0), Wikimedia Commons</p>`;
}
$('#homeBody').addEventListener('click', (e) => {
  const p = e.target.closest('[data-place]'), l = e.target.closest('[data-loop]');
  if (p) go(() => openPlace(byId(p.dataset.place)));
  if (l) go(() => openLoop(LOOPS.find((x) => x.id === l.dataset.loop)));
});

/* ---------- map layers ---------- */
const layer = { runs: false, b3d: false };
$('#layers').innerHTML = [['runs', 'Your runs', 'directions_run'], ['b3d', '3D buildings', 'apartment']].map(([k, l, i]) => `<button type="button" role="switch" aria-checked="false" data-layer="${k}">${icon(i, 22)}<span>${l}</span><i class="sw"></i></button>`).join('');
function closeLayers() { $('#layers').classList.remove('on'); $('#layers').inert = true; $('#layersBtn').setAttribute('aria-expanded', 'false'); }
$('#layersBtn').addEventListener('click', () => { const on = !$('#layers').classList.contains('on'); $('#layers').classList.toggle('on', on); $('#layers').inert = !on; $('#layersBtn').setAttribute('aria-expanded', on); });
const myRuns = () => history(baked.loops);
function paintLayers() { map.showAll(layer.runs ? myRuns().map((r) => r.line) : []); map.buildings3d(layer.b3d); }
$('#layers').addEventListener('click', (e) => {
  const b = e.target.closest('[data-layer]'); if (!b) return;
  const k = b.dataset.layer; layer[k] = !layer[k]; b.setAttribute('aria-checked', layer[k]); buzz(6); paintLayers();
  if (k === 'runs' && layer.runs) map.fitTo(myRuns().flatMap((r) => decode(r.line)), { bottom: s.home.h, top: TOP() + 120 });
  if (k === 'b3d') gl.easeTo({ pitch: layer.b3d ? 55 : 0, zoom: layer.b3d ? Math.max(gl.getZoom(), 16.2) : gl.getZoom(), duration: still.matches ? 0 : 900 });
});

/* ---------- tapping the map ---------- */
gl.on('click', (e) => {
  closeLayers();
  if (state === 'directions') { const a = gl.queryRenderedFeatures(e.point, { layers: ['alt-hit'] })[0]; if (a) { buzz(6); pickRoute(+a.properties.i); } return; }
  if (!['explore', 'place'].includes(state)) return;
  const { x, y } = e.point, f = gl.queryRenderedFeatures([[x - 10, y - 10], [x + 10, y + 10]], { layers: ['poi'] })[0];
  if (!f) { if (state === 'place') back(); return; }
  const name = f.properties['name:en'] || f.properties.name;
  const p = PLACES.find((q) => q.name === name || dist(q.at, f.geometry.coordinates) < 40) || map.nearby().find((q) => q.name === name)
    || { id: 'osm-' + name, name, at: f.geometry.coordinates, icon: 'location_on', kind: (f.properties.subclass || 'place').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), address: 'Kigali', live: true };
  if (state === 'place') trail.pop();
  go(() => openPlace(p));
});
for (const l of ['poi', 'alt-hit']) { gl.on('mouseenter', l, () => { gl.getCanvas().style.cursor = 'pointer'; }); gl.on('mouseleave', l, () => { gl.getCanvas().style.cursor = ''; }); }

/* ---------- search ---------- */
let finderMode = 'place';
$('#finderBack').innerHTML = icon('arrow_back'); $('#qClear').innerHTML = icon('close', 22);
function openFinder(mode = 'place') {
  finderMode = mode; const f = $('#finder'); f.inert = false; f.classList.add('on');
  $('#q').value = ''; $('#q').placeholder = mode === 'directions' ? 'Where to?' : 'Search here';
  findList(''); $('#q').focus({ preventScroll: true });
}
function closeFinder() { const f = $('#finder'); f.classList.remove('on'); $('#q').blur(); f.inert = true; }
const mark = (name, words) => { const w = words.find((x) => name.toLowerCase().includes(x)); if (!w) return esc(name); const i = name.toLowerCase().indexOf(w); return `${esc(name.slice(0, i))}<mark>${esc(name.slice(i, i + w.length))}</mark>${esc(name.slice(i + w.length))}`; };
function findList(q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean), typed = words.length > 0;
  const hit = (p) => words.every((w) => `${p.name} ${p.kind} ${p.live ? '' : p.area} ${(p.aka || []).join(' ')}`.toLowerCase().includes(w));
  const list = typed ? [...PLACES.filter(hit), ...map.nearby().filter((p) => hit(p) && !PLACES.some((x) => x.name === p.name || dist(x.at, p.at) < 40))].slice(0, 12) : PLACES;
  $('#qClear').classList.toggle('on', typed);
  $('#finderList').innerHTML = `${typed ? '' : '<h3>Recent</h3>'}${list.length ? list.map((p, i) => row(p, `data-i="${i}"`, baked.to[p.id] ? mins(baked.to[p.id].run[0].time) : '', typed ? p.icon : 'history').replace(`<b>${esc(p.name)}</b>`, () => `<b>${mark(p.name, words)}</b>`)).join('') : `<p class="empty"><b>Nothing found for “${esc(q.trim())}”</b>This demo covers central Kigali.</p>`}`;
  $$('[data-i]').forEach((b) => b.addEventListener('click', () => { const p = list[+b.dataset.i], mode = finderMode; closeFinder(); go(() => openPlace(p)); if (mode === 'directions') go(() => openTrip(p)); }));
}
$('#q').addEventListener('input', (e) => findList(e.target.value));
$('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-i]')?.click(); });
$('#qClear').addEventListener('click', () => { $('#q').value = ''; findList(''); $('#q').focus(); });
$('#finderBack').addEventListener('click', closeFinder);

/* ---------- routes ---------- */
const cache = new Map();
async function routesTo(p, mode) {
  if (baked.to[p.id]?.[mode]) return baked.to[p.id][mode];
  const key = p.id + mode;
  if (!cache.has(key)) cache.set(key, fetchRoutes([START.at, p.at], mode, AbortSignal.timeout(12000)).catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
}

/* ---------- place ---------- */
function openPlace(p) {
  place = p; focus = trip = null; show('place'); only('place'); map.clearRoutes(); map.clearFound(); tabOn('explore');
  renderPlace(p); s.place.open(1);
  map.drop(p.at, { label: p.name });
  map.fly(p.at, { zoom: 16.2, bottom: s.place.snaps[1], top: TOP() + 60, ms: 1200 });
}
const climbLine = (r) => (r.up ? `${r.up} m up, ${r.down} m down` : `${r.down} m down, all the way there`);
const climbs = (r) => (r.up ? `${r.up} m climb` : 'downhill');
function renderPlace(p) {
  const r = baked.to[p.id]?.run[0], shots = PHOTOS[p.id];
  $('#placeBody').innerHTML = `<div class="sheet-head place-head"><div><h2>${esc(p.name)}</h2><p class="sub">${esc(p.kind)} · ${icon('directions_run', 18)}<span id="pTime">${r ? mins(r.time) : '…'}</span></p></div>
      <div class="head-btns"><button class="ic soft" id="pSave" type="button" aria-pressed="${saved.has(p.id)}" aria-label="Save to Want to go">${icon('bookmark', 22, 'line')}${icon('bookmark_f', 22, 'solid')}</button><button class="ic soft" id="pShare" type="button" aria-label="Copy a link">${icon('share', 21)}</button><button class="ic soft" data-back type="button" aria-label="Close">${icon('close', 22)}</button></div></div>
    <div class="acts hscroll"><button class="btn main" id="pDir" type="button">${icon('directions', 22)}Directions</button><button class="btn" id="pRun" type="button">${icon('directions_run', 22)}Run</button><button class="btn" id="pAsk" type="button">${SPARK}Ask</button></div>
    ${shots ? `<div class="photos hscroll" style="--n:${shots.length}">${shots.map(([f, cap, by]) => `<figure><img src="img/${f}.webp" alt="${esc(cap)}" draggable="false" /><figcaption>${esc(by)}</figcaption></figure>`).join('')}</div>` : ''}
    <button class="onfoot" id="pFoot" type="button"><span class="onfoot-g" id="pGlyph">${r ? glyph(r.line, 64, { width: 3 }) : ''}</span><span class="row-tx"><b id="pDist">${r ? `${km(r.dist)} km run from you` : 'Finding a route…'}</b><small id="pClimb">${r ? climbLine(r) : ''}</small></span>${icon('chevron_right', 24)}</button>
    <p class="fact">${icon('location_on', 22)}<span>${esc(p.address)}</span></p>${p.id === 'norrsken' ? '<p class="fine">Photos show the city centre around it, not the building.</p>' : ''}`;
  $('#pDir').onclick = () => go(() => openTrip(p)); $('#pRun').onclick = $('#pFoot').onclick = () => go(() => openTrip(p, 'run'));
  $('#pAsk').onclick = () => openAsk({ say: `Show me a run to ${p.name}`, place: p });
  $('#pSave').onclick = (e) => { const on = !saved.has(p.id); saved[on ? 'add' : 'delete'](p.id); e.currentTarget.setAttribute('aria-pressed', on); buzz(8); toast(on ? 'Saved to Want to go' : 'Removed from Want to go'); };
  $('#pShare').onclick = async () => {
    const [x, y] = p.at.map((v) => v.toFixed(5));
    try { await navigator.clipboard.writeText(`https://www.openstreetmap.org/?mlat=${y}&mlon=${x}#map=18/${y}/${x}`); toast('Link copied'); } catch { toast('Couldn’t copy the link'); }
  };
  if (r) return;
  routesTo(p, 'run').then(([x]) => {
    if (place !== p || !$('#pTime')) return;
    $('#pTime').textContent = mins(x.time); $('#pGlyph').innerHTML = glyph(x.line, 64, { width: 3 }); $('#pDist').textContent = `${km(x.dist)} km run from you`; $('#pClimb').textContent = climbLine(x);
  }).catch(() => { if (place !== p || !$('#pTime')) return; $('#pTime').textContent = `${far(dist(START.at, p.at))} away`; $('#pDist').textContent = 'No route right now'; $('#pClimb').textContent = 'The routing service didn’t answer'; });
}

/* ---------- directions ---------- */
const MODES = [['drive', 'directions_car', 'Drive'], ['moto', 'two_wheeler', 'Motorcycle'], ['bus', 'directions_bus', 'Bus'], ['run', 'directions_run', 'Run'], ['walk', 'directions_walk', 'Walk']];
const brief = (t) => mins(t).replace(' hr', 'h').replace(/ min$/, t >= 3600 ? '' : ' min');
const openLoop = (l) => openTrip({ id: 'loop-' + l.id, name: l.name, at: START.at, loop: l }, 'run');
async function openTrip(p, mode) {
  place = p.loop ? null : p; mode ||= 'run';
  trip = { p, mode, i: 0, list: [], r: null }; focus = null;
  show('directions'); only('trip'); map.clearFound(); map.clearRoutes(); map.buildings3d(false);
  if (p.loop) map.lift(); else if (!map.pin) map.drop(p.at, { label: p.name });
  $('#tripTo').textContent = p.loop ? `${p.name}, back to start` : p.name;
  renderTrip(); s.trip.open(1);
  await loadMode(mode);
}
function renderTrip() {
  const { p } = trip, known = baked.to[p.id];
  $('#tripBody').innerHTML = `${p.loop ? '' : `<div class="modes" role="radiogroup" aria-label="How to get there">${MODES.map(([m, i, l]) => `<button type="button" role="radio" data-mode="${m}" aria-checked="false" aria-label="${l}">${icon(i, 22)}<span>${m === 'bus' ? '–' : known ? brief(m === 'run' ? runTime(known.run[0].ele, known.run[0].dist, myPace) : known[m][0].time) : ''}</span></button>`).join('')}</div>`}
    <div class="sum"><div><b class="sum-big" id="tTime"></b><small id="tSub">Finding a route…</small></div><div class="sum-r" id="tArrBox" hidden><small>Arrive</small><b id="tArr"></b></div></div>
    <div id="tAlts" class="alts"></div><div id="tHills" class="hill-box"></div>
    <div id="tPace" class="pace-box"><div class="pace-top"><span>Your pace on flat ground</span><b><span id="paceVal"></span> /km</b></div><div id="dial"></div></div>`;
  const modes = $('.modes');
  if (modes) {
    trip.glide = glider(modes);
    modes.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== trip.mode) { buzz(6); loadMode(b.dataset.mode); } });
    modes.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); const i = clamp(MODES.findIndex(([m]) => m === trip.mode) + d, 0, MODES.length - 1); $$('[data-mode]', modes)[i].focus(); loadMode(MODES[i][0]); });
  }
  $('#tripFoot').innerHTML = `<button class="btn main wide" id="tStart" type="button">${icon('navigation_f', 22)}<span>Start</span></button>`;
  $('#tStart').onclick = () => { if (trip.mode === 'run' || trip.mode === 'walk') startRun(); else toast('This concept only tracks runs and walks'); };
  paceDial($('#dial'), { value: myPace, onChange: (v, d) => { myPace = v; roll($('#paceVal'), pace(v), d); tripNumbers(d); } });
  roll($('#paceVal'), pace(myPace));
}
function noRoute(title, why) {
  trip.r = null; focus = null; map.clearRoutes();
  for (const id of ['#tTime', '#tArr']) delete $(id).dataset.v;
  $('#tTime').textContent = title; $('#tSub').textContent = why; $('#tArrBox').hidden = true; $('#tAlts').innerHTML = ''; $('#tHills').innerHTML = ''; $('#tStart').disabled = true;
}
async function loadMode(mode) {
  const mine = trip; trip.mode = mode; trip.i = 0;
  $$('[data-mode]').forEach((b) => { const on = b.dataset.mode === mode; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on) trip.glide?.(b); });
  $('#tStart span').textContent = mode === 'run' ? 'Start run' : mode === 'walk' ? 'Start walk' : 'Start';
  $('#tPace').hidden = mode !== 'run'; if (s.trip.i === 2) s.trip.to(mode === 'run' ? 2 : 1);
  if (mode === 'bus') return noRoute('No bus times', 'Google Maps has them. This demo doesn’t.');
  let list;
  try { list = trip.p.loop ? [baked.loops[trip.p.loop.id]] : await routesTo(trip.p, mode); } catch { if (trip === mine && trip.mode === mode) noRoute('No route found', 'The routing service didn’t answer. Try again in a moment.'); return; }
  if (trip !== mine || trip.mode !== mode || state !== 'directions') return;
  $('#tStart').disabled = false; $('#tArrBox').hidden = false;
  trip.list = list; pickRoute(0, true);
}
function pickRoute(i, fresh) {
  if (!fresh && i === trip.i) return;
  const dir = i > trip.i ? 1 : -1; trip.i = i; const r = trip.r = trip.list[i];
  map.showRoute(r, trip.list.map((x, k) => ({ ...x, i: k })).filter((x) => x.i !== i));
  const alts = $('#tAlts');
  if (fresh) {
    alts.innerHTML = trip.list.length > 1 ? trip.list.map((x, k) => `<button type="button" data-alt="${k}"><b>${x.label}</b><small>${km(x.dist)} km · ${climbs(x)}</small></button>`).join('') : '';
    $$('[data-alt]').forEach((b) => b.addEventListener('click', () => { buzz(6); pickRoute(+b.dataset.alt); }));
    trip.altGlide = trip.list.length > 1 ? glider(alts) : null;
  }
  $$('[data-alt]').forEach((b) => { const on = +b.dataset.alt === i; b.setAttribute('aria-pressed', on); if (on) trip.altGlide?.(b); });
  const box = $('#tHills'); box.innerHTML = '';
  if (r.ele) { const d = document.createElement('div'); box.append(d); const { pts, cum } = map.line; hills(d, { ele: r.ele, total: r.dist, onScrub: (m, c) => map.scrubTo(m === null ? null : pointAt(pts, cum, m), c) }); }
  tripNumbers(dir);
  focus = { pts: trip.list.flatMap((x) => decode(x.line)), top: TOP() + 168 };
  if (fresh) map.fitTo(focus.pts, { bottom: s.trip.snaps[s.trip.i], top: focus.top });
}
function tripNumbers(dir) {
  if (!trip?.r) return;
  const r = trip.r, t = trip.mode === 'run' ? runTime(r.ele, r.dist, myPace) : r.time;
  roll($('#tTime'), mins(t), dir); roll($('#tArr'), hour(new Date(Date.now() + t * 1000)), dir);
  $('#tSub').textContent = r.ele ? `${km(r.dist)} km · ${climbs(r)}` : `${km(r.dist)} km`;
  const chip = $('[data-mode="run"] span'); if (chip && trip.mode === 'run') chip.textContent = brief(t);
}

/* ---------- live run ---------- */
const chase = new Chase(gl);
let following = true, stopLoop = null, list = [], turnAt = -1, prof = null, painted = 0, momentT = 0;
async function startRun() {
  if (!trip?.r) return;
  const { p, r, mode } = trip, h = new Date().getHours(), part = h < 5 ? 'Night' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  run = new Run({ route: r, pace: mode === 'walk' ? 700 : myPace, from: START.area, to: p.loop ? START.area : p.name, title: `${part} ${mode === 'walk' ? 'walk' : 'run'}` });
  Object.assign(run, { place: p, mode, counting: true, paused: true });
  list = turns(r.steps, p.loop ? 'Finish' : p.name); turnAt = -1; following = true; painted = 0; trail = []; focus = null;
  renderRun(); show('run'); only('run'); s.run.open(0);
  map.lift(); map.showRoute({ ...r, mode: 'run' }, [], { animate: false }); map.nav(true); map.buildings3d(true);
  paintTurn(); paintRun(); chase.b = run.heading(0); chase.reset(); map.place(run.at(0), run.heading(0));
  stopLoop?.(); stopLoop = frame(tick);
  const mine = run;
  await countdown(mine);
  if (run !== mine) return;
  run.counting = run.paused = false; run.startedAt = Date.now(); screen.classList.add('live');
}
async function countdown(mine) {
  const c = $('#count'); c.classList.add('on');
  for (const n of ['3', '2', '1', 'Go']) {
    c.innerHTML = `<b>${n}</b>`; buzz(n === 'Go' ? [30, 40, 60] : 20);
    if (!still.matches) $('b', c).animate([{ transform: 'scale(1.6)', opacity: 0, filter: 'blur(10px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0)' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    await new Promise((r) => setTimeout(r, n === 'Go' ? 460 : 760));
    if (run !== mine) break;
  }
  c.classList.remove('on');
}
function tick(dt) {
  if (!run || state !== 'run') return false;
  if (!run.paused) {
    const hit = run.advance(dt * speed);
    if (hit) split(run.splits.length, hit);
    map.place(run.at(), run.heading());
    const now = performance.now();
    if (now - painted > 80) { painted = now; map.paintTrail(run.pts, run.cum, run.d, (m) => paceColor(paceT(run.paceAt(m), run.avgPlan))); paintRun(); paintTurn(); }
    if (run.d >= run.total) { finish(); return false; }
  }
  if (following) { const top = 170, y = top + (H() - s.run.h - top) * .7 - H() / 2; chase.step(dt, run.at(), run.heading(), y, { ease: run.paused ? 1 : clamp(speed / 12, 1, 2.4) }); }
}
function unfollow() { if (!following) return; following = false; $('#recenter').classList.add('on'); $('#recenter').inert = false; }
$('#recenter').innerHTML = `${icon('navigation', 22)}Re-center`;
$('#recenter').addEventListener('click', () => { following = true; userMoved = false; chase.reset(); $('#recenter').classList.remove('on'); $('#recenter').inert = true; });
$('#runAsk').innerHTML = SPARK; $('#runAsk').addEventListener('click', () => toast(run.d < 100 ? `${km(run.total)} km to go. Have a good run.` : `${km(run.d)} km done, ${km(run.total - run.d)} km to go, averaging ${pace(run.avg)} /km`));
const paintSound = () => { $('#sound').innerHTML = icon(sound ? 'volume_up' : 'volume_off', 24); $('#sound').setAttribute('aria-pressed', sound); };
paintSound(); $('#sound').addEventListener('click', () => { sound = !sound; paintSound(); toast(sound ? 'Splits will be read out' : 'Splits won’t be read out'); if (!sound) window.speechSynthesis?.cancel(); });
const paintSim = () => { $('#sim').innerHTML = `Simulated GPS<b>${speed}×</b>`; $('#sim').setAttribute('aria-label', `Simulated GPS, ${speed} times real speed. Tap to change`); };
paintSim(); $('#sim').addEventListener('click', () => { speed = { 1: 20, 20: 60, 60: 1 }[speed]; paintSim(); buzz(6); });

function renderRun() {
  $('#runBody').innerHTML = `<div class="rbar" id="rbar">
      <button class="rbtn" id="rPause" type="button" aria-label="Pause">${icon('pause_f', 30)}</button>
      <div class="rmid"><b id="rTime">0:00</b><span><span id="rDist">0.00</span> km · <span id="rPace">–:––</span> /km</span></div>
      <button class="rbtn" id="rMore" type="button" aria-label="More stats">${icon('keyboard_arrow_up', 28)}</button></div>
    <div class="rpaused" id="rPaused" inert><button class="btn main" id="rResume" type="button">${icon('play_arrow_f', 24)}Resume</button><button class="btn hold" id="rFinish" type="button"><i></i><span>${icon('flag_f', 22)}Hold to finish</span></button></div>
    <div class="rstats"><div><b id="rAvg">–:––</b><small>average /km</small></div><div><b id="rUp">0 m</b><small>climbed</small></div><div><b id="rLeft"></b><small>to go</small></div></div>
    <div class="hill-box"><div id="rHills"></div></div>
    <h3>Splits</h3><div class="splits" id="rSplits">${splitBars([], 1)}</div>`;
  prof = hills($('#rHills'), { ele: run.ele, total: run.total, height: 70 });
  $('#rPause').onclick = () => pause(true); $('#rResume').onclick = () => pause(false);
  $('#rMore').onclick = () => s.run.to(s.run.i ? 0 : 1);
  s.run.o.onSnap = (i) => { const b = $('#rMore'); if (b) { b.classList.toggle('flip', i === 1); b.setAttribute('aria-label', i ? 'Fewer stats' : 'More stats'); } };
  hold($('#rFinish'), finish);
}
function pause(on) {
  if (!run || run.counting) return;
  run.paused = on; buzz(on ? [12, 30, 12] : 20); $('#runBody').classList.toggle('paused', on); screen.classList.toggle('live', !on);
  $('#rPause').disabled = on; $('#rPaused').inert = !on; s.run.to(s.run.i);
  (on ? $('#rResume') : $('#rPause')).focus({ preventScroll: true });
}
/** Press and hold, so a bump in a pocket can't end a run. Enter and Space work the same way. */
function hold(b, done) {
  const fill = $('i', b), p = new Spring(0, { response: .3, eps: .002, onChange: (x) => { fill.style.transform = `scaleX(${clamp(x, 0, 1)})`; } });
  let stop = null, t = 0;
  const start = () => {
    if (stop) return;
    t = clamp(p.x, 0, 1); b.classList.add('holding');
    stop = frame((dt) => { t += dt / .85; p.v = 0; p.x = p.t = t; p.onChange(t); if (t >= 1) { stop = null; b.classList.remove('holding'); buzz([20, 40, 80]); done(); return false; } });
  };
  const end = () => { if (!stop) return; stop(); stop = null; b.classList.remove('holding'); p.x = t; p.to(0); if (t < .3) toast('Keep holding to finish'); };
  b.addEventListener('pointerdown', (e) => { if (e.button) return; e.stopPropagation(); start(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) b.addEventListener(ev, end);
  b.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (!e.repeat) start(); });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
function paintRun() {
  $('#rTime').textContent = clock(run.t); $('#rDist').textContent = km(run.d, 2); $('#rPace').textContent = run.d < 5 ? '–:––' : pace(run.now);
  $('#rAvg').textContent = pace(run.avg); $('#rUp').textContent = `${run.climbed} m`; $('#rLeft').textContent = far(run.total - run.d);
  prof?.progress(run.d);
}
function paintTurn() {
  const at = list.findIndex((t) => t.m > run.d + 4), i = at < 0 ? list.length - 1 : at, t = list[i], n = list[i + 1];
  if (!t) return;
  const left = Math.max(0, t.m - run.d); $('#turnIn').textContent = left < 15 ? 'Now' : `In ${far(left)}`;
  if (i === turnAt) return;
  const first = turnAt === -1; turnAt = i;
  $('#turnIcon').innerHTML = icon(t.icon, 48); $('#turnStreet').textContent = t.street;
  $('#turnNext').classList.toggle('off', !n); if (n) $('#turnNext').innerHTML = `Then ${icon(n.icon, 26)}`;
  if (!first && !still.matches) { const o = { duration: 420, easing: EASE.easing }; $('#turnIcon').animate([{ transform: 'translateY(24px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], o); $('#turnStreet').animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], o); }
}
function split(n, sp) {
  map.flag(run.at(n * 1000), n); buzz([30, 50, 30]);
  $('#rSplits').innerHTML = splitBars(run.splits, run.avg);
  const m = $('#moment'), up = Math.round(sp.up);
  m.innerHTML = `<b>${n} km</b><span>${pace(sp.pace)}</span><small>${up > 4 ? `${up} m uphill` : up < -4 ? `${-up} m downhill` : 'Flat'}</small>`;
  m.classList.add('on'); clearTimeout(momentT); momentT = setTimeout(() => m.classList.remove('on'), 2400);
  if (sound && window.speechSynthesis) { const [a, b] = pace(sp.pace).split(':'); speechSynthesis.speak(new SpeechSynthesisUtterance(`${n} kilometre${n > 1 ? 's' : ''}. ${+a} minutes ${+b}.`)); }
}

/* ---------- summary ---------- */
function finish() {
  if (!run || state !== 'run') return;
  if (run.d < 60) { const { place: p, mode } = run; endRun(); toast('Too short to save'); go(() => (p.loop ? openLoop(p.loop) : openTrip(p, mode))); return; }
  const rec = run.record(); endRun(); summary(rec, true);
}
function endRun() { stopLoop?.(); run = null; screen.classList.remove('live'); $('#moment').classList.remove('on'); $('#count').classList.remove('on'); map.nav(false); map.buildings3d(false); map.place(START.at); }
const avgOf = (r) => (r.time / r.dist) * 1000;
const paceIn = (r, m) => r.paces[clamp(Math.floor(m / 25), 0, r.paces.length - 1)] || avgOf(r);
const colorIn = (r) => (m) => paceColor(paceT(paceIn(r, m), avgOf(r)));
/** Only the part that was run. */
const ranPart = (r) => { const pts = decode(r.line), cum = cumulative(pts), end = cum.findIndex((c) => c > r.dist + 1); return { pts, cum, shown: pts.slice(0, end < 0 ? pts.length : Math.max(2, end)) }; };
const runGlyph = (r, size, width) => glyph(ranPart(r).shown, size, { width, colors: (t) => colorIn(r)(t * r.dist) });
function showTrail(r) {
  const { pts, cum, shown } = ranPart(r), color = colorIn(r);
  map.clearRoutes(); map.line = { pts, cum, total: r.dist };
  if (still.matches) map.paintTrail(pts, cum, r.dist, color);
  else { let t = 0; map.drawing = frame((dt) => { t = Math.min(1, t + dt / 1.4); map.paintTrail(pts, cum, r.dist * (1 - (1 - t) ** 2.4), color); return t < 1; }); }
  for (let k = 1; k * 1000 < r.dist - 80; k++) map.flag(pointAt(pts, cum, k * 1000), k);
  return { pts, cum, shown, color };
}
function summary(r, fresh) {
  show('summary'); only('done'); map.lift(); map.clearFound(); map.buildings3d(false);
  const t = showTrail(r); focus = { pts: t.shown, top: TOP() + 44 };
  const where = r.part < .995 ? `From ${esc(r.from)}` : r.from === r.to ? `From ${esc(r.from)} and back` : `${esc(r.from)} to ${esc(r.to)}`;
  $('#doneBody').innerHTML = `<div class="sheet-head done-head"><div>${fresh ? `<input id="dTitle" value="${esc(r.title)}" aria-label="Name this run" maxlength="40" autocomplete="off" />` : `<h2>${esc(r.title)}</h2>`}<p class="sub">${fresh ? where : `${day(r.at)}, ${hour(new Date(r.at))}${r.sample ? ' · sample run' : ''}`}</p></div>${fresh ? '' : `<button class="ic soft" data-back type="button" aria-label="Close">${icon('close', 22)}</button>`}</div>
    <div class="stats4"><div><b>${km(r.dist, 2)}</b><small>km</small></div><div><b>${clock(r.time)}</b><small>time</small></div><div><b>${pace(avgOf(r))}</b><small>per km</small></div><div><b>${r.up}</b><small>m climbed</small></div></div>
    <div class="hill-box" id="dHills"></div><div class="legend"><span>Slower</span><i></i><span>Faster</span></div>
    <h3>Splits</h3><div class="splits">${splitBars(r.splits, avgOf(r))}</div>`;
  const box = document.createElement('div'); $('#dHills').append(box);
  hills(box, { ele: r.ele, total: r.dist, color: t.color, label: (m) => `${km(m)} km · ${pace(paceIn(r, m))} /km`, onScrub: (m, c) => map.scrubTo(m === null ? null : pointAt(t.pts, t.cum, m), c), height: 84 });
  $('#doneFoot').innerHTML = fresh ? '<button class="btn" id="dDrop" type="button">Discard</button><button class="btn main wide" id="dSave" type="button">Save to Track record</button>'
    : `${r.sample ? '' : '<button class="btn" id="dDrop" type="button">Delete</button>'}<button class="btn main wide" id="dAgain" type="button">${icon('directions_run', 22)}Run it again</button>`;
  s.done.open(1); map.fitTo(t.shown, { bottom: s.done.snaps[1], top: focus.top, ms: 1500 });
  if (fresh) $('#dSave').onclick = () => save({ ...r, title: $('#dTitle').value.trim() || r.title }); else $('#dAgain').onclick = () => again(r);
  const drop = $('#dDrop');
  if (drop) drop.onclick = () => {
    if (!drop.classList.contains('warn')) { drop.classList.add('warn'); drop.textContent = fresh ? 'Discard run?' : 'Delete run?'; return; }
    if (fresh) { explore(); goHome(); toast('Run discarded'); } else { store.remove(r.id); profile('record'); toast('Run deleted'); }
  };
}
const goHome = (ms = 1400) => map.fly(START.at, { zoom: 15.1, bottom: TAB() + 78, top: TOP() + 110, ms });
function again(r) {
  const l = LOOPS.find((x) => baked.loops[x.id].line === r.line), p = [...PLACES, HOME].find((x) => Object.values(baked.to[x.id]).flat().some((q) => q.line === r.line));
  if (l) go(() => openLoop(l)); else if (p) go(() => openTrip(p, 'run')); else toast('Search for the place to run there again');
}
/** The run's shape lifts off the map and lands in the Contribute tab. */
async function save(r) {
  const kept = store.add(r), x0 = screen.clientWidth / 2, y0 = (H() - s.done.h) / 2 + 20; buzz([15, 40, 15]); newest = r.id;
  explore(); goHome();
  if (!still.matches) {
    const tab = $('[data-tab="contribute"] .tab-ic'), g = document.createElement('div'); g.className = 'flyer'; g.innerHTML = runGlyph(r, 190, 6); screen.append(g);
    const b = tab.getBoundingClientRect(), o = screen.getBoundingClientRect(), x1 = (b.left - o.left + b.width / 2) / view.k, y1 = H() - TAB() / 2 - 8;
    const at = (x, y, k, d) => `translate(${x - 95}px, ${y - 95}px) scale(${k}) rotate(${d}deg)`;
    await g.animate([{ transform: at(x0, y0, .9, 0), opacity: 0 }, { transform: at(x0, y0 - 12, 1.06, 0), opacity: 1, offset: .22 }, { transform: at(x0 + (x1 - x0) * .3, y0 + (y1 - y0) * .25, .78, 5), opacity: 1, offset: .52 }, { transform: at(x1, y1, .1, 14), opacity: .8 }], { duration: 1050, easing: 'cubic-bezier(.45,0,.35,1)' }).finished.catch(() => {});
    g.remove(); buzz(20);
    tab.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.4)', offset: .2 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
  }
  toast(kept ? 'Saved to Track record' : 'Saved until you close this page', { label: 'View', run: () => profile('record') });
}

/* ---------- you, contribute, profile ---------- */
const lastWeek = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6); return myRuns().filter((r) => r.at >= d.getTime()); };
const sum = (a, k) => a.reduce((t, r) => t + r[k], 0);
function tabScreen(name, key, tab) { trail = []; focus = null; show(name); only(key); map.lift(); map.clearRoutes(); map.clearFound(); chipOn(null); tabOn(tab); }
function you() {
  tabScreen('you', 'you', 'you');
  const week = lastWeek(), lists = [['favorite_f', 'Favourites', '#f28b82', ['norrsken', 'question']], ['flag_f', 'Want to go', '#81c995', [...saved].filter(byId)], ['star_f', 'Starred places', '#fdd663', ['inema']]];
  $('#youBody').innerHTML = `<div class="sheet-head"><h2>You</h2></div>
    <h3>Recent</h3><div class="cards hscroll">${['kimironko', 'nyandungu', 'norrsken'].map((id) => `<button type="button" class="spot" data-place="${id}"><img src="img/${PHOTOS[id][0][0]}.webp" alt="" draggable="false" /><b>${esc(byId(id).name)}</b><small>${esc(byId(id).kind)}</small></button>`).join('')}</div>
    <h3>Your lists</h3><div class="rows">${lists.map(([i, l, c, ids], n) => `<button type="button" class="row" data-list="${n}"><span class="row-ic" style="color:${c}">${icon(i, 22)}</span><span class="row-tx"><b>${l}</b><small>${ids.length} place${ids.length === 1 ? '' : 's'}</small></span>${icon('chevron_right', 22)}</button>`).join('')}
    <button type="button" class="row" id="yRuns"><span class="row-ic volt">${icon('directions_run', 22)}</span><span class="row-tx"><b>Track record</b><small>${km(sum(week, 'dist'))} km in the last 7 days</small></span>${icon('chevron_right', 22)}</button></div>
    <p class="fine">Photos: François Terrier and Adrien K (CC BY 2.0), Aline Ndacyayisenga (CC BY-SA 4.0), Wikimedia Commons</p>`;
  $('#yRuns').onclick = () => profile('record');
  $$('#youBody [data-place]').forEach((b) => { b.onclick = () => go(() => openPlace(byId(b.dataset.place))); });
  $$('#youBody [data-list]').forEach((b) => { b.onclick = () => {
    const [, name, , ids] = lists[+b.dataset.list], l = ids.map(byId);
    if (!l.length) return toast(`${name} is empty. Save a place to add it.`);
    if (l.length === 1) return go(() => openPlace(l[0]));
    map.showFound(l.map((p) => ({ ...p, group: 'art' })), (p) => go(() => openPlace(p))); s.you.to(0); map.fitTo(l.map((p) => p.at), { bottom: s.you.snaps[0], top: TOP() + 130 });
  }; });
  s.you.open(1);
}
function contribute() {
  tabScreen('contribute', 'give', 'contribute');
  $('#giveBody').innerHTML = `<div class="sheet-head"><h2>Contribute</h2></div>
    <button class="onfoot" id="gMe" type="button"><span class="avatar big"><span>K</span></span><span class="row-tx"><b>Kolapo Olubanjo</b><small>Local Guide Level 1</small></span>${icon('chevron_right', 24)}</button>
    <div class="give">${[['add_location_alt', 'Add place'], ['rate_review', 'Add review'], ['add_a_photo', 'Add photo'], ['add_road', 'Update road']].map(([i, l]) => `<button data-soon type="button"><i>${icon(i, 24)}</i><span>${l}</span></button>`).join('')}</div>
    <h3>Your profile</h3><div class="rows"><button type="button" class="row" data-go="reviews"><span class="row-ic">${icon('rate_review', 22)}</span><span class="row-tx"><b>Reviews</b><small>1 review</small></span>${icon('chevron_right', 22)}</button><button type="button" class="row" data-go="record"><span class="row-ic volt">${icon('directions_run', 22)}</span><span class="row-tx"><b>Track record</b><small>${myRuns().length} runs</small></span>${icon('chevron_right', 22)}</button></div>`;
  $('#gMe').onclick = () => profile('record'); $$('[data-go]').forEach((b) => { b.onclick = () => profile(b.dataset.go); });
  s.give.open(1);
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-soon]')) toast('That part of Maps isn’t in this concept'); if (e.target.closest('[data-back]')) back(); });

function profile(tab = 'record') {
  tabScreen('profile', 'me', 'contribute'); trail = [() => profile(tab)];
  $('#meBody').innerHTML = `<div class="me-top"><button class="ic" id="mClose" type="button" aria-label="Back to Contribute">${icon('arrow_back')}</button></div>
    <div class="me-head"><span class="avatar huge"><span>K</span></span><h2>Kolapo Olubanjo</h2><p>Local Guide Level 1 · 11 points</p></div>
    <div class="seg" role="tablist" aria-label="Profile">${[['reviews', 'Reviews'], ['record', 'Track record']].map(([k, l]) => `<button type="button" role="tab" data-seg="${k}" id="seg-${k}" aria-controls="mePanel">${l}</button>`).join('')}</div><div id="mePanel" role="tabpanel"></div>`;
  $('#mClose').onclick = contribute;
  s.me.open(1);
  const seg = $('.seg'), glide = glider(seg), panel = $('#mePanel');
  const pick = (k, quiet) => {
    tab = k; $$('[data-seg]', seg).forEach((b) => { const on = b.dataset.seg === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) glide(b); });
    panel.setAttribute('aria-labelledby', 'seg-' + k); panel.innerHTML = k === 'record' ? record() : REVIEW;
    if (k === 'record') { const runs = myRuns(); $$('[data-run]', panel).forEach((b) => { b.onclick = () => go(() => summary(runs.find((x) => x.id === b.dataset.run), false)); }); newest = null; }
    if (!quiet && !still.matches) panel.animate([{ opacity: 0, transform: `translateX(${k === 'record' ? 20 : -20}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE.easing });
  };
  seg.addEventListener('click', (e) => { const b = e.target.closest('[data-seg]'); if (b && b.dataset.seg !== tab) { buzz(6); pick(b.dataset.seg); } });
  seg.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); pick(tab === 'record' ? 'reviews' : 'record'); $(`[data-seg="${tab}"]`).focus(); });
  pick(tab, true);
}
const REVIEW = `<article class="review"><b>LEGIT TRANSIT LTD</b><small>Travel agency · Buea</small><p class="stars"><span role="img" aria-label="5 out of 5 stars">${icon('star_f', 18).repeat(5)}</span>2 years ago</p><p>Reliable</p></article>`;
function record() {
  const runs = myRuns(), week = lastWeek();
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return { d, m: sum(runs.filter((r) => new Date(r.at).toDateString() === d.toDateString()), 'dist') }; }), top = Math.max(6000, ...days.map((x) => x.m));
  const name = (d, w) => d.toLocaleDateString('en-GB', { weekday: w });
  return `<section class="week"><div><b class="week-km">${km(sum(week, 'dist'))}<span> km</span></b><small>Last 7 days</small><p>${mins(sum(week, 'time'))}<br />${sum(week, 'up')} m climbed</p></div>
    <div class="bars" role="img" aria-label="${days.map((x) => `${name(x.d, 'long')} ${km(x.m)} km`).join(', ')}">${days.map((x, i) => `<span class="${x.m ? '' : 'none'}"><i style="--h:${(x.m / top).toFixed(3)};--i:${i}"></i><small>${name(x.d, 'narrow')}</small></span>`).join('')}</div></section>
    <div class="rows runs">${runs.map((r) => `<button type="button" class="row${r.id === newest ? ' is-new' : ''}" data-run="${r.id}"><span class="run-g">${runGlyph(r, 56, 3)}</span><span class="row-tx"><b>${esc(r.title)}</b><small>${day(r.at)} · ${km(r.dist)} km · ${pace(avgOf(r))} /km</small></span>${icon('chevron_right', 22)}</button>`).join('')}</div>
    <p class="fine">${runs.filter((r) => r.sample).length} of these are sample runs. Yours are saved in this browser only.</p>`;
}

/* ---------- Ask Maps ---------- */
const HINTS = ['Hi Gemini, I’m running from my current location to Norrsken Kigali. Track that.', 'Find me an easy loop', 'How far did I run this week?'];
$('#askClose').innerHTML = icon('close', 24);
let stopListen = null, speaking = null, micState = 'idle';
function openAsk({ voice, say, place: p } = {}) {
  const a = $('#ask'); a.inert = false; a.classList.add('on'); screen.classList.add('asking');
  $('#askLog').innerHTML = `<div class="ask-hello">${SPARK}<h2>Where are you running?</h2><p>Say a place and I’ll track it.</p></div>`; $('#askIn').value = ''; mic('idle');
  $('#askHints').innerHTML = HINTS.map((h, i) => `<button type="button" data-hint="${i}">${esc(h)}</button>`).join('') + '<p>Demo answers, not the real Gemini</p>';
  if (say) answer(say, p); else if (voice) startVoice(); else if (!matchMedia('(pointer: coarse)').matches) $('#askIn').focus({ preventScroll: true });
}
function closeAsk() { speaking?.(); stopListen?.(); speaking = stopListen = null; const a = $('#ask'); a.classList.remove('on'); a.inert = true; screen.classList.remove('asking', 'listening'); }
$('#askClose').addEventListener('click', closeAsk);
function mic(m) {
  if (micState === m && $('#askMic').innerHTML) return;
  micState = m; $('#askMic').innerHTML = m === 'send' ? icon('arrow_upward', 24) : m === 'on' ? '<span class="voice"><i></i><i></i><i></i><i></i></span>' : icon('mic', 24);
  $('#askMic').dataset.m = m; $('#askMic').setAttribute('aria-label', { send: 'Send', on: 'Stop listening', idle: 'Speak' }[m]); screen.classList.toggle('listening', m === 'on');
}
const bubble = (html, who) => { $('.ask-hello')?.remove(); const b = document.createElement('div'); b.className = `say ${who}`; b.innerHTML = html; $('#askLog').append(b); $('#askLog').scrollTop = 1e6; return b; };
function startVoice() {
  const sorry = 'Type it instead, or tap the first suggestion to see how it works.';
  if (!canListen) return bubble(`This browser can’t listen. ${sorry}`, 'them');
  mic('on'); let b = null;
  const open = () => $('#ask').classList.contains('on');
  try {
    stopListen = listen({
      onText: (t) => { if (!open()) return; b ||= bubble('', 'me live'); b.textContent = t; },
      onEnd: (t) => { stopListen = null; mic('idle'); if (!open()) return; b?.remove(); if (t.trim()) answer(t.trim()); else bubble('I didn’t catch that. Tap the mic to try again.', 'them'); },
      onError: (e) => { stopListen = null; mic('idle'); if (!open()) return; b?.remove(); bubble(`${e === 'not-allowed' ? 'Microphone access is off.' : 'I couldn’t hear anything.'} ${sorry}`, 'them'); },
    });
  } catch { mic('idle'); }
}
$('#askMic').addEventListener('click', () => { if (micState === 'send') return $('#askForm').requestSubmit(); if (speaking) return; if (micState === 'on') stopListen?.(); else startVoice(); });
$('#askIn').addEventListener('input', (e) => mic(e.target.value.trim() ? 'send' : 'idle'));
$('#askForm').addEventListener('submit', (e) => { e.preventDefault(); const t = $('#askIn').value.trim(); if (!t) return; $('#askIn').value = ''; mic('idle'); answer(t); });
$('#askHints').addEventListener('click', (e) => { const h = e.target.closest('[data-hint]'); if (!h || speaking) return; if (h.dataset.hint === '0') speak(HINTS[0]); else answer(HINTS[+h.dataset.hint]); });
/** Plays the first suggestion as if it were spoken, word by word. */
function speak(text) {
  stopListen?.(); $('#askHints').innerHTML = ''; mic('on');
  const b = bubble('', 'me live'), words = text.split(' '); let i = 0, t = 0;
  speaking = () => clearTimeout(t);
  const next = () => { b.textContent = words.slice(0, ++i).join(' '); t = i < words.length ? setTimeout(next, 100 + words[i - 1].length * 18) : setTimeout(() => { speaking = null; b.remove(); mic('idle'); answer(text); }, 560); };
  t = setTimeout(next, 420);
}
function answer(text, known) {
  bubble(esc(text), 'me'); $('#askHints').innerHTML = '';
  const u = known ? { type: 'plan', place: known } : understand(text), wait = bubble('<span class="dots"><i></i><i></i><i></i></span>', 'them');
  const card = (r) => `<span class="ask-card"><span class="run-g">${glyph(r.line, 60, { width: 3 })}</span><span class="row-tx"><b>${mins(runTime(r.ele, r.dist, myPace))}</b><small>${km(r.dist)} km · ${climbs(r)}</small></span></span>`;
  const act = (html, label, fn) => { const b = bubble(`${html}<button class="btn main" type="button">${label}</button>`, 'them'); $('button', b).onclick = () => { closeAsk(); fn(); }; };
  setTimeout(async () => {
    const open = () => $('#ask').classList.contains('on') && wait.isConnected;
    if (!open()) return;
    try {
      if (u.type === 'track' || u.type === 'plan') {
        const [r] = await routesTo(u.place, 'run'); if (!open()) return; wait.remove();
        if (u.type === 'plan') return act(`Here’s the run to ${esc(u.place.name)}.${card(r)}`, 'See the route', () => go(() => openTrip(u.place, 'run')));
        const b = bubble(`On it. Tracking your run to ${esc(u.place.name)}.${card(r)}`, 'them');
        setTimeout(async () => { if (!$('#ask').classList.contains('on') || !b.isConnected) return; closeAsk(); trail = []; go(() => openTrip(u.place, 'run')); setTimeout(() => { if (state === 'directions' && trip.p === u.place) startRun(); }, still.matches ? 300 : 1300); }, 1500);
        return;
      }
      wait.remove();
      if (u.type === 'loop') act(`Try the ${esc(u.loop.name)}. It starts and ends here.${card(baked.loops[u.loop.id])}`, 'See the route', () => go(() => openLoop(u.loop)));
      else if (u.type === 'week') { const w = lastWeek(); act(`You ran ${km(sum(w, 'dist'))} km in the last 7 days, over ${w.length} runs.`, 'Open Track record', () => profile('record')); }
      else if (u.type === 'place') act(`${esc(u.place.name)} is at ${esc(u.place.address)}. That’s ${mins(baked.to[u.place.id].run[0].time)} away if you run.`, 'Show on the map', () => go(() => openPlace(u.place)));
      else bubble('This demo only knows runs and a few places in Kigali. Try “I’m running to Norrsken, track that”.', 'them');
    } catch { if (open()) { wait.remove(); bubble('I couldn’t find a route there right now.', 'them'); } }
  }, still.matches ? 100 : 800);
}

/* ---------- desktop shortcuts, keys, start-up ---------- */
function reset() { closeAsk(); closeFinder(); if (run) endRun(); trail = []; }
const later = (ms, fn) => { const mark = state; setTimeout(() => { if (state === mark) fn(); }, ms); };
const DEMOS = {
  directions: () => { reset(); go(() => openTrip(PLACES[0], 'run')); },
  run: () => { reset(); go(() => openTrip(PLACES[0], 'run')); later(1500, startRun); },
  ask: () => { reset(); if (state !== 'explore') explore(); openAsk(); setTimeout(() => { if ($('.ask-hello')) speak(HINTS[0]); }, 900); },
  record: () => { reset(); profile('record'); },
};
$('#tries').innerHTML = [['ask', 'mic', 'Just say it', '“I’m running to Norrsken, track that”'], ['directions', 'directions', 'Pick Run in Directions', 'Drag along the hills to find them on the map'], ['run', 'directions_run', 'Start a run', 'Drag the map, pause, hold to finish'], ['record', 'history', 'Open the Track record', 'Every run, right beside your reviews']].map(([k, i, t, d]) => `<li><button type="button" data-demo="${k}"><span>${icon(i, 22)}</span><span><b>${t}</b><small>${d}</small></span></button></li>`).join('');
$('#tries').addEventListener('click', (e) => { const b = e.target.closest('[data-demo]'); if (b) DEMOS[b.dataset.demo](); });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('#ask').classList.contains('on')) closeAsk(); else if ($('#finder').classList.contains('on')) closeFinder();
  else if ($('#layers').classList.contains('on')) closeLayers(); else if (state === 'profile') contribute();
  else if (['place', 'directions'].includes(state) || (state === 'summary' && trail.length)) back();
});
$('#credit').addEventListener('click', () => toast('Map data © OpenStreetMap. Tiles by OpenFreeMap, routes by Valhalla.'));
$('#trip [data-back]').innerHTML = icon('arrow_back');
const wall = () => { $('#statusTime').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }; wall(); setInterval(wall, 10000);
let wide = 0;
new ResizeObserver(() => { for (const k in s) s[k].refresh(); if (wide !== screen.clientWidth) { wide = screen.clientWidth; tabFirst = true; tabOn($('#tabs .on')?.dataset.tab || 'explore'); } }).observe(screen);

renderHome(); tabOn('explore'); s.home.open(0, { jump: true });
gl.jumpTo({ center: START.at, zoom: 13.8 });
gl.once('style.load', () => screen.classList.add('ready'));
await Promise.race([map.ready, new Promise((r) => setTimeout(r, 8000))]);
screen.classList.add('ready');
if (params.get('demo') in DEMOS) DEMOS[params.get('demo')](); else goHome(1800);
if (params.has('debug')) window.stride = { s, gl, map, get state() { return state; }, get run() { return run; }, set speed(v) { speed = v; paintSim(); } };
