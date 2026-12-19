// Whisp: the Whisper agent. A small glossy-black ghost (a whisper you can
// see) with white pill eyes, a thin iridescent rim of light, and two soft
// arms that grow out of its sides. Every part is moved by small springs, so
// poses blend into each other, and the hem ripples as it floats.
import { ICONS, LOGO } from './icons.js';

const NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let uid = 0;

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const grad = (defs, type, id, attrs, stops) => {
  const g = el(type, { id, ...attrs }, defs);
  stops.forEach(([o, c, a = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
  return g;
};
const f2 = (n) => n.toFixed(2);

// Geometry, in the -60..60 view box.
const ROOT = [19, 3];   // where the arms grow out of the body
const ARM = 26;         // resting arm length: shorter reaches curl the arm
const TIP = { open: 8, grip: 9, point: 4.6 };

// The ghost's outline. The hem ripples with time (w).
function bodyPath(w) {
  const a = Math.sin(w) * 1.6, b = Math.sin(w + 2.1) * 1.6, c = Math.sin(w + 4.2) * 1.6;
  return `M-25,4 C-25,-23 -14.5,-37 0,-37 C14.5,-37 25,-23 25,4 C25.2,12 26.2,18 26.4,22.5 `
    + `Q${f2(18 + a)},${f2(31.5 + a)} 8.8,${f2(23.5 + b * .4)} Q${f2(b * .6)},${f2(32 + b)} -8.8,${f2(23.5 + c * .4)} `
    + `Q${f2(-18 + c)},${f2(31.5 + c)} -26.4,22.5 C-26.2,18 -25.2,12 -25,4Z`;
}

// Poses. b: body [x, y, tilt]. look: eyes [-1..1]. L / R: arm tip [x, y, rotation, shape].
// prop: what the arms hold. fx: a small looping motion on top of the pose.
export const POSES = {
  idle:   { b: [0, 0, 0],   look: [0, 0],      L: [-34, 19, 0, 'open'],  R: [34, 19, 0, 'open'] },
  listen: { b: [0, -1, 0],  look: [0, -.1],    L: [-33, -15, 0, 'open'], R: [33, -15, 0, 'open'], fx: 'listen' },
  laptop: { b: [0, -2, 0],  look: [.15, .75],  L: [-17, 33, 0, 'grip'],  R: [17, 33, 0, 'grip'], prop: 'laptop', fx: 'type' },
  read:   { b: [0, -2, 0],  look: [0, .9],     L: [-17, 24, 0, 'grip'],  R: [17, 24, 0, 'grip'], prop: 'paper', fx: 'scan' },
  book:   { b: [0, -2, 0],  look: [0, .9],     L: [-22, 25, 0, 'grip'],  R: [22, 25, 0, 'grip'], prop: 'book', fx: 'scan' },
  hold:   { b: [0, -2, 0],  look: [0, .5],     L: [-14, 27, 0, 'grip'],  R: [14, 27, 0, 'grip'], prop: 'card', expr: 'happy' },
  search: { b: [-2, 0, -3], look: [.55, -.1],  L: [-34, 19, 0, 'open'],  R: [29, 6, 0, 'grip'], prop: 'lens', fx: 'search' },
  think:  { b: [0, 0, -5],  look: [-.6, -.8],  L: [-34, 19, 0, 'open'],  R: [12, 4, 0, 'open'], fx: 'think' },
  point:  { b: [3, 0, 6],   look: [.45, 1],    L: [-34, 17, 0, 'open'],  R: [31, 40, 0, 'point'], expr: 'happy' },
  pull:   { b: [0, 3, 0],   look: [.2, 1],     L: [-34, 16, 0, 'open'],  R: [17, 50, 0, 'grip'], sq: [1.04, .95] },
  write:  { b: [-2, -1, 0], look: [.15, .9],   L: [-20, 31, 0, 'grip'],  R: [12, 27, 0, 'grip'], prop: 'pad', fx: 'write' },
  wave:   { b: [0, 0, -3],  look: [0, 0],      L: [-34, 19, 0, 'open'],  R: [34, -24, 0, 'open'], expr: 'happy', fx: 'wave' },
  cheer:  { b: [0, -4, 0],  look: [0, -.2],    L: [-30, -31, 0, 'open'], R: [30, -31, 0, 'open'], expr: 'happy', fx: 'cheer' },
  peek:      { b: [0, 0, 0],   look: [0, .15], L: [-21, 17, 0, 'grip'], R: [21, 17, 0, 'grip'] },
  peekPoint: { b: [-3, 0, -6], look: [.7, .5], L: [-21, 17, 0, 'grip'], R: [38, 5, 0, 'point'], expr: 'happy' },
  peekDown:  { b: [-2, 0, -4], look: [.55, .9], L: [-21, 17, 0, 'grip'], R: [35, 16, 0, 'point'], expr: 'happy' },
  peekWave:  { b: [0, 0, 0],   look: [0, 0],   L: [-21, 17, 0, 'grip'], R: [33, -16, 0, 'open'], expr: 'happy', fx: 'wave' },
};

// Spring keys and their stiffness (k) and damping (c).
const KEYS = {
  bx: [170, 17], by: [170, 15], br: [150, 14], sx: [260, 13], sy: [260, 13],
  lx: [120, 15], ly: [120, 15],
  Lx: [150, 15], Ly: [150, 14], Lw: [200, 18], Rx: [140, 15], Ry: [140, 14], Rw: [200, 18],
  ps: [260, 20], hs: [220, 18], sink: [150, 17], glow: [90, 14],
};

const instances = new Set();
let running = false, last = 0;
function frame(now) {
  const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
  for (const a of instances) if (a.visible) a.step(dt, now / 1000);
  requestAnimationFrame(frame);
}

export class Agent {
  constructor(host, { theme = 'dark', size } = {}) {
    this.id = 'wa' + (++uid);
    this.host = host;
    this.theme = theme;
    this.s = {}; this.v = {}; this.t = {};
    for (const k in KEYS) { this.s[k] = this.t[k] = 0; this.v[k] = 0; }
    this.s.sx = this.s.sy = this.t.sx = this.t.sy = 1;
    this.s.hs = this.t.hs = 1;
    this.s.Lw = this.s.Rw = this.t.Lw = this.t.Rw = TIP.open;
    this.blinkAt = 1 + Math.random() * 2; this.blink = 1;
    this.lookOverride = null;
    this.propType = null; this.nextProp = null; this.cardKey = 'slack';
    this.fx = null; this.exprName = 'open';
    this.peeking = false;
    this.visible = true;
    this.phase = Math.random() * 6;
    this.build(size);
    this.pose('idle', { snap: true });
    instances.add(this);
    if (!running) { running = true; requestAnimationFrame(frame); }
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { rootMargin: '120px' });
      this.io.observe(host);
    }
  }

  build(size) {
    const id = this.id, dark = this.theme === 'dark';
    const svg = this.svg = el('svg', { viewBox: '-60 -60 120 120', class: 'whisp whisp-' + this.theme, 'aria-hidden': 'true', overflow: 'visible' });
    if (size) { svg.setAttribute('width', size); svg.setAttribute('height', size); }
    const defs = el('defs', {}, svg);
    const U = { gradientUnits: 'userSpaceOnUse' };
    // Glossy deep plum (almost black), lit softly from the top left.
    grad(defs, 'radialGradient', id + 'b', { ...U, cx: -9, cy: -24, r: 62 }, [['0', '#4d4566'], ['.32', '#241e38'], ['.75', '#151126'], ['1', '#0c0a18']]);
    // The iridescent rim: ice, lavender, a touch of pink.
    grad(defs, 'linearGradient', id + 'r', { ...U, x1: -26, y1: -36, x2: 28, y2: 30 }, [['0', '#9fe9ff'], ['.45', '#b9adff'], ['.8', '#e9a8f2'], ['1', '#8f84ff']]);
    grad(defs, 'radialGradient', id + 's', {}, [['0', '#fff', '.55'], ['1', '#fff', '0']]);
    grad(defs, 'radialGradient', id + 'g', {}, [['0', '#a99fff', '.36'], ['.6', '#8f86ff', '.1'], ['1', '#8f86ff', '0']]);
    grad(defs, 'radialGradient', id + 'i', { ...U, cx: 4, cy: 26, r: 30 }, [['0', '#b4a9ff', '.32'], ['1', '#b4a9ff', '0']]);
    grad(defs, 'linearGradient', id + 'l', { x1: '0', y1: '0', x2: '0', y2: '1' }, [['0', '#f4f5f8'], ['1', '#d9dbe3']]);
    const f = el('filter', { id: id + 'e', x: '-1.5', y: '-1.5', width: '4', height: '4' }, defs);
    el('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: 1.3, result: 'b' }, f);
    el('feFlood', { 'flood-color': '#c9c2ff', 'flood-opacity': .9 }, f);
    el('feComposite', { in2: 'b', operator: 'in', result: 'g' }, f);
    const fm = el('feMerge', {}, f); el('feMergeNode', { in: 'g' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);
    const clip = el('clipPath', { id: id + 'c' }, defs);
    this.clipRect = el('rect', { x: -80, y: -90, width: 160, height: 300 }, clip);
    // Hide the arms' rim where they grow out of the body, so they read as one piece.
    const mask = el('mask', { id: id + 'm', maskUnits: 'userSpaceOnUse', x: -80, y: -90, width: 160, height: 300 }, defs);
    el('rect', { x: -80, y: -90, width: 160, height: 300, fill: '#fff' }, mask);
    this.rootMask = [el('circle', { r: 8.5, fill: '#000' }, mask), el('circle', { r: 8.5, fill: '#000' }, mask)];

    if (dark) this.halo = el('circle', { r: 52, cy: -2, fill: `url(#${id}g)` }, svg);
    else this.shadow = el('ellipse', { cx: 0, cy: 45, rx: 20, ry: 3.4, fill: '#2a2550', opacity: .2 }, svg);

    const clipped = el('g', { 'clip-path': `url(#${id}c)` }, svg);
    this.screenGlow = el('ellipse', { cx: 0, cy: 4, rx: 22, ry: 13, fill: '#e9e6ff', opacity: 0 }, clipped);
    this.bodyG = el('g', {}, clipped);
    this.bodyFill = el('path', { fill: `url(#${id}b)` }, this.bodyG);
    this.bodyRim = el('path', { fill: 'none', stroke: `url(#${id}r)`, 'stroke-width': 1.5, opacity: .95 }, this.bodyG);
    el('ellipse', { cx: -10, cy: -27, rx: 10, ry: 4.6, transform: 'rotate(-28 -10 -27)', fill: `url(#${id}s)` }, this.bodyG);
    el('path', { d: 'M-19.5,-15 C-18,-23 -14,-29 -8.5,-32', fill: 'none', stroke: '#fff', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: .45 }, this.bodyG);
    // Face
    this.face = el('g', {}, this.bodyG);
    this.eyes = el('g', { filter: `url(#${id}e)` }, this.face);
    this.eyeOpen = el('g', { fill: '#fbfaff' }, this.eyes);
    el('rect', { x: -10.6, y: -18, width: 5, height: 10.4, rx: 2.5, transform: 'rotate(-6 -8.1 -12.8)' }, this.eyeOpen);
    el('rect', { x: 5.6, y: -18, width: 5, height: 10.4, rx: 2.5, transform: 'rotate(-6 8.1 -12.8)' }, this.eyeOpen);
    this.eyeHappy = el('g', { fill: 'none', stroke: '#fbfaff', 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0 }, this.eyes);
    el('path', { d: 'M-11.4,-10.6 Q-8.1,-17.4 -4.8,-10.6' }, this.eyeHappy);
    el('path', { d: 'M4.8,-10.6 Q8.1,-17.4 11.4,-10.6' }, this.eyeHappy);


    // Listening arcs
    this.arcs = el('g', { class: 'w-arcs', opacity: 0, fill: 'none', stroke: dark ? '#cfc9ff' : '#8a81f4', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, svg);
    for (const s of [-1, 1]) for (const i of [0, 1]) el('path', { class: 'w-arc a' + i, d: `M${s * (41 + i * 6)},-26 Q${s * (47 + i * 7)},-15 ${s * (41 + i * 6)},-4` }, this.arcs);

    // Props
    this.propG = el('g', {}, svg);
    this.props = {};
    const P = this.props;
    P.paper = el('g', {}, this.propG);
    el('path', { d: 'M-14,-18 H9 L15,-12 V18 H-14 Z', fill: '#fff', stroke: '#d4d6e0', 'stroke-width': .8 }, P.paper);
    el('path', { d: 'M9,-18 V-12 H15', fill: '#e9eaf1' }, P.paper);
    [[-11, 20], [-6, 24], [-1, 18], [4, 23], [9, 14]].forEach(([y, w], i) => el('rect', { x: -10, y, width: w, height: 2.1, rx: 1.05, fill: i === 2 ? '#a9a1ff' : '#cdd0da' }, P.paper));
    P.book = el('g', {}, this.propG);
    el('path', { d: 'M0,-12 Q-12,-17 -24,-13 V13 Q-12,9 0,14 Q12,9 24,13 V-13 Q12,-17 0,-12Z', fill: '#a49cff' }, P.book);
    el('path', { d: 'M0,-11 Q-10,-15 -21,-12 V10 Q-10,7 0,11Z', fill: '#fff' }, P.book);
    el('path', { d: 'M0,-11 Q10,-15 21,-12 V10 Q10,7 0,11Z', fill: '#f1f2f6' }, P.book);
    [[-7, 13], [-3, 11], [1, 13], [5, 9]].forEach(([y, w]) => { el('rect', { x: -18, y, width: w, height: 1.7, rx: .85, fill: '#cdd0da' }, P.book); el('rect', { x: 4, y, width: w - 1, height: 1.7, rx: .85, fill: '#cdd0da' }, P.book); });
    P.card = el('g', {}, this.propG);
    el('rect', { x: -13, y: -13, width: 26, height: 26, rx: 7.5, fill: '#fff', stroke: '#d4d6e0', 'stroke-width': .8 }, P.card);
    this.cardGlyph = el('image', { x: -8.5, y: -8.5, width: 17, height: 17, preserveAspectRatio: 'xMidYMid meet' }, P.card);
    P.laptop = el('g', {}, this.propG);
    el('rect', { x: -24, y: 9, width: 48, height: 24, rx: 3.5, fill: `url(#${id}l)`, stroke: '#c3c6d1', 'stroke-width': .7 }, P.laptop);
    const lm = el('g', { transform: 'translate(0 20.5) scale(.2)' }, P.laptop);
    el('path', { d: bodyPath(0), fill: '#c4c7d2' }, lm);
    el('rect', { x: -29, y: 32, width: 58, height: 4.4, rx: 2.2, fill: '#c9ccd7' }, P.laptop);
    P.pad = el('g', {}, this.propG);
    el('rect', { x: -16, y: -9, width: 30, height: 20, rx: 2.5, fill: '#fff', stroke: '#d4d6e0', 'stroke-width': .8, transform: 'rotate(-6)' }, P.pad);
    this.padLines = [[-5, 18], [0, 22], [5, 12]].map(([y, w]) => el('rect', { x: -12, y, width: w, height: 1.8, rx: .9, fill: '#cdd0da', transform: 'rotate(-6)' }, P.pad));
    P.lens = el('g', {}, this.propG);
    this.lensHandle = el('line', { stroke: '#d9dbe3', 'stroke-width': 3.4, 'stroke-linecap': 'round' }, P.lens);
    this.lensRing = el('circle', { r: 9, fill: 'rgba(201,195,255,.2)', stroke: '#eef0f5', 'stroke-width': 2.6 }, P.lens);
    P.pen = el('g', {}, this.propG);
    el('rect', { x: -1.3, y: -3, width: 2.6, height: 15, rx: 1.3, fill: '#a49cff', transform: 'rotate(-30)' }, P.pen);
    for (const k in P) P[k].style.display = 'none';

    // Arms: soft and tapered, the same glossy black, rebuilt every frame.
    // They sit above the props so they look like they're holding them.
    this.armG = el('g', { 'clip-path': `url(#${id}c)` }, svg);
    this.arms = [-1, 1].map(() => {
      const g = el('g', {}, this.armG);
      return {
        fill: el('path', { fill: `url(#${id}b)` }, g),
        rim: el('path', { fill: 'none', stroke: `url(#${id}r)`, 'stroke-width': 1.3, opacity: .9, mask: `url(#${id}m)` }, g),
      };
    });
    this.host.appendChild(svg);
  }

  pose(name, opts = {}) {
    const p = POSES[name] || POSES.idle;
    this.poseName = name;
    const t = this.t;
    [t.bx, t.by, t.br] = p.b;
    [t.lx, t.ly] = p.look;
    [t.Lx, t.Ly] = p.L; [t.Rx, t.Ry] = p.R;
    t.Lw = TIP[p.L[3]] || TIP.open; t.Rw = TIP[p.R[3]] || TIP.open;
    [t.sx, t.sy] = p.sq || [1, 1];
    this.Lshape = p.L[3]; this.Rshape = p.R[3];
    this.fx = p.fx || null;
    t.glow = ['listen', 'think', 'type', 'scan', 'search', 'write'].includes(this.fx) ? 1 : 0;
    this.expr(opts.expr || p.expr || 'open');
    if (opts.card) this.setCard(opts.card);
    this.setProp(opts.prop !== undefined ? opts.prop : (p.prop || null));
    this.arcs.setAttribute('opacity', this.fx === 'listen' ? 1 : 0);
    this.arcs.classList.toggle('on', this.fx === 'listen');
    if (opts.snap || reduce.matches) for (const k in KEYS) { this.s[k] = this.t[k]; this.v[k] = 0; }
    return this;
  }

  setCard(key) {
    if (!ICONS[key]) return;
    this.cardKey = key;
    this.cardGlyph.setAttribute('href', LOGO(key));
  }

  setProp(type) {
    if (type === this.propType && this.nextProp == null) return;
    if (!this.propType) { this.showProp(type); return; }
    this.nextProp = type; this.t.ps = 0;
  }

  showProp(type) {
    for (const k in this.props) this.props[k].style.display = 'none';
    this.propType = type; this.nextProp = null;
    if (type) {
      this.props[type].style.display = '';
      if (type === 'pad') this.props.pen.style.display = '';
      this.s.ps = .2; this.t.ps = 1;
    }
  }

  expr(e) {
    this.exprName = e;
    this.eyeOpen.setAttribute('opacity', e === 'happy' ? 0 : 1);
    this.eyeHappy.setAttribute('opacity', e === 'happy' ? 1 : 0);
  }

  lookAt(x, y) { this.lookOverride = x == null ? null : [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; }

  // Peek: the body hides below a line (y = 17) and pops its head over it.
  peek(on, pose = 'peek') {
    this.peeking = true;
    if (this.shadow) this.shadow.style.display = 'none';
    if (this.halo) this.halo.style.display = 'none';
    this.clipRect.setAttribute('height', 107);
    this.pose(pose);
    this.t.sink = on ? 0 : 70;
    this.t.hs = on ? 1 : 0;
  }

  // A soft tapered arm from the root to the tip. Short reaches curl outwards.
  arm(i, side, sx, sy, hx, hy, tipW) {
    const dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1;
    let nx = -dy / d, ny = dx / d;
    if (nx * side < 0) { nx = -nx; ny = -ny; }
    const bend = d < ARM ? Math.sqrt(ARM * ARM - d * d) * .42 : 0;
    const cx = (sx + hx) / 2 + nx * bend, cy = (sy + hy) / 2 + ny * bend + bend * .2;
    const thin = d > ARM * 1.7 ? Math.max(.6, ARM * 1.7 / d) : 1;
    const w0 = 12.5 * thin, w1 = tipW * Math.max(.75, thin);
    const L = [], R = [], N = 12;
    for (let k = 0; k <= N; k++) {
      const t = k / N, u = 1 - t;
      const x = u * u * sx + 2 * u * t * cx + t * t * hx, y = u * u * sy + 2 * u * t * cy + t * t * hy;
      const tx = 2 * u * (cx - sx) + 2 * t * (hx - cx), ty = 2 * u * (cy - sy) + 2 * t * (hy - cy);
      const tl = Math.hypot(tx, ty) || 1, px = -ty / tl, py = tx / tl;
      const w = (w0 + (w1 - w0) * Math.pow(t, .8)) / 2;
      L.push(`${f2(x + px * w)},${f2(y + py * w)}`); R.unshift(`${f2(x - px * w)},${f2(y - py * w)}`);
    }
    // A rounded tip, as part of the same outline.
    const r = f2(w1 / 2);
    const dd = `M${L.join(' L')} A${r},${r} 0 0 0 ${R[0]} L${R.slice(1).join(' L')}Z`;
    const a = this.arms[i];
    a.fill.setAttribute('d', dd); a.rim.setAttribute('d', dd);
    this.rootMask[i].setAttribute('cx', f2(sx)); this.rootMask[i].setAttribute('cy', f2(sy));
  }

  step(dt, time) {
    const s = this.s, v = this.v, t = this.t;
    if (this.lookOverride) { t.lx = this.lookOverride[0]; t.ly = this.lookOverride[1]; }
    const still = reduce.matches;
    for (const k in KEYS) {
      if (still) { s[k] = t[k]; v[k] = 0; continue; }
      const [kk, c] = KEYS[k];
      const a = kk * (t[k] - s[k]) - c * v[k];
      v[k] += a * dt; s[k] += v[k] * dt;
    }
    if (this.nextProp !== null && s.ps < .08) this.showProp(this.nextProp);

    // Blink
    if (time > this.blinkAt) { this.blink = .1; this.blinkAt = time + 2.6 + Math.random() * 3.4; this.blinkEnd = time + .12; }
    if (this.blinkEnd && time > this.blinkEnd) { this.blink = 1; this.blinkEnd = 0; }

    // Procedural motion on top of the springs
    const m = still ? 0 : 1;
    const bob = Math.sin(time * 1.9) * 1.2 * m;
    let bx = s.bx, by = s.by + bob + s.sink, br = s.br;
    let lx = s.lx, ly = s.ly;
    let Lx = s.Lx, Ly = s.Ly, Rx = s.Rx, Ry = s.Ry;
    const floatL = this.Lshape !== 'grip', floatR = this.Rshape !== 'grip';
    if (!this.peeking || this.poseName !== 'peek') { if (floatL) Ly += Math.sin(time * 1.9 - .8) * 1.6 * m; if (floatR) Ry += Math.sin(time * 1.9 - 1.2) * 1.6 * m; }
    Ly += bob * (floatL ? .6 : 1); Ry += bob * (floatR ? .6 : 1);
    Lx += bx * .5; Rx += bx * .5;
    switch (this.fx) {
      case 'type': Ly -= Math.max(0, Math.sin(time * 15)) * 2.2 * m; Ry -= Math.max(0, Math.sin(time * 15 + Math.PI)) * 2.2 * m; lx += Math.sin(time * 1.3) * .25 * m; break;
      case 'scan': lx += Math.sin(time * 2.6) * .55 * m; ly += (Math.floor(time * 1.3) % 3) * .08 * m; break;
      case 'wave': Rx += Math.sin(time * 9) * 4.5 * m; Ry += Math.cos(time * 9) * 1.5 * m; break;
      case 'cheer': Ly += Math.sin(time * 8) * 2.2 * m; Ry += Math.sin(time * 8 + 1.5) * 2.2 * m; break;
      case 'write': Rx += Math.sin(time * 6) * 4 * m; Ry += Math.sin(time * 13) * 1.2 * m; break;
      case 'search': Rx += Math.sin(time * 1.4) * 5 * m; Ry += Math.cos(time * 1.4) * 3 * m; lx = .3 + Math.sin(time * 1.4) * .3 * m; break;
      case 'listen': Ly += Math.sin(time * 3) * 1.5 * m; Ry += Math.sin(time * 3 + 1) * 1.5 * m; break;
      case 'think': Ry += Math.sin(time * 1.2) * .8 * m; break;
    }
    const breathe = Math.sin(time * 1.9 + 1) * .012 * m;
    const sx = s.sx - breathe, sy = s.sy + breathe;
    const d = bodyPath((time * 2.4 + this.phase) * m);
    this.bodyFill.setAttribute('d', d); this.bodyRim.setAttribute('d', d);
    this.bodyG.setAttribute('transform', `translate(${f2(bx)} ${f2(by + 28)}) rotate(${f2(br)}) scale(${f2(sx)} ${f2(sy)}) translate(0 -28)`);
    this.face.setAttribute('transform', `translate(${f2(lx * 4.2)} ${f2(ly * 3)})`);
    this.eyes.setAttribute('transform', `translate(0 -12.8) scale(1 ${this.blink}) translate(0 12.8)`);
    if (this.shadow) this.shadow.setAttribute('rx', f2(20 - Math.max(-6, Math.min(6, by)) * .4));

    // Arm roots follow the body's tilt and squash.
    const rad = br * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
    const root = (side) => {
      const x = side * ROOT[0] * sx, y = (ROOT[1] - 28) * sy;
      return [bx + x * cs - y * sn, by + 28 + x * sn + y * cs];
    };
    const [lsx, lsy] = root(-1), [rsx, rsy] = root(1);
    const hs = Math.max(0, Math.min(1, s.hs));
    const hxL = lsx + (Lx - lsx) * hs, hyL = lsy + (Ly - lsy) * hs;
    const hxR = rsx + (Rx - rsx) * hs, hyR = rsy + (Ry - rsy) * hs;
    this.arm(0, -1, lsx, lsy, hxL, hyL, s.Lw * Math.max(.3, hs));
    this.arm(1, 1, rsx, rsy, hxR, hyR, s.Rw * Math.max(.3, hs));
    this.arcs.setAttribute('transform', `translate(${f2(bx)} ${f2(by)})`);

    // Props follow the arms
    const ps = Math.max(0, s.ps), pt = this.propType;
    const mx = (hxL + hxR) / 2, my = (hyL + hyR) / 2, tilt = Math.atan2(hyR - hyL, hxR - hxL) * 57.3;
    let tr = '';
    if (pt === 'paper') tr = `translate(${mx} ${my - 9}) rotate(${tilt}) scale(${ps * .8})`;
    else if (pt === 'book') tr = `translate(${mx} ${my - 8}) rotate(${tilt}) scale(${ps * .92})`;
    else if (pt === 'card') tr = `translate(${mx} ${my - 10}) rotate(${tilt * .6}) scale(${ps * .92})`;
    else if (pt === 'laptop') tr = `translate(${bx} ${s.by + s.sink}) scale(${ps})`;
    else if (pt === 'pad') { tr = `translate(${bx - 6} ${s.by + 29}) scale(${ps * .9})`; this.props.pen.setAttribute('transform', `translate(${hxR - 2} ${hyR - 10}) scale(${ps})`); this.padLines.forEach((l, i) => l.setAttribute('width', (6 + ((time * 9 + i * 7) % 20)) * ps)); }
    else if (pt === 'lens') {
      const cx = bx + 9 + (hxR - 29) * .6 + lx * 4, cy = by - 13 + (hyR - 6) * .6;
      this.lensRing.setAttribute('cx', cx); this.lensRing.setAttribute('cy', cy);
      this.lensHandle.setAttribute('x1', cx + 6); this.lensHandle.setAttribute('y1', cy + 6);
      this.lensHandle.setAttribute('x2', hxR); this.lensHandle.setAttribute('y2', hyR);
      tr = 'translate(0 0)'; this.props.lens.setAttribute('opacity', ps);
    }
    if (pt && pt !== 'lens') this.props[pt].setAttribute('transform', tr);
    this.screenGlow.setAttribute('opacity', pt === 'laptop' ? .35 * ps : 0);
    this.screenGlow.setAttribute('transform', `translate(${bx} ${s.by + s.sink})`);
  }

  destroy() { instances.delete(this); this.io?.disconnect(); this.svg.remove(); }
}

// The Whisper mark: Whisp's head, glossy black with white eyes and the rim of light.
let markId = 0;
export const mark = (size = 22, id = 'wmk' + (++markId)) => `<svg class="wmark" width="${size}" height="${size}" viewBox="-30 -33 60 60" aria-hidden="true"><defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="-9" cy="-24" r="60"><stop offset="0" stop-color="#4d4566"/><stop offset=".35" stop-color="#231d37"/><stop offset="1" stop-color="#0c0a18"/></radialGradient><linearGradient id="${id}r" gradientUnits="userSpaceOnUse" x1="-26" y1="-36" x2="28" y2="30"><stop offset="0" stop-color="#9fe9ff"/><stop offset=".45" stop-color="#b9adff"/><stop offset=".8" stop-color="#e9a8f2"/><stop offset="1" stop-color="#8f84ff"/></linearGradient></defs><path d="${bodyPath(0)}" fill="url(#${id})" stroke="url(#${id}r)" stroke-width="2.4"/><rect x="-10.8" y="-18.5" width="5.6" height="11.4" rx="2.8" fill="#fff" transform="rotate(-6 -8 -12.8)"/><rect x="5.2" y="-18.5" width="5.6" height="11.4" rx="2.8" fill="#fff" transform="rotate(-6 8 -12.8)"/></svg>`;
