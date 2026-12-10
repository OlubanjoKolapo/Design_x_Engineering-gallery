// @ts-check
// Shared page runtime for Better Agents pages: ambient field, reveals, author pill, copy/download, toast, springs.

export const $ = (/** @type {string} */ s, /** @type {ParentNode} */ el = document) => /** @type {HTMLElement} */ (el.querySelector(s));
export const $$ = (/** @type {string} */ s, /** @type {ParentNode} */ el = document) => /** @type {HTMLElement[]} */ ([...el.querySelectorAll(s)]);
export const reduce = matchMedia('(prefers-reduced-motion: reduce)');
export const fine = matchMedia('(hover: hover) and (pointer: fine)');
export const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, v));

export { springCurve } from './spring.js';
import { springCurve } from './spring.js';

/* ---------------- sliding pill background ---------------- */
/**
 * Moves an indicator behind the checked radio's label. Transform only: translateX + scaleX from the previous box.
 * @param {HTMLElement} group @param {HTMLElement} bg
 */
export function slider(group, bg) {
  let first = true;
  return function place() {
    const lab = /** @type {HTMLElement | null} */ (group.querySelector('label:has(input:checked)'));
    if (!lab) { bg.style.opacity = '0'; return; }
    bg.style.opacity = '1';
    const prev = { x: bg.offsetLeft, w: bg.offsetWidth };
    const x = lab.offsetLeft, w = lab.offsetWidth;
    bg.style.left = x + 'px'; bg.style.width = w + 'px';
    if (first || reduce.matches) { first = false; return; }
    bg.getAnimations().forEach((a) => a.cancel());
    bg.animate([{ transform: `translateX(${prev.x - x}px) scaleX(${prev.w / w})` }, { transform: 'none' }], { duration: PILL.ms, easing: pillEase() });
  };
}

const PILL = springCurve(300, 28, 1); // Life Fluid spring.snappy
const pillEase = () => (CSS.supports('transition-timing-function', 'linear(0, 1)') ? PILL.easing : 'cubic-bezier(.2,.8,.2,1)');

/* ---------------- toast ---------------- */
let toastEl = /** @type {HTMLElement | null} */ (null), toastT = 0;
/** @param {string} msg */
export function toast(msg) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => toastEl && toastEl.classList.remove('on'), 2200);
}

/* ---------------- clipboard + download ---------------- */
/** @param {string} text @returns {Promise<boolean>} */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      // some browsers leave the promise pending (unfocused document): don't wait forever
      const ok = await Promise.race([navigator.clipboard.writeText(text).then(() => true), new Promise((r) => setTimeout(() => r(false), 1500))]);
      if (ok) return true;
    }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
    document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

/** @param {BlobPart} data @param {string} name @param {string} type */
export function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Wire a button to copy text, with the check-morph "Copied" state for 2 s and a visible error state.
 * @param {HTMLElement} btn @param {() => string | Promise<string>} get @param {string} [what]
 */
export function bindCopy(btn, get, what = 'Copied') {
  const label = btn.querySelector('.t');
  const orig = label ? label.textContent : '';
  let t = 0;
  btn.addEventListener('click', async () => {
    const ok = await copyText(await get());
    clearTimeout(t);
    btn.dataset.state = ok ? 'copied' : 'error';
    if (label) label.textContent = ok ? 'Copied' : 'Copy failed';
    toast(ok ? what : 'Couldn’t copy. Use Download instead.');
    t = window.setTimeout(() => { delete btn.dataset.state; if (label) label.textContent = orig; }, 2000);
  });
}

/* ---------------- reveal on scroll ---------------- */
export function reveals() {
  const els = $$('.fade-up');
  if (reduce.matches || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
  els.forEach((e) => io.observe(e));
}

/* ---------------- author pill (same as the gallery) ---------------- */
export function author() {
  const a = $('#author');
  if (!a) return;
  /** @param {PointerEvent} e */
  const from = (e) => { const r = a.getBoundingClientRect(); a.style.setProperty('--fx', e.clientX - r.left + 'px'); a.style.setProperty('--fy', e.clientY - r.top + 'px'); };
  a.addEventListener('pointerenter', (e) => { from(e); a.classList.add('hover'); });
  a.addEventListener('pointerleave', (e) => { from(e); a.classList.remove('hover'); });
  a.addEventListener('focus', () => a.matches(':focus-visible') && a.classList.add('hover'));
  a.addEventListener('blur', () => a.classList.remove('hover'));
}

/* ---------------- ambient field: a quiet monochrome drift that leans away from the pointer ---------------- */
export function fluid() {
  const cv = /** @type {HTMLCanvasElement | null} */ (document.getElementById('fluid'));
  if (!cv) return;
  const fx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  const FS = 0.13;
  let FW = 0, FH = 0;
  const size = () => { FW = Math.max(48, Math.round(innerWidth * 1.12 * FS)); FH = Math.max(36, Math.round(innerHeight * 1.12 * FS)); cv.width = FW; cv.height = FH; };
  const P = { x: innerWidth / 2, y: innerHeight / 2, lx: 0, ly: 0, vx: 0, vy: 0, in: false };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; P.x = e.clientX; P.y = e.clientY; if (!P.in) { P.lx = P.x; P.ly = P.y; } P.in = true; }, { passive: true });
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) P.in = false; });
  // monochrome: faint ash light and deeper shade drifting over the soft-black base
  const B = [
    { c: '255,255,255', a: .055, cx: .5, cy: .02, r: .62, ax: .1, ay: .04, f: .05, ph: 0 },
    { c: '255,255,255', a: .03, cx: .12, cy: .7, r: .45, ax: .07, ay: .08, f: .06, ph: 1.7 },
    { c: '0,0,0', a: .35, cx: .86, cy: .5, r: .5, ax: .08, ay: .06, f: .05, ph: 3.1 },
    { c: '255,255,255', a: .035, cx: .82, cy: .95, r: .42, ax: .06, ay: .07, f: .08, ph: 4.4 },
    { c: '0,0,0', a: .3, cx: .2, cy: .3, r: .36, ax: .12, ay: .1, f: .045, ph: 2.2 },
  ].map((b) => ({ ...b, ox: 0, oy: 0, vx: 0, vy: 0 }));
  /** @param {number} t @param {number} dt */
  const draw = (t, dt) => {
    const W = innerWidth * 1.12, H = innerHeight * 1.12, M = Math.max(W, H);
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.fillStyle = '#1a1a1b'; fx.fillRect(0, 0, FW, FH);
    fx.setTransform(FW / W, 0, 0, FH / H, 0, 0);
    const px = P.x + innerWidth * .06, py = P.y + innerHeight * .06;
    for (const b of B) {
      const bx = (b.cx + Math.sin(t * b.f + b.ph) * b.ax) * W + b.ox, by = (b.cy + Math.cos(t * b.f * 1.3 + b.ph) * b.ay) * H + b.oy;
      if (P.in && !reduce.matches) {
        const s = M * .3, fall = Math.exp(-((px - bx) ** 2 + (py - by) ** 2) / (2 * s * s));
        b.vx += P.vx * fall * 1.1 * dt * 60 * dt; b.vy += P.vy * fall * 1.1 * dt * 60 * dt;
      }
      b.vx += (-7 * b.ox - 4 * b.vx) * dt; b.vy += (-7 * b.oy - 4 * b.vy) * dt; b.ox += b.vx * dt; b.oy += b.vy * dt;
      const R = b.r * M, g = fx.createRadialGradient(bx, by, 0, bx, by, R);
      g.addColorStop(0, `rgba(${b.c},${b.a})`); g.addColorStop(.55, `rgba(${b.c},${b.a * .4})`); g.addColorStop(1, `rgba(${b.c},0)`);
      fx.fillStyle = g; fx.fillRect(bx - R, by - R, R * 2, R * 2);
    }
  };
  size();
  addEventListener('resize', size);
  if (reduce.matches) { draw(0, 1 / 60); addEventListener('resize', () => draw(0, 1 / 60)); return; }
  let last = performance.now(), raf = 0;
  /** @param {number} now */
  const tick = (now) => {
    const dt = Math.min(.05, (now - last) / 1000) || 1 / 60; last = now;
    P.vx = (P.x - P.lx) / dt; P.vy = (P.y - P.ly) / dt; P.lx = P.x; P.ly = P.y;
    draw(now / 1000, dt);
    raf = requestAnimationFrame(tick);
  };
  const run = () => { cancelAnimationFrame(raf); if (document.visibilityState === 'visible') { last = performance.now(); raf = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', run);
  // first frame right away, the loop after load so it never competes with first paint
  draw(0, 1 / 60);
  if (document.readyState === 'complete') run(); else addEventListener('load', run, { once: true });
}

/* ---------------- the orb tile: the one piece of colour, and it plays ---------------- */
export function orbTile() {
  const tile = $('.orb-tile'); if (!tile) return;
  const orb = /** @type {HTMLElement} */ (tile.querySelector('.big-orb')), spec = /** @type {HTMLElement} */ (tile.querySelector('.spec'));
  let hue = 0;
  if (fine.matches && !reduce.matches) {
    // the orb leans toward the pointer and its highlight slides the other way, as if lit from the screen
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const step = () => {
      x += (tx - x) * .12; y += (ty - y) * .12;
      orb.style.transform = `translate(${x * 7}px, ${y * 7}px)`;
      spec.style.transform = `translate(${x * 3 - 0}px, ${y * 3}px)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .002 ? requestAnimationFrame(step) : 0;
    };
    addEventListener('pointermove', (e) => {
      const r = tile.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 420);
      tx = dx / d * k; ty = dy / d * k;
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });
  }
  tile.addEventListener('click', () => {
    hue += 60;
    tile.style.setProperty('--hue', `${hue}deg`);
    if (reduce.matches) return;
    tile.animate([{ transform: 'scale(1)' }, { transform: 'scale(.92)', offset: .25 }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  });
}

/** Absolute URL for a path relative to the current page (for install lines and share links). @param {string} rel */
export const abs = (rel) => new URL(rel, location.href).href;

export function boot() {
  document.documentElement.classList.remove('no-js');
  fluid(); reveals(); author(); orbTile();
  // the author pill steps aside when a sticky bar needs the corner
  const bar = document.querySelector('.outbar'), a = $('#author');
  if (bar && a) {
    const sec = bar.closest('section');
    let raf = 0;
    const check = () => { raf = 0; if (!sec) return; const r = sec.getBoundingClientRect(); a.classList.toggle('tucked', r.top < innerHeight * .9 && r.bottom > innerHeight * .4); };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(check); }, { passive: true });
    addEventListener('resize', check);
    check();
  }
  for (const el of $$('[data-abs]')) el.textContent = abs(/** @type {string} */ (el.dataset.abs));
  for (const b of $$('[data-copy-abs]')) bindCopy(b, () => /** @type {string} */ (b.dataset.copyText || '').replace('{url}', abs(/** @type {string} */ (b.dataset.copyAbs))), 'Copied install line');
}
