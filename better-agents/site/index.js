// @ts-check
// Better Agents index: sliding filter pills (URL ?kind=), animated filtering, grid spotlight, preview gating.
import { $, $$, reduce, fine, boot, springCurve, slider } from './shell.js';

boot();

const SNAPPY = springCurve(300, 28, 1);      // pill + reflow (Life's Fluid spring.snappy)
const GENTLE = springCurve(170, 22, 1);
const ease = (/** @type {{easing:string}} */ s) => (CSS.supports('transition-timing-function', 'linear(0, 1)') ? s.easing : 'cubic-bezier(.2,.8,.2,1)');

/* ---------------- filters ---------------- */
const form = /** @type {HTMLFieldSetElement} */ ($('#kinds'));
const grid = $('#grid');
const items = $$('#grid > li');
const place = slider(form, $('.pill-bg', form));

/** @param {string} kind */
const matches = (li, kind) => kind === 'all' || li.dataset.kind === kind;

/** @param {string} kind @param {boolean} animate */
function apply(kind, animate) {
  const before = new Map(items.filter((li) => !li.hidden).map((li) => [li, li.getBoundingClientRect()]));
  const leaving = items.filter((li) => !li.hidden && !matches(li, kind));
  const entering = items.filter((li) => li.hidden && matches(li, kind));
  items.forEach((li) => li.getAnimations().forEach((a) => a.finish()));

  if (!animate || reduce.matches) { items.forEach((li) => { li.hidden = !matches(li, kind); }); return; }

  // 1. leaving items fade + scale out in place (taken out of flow so the rest can reflow at once)
  const gr = grid.getBoundingClientRect();
  for (const li of leaving) {
    const r = /** @type {DOMRect} */ (before.get(li));
    const ghost = /** @type {HTMLElement} */ (li.cloneNode(true));
    ghost.removeAttribute('id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
    Object.assign(ghost.style, { position: 'absolute', left: r.left - gr.left + 'px', top: r.top - gr.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: '0', pointerEvents: 'none', zIndex: '0' });
    grid.appendChild(ghost);
    ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
      .finished.then(() => ghost.remove(), () => ghost.remove());
    setTimeout(() => ghost.remove(), 400);
    li.hidden = true;
  }
  entering.forEach((li) => { li.hidden = false; });

  // 2. the rest reflow with a layout (FLIP) animation; new ones fade + scale in
  for (const li of items) {
    if (li.hidden) continue;
    const r0 = before.get(li), r1 = li.getBoundingClientRect();
    if (r0) {
      const dx = r0.left - r1.left, dy = r0.top - r1.top;
      if (Math.abs(dx) + Math.abs(dy) > .5) li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: GENTLE.ms, easing: ease(GENTLE) });
    } else {
      li.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: GENTLE.ms, easing: ease(GENTLE), delay: 90, fill: 'backwards' });
    }
  }
}

const read = () => { const k = new URLSearchParams(location.search).get('kind'); return k && $$('input', form).some((i) => /** @type {HTMLInputElement} */ (i).value === k) ? k : 'all'; };
function select(/** @type {string} */ kind, /** @type {boolean} */ animate) {
  const input = /** @type {HTMLInputElement} */ (form.querySelector(`input[value="${kind}"]`));
  input.checked = true;
  place();
  apply(kind, animate);
}
form.addEventListener('change', (e) => {
  const kind = /** @type {HTMLInputElement} */ (e.target).value;
  const url = new URL(location.href);
  if (kind === 'all') url.searchParams.delete('kind'); else url.searchParams.set('kind', kind);
  history.replaceState(null, '', url);
  place(); apply(kind, true);
});
select(read(), false);
addEventListener('popstate', () => select(read(), true));
addEventListener('resize', place);
document.fonts && document.fonts.ready.then(place);

/* ---------------- one shared pointer lights every card border ---------------- */
const cards = $$('.acard', grid);
if (fine.matches) {
  let raf = 0, px = 0, py = 0;
  grid.addEventListener('pointermove', (e) => {
    px = e.clientX; py = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (px - r.left).toFixed(0) + 'px');
        c.style.setProperty('--my', (py - r.top).toFixed(0) + 'px');
      }
    });
  });
  grid.addEventListener('pointerenter', () => grid.classList.add('lit'));
  grid.addEventListener('pointerleave', () => grid.classList.remove('lit'));
}

/* ---------------- previews: play on hover (fine pointers) or while in view (touch); never under Reduce Motion ---------------- */
if (!reduce.matches) {
  const live = cards.filter((c) => c.querySelector('[data-preview="live"], video'));
  /** @param {HTMLElement} c @param {boolean} on */
  const play = (c, on) => {
    c.classList.toggle('play', on);
    const v = /** @type {HTMLVideoElement | null} */ (c.querySelector('video'));
    if (v) { if (on) v.play().catch(() => {}); else v.pause(); }
  };
  if (fine.matches) {
    for (const c of live) {
      c.addEventListener('pointerenter', () => play(c, true));
      c.addEventListener('pointerleave', () => play(c, false));
      c.addEventListener('focus', () => play(c, true));
      c.addEventListener('blur', () => play(c, false));
    }
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => play(/** @type {HTMLElement} */ (e.target), e.isIntersecting && e.intersectionRatio > .5)), { threshold: [0, .5, 1] });
    live.forEach((c) => io.observe(c));
  }
}
