// The bottom sheet. Finger, scroll and spring share one number, so a drag turns into a scroll (and back) without letting go.
import { Spring, frame, view } from './spring.js';
import { clamp } from './geo.js';

let z = 20;

export class Sheet {
  /**
   * @param {HTMLElement} el
   * @param {{ snaps: () => number[], onMove?: (h: number, dragging: boolean) => void, onDismiss?: () => void, onSnap?: (i: number) => void }} o
   *   snaps: visible heights in px, smallest first. onDismiss: called when it's flung below the smallest one.
   */
  constructor(el, o) {
    Object.assign(this, { el, o, body: el.querySelector('.sheet-body'), foot: el.querySelector('.sheet-foot'), i: 0, shown: false, dragging: false });
    this.spring = new Spring(0, { response: .4, damping: .92, eps: .2, onChange: (h) => this.paint(h), onRest: () => { if (!this.shown) this.hide(); } });
    this.hide();
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('click', (e) => { if (this.moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    el.querySelector('.grab')?.addEventListener('click', () => this.to(this.i >= this.snaps.length - 1 ? 0 : this.i + 1));
  }
  get snaps() { return this.o.snaps(); }
  get max() { return this.snaps.at(-1); }
  get h() { return this.spring.x; }

  hide() { this.el.style.visibility = 'hidden'; this.el.inert = true; }
  paint(h) {
    const H = this.el.offsetHeight;
    this.el.style.transform = `translate3d(0, ${(H - h).toFixed(2)}px, 0)`;
    if (this.foot) this.foot.style.transform = `translate3d(0, ${Math.min(0, h - H).toFixed(2)}px, 0)`;
    this.o.onMove?.(h, this.dragging);
  }
  open(i = 0, { jump = false } = {}) {
    if (!this.shown) { this.el.style.zIndex = ++z; if (this.body) this.body.scrollTop = 0; this.size(true); }
    this.shown = true; this.el.style.visibility = ''; this.el.inert = false;
    this.to(i, undefined, jump);
  }
  /** The sheet is as tall as its highest stop, so its content scrolls inside it. */
  size(exact) { const H = Math.max(this.max, exact ? 0 : this.el.offsetHeight); if (H !== this.el.offsetHeight) this.el.style.height = H + 'px'; }
  close() { if (!this.shown) return; this.stopFling?.(); this.shown = false; this.el.inert = true; this.spring.tune(.32, 1).to(0); }
  to(i, v, jump) {
    const s = this.snaps;
    this.i = clamp(i, 0, s.length - 1);
    this.size();
    this.spring.tune(.4, .9);
    if (jump) this.spring.jump(s[this.i]); else this.spring.to(s[this.i], v);
    this.el.dataset.snap = this.i === s.length - 1 ? 'full' : this.i;
    this.o.onSnap?.(this.i);
  }
  /** Snap heights changed (rotation, new content). */
  refresh() { if (this.shown && !this.dragging) { this.size(true); this.to(this.i); } }

  down(e) {
    this.moved = false;
    if (e.button || !this.shown || e.target.closest('input, textarea')) return;
    this.stopFling?.();
    const hs = e.target.closest('.hscroll'), xOnly = e.target.closest('[data-x]');
    const start = { x: e.clientX, y: e.clientY };
    let axis = '', prevY = e.clientY, prevX = e.clientX, v = 0, at = performance.now(), raw = this.spring.x;

    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (!axis) {
        if (Math.hypot(dx, dy) < 6) return;
        axis = Math.abs(dx) > Math.abs(dy) && (hs || xOnly) ? 'x' : 'y';
        this.moved = true;
        if (axis === 'y') { this.dragging = true; this.spring.busy || (this.spring.v = 0); this.spring.t = this.spring.x; raw = this.spring.x; try { this.el.setPointerCapture(e.pointerId); } catch {} }
        prevY = ev.clientY; prevX = ev.clientX;
        return;
      }
      const now = performance.now(), dt = Math.max(1, now - at) / 1000;
      if (axis === 'x') {
        if (hs && ev.pointerType === 'mouse') { const d = (prevX - ev.clientX) / view.k; hs.scrollLeft += d; v = v * .6 + (d / dt) * .4; }
      } else {
        const d = (prevY - ev.clientY) / view.k;
        raw = this.drag(d, raw);
        v = v * .55 + (d / dt) * .45;
      }
      prevY = ev.clientY; prevX = ev.clientX; at = now;
    };
    const up = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (performance.now() - at > 90) v = 0;
      if (axis === 'y') { this.dragging = false; this.release(v); }
      if (axis === 'x' && hs && ev.pointerType === 'mouse') this.fling(v, (d) => { const b = hs.scrollLeft; hs.scrollLeft += d; return hs.scrollLeft !== b; });
      setTimeout(() => { this.moved = false; }, 0);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  /** Move by d px (up is positive): sheet first, then its content, and the other way round coming back. */
  drag(d, raw) {
    const b = this.body, max = this.max, min = this.snaps[0];
    if (d > 0 && raw < max) { const use = Math.min(d, max - raw); raw += use; d -= use; }
    if (d && b && raw >= max) { const was = b.scrollTop; b.scrollTop += d; d -= b.scrollTop - was; if (Math.abs(d) < 1) d = 0; }
    if (d < 0) raw += d;
    const over = min - raw, x = over > 0 ? (this.o.onDismiss ? raw : min - 46 * (1 - Math.exp(-over / 90))) : raw;
    this.spring.x = this.spring.t = x; this.spring.v = 0;
    this.paint(x);
    return raw;
  }
  release(v) {
    const b = this.body, s = this.snaps, h = this.spring.x;
    if (h >= this.max - 1 && b && (b.scrollTop > 0 || v > 0)) {
      this.to(s.length - 1);
      this.fling(v, (d) => { const was = b.scrollTop; b.scrollTop += d; return b.scrollTop !== was; });
      return;
    }
    const aim = h + v * .16; // where the throw would land
    if (this.o.onDismiss && aim < s[0] * .55) { this.o.onDismiss(); return; }
    let best = 0;
    s.forEach((x, i) => { if (Math.abs(x - aim) < Math.abs(s[best] - aim)) best = i; });
    this.to(best, clamp(v, -5000, 5000));
  }
  fling(v, apply) {
    if (Math.abs(v) < 60) return;
    let rest = 0;
    this.stopFling = frame((dt) => {
      rest += v * dt; v *= Math.exp(-dt * 3.4);
      const px = Math.trunc(rest); rest -= px;
      if (px && !apply(px)) return false;
      if (Math.abs(v) < 24) return false;
    });
  }
  wheel(e) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now(), b = this.body, full = this.h >= this.max - 2;
    const quiet = now - (this.lastWheel || 0) > 260;
    if (full && (e.deltaY > 0 || (b && b.scrollTop > 0))) { this.lastWheel = now; return; }
    e.preventDefault();
    if (quiet) this.to(this.i + Math.sign(e.deltaY));
    this.lastWheel = now;
  }
}
