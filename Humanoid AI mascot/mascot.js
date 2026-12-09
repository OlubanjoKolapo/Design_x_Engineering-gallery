/*
 * Mascot — glowing gradient AI avatar.
 *
 *   const m = new Mascot(hostElement, options)
 *
 * The SVG fills the host element. The framing adapts to the host's width:
 * small hosts show a head close-up, large hosts show the full bust.
 *
 * options
 *   crop    number 0..1  force framing (0 = full bust, 1 = head). Default: auto from width.
 *   follow  boolean      head follows the pointer (default true)
 *   gaze    {x, y}       fixed look direction, each -1..1
 *   headroom number      extra space above the head in full framing, so the glow isn't clipped (default 0)
 *   glow    number       halo strength multiplier (default 1); also settable later as m.glow
 *
 * methods
 *   setLevel(0..1)       speaking energy: glow, eyes and head react
 *   setThinking(bool)    glances up and the eyes pulse
 *   lookAt(x, y)         fixed gaze; lookAt(null) to release
 */
(function () {
  'use strict';

  const HEAD_D = 'M 282 24 C 330 24 360 55 358 110 C 356 160 335 205 305 230 C 293 241 271 241 259 230 C 229 205 208 160 206 110 C 204 55 234 24 282 24 Z';
  const VB_HEAD = [166, 12, 232, 232];
  const PIVOT = { x: 282, y: 226 };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = x => x * x * (3 - 2 * x);
  const f = n => n.toFixed(2);

  // One shared pointer tracker for every instance
  const pointer = { x: 0, y: 0, active: false };
  addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  addEventListener('pointerout', e => { if (!e.relatedTarget) pointer.active = false; });
  addEventListener('pointerup', e => { if (e.pointerType === 'touch') pointer.active = false; });
  addEventListener('blur', () => { pointer.active = false; });

  let uid = 0;

  function markup(n) {
    const id = s => `${s}-${n}`;
    const u = s => `url(#${id(s)})`;
    const big = 'filterUnits="userSpaceOnUse" x="-200" y="-200" width="965" height="807"';
    return `
<svg class="mascot-svg" viewBox="0 0 565 407" preserveAspectRatio="xMidYMax meet" role="img" aria-label="AI assistant avatar"
     style="display:block;width:100%;height:100%;overflow:hidden">
  <defs>
    <path id="${id('head')}" d="${HEAD_D}" />
    <path id="${id('body')}" d="" />

    <linearGradient id="${id('gHead')}" x1="0" y1="24" x2="0" y2="241" gradientUnits="userSpaceOnUse">
      <stop offset="0"    stop-color="#b393ba" />
      <stop offset="0.2"  stop-color="#d486ab" />
      <stop offset="0.4"  stop-color="#fa6888" />
      <stop offset="0.55" stop-color="#ff4f66" />
      <stop offset="0.68" stop-color="#ff6a3a" />
      <stop offset="0.82" stop-color="#ff9e1c" />
      <stop offset="0.93" stop-color="#ffe018" />
      <stop offset="1"    stop-color="#fff800" />
    </linearGradient>

    <filter id="${id('paintH')}" filterUnits="userSpaceOnUse" x="100" y="-60" width="370" height="380">
      <feGaussianBlur stdDeviation="12" />
      <feColorMatrix type="saturate" values="1.15" />
    </filter>
    <filter id="${id('paintB')}" filterUnits="userSpaceOnUse" x="-60" y="120" width="690" height="360">
      <feGaussianBlur stdDeviation="16" />
      <feColorMatrix type="saturate" values="1.25" />
    </filter>
    <filter id="${id('rim')}" ${big}><feGaussianBlur stdDeviation="8" /></filter>
    <filter id="${id('edgeH')}" ${big}><feGaussianBlur stdDeviation="0.8" /></filter>
    <filter id="${id('edgeB')}" ${big}><feGaussianBlur stdDeviation="1.4" /></filter>
    <filter id="${id('chin')}" ${big}><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="${id('bloom')}" ${big}>
      <feGaussianBlur stdDeviation="18" />
      <feColorMatrix type="saturate" values="1.6" />
    </filter>
    <filter id="${id('eyeGlow')}" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="5" /></filter>
    <filter id="${id('eyeSoft')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.5" /></filter>

    <mask id="${id('mH')}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="690" height="540">
      <use href="#${id('head')}" fill="#fff" filter="${u('edgeH')}" />
    </mask>
    <mask id="${id('mB')}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="690" height="540">
      <use href="#${id('body')}" fill="#fff" filter="${u('edgeB')}" />
    </mask>
  </defs>

  <!-- glow halo: a blurred, saturated copy of the figure -->
  <use class="m-bloom" href="#${id('fig')}" filter="${u('bloom')}" opacity="0.45" />

  <g id="${id('fig')}">
    <!-- body + neck -->
    <g mask="${u('mB')}">
      <rect x="-20" y="150" width="605" height="300" fill="#edd3e6" />
      <g class="m-paint-b" filter="${u('paintB')}">
        <ellipse class="b" cx="282" cy="215" rx="56" ry="40" fill="#ffc21c" />
        <ellipse class="b" cx="282" cy="240" rx="50" ry="36" fill="#ffad1c" />
        <ellipse class="b" cx="282" cy="258" rx="52" ry="30" fill="#ff951e" />
        <ellipse class="b" cx="282" cy="294" rx="66" ry="24" fill="#ff6e1a" />
        <ellipse class="b" cx="285" cy="326" rx="92" ry="30" fill="#ff8a3e" />
        <ellipse class="b" cx="338" cy="345" rx="58" ry="24" fill="#ffad86" />
        <ellipse class="b" cx="222" cy="330" rx="50" ry="20" fill="#ffa06c" />
        <ellipse class="b" cx="172" cy="316" rx="40" ry="14" fill="#ffa37c" />
        <ellipse class="b" cx="392" cy="318" rx="40" ry="14" fill="#f9a2b4" />
        <ellipse class="b" cx="118" cy="350" rx="58" ry="38" fill="#917ce8" />
        <ellipse class="b" cx="96"  cy="398" rx="48" ry="30" fill="#aecbf5" />
        <ellipse class="b" cx="185" cy="384" rx="56" ry="28" fill="#ad9cec" />
        <ellipse class="b" cx="288" cy="392" rx="76" ry="30" fill="#bfe987" />
        <ellipse class="b" cx="372" cy="392" rx="46" ry="24" fill="#dedcbf" />
        <ellipse class="b" cx="436" cy="338" rx="58" ry="34" fill="#c98be6" />
        <ellipse class="b" cx="472" cy="398" rx="46" ry="30" fill="#bed1f8" />
      </g>
      <use href="#${id('body')}" fill="none" stroke="#fff" stroke-width="20" opacity="0.14" filter="${u('rim')}" />
      <ellipse class="m-chin" cx="282" cy="240" rx="40" ry="11" fill="#f2861e" opacity="0.5" filter="${u('chin')}" />
    </g>

    <!-- head -->
    <g class="m-head">
      <g mask="${u('mH')}">
        <rect x="150" y="0" width="270" height="260" fill="${u('gHead')}" />
        <g class="m-paint-h" filter="${u('paintH')}">
          <ellipse class="b" cx="282" cy="50"  rx="78" ry="36" fill="#bd9dc0" />
          <ellipse class="b" cx="250" cy="60"  rx="34" ry="26" fill="#d6a0c4" />
          <ellipse class="b" cx="282" cy="108" rx="62" ry="24" fill="#f4729c" />
          <ellipse class="b" cx="282" cy="150" rx="56" ry="30" fill="#ff4762" />
          <ellipse class="b" cx="282" cy="194" rx="52" ry="26" fill="#ff8638" />
          <ellipse class="b" cx="282" cy="222" rx="50" ry="20" fill="#ffbe12" />
          <ellipse class="b" cx="282" cy="236" rx="40" ry="16" fill="#fff600" />
          <ellipse class="b" cx="213" cy="140" rx="16" ry="52" fill="#ffaeae" />
          <ellipse class="b" cx="351" cy="140" rx="16" ry="52" fill="#ffa8b0" />
        </g>
        <use href="#${id('head')}" fill="none" stroke="#ffd4ca" stroke-width="16" opacity="0.4" filter="${u('rim')}" />
      </g>

      <g class="m-eyes">
        <g class="m-eye-l">
          <ellipse class="m-halo" rx="19" ry="22" fill="#fff" opacity="0.75" filter="${u('eyeGlow')}" />
          <ellipse rx="12.5" ry="15.5" fill="#fff" filter="${u('eyeSoft')}" />
        </g>
        <g class="m-eye-r">
          <ellipse class="m-halo" rx="19" ry="22" fill="#fff" opacity="0.75" filter="${u('eyeGlow')}" />
          <ellipse rx="12.5" ry="15.5" fill="#fff" filter="${u('eyeSoft')}" />
        </g>
      </g>
    </g>
  </g>
</svg>`;
  }

  class Mascot {
    constructor(host, opts = {}) {
      const n = ++uid;
      host.insertAdjacentHTML('beforeend', markup(n));
      const svg = host.lastElementChild;
      const q = s => svg.querySelector(s);

      this.svg = svg;
      this.els = {
        head: q('.m-head'),
        chin: q('.m-chin'),
        paintH: q('.m-paint-h'),
        body: q(`#body-${n}`),
        eyes: q('.m-eyes'),
        eyeL: q('.m-eye-l'),
        eyeR: q('.m-eye-r'),
        halos: [...svg.querySelectorAll('.m-halo')],
        bloom: q('.m-bloom'),
      };
      this.blobs = [...svg.querySelectorAll('.b')].map((el, i) => ({
        el, cx: +el.getAttribute('cx'), cy: +el.getAttribute('cy'),
        ph: i * 1.7, amp: 3 + (i % 3) * 1.5,
      }));

      this.crop = typeof opts.crop === 'number' ? opts.crop : null;
      const hr = +opts.headroom || 0;
      this.vbFull = [0, -hr, 565, 407 + hr];
      this.follow = opts.follow !== false;
      this.gaze = opts.gaze || null;
      this.glow = typeof opts.glow === 'number' ? opts.glow : 1;
      this.thinking = false;
      this.level = 0;
      this.levelTarget = 0;
      this.cur = { x: this.gaze ? this.gaze.x : 0, y: this.gaze ? this.gaze.y : 0 };
      this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.nextBlink = 2.2;
      this.blinkStart = -1;
      this.doubleBlink = false;
      this._vb = '';

      this._frame = this._frame.bind(this);
      requestAnimationFrame(this._frame);
    }

    setLevel(v) { this.levelTarget = clamp(+v || 0, 0, 1); }
    setThinking(b) { this.thinking = !!b; }
    lookAt(x, y) { this.gaze = x == null ? null : { x: clamp(x, -1, 1), y: clamp(y || 0, -1, 1) }; }

    _blink(t) {
      if (this.reduce) return 1;
      if (this.blinkStart < 0 && t > this.nextBlink) this.blinkStart = t;
      if (this.blinkStart >= 0) {
        const p = (t - this.blinkStart) / 0.17;
        if (p >= 1) {
          this.blinkStart = -1;
          if (!this.doubleBlink && Math.random() < 0.25) { this.doubleBlink = true; this.nextBlink = t + 0.12; }
          else { this.doubleBlink = false; this.nextBlink = t + 2.5 + Math.random() * 3.5; }
          return 1;
        }
        return 1 - Math.sin(Math.PI * p) * 0.93;
      }
      return 1;
    }

    _frame(now) {
      requestAnimationFrame(this._frame);
      const t = now / 1000;
      const motion = this.reduce ? 0 : 1;
      const E = this.els;
      const r = this.svg.getBoundingClientRect();
      if (!r.width || !r.height) return;

      // Framing: head close-up when small, full bust when large
      const crop = this.crop != null ? this.crop : 1 - smooth(clamp((r.width - 56) / (380 - 56), 0, 1));
      const vb = this.vbFull.map((v, i) => lerp(v, VB_HEAD[i], crop));
      const vbs = vb.map(v => v.toFixed(1)).join(' ');
      if (vbs !== this._vb) { this.svg.setAttribute('viewBox', vbs); this._vb = vbs; }

      // Where should the head look?
      let gx = 0, gy = 0;
      if (this.thinking) {
        gx = 0.45 + Math.sin(t * 1.1) * 0.15 * motion;
        gy = -0.5;
      } else if (this.gaze) {
        gx = this.gaze.x; gy = this.gaze.y;
      } else if (this.follow && pointer.active) {
        const s = Math.min(r.width / vb[2], r.height / vb[3]);
        const ox = r.left + (r.width - vb[2] * s) / 2;
        const oy = r.top + r.height - vb[3] * s;
        const hx = ox + (282 - vb[0]) * s;
        const hy = oy + (130 - vb[1]) * s;
        gx = clamp((pointer.x - hx) / Math.max(innerWidth * 0.42, 240), -1, 1);
        gy = clamp((pointer.y - hy) / Math.max(innerHeight * 0.55, 240), -1, 1);
      }
      this.cur.x += (gx - this.cur.x) * 0.07;
      this.cur.y += (gy - this.cur.y) * 0.07;
      this.level += (this.levelTarget - this.level) * 0.25;
      const yaw = this.cur.x, pitch = this.cur.y, L = this.level;

      // Head
      const roll = yaw * 9 + Math.sin(t * 0.7) * 0.6 * motion;
      const tx = yaw * 16;
      const ty = pitch * 9 + Math.sin(t * 1.5) * 1.2 * motion - L * 3 + Math.sin(t * 8) * L * 1.4 * motion;
      const sx = 1 - Math.abs(yaw) * 0.06;
      const tf = `translate(${f(PIVOT.x + tx)} ${f(PIVOT.y + ty)}) rotate(${f(roll)}) scale(${f(sx)} 1) translate(${-PIVOT.x} ${-PIVOT.y})`;
      E.head.setAttribute('transform', tf);
      E.chin.setAttribute('transform', tf);
      E.paintH.setAttribute('transform', `translate(${f(-yaw * 7)} ${f(-pitch * 4)})`);

      // Neck follows the head
      const a = roll * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      const T = (x, y) => {
        const dx = (x - PIVOT.x) * sx, dy = y - PIVOT.y;
        return [PIVOT.x + tx + c * dx - s * dy, PIVOT.y + ty + s * dx + c * dy];
      };
      const [lx, ly] = T(241, 188);
      const [rx, ry] = T(323, 188);
      E.body.setAttribute('d',
        `M ${f(lx)} ${f(ly)} C ${f(lx - 2)} ${f(ly + 34)} 237 238 237 262 ` +
        `C 236 290 200 300 160 312 C 120 324 92 340 86 372 L 82 440 L 484 440 L 480 372 ` +
        `C 474 340 446 324 406 312 C 366 300 328 290 327 262 C 327 238 ${f(rx + 2)} ${f(ry + 34)} ${f(rx)} ${f(ry)} Z`);

      // Eyes
      const blink = this._blink(t);
      const grow = 1 + L * 0.08;
      const spread = 31.75 * (1 - Math.abs(yaw) * 0.12);
      const ex = 281.25 + yaw * 18;
      const ey = 140 + pitch * 10;
      const sL = (1 - Math.max(0, -yaw) * 0.35) * grow;
      const sR = (1 - Math.max(0, yaw) * 0.35) * grow;
      const sy = blink * grow * (1 - L * 0.12);
      E.eyeL.setAttribute('transform', `translate(${f(ex - spread)} ${f(ey)}) scale(${f(sL)} ${f(sy)})`);
      E.eyeR.setAttribute('transform', `translate(${f(ex + spread)} ${f(ey)}) scale(${f(sR)} ${f(sy)})`);
      const halo = clamp(0.75 + L * 0.25, 0, 1);
      for (const h of E.halos) h.setAttribute('opacity', f(halo));
      E.eyes.setAttribute('opacity', this.thinking ? f(0.72 + 0.28 * Math.sin(t * 6)) : '1');

      // Glow
      const think = this.thinking ? 0.08 + 0.08 * Math.sin(t * 4) : 0;
      E.bloom.setAttribute('opacity', f(clamp((0.45 + L * 0.4 + think) * this.glow, 0, 1)));

      // Living colour
      if (motion) {
        for (const b of this.blobs) {
          b.el.setAttribute('cx', f(b.cx + Math.sin(t * 0.45 + b.ph) * b.amp));
          b.el.setAttribute('cy', f(b.cy + Math.cos(t * 0.38 + b.ph) * b.amp * 0.6));
        }
      }
    }
  }

  window.Mascot = Mascot;
})();
