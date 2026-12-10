// @ts-check
// Life demo: a mini app that runs "alive" from a Life selection, plus the configurator's option previews.
// Springs use the real values parsed from the feel modules at build time. Transform and opacity only.
import { reduce, fine, clamp, springCurve } from './shell.js';

/**
 * @typedef {{ k: number, c: number, m: number }} Spr
 * @typedef {{ press: Spr, snappy: Spr, gentle: Spr, emphasis: Spr, dur: { fast: number, base: number, slow: number },
 *   scale: { button: number, card: number, icon: number }, enter: number, stagger: number, error: { n: number, a0: number, a1: number } }} Tokens
 * @typedef {Record<string, string | string[]>} Selection
 */

/* ================= spring engine (one rAF loop for every demo on the page) ================= */
const EPS = { x: .05, y: .05, s: .0005, sx: .0005, sy: .0005, rx: .02, ry: .02, r: .02, o: .002 };
/** @type {Set<SV>} */ const active = new Set();
/** @type {Set<Mover>} */ const dirty = new Set();
let raf = 0, last = 0;
class SV {
  /** @param {Mover} node @param {string} key @param {number} x */
  constructor(node, key, x) { this.node = node; this.key = key; this.x = x; this.v = 0; this.t = x; this.k = 300; this.c = 28; this.m = 1; this.eps = /** @type {any} */ (EPS)[key] ?? .01; }
}
function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
/** @param {number} now */
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000) || 1 / 60; last = now;
  for (const s of active) {
    const n = Math.ceil(dt * 240), h = dt / n;
    for (let i = 0; i < n; i++) { s.v += ((s.k * (s.t - s.x) - s.c * s.v) / s.m) * h; s.x += s.v * h; }
    if (Math.abs(s.t - s.x) < s.eps && Math.abs(s.v) < s.eps * 12) { s.x = s.t; s.v = 0; active.delete(s); }
    dirty.add(s.node);
  }
  for (const n of dirty) n.render();
  dirty.clear();
  raf = active.size ? requestAnimationFrame(loop) : 0;
}

/** An element whose transform/opacity are driven by springs. */
class Mover {
  /** @param {HTMLElement} el @param {Record<string, number>} init @param {{ persp?: number, onRender?: (n: Mover) => void }} [o] */
  constructor(el, init, o = {}) {
    this.el = el; this.persp = o.persp || 0; this.onRender = o.onRender;
    /** @type {Record<string, SV>} */ this.p = {};
    for (const [k, v] of Object.entries({ x: 0, y: 0, s: 1, sx: 1, sy: 1, rx: 0, ry: 0, r: 0, ...init })) this.p[k] = new SV(this, k, v);
    this.hasO = 'o' in init;
    this.render();
  }
  /** @param {string} k */ get(k) { return this.p[k].x; }
  /** Spring to a target. spring null = snap. @param {string} k @param {number} t @param {Spr | null} spr */
  to(k, t, spr) {
    const s = this.p[k];
    s.t = t;
    if (!spr) { s.x = t; s.v = 0; active.delete(s); this.render(); return; }
    s.k = spr.k; s.c = spr.c; s.m = spr.m;
    active.add(s); kick();
  }
  /** Jump to a value with no motion. @param {string} k @param {number} v */
  set(k, v) { this.to(k, v, null); }
  render() {
    const p = this.p, f = (/** @type {number} */ n) => +n.toFixed(3);
    let t = '';
    if (this.persp) t += `perspective(${this.persp}px) `;
    t += `translate3d(${f(p.x.x)}px, ${f(p.y.x)}px, 0)`;
    if (p.rx.x || p.ry.x) t += ` rotateX(${f(p.rx.x)}deg) rotateY(${f(p.ry.x)}deg)`;
    if (p.r.x) t += ` rotate(${f(p.r.x)}deg)`;
    const sx = p.s.x * p.sx.x, sy = p.s.x * p.sy.x;
    if (sx !== 1 || sy !== 1) t += ` scale(${f(sx)}, ${f(sy)})`;
    this.el.style.transform = t === 'translate3d(0px, 0px, 0)' ? '' : t;
    if (this.hasO) this.el.style.opacity = String(f(clamp(p.o.x, 0, 1)));
    if (this.onRender) this.onRender(this);
  }
}

/* ================= helpers ================= */
const wait = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const isChromium = () => /** @type {any} */ (navigator).userAgentData?.brands?.some((/** @type {any} */ b) => /Chromium/.test(b.brand)) ?? /Chrome\//.test(navigator.userAgent);
let svgDone = false;
export function ensureRefraction() {
  if (svgDone) return; svgDone = true;
  const d = document.createElement('div');
  d.innerHTML = '<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><filter id="life-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.04" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="30" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
  document.body.appendChild(/** @type {Element} */ (d.firstChild));
}
export const canRefract = () => isChromium();

let audio = /** @type {AudioContext | null} */ (null);
/** Tiny synthesized UI sounds (only after a user gesture). @param {'tick'|'pop'|'chime'|'thud'} kind */
function sound(kind) {
  try {
    audio = audio || new AudioContext();
    const a = audio, t = a.currentTime, g = a.createGain();
    g.connect(a.destination);
    const tone = (/** @type {number} */ f0, /** @type {number} */ f1, /** @type {number} */ d, /** @type {number} */ at, /** @type {OscillatorType} */ type = 'sine') => {
      const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d);
      const og = a.createGain(); og.gain.setValueAtTime(0.0001, t + at); og.gain.exponentialRampToValueAtTime(0.07, t + at + 0.008); og.gain.exponentialRampToValueAtTime(0.0001, t + at + d);
      o.connect(og); og.connect(g); o.start(t + at); o.stop(t + at + d + 0.02);
    };
    if (kind === 'tick') tone(2400, 1800, .035, 0);
    if (kind === 'pop') tone(520, 980, .07, 0);
    if (kind === 'chime') { tone(880, 880, .12, 0); tone(1320, 1320, .14, .07); }
    if (kind === 'thud') tone(160, 90, .09, 0, 'triangle');
  } catch { /* no audio: fine */ }
}

const ICON = {
  home: '<svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
  ticket: '<svg viewBox="0 0 24 24"><path d="M3.5 8.5V6a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2.5a2.5 2.5 0 0 0 0 5V18a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-4.5a2.5 2.5 0 0 0 0-5z"/><path d="M14 5v14" stroke-dasharray="2 2.5"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20.3s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.5-7.5 10.1-7.5 10.1z"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M5.5 12.5 10 17l8.5-9.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const APP_HTML = `
<div class="ma-status"><span>9:41</span><i></i></div>
<div class="ma-bar"><div class="cbg"></div><div class="ma-bar-t">Tonight</div></div>
<div class="ma-feed">
  <div class="ma-lg"><h4>Tonight</h4><p>Lagos · 12 events near you</p><span class="ma-av"></span></div>
  <div class="ma-cards">
    <div class="ma-card c1" data-card>
      <span class="lift-sh"></span>
      <div class="clip"><div class="ma-img"><span class="ma-badge">Live</span></div>
        <div class="ma-info"><b>Rooftop Sessions</b><small>Fri · 8 PM · Ikoyi</small></div>
        <span class="glare"></span><span class="spot"></span><div class="sk"><i></i><i></i><i></i></div></div>
      <span class="ma-like" data-hit="like">${ICON.heart}<span class="roll" data-n="128"></span></span>
      <span class="spot-edge"></span><span class="beam"></span>
    </div>
    <div class="ma-card c2" data-card>
      <span class="lift-sh"></span>
      <div class="clip"><div class="ma-img"></div>
        <div class="ma-info"><b>Gallery Night</b><small>Sat · 6 PM · Lekki</small></div>
        <span class="glare"></span><span class="spot"></span><div class="sk"><i></i><i></i><i></i></div></div>
      <span class="ma-price">₦8,000</span>
      <span class="ma-step"><span data-hit="minus">−</span><span class="roll" data-n="1"></span><span data-hit="plus1">+</span></span>
      <span class="spot-edge"></span><span class="beam"></span>
    </div>
  </div>
  <div class="ma-cta" data-hit="cta"><span class="glw"></span><span class="ring"></span><span class="lbl">Get tickets</span><span class="spin"></span><span class="ok">${ICON.ok}</span><span class="sweep"></span></div>
  <div class="ma-err" role="presentation">Sold out for tonight</div>
</div>
<nav class="ma-tabs"><div class="cbg"></div><span class="ma-ind"></span><span class="ma-brand">moshi</span>
  <span class="ma-tab on" data-hit="tab" data-i="0">${ICON.home}<span class="tl">Home</span></span>
  <span class="ma-tab" data-hit="tab" data-i="1">${ICON.search}<span class="tl">Search</span></span>
  <span class="ma-plus" data-hit="create"><span class="glw"></span><span class="ring"></span>${ICON.plus}<span class="tl">Create</span></span>
  <span class="ma-tab" data-hit="tab" data-i="2">${ICON.ticket}<span class="tl">Tickets</span></span>
  <span class="ma-tab" data-hit="tab" data-i="3">${ICON.user}<span class="tl">Profile</span></span>
</nav>
<div class="ma-spinner" style="position:absolute;left:50%;top:46%;width:26px;height:26px;margin:-13px;border-radius:50%;border:3px solid rgba(0,0,0,.12);border-top-color:#121212;opacity:0;animation:spin .8s linear infinite"></div>
<div class="ma-scrim" data-hit="scrim"></div>
<div class="ma-sheet"><div class="cbg"></div><div class="grab"></div><h5>Rooftop Sessions</h5><p>Fri · 8 PM · Ikoyi</p>
  <div class="row"><span>2 × General</span><span>₦16,000</span></div><div class="row"><span>Fees</span><span>₦800</span></div>
  <div class="ma-cta" data-hit="close"><span class="lbl">Pay ₦16,800</span></div></div>
<span class="ma-ghost"></span>`;

/* ================= the mini app ================= */
export class MiniApp {
  /**
   * @param {HTMLElement} stage element with class .stage; the device frame is built inside it
   * @param {{ tokens: Record<string, Tokens>, selection: Selection, mode?: 'alive' | 'static', label: string }} o
   */
  constructor(stage, o) {
    this.stage = stage; this.tokens = o.tokens; this.mode = o.mode || 'alive';
    this.gen = 0; this.inView = false; this.userPaused = reduce.matches; this.idleT = 0; this.loops = 0; this.busy = false;
    stage.innerHTML = `<div class="dev phone"><div class="chrome-bar"><i></i><i></i><i></i><span>moshi.app</span></div><div class="scr"><div class="ma" aria-hidden="true">${APP_HTML}</div></div></div>
      <p class="sr">${o.label}</p>
      <div class="demo-ctl"><button class="btn glass small" type="button" data-play aria-pressed="false"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><span>Pause</span></button><button class="btn glass small icon" type="button" data-replay aria-label="Replay demo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg></button></div>`;
    this.dev = /** @type {HTMLElement} */ (stage.querySelector('.dev'));
    this.root = /** @type {HTMLElement} */ (stage.querySelector('.ma'));
    const q = (/** @type {string} */ s) => /** @type {HTMLElement} */ (this.root.querySelector(s));
    const qa = (/** @type {string} */ s) => /** @type {HTMLElement[]} */ ([...this.root.querySelectorAll(s)]);
    this.q = q;
    /** @type {Selection} */ this.sel = {};
    if (canRefract()) { ensureRefraction(); this.root.classList.add('refract'); }

    // nodes
    this.feed = new Mover(q('.ma-feed'), {}, { onRender: () => this.onScroll() });
    this.lg = new Mover(q('.ma-lg'), {});
    this.cards = qa('.ma-card').map((el) => ({ el, n: new Mover(el, { o: 1 }, { persp: 800 }), sk: /** @type {HTMLElement} */ (el.querySelector('.sk')), r: null }));
    this.cta = new Mover(q('.ma-feed > .ma-cta'), {});
    this.ctaGlw = new Mover(q('.ma-feed > .ma-cta .glw'), {});
    this.plus = new Mover(q('.ma-plus'), {});
    this.ind = new Mover(q('.ma-ind'), {});
    this.tabs = qa('.ma-tab').map((el) => ({ el, n: new Mover(/** @type {HTMLElement} */ (el.querySelector('svg')), {}) }));
    this.like = new Mover(/** @type {HTMLElement} */ (q('.ma-like svg')), {});
    this.sheet = new Mover(q('.ma-sheet'), { o: 1 });
    this.scrim = q('.ma-scrim');
    this.ghost = new Mover(q('.ma-ghost'), { o: 0 });
    this.err = new Mover(q('.ma-err'), { o: 0 });
    this.tab = 0; this.liked = false; this.likes = 128; this.qty = 1;
    this.setRoll(q('.ma-like .roll'), 128, false); this.setRoll(q('.ma-step .roll'), 1, false);

    this.set(o.selection);
    this.bind();
    this.fit();
    new ResizeObserver(() => this.fit()).observe(stage);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { this.inView = e.isIntersecting; this.sync(); }, { threshold: .2 }).observe(stage);
    } else { this.inView = true; }
    document.addEventListener('visibilitychange', () => this.sync());
    this.playBtn = /** @type {HTMLButtonElement} */ (stage.querySelector('[data-play]'));
    this.playBtn.addEventListener('click', () => { this.userPaused = !this.userPaused; this.sync(); });
    /** @type {HTMLButtonElement} */ (stage.querySelector('[data-replay]')).addEventListener('click', () => { this.userPaused = false; this.gen++; this.running = false; this.sync(); });
    this.reset(true);
    this.revealStatic();
    this.sync();
  }

  /* ---------- config ---------- */
  get T() { return this.tokens[/** @type {string} */ (this.sel.feel)] || Object.values(this.tokens)[0]; }
  get still() { return this.mode === 'static' || reduce.matches; }
  /** spring by name, or null (snap) when static / reduced @param {'press'|'snappy'|'gentle'|'emphasis'} name */
  spr(name) { return this.still ? null : this.T[name]; }
  /** @param {string} id */ has(id) { if (this.mode === 'static') return false; const s = this.sel; return (/** @type {string[]} */ (s.packs) || []).includes(id) || ((/** @type {string[]} */ (s.extras) || []).includes(id) && (id !== 'haptics' || s.platform === 'native')); }
  get ix() { return /** @type {string} */ (this.sel.interaction); }
  get web() { return this.sel.platform === 'web'; }

  /** @param {Selection} sel */
  set(sel) {
    const plat = this.sel.platform;
    this.sel = sel;
    const r = this.root, s = this.mode === 'static';
    r.dataset.platform = /** @type {string} */ (sel.platform);
    r.dataset.surface = s ? 'flat' : /** @type {string} */ (sel.surface);
    r.dataset.glow = s ? 'off' : /** @type {string} */ (sel.glow);
    r.dataset.ix = /** @type {string} */ (sel.interaction);
    r.classList.toggle('static', s);
    for (const g of ['packs', 'extras']) for (const id of ['navigation', 'headers', 'buttons-forms', 'lists', 'social', 'commerce', 'overlays', 'haptics', 'sound', 'delight', 'shimmer', 'shake'])
      r.classList.toggle((g === 'packs' ? 'pk-' : 'x-') + id, (/** @type {string[]} */ (sel[g]) || []).includes(id));
    if (plat !== sel.platform) {
      this.dev.className = 'dev ' + (sel.platform === 'web' ? 'web' : 'phone');
      this.fit();
      requestAnimationFrame(() => this.placeInd(false));
    }
    this.clearHover();
    this.onScroll();
  }
  /** @param {'alive'|'static'} m */
  setMode(m) { this.mode = m; this.set(this.sel); this.gen++; this.running = false; this.reset(true); this.revealStatic(); this.sync(); }

  fit() {
    const W = this.stage.clientWidth, H = this.stage.clientHeight;
    const dw = this.dev.offsetWidth, dh = this.dev.offsetHeight;
    if (!W || !H || !dw) return;
    this.scale = Math.min((W - 56) / dw, (H - 56) / dh, 1.1);
    this.dev.style.setProperty('--s', this.scale.toFixed(4));
  }

  /* ---------- run / pause ---------- */
  sync() {
    const can = this.inView && !this.userPaused && document.visibilityState === 'visible';
    this.root.classList.toggle('run', can && !this.still);
    this.playBtn.setAttribute('aria-pressed', String(this.userPaused));
    /** @type {HTMLElement} */ (this.playBtn.querySelector('span')).textContent = this.userPaused ? 'Play' : 'Pause';
    /** @type {HTMLElement} */ (this.playBtn.querySelector('svg')).innerHTML = this.userPaused ? '<path d="M8 5.5v13l11-6.5z"/>' : '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>';
    if (can && !this.running) this.play();
    if (!can) { this.gen++; this.running = false; }
  }
  async play() {
    const g = ++this.gen; this.running = true;
    const ok = () => g === this.gen;
    while (ok()) {
      await this.reset(false);
      if (!ok()) return;
      await this.load(ok); if (!ok()) return;
      await wait(700); if (!ok()) return;
      for (const i of [1, 2, 0]) { this.setTab(i, false); await wait(850); if (!ok()) return; }
      await this.ghostDemo(ok); if (!ok()) return;
      this.toggleLike(false); await wait(this.has('social') || this.has('delight') ? 950 : 600); if (!ok()) return;
      if (this.has('commerce')) { this.step(1, false); await wait(750); if (!ok()) return; }
      this.scrollTo(this.web ? 70 : 110); await wait(1000); if (!ok()) return;
      await this.ctaFlow(this.has('shake') && this.loops % 2 === 1 ? 'error' : 'success', false, ok); if (!ok()) return;
      if (this.has('overlays')) { this.openSheet(true); await wait(1500); if (!ok()) return; this.openSheet(false); await wait(700); if (!ok()) return; }
      this.scrollTo(0); await wait(1200);
      this.loops++;
    }
  }
  /** user touched the demo: stop the script, resume after a quiet moment */
  poke() {
    if (this.running) { this.gen++; this.running = false; }
    clearTimeout(this.idleT);
    this.idleT = window.setTimeout(() => this.sync(), 6000);
  }

  /** @param {boolean} hard */
  async reset(hard) {
    this.ghost.set('o', 0);
    this.openSheet(false, true);
    this.scrollTo(0, !hard);
    this.setTab(0, false, true);
    this.liked = false; this.likes = 128; this.q('.ma-like').classList.remove('on'); this.setRoll(this.q('.ma-like .roll'), 128, false);
    this.qty = 1; this.setRoll(this.q('.ma-step .roll'), 1, false);
    this.ctaState('idle');
    this.clearHover();
    if (!hard) {
      // fade the old content away before the next load
      for (const c of this.cards) c.n.to('o', 0, this.still ? null : this.T.press);
      await wait(this.still ? 0 : 260);
    }
  }
  /** show the end state (used when not autoplaying, e.g. Reduce Motion) */
  revealStatic() {
    this.root.classList.remove('loading');
    /** @type {HTMLElement} */ (this.q('.ma-spinner')).style.opacity = '0';
    for (const c of this.cards) { c.n.set('o', 1); c.n.set('y', 0); }
  }

  /* ---------- load: spinner (static) | skeleton shimmer | stagger entrance ---------- */
  /** @param {() => boolean} ok */
  async load(ok) {
    const T = this.T, sp = /** @type {HTMLElement} */ (this.q('.ma-spinner'));
    for (const c of this.cards) { c.n.set('o', this.has('shimmer') && !this.still ? 1 : 0); c.n.set('y', 0); }
    if (this.mode === 'static') {
      sp.style.opacity = '1'; await wait(1100); sp.style.opacity = '0'; if (!ok()) return;
      for (const c of this.cards) c.n.set('o', 1);
      return;
    }
    if (this.has('shimmer')) {
      this.root.classList.add('loading');
      for (const c of this.cards) { c.sk.style.transition = 'none'; c.sk.style.opacity = ''; }
      await wait(1300); if (!ok()) return;
      for (const c of this.cards) { c.sk.style.transition = `opacity ${T.dur.base}ms`; }
      this.root.classList.remove('loading');
      if (this.has('lists')) this.cards.forEach((c, i) => { c.n.set('y', T.enter); setTimeout(() => c.n.to('y', 0, this.spr('gentle')), i * T.stagger); });
    } else if (this.has('lists')) {
      this.cards.forEach((c, i) => { c.n.set('y', T.enter * 2); setTimeout(() => { c.n.to('o', 1, this.spr('gentle')); c.n.to('y', 0, this.spr('gentle')); }, 120 + i * T.stagger * 2); });
    } else {
      await wait(500);
      for (const c of this.cards) c.n.set('o', 1);
    }
    if (this.sel.glow === 'vivid' && !this.still) { const sw = this.q('.ma-feed > .ma-cta .sweep'); sw.classList.remove('go'); void sw.offsetWidth; sw.classList.add('go'); }
  }

  /* ---------- tabs ---------- */
  /** @param {number} i @param {boolean} user @param {boolean} [snap] */
  setTab(i, user, snap) {
    const changed = i !== this.tab;
    this.tab = i;
    this.tabs.forEach((t, j) => {
      t.el.classList.toggle('on', j === i);
      t.n.to('s', j === i && this.has('navigation') && !this.web ? 1.08 : 1, snap ? null : this.spr('snappy'));
    });
    this.placeInd(!snap && this.has('navigation'));
    if (changed && !snap) { this.haptic(this.tabs[i].el, 'sel'); if (user) this.sfx('tick'); }
  }
  /** @param {boolean} animate */
  placeInd(animate) {
    const t = this.tabs[this.tab].el, ind = this.ind;
    const w = this.web ? t.offsetWidth : 44;
    const x = t.offsetLeft + (t.offsetWidth - w) / 2;
    const prevW = parseFloat(ind.el.style.width) || w;
    ind.el.style.width = w + 'px';
    if (animate && !this.still) {
      ind.set('sx', prevW / w);
      ind.to('sx', 1, this.T.snappy);
      ind.el.style.transformOrigin = '0 50%';
      ind.to('x', x, this.T.snappy);
    } else { ind.set('sx', 1); ind.set('x', x); }
  }

  /* ---------- scroll + headers ---------- */
  /** @param {number} y @param {boolean} [snap] */
  scrollTo(y, snap) { this.feed.to('y', -y, snap ? null : this.spr('gentle')); }
  onScroll() {
    if (!this.feed) return;
    const y = -this.feed.get('y'), p = clamp((y - 24) / 40, 0, 1), on = this.has('headers');
    this.root.classList.toggle('nohead', !on);
    const bar = /** @type {HTMLElement} */ (this.q('.ma-bar .cbg')), t = /** @type {HTMLElement} */ (this.q('.ma-bar-t'));
    bar.style.opacity = on ? String(p) : '0';
    t.style.opacity = on ? String(p) : '0';
    t.style.transform = on ? `translateY(${((1 - p) * 6).toFixed(2)}px)` : '';
    if (this.lg) { const k = on ? 1 - p * .12 : 1; this.lg.el.style.opacity = on ? String(Math.max(0, 1 - p * 1.8)) : '1'; this.lg.el.style.transform = k !== 1 ? `scale(${k.toFixed(3)})` : ''; }
    if (this.web) /** @type {HTMLElement} */ (this.q('.ma-tabs .cbg')).style.opacity = on ? String(p) : '';
    else /** @type {HTMLElement} */ (this.q('.ma-tabs .cbg')).style.opacity = '';
  }

  /* ---------- like + rolling numbers ---------- */
  /** @param {HTMLElement} el @param {number} n @param {boolean} animate */
  setRoll(el, n, animate) {
    const digits = String(n).split('');
    if (el.childElementCount !== digits.length) {
      el.innerHTML = digits.map(() => `<span>${'0123456789'.split('').map((d) => `<span>${d}</span>`).join('')}</span>`).join('');
      animate = false;
    }
    const spr = this.T.snappy, curve = springCurve(spr.k, spr.c, spr.m);
    [...el.children].forEach((col, i) => {
      const to = `translateY(${-Number(digits[i])}em)`;
      const c = /** @type {HTMLElement} */ (col);
      if (c.style.transform === to) return;
      if (animate && !this.still && this.has('delight')) {
        const from = c.style.transform || 'translateY(0em)';
        c.animate([{ transform: from }, { transform: to }], { duration: curve.ms, easing: CSS.supports('transition-timing-function', 'linear(0, 1)') ? curve.easing : 'ease-out' });
      }
      c.style.transform = to;
    });
  }
  /** @param {boolean} user */
  toggleLike(user) {
    this.liked = !this.liked; this.likes += this.liked ? 1 : -1;
    const el = this.q('.ma-like');
    el.classList.toggle('on', this.liked);
    this.setRoll(/** @type {HTMLElement} */ (el.querySelector('.roll')), this.likes, true);
    if (this.has('social') && !this.still) { this.like.set('s', .8); this.like.to('s', 1, this.T.emphasis); }
    if (this.liked && this.has('delight') && !this.still) this.burst(el);
    this.haptic(el, 'light');
    if (user) this.sfx('pop');
  }
  /** @param {HTMLElement} el */
  burst(el) {
    const p = this.local(el), n = 8;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('span'); d.className = 'pt';
      d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.style.background = i % 2 ? '#ff3d5e' : '#ffb23a';
      this.root.appendChild(d);
      const a = (i / n) * Math.PI * 2, r = 26 + (i % 3) * 6;
      d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) scale(.3)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.then(() => d.remove(), () => d.remove());
      setTimeout(() => d.remove(), 1800); // never leave nodes behind if an animation stalls
    }
  }
  /** @param {number} d @param {boolean} user */
  step(d, user) {
    this.qty = clamp(this.qty + d, 0, 9);
    this.setRoll(this.q('.ma-step .roll'), this.qty, true);
    this.haptic(this.q('.ma-step'), 'sel');
    if (user) this.sfx('tick');
  }

  /* ---------- CTA: press, loading -> success | error ---------- */
  /** @param {'idle'|'loading'|'ok'|'err'} s */
  ctaState(s) {
    const c = this.q('.ma-feed > .ma-cta'), f = this.still ? 0 : this.T.dur.base;
    const show = (/** @type {string} */ sel, /** @type {boolean} */ on) => { const e = /** @type {HTMLElement} */ (c.querySelector(sel)); e.style.transition = `opacity ${f}ms, transform ${f}ms`; e.style.opacity = on ? '1' : '0'; e.style.transform = on ? 'none' : 'scale(.8)'; };
    show('.lbl', s === 'idle' || s === 'err'); show('.spin', s === 'loading'); show('.ok', s === 'ok');
    c.classList.toggle('err', s === 'err');
    /** @type {HTMLElement} */ (c.querySelector('.lbl')).textContent = s === 'err' ? 'Try again' : 'Get tickets';
    this.err.to('o', s === 'err' ? 1 : 0, this.still ? null : this.T.press);
    this.err.to('y', s === 'err' ? 4 : 0, this.spr('snappy'));
  }
  /** @param {'success'|'error'} result @param {boolean} user @param {() => boolean} [ok] */
  async ctaFlow(result, user, ok = () => true) {
    if (this.busy) return; this.busy = true;
    const el = this.cta.el;
    await this.press(el, this.cta, 'button', true, user);
    await wait(130);
    this.press(el, this.cta, 'button', false, user);
    this.haptic(el, 'medium');
    if (this.has('buttons-forms')) {
      this.ctaState('loading'); await wait(900);
      if (!ok()) { this.busy = false; return; }
    }
    if (result === 'success') {
      if (this.has('buttons-forms')) this.ctaState('ok');
      this.haptic(el, 'success'); if (user) this.sfx('chime');
      if (this.has('delight') && !this.still) this.confetti();
      await wait(1100);
    } else {
      this.ctaState('err'); this.haptic(el, 'error'); if (user) this.sfx('thud');
      if (this.has('shake') && !this.still) this.shake(el);
      await wait(1300);
    }
    this.ctaState('idle');
    this.busy = false;
  }
  /** @param {HTMLElement} el */
  shake(el) {
    const { n, a0, a1 } = this.T.error;
    if (!n) return;
    const frames = [{ transform: 'translateX(0)' }];
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (n === 1 ? 0 : i / (n - 1)); frames.push({ transform: `translateX(${-a}px)` }, { transform: `translateX(${a}px)` }); }
    frames.push({ transform: 'translateX(0)' });
    el.animate(frames, { duration: 120 + n * 150, easing: 'ease-in-out', composite: 'add' });
  }
  confetti() {
    const box = this.root.getBoundingClientRect(), s = this.scale || 1, W = box.width / s;
    const cols = ['#ff6a4d', '#ffb23a', '#8f7bff', '#46d1c7', '#ff3d5e'];
    for (let i = 0; i < 36; i++) {
      const d = document.createElement('span'); d.className = 'cf';
      d.style.left = W / 2 + 'px'; d.style.top = '40%'; d.style.background = cols[i % cols.length];
      this.root.appendChild(d);
      const ang = -Math.PI / 2 + (Math.random() - .5) * 2.2, sp = 120 + Math.random() * 150;
      const dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp;
      d.animate([
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${dx * .9}px, ${dy * .9}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: .45 },
        { transform: `translate(${dx}px, ${dy + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 200, easing: 'cubic-bezier(.25,.6,.4,1)' }).finished.then(() => d.remove(), () => d.remove());
      setTimeout(() => d.remove(), 1800); // never leave nodes behind if an animation stalls
    }
  }

  /* ---------- sheet (overlays pack) ---------- */
  /** @param {boolean} open @param {boolean} [snap] */
  openSheet(open, snap) {
    const sp = snap ? null : this.spr('gentle');
    this.scrim.style.transition = `opacity ${snap || this.still ? 0 : this.T.dur.base}ms`;
    this.scrim.style.opacity = open ? '1' : '0';
    this.scrim.style.pointerEvents = open ? 'auto' : 'none';
    if (this.web) {
      this.sheet.set('y', 0);
      this.sheet.to('o', open ? 1 : 0, snap || this.still ? null : this.T.press);
      this.sheet.to('s', open ? 1 : .94, sp);
    } else {
      this.sheet.set('o', 1); this.sheet.set('s', 1);
      this.sheet.to('y', open ? 0 : 330, sp);
    }
    this.sheetOpen = open;
  }

  /* ---------- haptics (visualised) + sound ---------- */
  /** @param {HTMLElement} el @param {'sel'|'light'|'medium'|'success'|'error'} kind */
  haptic(el, kind) {
    if (!this.has('haptics') || this.still) return;
    const p = this.local(el);
    const h = document.createElement('span'); h.className = 'hap';
    h.style.left = p.x + 'px'; h.style.top = p.y + 'px';
    this.root.appendChild(h);
    const big = kind === 'medium' || kind === 'success' || kind === 'error';
    h.animate([{ transform: 'scale(.5)', opacity: .9 }, { transform: `scale(${big ? 1.8 : 1.3})`, opacity: 0 }], { duration: big ? 520 : 380, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.then(() => h.remove(), () => h.remove());
      setTimeout(() => h.remove(), 1800); // never leave nodes behind if an animation stalls
    if (big) this.dev.querySelector('.scr')?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-1px)' }, { transform: 'translateX(1px)' }, { transform: 'translateX(0)' }], { duration: 120, iterations: kind === 'error' ? 2 : 1 });
  }
  /** @param {'tick'|'pop'|'chime'|'thud'} kind */
  sfx(kind) { if (this.has('sound') && !reduce.matches && this.mode !== 'static') sound(kind); }

  /* ---------- geometry ---------- */
  /** element centre in app coordinates @param {HTMLElement} el */
  local(el) {
    const a = this.root.getBoundingClientRect(), r = el.getBoundingClientRect(), s = this.scale || 1;
    return { x: (r.left - a.left + r.width / 2) / s, y: (r.top - a.top + r.height / 2) / s };
  }

  /* ---------- press feedback ---------- */
  /**
   * @param {HTMLElement} el @param {Mover} n @param {'button'|'card'|'icon'} kind @param {boolean} down @param {boolean} user
   */
  async press(el, n, kind, down, user) {
    const T = this.T, sc = T.scale[kind];
    n.to('s', down ? sc : 1, this.spr('press'));
    if (this.ix === 'scale' && !this.still) el.style.opacity = down ? '.92' : '';
    const glw = /** @type {HTMLElement | null} */ (el.querySelector(':scope > .glw'));
    if (glw && !this.still && this.sel.glow !== 'off') {
      if (down) glw.animate([{ opacity: this.sel.glow === 'vivid' ? .9 : 1, filter: 'blur(0px)' }, { opacity: 1, filter: 'blur(3px)' }], { duration: T.dur.fast, fill: 'forwards' });
      else {
        glw.getAnimations().forEach((a) => a.cancel());
        if (this.sel.glow === 'vivid') {
          const ring = /** @type {HTMLElement | null} */ (el.querySelector(':scope > .ring'));
          ring && ring.animate([{ transform: 'scale(1)', opacity: .4 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
    }
    if (!user) await wait(T.dur.fast);
  }

  /* ---------- hover & press styles on cards ---------- */
  clearHover() {
    for (const c of this.cards || []) {
      c.n.to('rx', 0, this.spr('snappy')); c.n.to('ry', 0, this.spr('snappy')); c.n.to('s', 1, this.spr('snappy')); c.n.to('y', 0, this.spr('snappy'));
      for (const s of ['.spot', '.spot-edge', '.glare', '.lift-sh']) /** @type {HTMLElement} */ (c.el.querySelector(s)).style.opacity = '0';
      c.el.style.opacity = '';
    }
    for (const n of [this.cta, this.plus]) if (n) { n.to('x', 0, this.spr('snappy')); n.to('y', 0, this.spr('snappy')); }
  }
  /**
   * Pointer over a card (px, py in 0..1 of the card). Only for fine pointers (web platform).
   * @param {{ el: HTMLElement, n: Mover }} c @param {number} px @param {number} py @param {boolean} on
   */
  hoverCard(c, px, py, on) {
    if (this.still) return;
    const S = this.spr('snappy'), T = this.T, ix = this.ix;
    const L = (/** @type {string} */ s) => /** @type {HTMLElement} */ (c.el.querySelector(s));
    const dur = `opacity ${T.dur.base}ms`;
    if (ix === 'scale') c.n.to('s', on ? 1.01 : 1, S);
    if (ix === 'lift') { c.n.to('y', on ? -4 : 0, S); L('.lift-sh').style.transition = dur; L('.lift-sh').style.opacity = on ? '1' : '0'; }
    if (ix === 'spotlight') {
      for (const s of ['.spot', '.spot-edge']) { const e = L(s); e.style.transition = dur; e.style.opacity = on ? '1' : '0'; e.style.setProperty('--x', (px * 100).toFixed(1) + '%'); e.style.setProperty('--y', (py * 100).toFixed(1) + '%'); }
    }
    if (ix === 'tilt') {
      c.n.to('ry', on ? (px - .5) * 12 : 0, S); c.n.to('rx', on ? -(py - .5) * 12 : 0, S);
      const g = L('.glare'); g.style.transition = dur; g.style.opacity = on ? '1' : '0';
      g.style.setProperty('--ga', `${Math.round(Math.atan2(py - .5, px - .5) * 180 / Math.PI + 180 + 90)}deg`);
    }
  }
  /** Press on a card at (px, py). @param {{ el: HTMLElement, n: Mover }} c @param {number} px @param {number} py @param {boolean} down */
  pressCard(c, px, py, down) {
    const T = this.T, P = this.spr('press'), ix = this.ix;
    c.n.to('s', down ? T.scale.card : (ix === 'scale' && this.hovering === c && this.web ? 1.01 : 1), P);
    if (this.still) return;
    if (ix === 'scale') c.el.style.opacity = down ? '.92' : '';
    if (ix === 'lift') { c.n.to('y', down ? 0 : (this.hovering === c && this.web ? -4 : 0), P); /** @type {HTMLElement} */ (c.el.querySelector('.lift-sh')).style.opacity = down ? '0' : (this.hovering === c && this.web ? '1' : '0'); }
    if (ix === 'tilt' && !this.web) { c.n.to('ry', down ? (px - .5) * 8 : 0, this.spr('snappy')); c.n.to('rx', down ? -(py - .5) * 8 : 0, this.spr('snappy')); }
    if (ix === 'spotlight' && down) {
      const clip = /** @type {HTMLElement} */ (c.el.querySelector('.clip'));
      const r = document.createElement('span'); r.className = 'ripple';
      r.style.left = (px * 100) + '%'; r.style.top = (py * 100) + '%';
      clip.appendChild(r);
      r.animate([{ transform: 'scale(.6)', opacity: .18 * 3 }, { transform: 'scale(1)', opacity: 0 }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.then(() => r.remove(), () => r.remove());
      setTimeout(() => r.remove(), 1800); // never leave nodes behind if an animation stalls
    }
  }

  /* ---------- ghost pointer shows the hover style without a mouse ---------- */
  /** @param {() => boolean} ok */
  async ghostDemo(ok) {
    if (this.still) return;
    const c = this.cards[0], g = this.ghost, app = this.root.getBoundingClientRect(), s = this.scale || 1;
    const r = c.el.getBoundingClientRect();
    const box = { x: (r.left - app.left) / s, y: (r.top - app.top) / s, w: r.width / s, h: r.height / s };
    const S = this.T.gentle;
    g.el.classList.toggle('touch', !this.web);
    const at = (/** @type {number} */ px, /** @type {number} */ py, /** @type {boolean} */ snap) => { g.to('x', box.x + box.w * px, snap ? null : S); g.to('y', box.y + box.h * py, snap ? null : S); };
    if (this.web) {
      at(1.15, 1.2, true); g.to('o', 1, this.T.press); at(.3, .35, false);
      const path = [[.3, .35], [.55, .3], [.78, .5], [.6, .72], [.35, .6]];
      let i = 0;
      while (ok() && i < path.length) {
        const [px, py] = path[i++]; at(px, py, false);
        const tEnd = performance.now() + 330;
        while (ok() && performance.now() < tEnd) {
          await wait(16);
          const fx = (g.get('x') - box.x) / box.w, fy = (g.get('y') - box.y) / box.h;
          this.hoverCard(c, clamp(fx, 0, 1), clamp(fy, 0, 1), true);
          this.magnet(g.get('x'), g.get('y'));
        }
      }
      if (!ok()) return;
      this.pressCard(c, .4, .55, true); await wait(140); this.pressCard(c, .4, .55, false); await wait(260);
      at(1.2, 1.3, false); g.to('o', 0, this.T.press);
      this.hoverCard(c, .5, .5, false);
      await wait(400);
    } else {
      at(.55, .45, true); g.set('s', 1.3); g.to('o', 1, this.T.press); g.to('s', 1, this.T.press);
      await wait(260); if (!ok()) return;
      this.pressCard(c, .55, .45, true); g.to('s', .85, this.T.press);
      await wait(420); if (!ok()) return;
      this.pressCard(c, .55, .45, false); g.to('s', 1.2, this.T.press); g.to('o', 0, this.T.press);
      await wait(500);
    }
  }

  /** magnetic pull on hero controls toward a point in app coordinates @param {number} x @param {number} y */
  magnet(x, y) {
    if (this.ix !== 'magnetic' || this.still || !this.web) return;
    for (const n of [this.cta, this.plus]) {
      const p = this.local(n.el), dx = x - (p.x - n.get('x')), dy = y - (p.y - n.get('y'));
      const w = n.el.offsetWidth / 2 + 80, h = n.el.offsetHeight / 2 + 80, inR = Math.abs(dx) < w && Math.abs(dy) < h;
      const k = 6 / Math.max(w, h);
      n.to('x', inR ? clamp(dx * k * 1.6, -6, 6) : 0, this.T.snappy); n.to('y', inR ? clamp(dy * k * 1.6, -6, 6) : 0, this.T.snappy);
    }
  }

  /* ---------- real input ---------- */
  bind() {
    const r = this.root;
    /** @param {PointerEvent} e */
    const rel = (e, /** @type {HTMLElement} */ el) => { const b = el.getBoundingClientRect(); return { px: clamp((e.clientX - b.left) / b.width, 0, 1), py: clamp((e.clientY - b.top) / b.height, 0, 1) }; };
    /** @param {PointerEvent} e */
    const appXY = (e) => { const a = r.getBoundingClientRect(), s = this.scale || 1; return { x: (e.clientX - a.left) / s, y: (e.clientY - a.top) / s }; };
    r.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const { x, y } = appXY(e);
      const tb = /** @type {HTMLElement} */ (this.q('.ma-tabs .cbg'));
      const tr = tb.getBoundingClientRect(), s = this.scale || 1;
      tb.style.setProperty('--lx', ((e.clientX - tr.left) / s).toFixed(0) + 'px'); tb.style.setProperty('--ly', ((e.clientY - tr.top) / s).toFixed(0) + 'px');
      if (!this.web || !fine.matches) return;
      this.magnet(x, y);
      const c = this.cards.find((c) => c.el.contains(/** @type {Element} */ (e.target)));
      if (this.hovering && this.hovering !== c) { this.hoverCard(this.hovering, .5, .5, false); this.hovering = null; }
      if (c) { this.hovering = c; const p = rel(e, c.el); this.hoverCard(c, p.px, p.py, true); }
    });
    r.addEventListener('pointerleave', () => { if (this.hovering) this.hoverCard(this.hovering, .5, .5, false); this.hovering = null; this.magnet(-999, -999); });
    r.addEventListener('pointerdown', (e) => {
      this.poke();
      const t = /** @type {HTMLElement} */ (e.target), hit = /** @type {HTMLElement | null} */ (t.closest('[data-hit]'));
      const c = this.cards.find((c) => c.el.contains(t));
      if (hit) {
        const k = hit.dataset.hit;
        if (k === 'tab') { const i = Number(hit.dataset.i); const n = this.tabs[i].n; this.press(hit, n, 'icon', true, true); this.setTab(i, true); }
        if (k === 'create') { this.press(hit, this.plus, 'icon', true, true); this.haptic(hit, 'medium'); }
        if (k === 'like') { this.toggleLike(true); }
        if (k === 'plus1' || k === 'minus') this.step(k === 'plus1' ? 1 : -1, true);
        if (k === 'cta') this.ctaFlow(this.qty === 0 && this.has('commerce') ? 'error' : 'success', true);
        if (k === 'scrim' || k === 'close') this.openSheet(false);
        this.downHit = hit;
      } else if (c) { const p = rel(e, c.el); this.pressCard(c, p.px, p.py, true); this.downCard = c; this.downP = p; }
    });
    const up = () => {
      const h = this.downHit;
      if (h && h.dataset.hit === 'tab') this.press(h, this.tabs[Number(h.dataset.i)].n, 'icon', false, true);
      if (h && h.dataset.hit === 'create') {
        this.press(h, this.plus, 'icon', false, true);
        if (this.has('navigation') && !this.still) { this.plus.to('r', 45, this.T.snappy); setTimeout(() => this.plus.to('r', 0, this.T.snappy), 700); }
      }
      if (this.downCard) { this.pressCard(this.downCard, this.downP.px, this.downP.py, false); if (this.has('overlays') && !this.busy) this.openSheet(true); }
      this.downHit = null; this.downCard = null;
    };
    r.addEventListener('pointerup', up);
    r.addEventListener('pointercancel', up);
  }
}

/* ================= option previews in the configurator ================= */
/**
 * @param {HTMLElement} form @param {() => Tokens} tok current feel tokens (hover cards use the selected feel)
 */
export function attachPreviews(form, tok) {
  if (canRefract()) { ensureRefraction(); form.classList.add('refract'); }
  const still = reduce.matches;

  // motion feel: a knob springing between two ends with that feel's snappy spring (CSS linear() from build)
  const feels = /** @type {HTMLElement[]} */ ([...form.querySelectorAll('.oprev.f')]);
  const glows = /** @type {HTMLElement[]} */ ([...form.querySelectorAll('.oprev.g')]);
  const size = () => feels.forEach((f) => { const tr = /** @type {HTMLElement} */ (f.querySelector('.track')); f.style.setProperty('--fx', Math.max(0, tr.clientWidth - 52) + 'px'); });
  size(); addEventListener('resize', size);
  if (still) { feels.forEach((f) => f.classList.add('end')); }
  else if ('IntersectionObserver' in window) {
    let vis = false, t = 0;
    const tick = () => { feels.forEach((f) => f.classList.toggle('end')); t = window.setTimeout(tick, 1500); };
    new IntersectionObserver(([e]) => {
      vis = e.isIntersecting;
      clearTimeout(t);
      if (vis) t = window.setTimeout(tick, 300);
      glows.forEach((g) => g.classList.toggle('run', vis));
    }).observe(/** @type {HTMLElement} */ (feels[0]?.closest('.grp') || form));
    const gg = glows[0]?.closest('.grp');
    if (gg) new IntersectionObserver(([e]) => glows.forEach((g) => g.classList.toggle('run', e.isIntersecting))).observe(gg);
  }

  // liquid glass highlight follows the pointer
  for (const o of /** @type {HTMLElement[]} */ ([...form.querySelectorAll('.opt[data-surface="liquid-glass"]')])) {
    const m = /** @type {HTMLElement} */ (o.querySelector('.mat.liquid'));
    o.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); m.style.setProperty('--lx', (e.clientX - r.left).toFixed(0) + 'px'); m.style.setProperty('--ly', (e.clientY - r.top).toFixed(0) + 'px'); });
  }

  // hover & press cards are themselves the example
  for (const o of /** @type {HTMLElement[]} */ ([...form.querySelectorAll('.opt[data-ix]')])) {
    const ix = /** @type {string} */ (o.dataset.ix), mini = /** @type {HTMLElement} */ (o.querySelector('.mini'));
    const n = new Mover(o, {}, { persp: 800 }), inner = new Mover(mini, {});
    let rect = /** @type {DOMRect | null} */ (null), over = false;
    const S = () => (still ? null : tok().snappy), P = () => (still ? null : tok().press);
    o.addEventListener('pointerenter', (e) => {
      rect = o.getBoundingClientRect();
      if (e.pointerType === 'touch' || !fine.matches) return;
      over = true;
      if (still) return;
      if (ix === 'scale') n.to('s', 1.02, S());
      if (ix === 'lift') n.to('y', -4, S());
    });
    o.addEventListener('pointermove', (e) => {
      if (!rect) rect = o.getBoundingClientRect();
      const px = clamp((e.clientX - rect.left) / rect.width, 0, 1), py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      o.style.setProperty('--x', (px * 100).toFixed(1) + '%'); o.style.setProperty('--y', (py * 100).toFixed(1) + '%');
      if (!over || still) return;
      if (ix === 'tilt') { n.to('ry', (px - .5) * 12, S()); n.to('rx', -(py - .5) * 12, S()); o.style.setProperty('--ga', `${Math.round(Math.atan2(py - .5, px - .5) * 180 / Math.PI + 270)}deg`); }
      if (ix === 'magnetic') { n.to('x', (px - .5) * 12, S()); n.to('y', (py - .5) * 12, S()); inner.to('x', (px - .5) * 20, S()); inner.to('y', (py - .5) * 20, S()); }
    });
    o.addEventListener('pointerleave', () => {
      over = false; rect = null;
      for (const k of ['x', 'y', 'rx', 'ry']) n.to(k, 0, S());
      n.to('s', 1, S()); inner.to('x', 0, S()); inner.to('y', 0, S());
    });
    o.addEventListener('pointerdown', (e) => {
      if (still) return;
      const T = tok();
      n.to('s', T.scale.card, P());
      if (ix === 'lift') n.to('y', 0, P());
      if (ix === 'tilt' && e.pointerType === 'touch') { const r = o.getBoundingClientRect(); n.to('ry', ((e.clientX - r.left) / r.width - .5) * 8, S()); n.to('rx', -((e.clientY - r.top) / r.height - .5) * 8, S()); }
      if (ix === 'spotlight') {
        const r = o.getBoundingClientRect(), d = document.createElement('span');
        d.className = 'ripple'; d.style.left = (e.clientX - r.left) + 'px'; d.style.top = (e.clientY - r.top) + 'px';
        d.style.zIndex = '3';
        const prev = /** @type {HTMLElement} */ (o.querySelector('.oprev')); prev.appendChild(d);
        const pr = prev.getBoundingClientRect(); d.style.left = (e.clientX - pr.left) + 'px'; d.style.top = (e.clientY - pr.top) + 'px';
        d.animate([{ transform: 'scale(.6)', opacity: .5 }, { transform: 'scale(1)', opacity: 0 }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.then(() => d.remove(), () => d.remove());
      setTimeout(() => d.remove(), 1800); // never leave nodes behind if an animation stalls
      }
    });
    const release = () => {
      if (still) return;
      n.to('s', over && ix === 'scale' ? 1.02 : 1, P());
      if (ix === 'lift') n.to('y', over ? -4 : 0, P());
      if (ix === 'tilt' && !over) { n.to('rx', 0, S()); n.to('ry', 0, S()); }
    };
    o.addEventListener('pointerup', release); o.addEventListener('pointercancel', release);
  }
}
