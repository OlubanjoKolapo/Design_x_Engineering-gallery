// Small shared pieces: formatting, rolling digits, route glyphs, the hill profile, the pace dial, toasts.
import { clamp, lerp, sample, gradeAt, decode, bounds } from './geo.js';
import { Spring, still, EASE, view } from './spring.js';
import { paceColor } from './map.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const buzz = (p) => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(p); };

/* ---------- formatting ---------- */
export const km = (m, d = 1) => (m / 1000).toFixed(d);
export const pace = (s) => (isFinite(s) && s > 0 && s < 1800 ? `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}` : '–:––');
export const clock = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
export const mins = (s) => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`; };
export const hour = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const far = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${km(m)} km`);
export function day(d) {
  const a = new Date(d), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0);
  const n = Math.round((b - a) / 864e5);
  return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? new Date(d).toLocaleDateString('en-GB', { weekday: 'long' }) : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Changes text by rolling only the characters that changed. dir: 1 rolls up, -1 down. */
export function roll(el, text, dir = 1) {
  text = String(text);
  const old = el.dataset.v;
  if (old === text) return;
  el.dataset.v = text;
  if (old === undefined || still.matches) { el.textContent = text; return; }
  el.setAttribute('aria-label', text);
  const pad = text.length - old.length;
  el.innerHTML = [...text].map((c, i) => {
    const was = old[i - pad];
    return c === was || was === undefined ? `<span aria-hidden="true">${esc(c)}</span>` : `<span class="rd" aria-hidden="true"><i>${esc(was)}</i><b>${esc(c)}</b></span>`;
  }).join('');
  $$('.rd', el).forEach((r) => {
    const [i, b] = r.children, opt = { duration: 320, easing: EASE.easing };
    i.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-70 * dir}%)`, opacity: 0 }], { ...opt, fill: 'forwards' });
    b.animate([{ transform: `translateY(${70 * dir}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], opt);
  });
}

/** The shape of a run, as a small drawing. */
export function glyph(line, size = 64, { width = 3, colors, pad = 7 } = {}) {
  const pts = typeof line === 'string' ? decode(line) : line, [[w, s], [e, n]] = bounds(pts);
  const k = (size - pad * 2) / Math.max(e - w, n - s, 1e-6), ox = (size - (e - w) * k) / 2, oy = (size - (n - s) * k) / 2;
  const every = Math.max(1, Math.floor(pts.length / 90));
  const p = pts.filter((_, i) => i % every === 0 || i === pts.length - 1).map(([x, y]) => [ox + (x - w) * k, oy + (n - y) * k]);
  const path = (q) => 'M' + q.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
  const body = colors
    ? p.slice(1).map((b, i) => `<path d="${path([p[i], b])}" stroke="${colors(i / (p.length - 1))}"/>`).join('')
    : `<path d="${path(p)}" stroke="currentColor" pathLength="1" class="gl"/>`;
  return `<svg class="glyph" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/** Drag sideways inside a sheet without moving the sheet. */
function sideways(el, { start, move, end }) {
  el.dataset.x = '';
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    let on = false; const x0 = e.clientX, y0 = e.clientY;
    const mv = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!on) { if (Math.hypot(dx, dy) < 6) return; if (Math.abs(dy) >= Math.abs(dx)) return up(ev); on = true; start?.(ev); }
      move(ev, dx);
    };
    const up = (ev) => { if (ev.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); end?.(on, ev); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/**
 * Hill profile. Drag along it (or hover) to find that spot on the map.
 * @param {HTMLElement} el
 * @param {{ ele: number[], total: number, onScrub?: (m: number|null) => void, color?: (m: number) => string, label?: (m: number) => string }} o
 */
export function hills(el, { ele, total, onScrub, color, label, height = 76 }) {
  const W = 340, H = height, min = Math.min(...ele), max = Math.max(...ele), span = Math.max(40, max - min);
  const X = (m) => (m / total) * W, Y = (v) => H - 8 - ((v - min) / span) * (H - 22);
  const n = 110, pts = Array.from({ length: n + 1 }, (_, i) => { const m = (i / n) * total; return [X(m), Y(sample(ele, m, total)), m]; });
  const path = (a) => 'M' + a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
  const id = 'h' + Math.random().toString(36).slice(2, 8);
  const paint = color || ((m) => { const g = gradeAt(ele, total, m); return g > .05 ? '#f2a65a' : g > .025 ? '#e8d27a' : '#7fdbe6'; });
  el.className = 'hills';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fdbe6" stop-opacity=".26"/><stop offset="1" stop-color="#7fdbe6" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><rect class="hills-clip" x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
    <path d="${path(pts)}L${W} ${H}L0 ${H}Z" fill="url(#${id})"/><g clip-path="url(#${id}c)" class="hills-line">${pts.slice(1).map((p, i) => `<path d="${path([pts[i], p])}" stroke="${paint((pts[i][2] + p[2]) / 2)}" vector-effect="non-scaling-stroke"/>`).join('')}</g></svg>
    <span class="hills-range">${Math.round(min)}–${Math.round(max)} m high</span><i class="hills-x"></i><i class="hills-dot"></i><b class="hills-tip"></b>`;
  el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', 'Hill profile. Arrow keys move along the route.');
  el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', Math.round(total)); el.setAttribute('aria-valuenow', 0);
  const tip = $('.hills-tip', el), x = $('.hills-x', el), dot = $('.hills-dot', el);
  const say = label || ((m) => { const g = gradeAt(ele, total, m) * 100; return `${km(m)} km · ${Math.abs(g) < 1 ? 'flat' : `${Math.round(Math.abs(g))}% ${g > 0 ? 'up' : 'down'}`}`; });
  let cur = 0;
  const at = (m) => {
    if (m === null) { el.classList.remove('on'); onScrub?.(null); return; }
    cur = clamp(m, 0, total);
    const w = el.clientWidth, px = (cur / total) * w;
    el.classList.add('on');
    x.style.transform = `translateX(${px}px)`;
    dot.style.transform = `translate(${px}px, ${Y(sample(ele, cur, total)) * (el.querySelector('svg').clientHeight / H)}px)`; dot.style.background = paint(cur);
    tip.textContent = say(cur);
    tip.style.transform = `translateX(${clamp(px - tip.offsetWidth / 2, 0, w - tip.offsetWidth)}px)`;
    el.setAttribute('aria-valuenow', Math.round(cur)); el.setAttribute('aria-valuetext', say(cur));
    onScrub?.(cur, paint(cur));
  };
  const from = (e) => { const r = el.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * total; };
  sideways(el, { move: (e) => at(from(e)), end: (on, e) => { if (e.pointerType !== 'mouse') { if (!on && e.type === 'pointerup') { at(from(e)); clearTimeout(el.t); el.t = setTimeout(() => at(null), 1800); } else at(null); } } });
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') at(from(e)); });
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') at(null); });
  el.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); at(cur + d * total / 40); } });
  el.addEventListener('blur', () => at(null));
  return { progress: (m) => $('.hills-clip', el).setAttribute('width', X(m)) };
}

/** A ruler you flick to set your pace. Left is easier, right is faster. */
export function paceDial(el, { value, min = 240, max = 540, step = 5, onChange }) {
  const GAP = 9, n = (max - min) / step, xOf = (v) => ((max - v) / step) * GAP;
  el.className = 'dial'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', 'Pace per kilometre');
  el.setAttribute('aria-valuemin', min); el.setAttribute('aria-valuemax', max);
  el.innerHTML = `<div class="dial-track">${Array.from({ length: n + 1 }, (_, i) => `<i class="${(max - i * step) % 30 === 0 ? 'big' : ''}" style="left:${i * GAP}px">${(max - i * step) % 60 === 0 ? `<span>${pace(max - i * step)}</span>` : ''}</i>`).join('')}</div><b class="dial-mark"></b>`;
  const track = $('.dial-track', el);
  let v = value, shown = value;
  const spring = new Spring(xOf(value), { response: .3, damping: .9, eps: .05, onChange: (x) => {
    track.style.transform = `translate3d(${-x.toFixed(2)}px, 0, 0)`;
    const now = clamp(Math.round((max - (x / GAP) * step) / step) * step, min, max);
    if (now !== shown) { const faster = now < shown; shown = now; v = now; el.setAttribute('aria-valuenow', now); el.setAttribute('aria-valuetext', `${pace(now)} per kilometre`); buzz(4); onChange(now, faster ? -1 : 1); }
  } });
  spring.jump(xOf(value)); el.setAttribute('aria-valuenow', value); el.setAttribute('aria-valuetext', `${pace(value)} per kilometre`);
  let x0 = 0, last = 0, t = 0, vel = 0;
  sideways(el, {
    start: (e) => { x0 = spring.x; last = e.clientX; vel = 0; t = performance.now(); },
    move: (e, dx) => {
      const now = performance.now(), hi = n * GAP; let x = x0 - dx / view.k;
      if (x < 0) x = -24 * (1 - Math.exp(x / 60)); if (x > hi) x = hi + 24 * (1 - Math.exp(-(x - hi) / 60));
      vel = vel * .6 + ((last - e.clientX) / view.k / Math.max(1, now - t)) * 1000 * .4; last = e.clientX; t = now;
      spring.v = 0; spring.t = x; spring.x = x; spring.onChange(x);
    },
    end: (on) => { if (!on) return; if (performance.now() - t > 90) vel = 0; const aim = clamp(spring.x + vel * .18, 0, n * GAP); spring.to(Math.round(aim / GAP) * GAP, vel); },
  });
  el.addEventListener('click', (e) => { const r = el.getBoundingClientRect(), d = (e.clientX - r.left - r.width / 2) / view.k; if (Math.abs(d) > 4 && !el.closest('[data-moved]')) spring.to(clamp(Math.round((spring.t + d) / GAP), 0, n) * GAP); });
  el.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); spring.to(clamp(spring.t + d * GAP, 0, n * GAP)); } });
  return { get value() { return v; } };
}

/** Splits as bars: longer is faster. */
export function splitBars(splits, avg) {
  if (!splits.length) return '<p class="quiet">Your first split shows up after 1 km.</p>';
  const ps = splits.map((s) => s.pace), lo = Math.min(...ps), hi = Math.max(...ps), span = Math.max(20, hi - lo);
  return splits.map((s, i) => `<div class="split"><span>${s.part ? s.part : i + 1}</span><i><b style="width:${(46 + 54 * (hi - s.pace) / span).toFixed(1)}%;background:${paceColor(clamp(.5 + (avg - s.pace) / (avg * .4), 0, 1))}"></b></i><span>${pace(s.pace)}</span><span class="dim">${s.up > 0 ? '+' : ''}${Math.round(s.up)} m</span></div>`).join('');
}

/** The selected highlight that glides between options (the Glide idea, sized for one row). */
export function glider(row) {
  const pill = document.createElement('i'); pill.className = 'glider'; pill.setAttribute('aria-hidden', 'true'); row.prepend(pill);
  const x = new Spring(0, { response: .36, damping: .82, eps: .05, onChange: paint }), w = new Spring(0, { response: .36, damping: .9, eps: .05, onChange: paint });
  function paint() { pill.style.transform = `translate3d(${x.x.toFixed(2)}px,0,0)`; pill.style.width = Math.max(0, w.x).toFixed(2) + 'px'; }
  let first = true;
  return (target) => { if (!target || !target.offsetWidth) return; if (first) { x.jump(target.offsetLeft); w.jump(target.offsetWidth); first = false; } else { x.to(target.offsetLeft); w.to(target.offsetWidth); } };
}

let toastT = 0;
export function toast(msg, action) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) $('button', t).onclick = () => { t.classList.remove('on'); action.run(); };
  t.classList.add('on'); clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), action ? 5200 : 2800);
}
export { lerp, clamp };
