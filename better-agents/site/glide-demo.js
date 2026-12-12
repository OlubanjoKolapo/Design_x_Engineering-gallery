// @ts-check
// Glide page: every preview runs the same glide.js that ships in GLIDE.md. This file only handles selection.
import { glide } from '../glide/glide.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Click to select. With `cols`, the group is one Tab stop and the arrow keys move through it.
 * @param {HTMLElement} list @param {string} attr @param {{ cols?: number, onSelect?: (el: HTMLElement, i: number) => void }} [o]
 */
function pick(list, attr, { cols = 0, onSelect } = {}) {
  const items = /** @type {HTMLElement[]} */ ([...list.querySelectorAll('[data-glide-item]')]);
  const select = (/** @type {HTMLElement} */ el) => {
    for (const it of items) {
      if (attr === 'aria-current') { if (it === el) it.setAttribute(attr, 'true'); else it.removeAttribute(attr); }
      else it.setAttribute(attr, String(it === el));
      if (cols) it.tabIndex = it === el ? 0 : -1;
    }
  };
  const choose = (/** @type {HTMLElement} */ el) => { select(el); onSelect?.(el, items.indexOf(el)); };
  glide(list);
  list.addEventListener('click', (e) => {
    const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('[data-glide-item]'));
    if (el) choose(el);
  });
  if (cols) list.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ...(cols > 1 ? { ArrowUp: -cols, ArrowDown: cols } : {}) }[e.key];
    const next = by && items[items.indexOf(/** @type {HTMLElement} */ (document.activeElement)) + by];
    if (!by) return;
    e.preventDefault();
    if (next) { next.focus(); choose(next); }
  });
  return { items, select };
}

/* sidebar */
const show = (/** @type {Element[]} */ els, /** @type {number} */ i) => els.forEach((el, n) => { /** @type {HTMLElement} */ (el).hidden = n !== i; });
const chats = [...$('glChats').children];
pick($('glideDemo'), 'aria-current', { onSelect: (_, i) => show(chats, i) });

/* tabs */
const panels = [...document.querySelectorAll('.gu-panel')];
pick($('guTabs'), 'aria-selected', { cols: 1, onSelect: (_, i) => show(panels, i) });

/* floating buttons */
pick($('guBar'), 'aria-pressed', { cols: 1, onSelect: (el) => { $('guNote').style.textAlign = el.dataset.align || ''; } });

/* sections: a click heads straight for its section, scrolling by hand keeps the link in step */
const pane = $('guScroll'), sections = /** @type {HTMLElement[]} */ ([...pane.children]);
let goal = -1;
const links = pick($('guLinks'), 'aria-current', { onSelect: (_, i) => {
  goal = i;
  pane.scrollTo({ top: sections[i].offsetTop, behavior: reduce.matches ? 'auto' : 'smooth' });
} });
pane.addEventListener('scroll', () => {
  const now = sections.findLastIndex((s) => s.offsetTop <= pane.scrollTop + 40);
  if (now < 0 || (goal >= 0 && now !== goal)) return;
  goal = -1;
  links.select(links.items[now]);
}, { passive: true });
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) pane.addEventListener(type, () => { goal = -1; }, { passive: true });

/* dates */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
pick($('guDays'), 'aria-pressed', { cols: 7, onSelect: (_, i) => { $('guDate').textContent = `${DAYS[(i + 1) % 7]} ${i + 1} December`; } });
