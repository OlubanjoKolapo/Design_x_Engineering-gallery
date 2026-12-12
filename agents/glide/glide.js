// Glide: one highlight follows the pointer from row to row, a second one glides to the selected row.
// No dependencies. Rows opt in with data-glide-item; the selected row is the one with
// aria-current, aria-selected or aria-pressed. Works in any direction: lists, tabs, toolbars, grids.
export function glide(list, {
  item = '[data-glide-item]',
  selected = '[aria-current]:not([aria-current="false"]), [aria-selected="true"], [aria-pressed="true"]',
  hoverSpring = { stiffness: 520, damping: 40 },  // quick: keeps up with the pointer
  selectSpring = { stiffness: 380, damping: 34 }, // heavier: you see it travel
} = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const rows = () => [...list.querySelectorAll(item)];

  const makePill = (kind, spring) => {
    const el = document.createElement('div');
    el.className = `glide-pill glide-${kind}`;
    el.setAttribute('aria-hidden', 'true');
    list.prepend(el);
    return { el, spring, row: null, now: [0, 0, 0, 0], vel: [0, 0, 0, 0], to: [0, 0, 0, 0] }; // x, y, width, height
  };
  const select = makePill('select', selectSpring);
  const hover = makePill('hover', hoverSpring);
  const pills = [select, hover];

  // Row position inside the list, in scroll coordinates, so the pills scroll with the rows.
  const measure = (row) => {
    const l = list.getBoundingClientRect(), r = row.getBoundingClientRect();
    return [r.left - l.left - list.clientLeft + list.scrollLeft, r.top - l.top - list.clientTop + list.scrollTop, r.width, r.height];
  };

  const paint = (p) => {
    p.el.style.transform = `translate3d(${p.now[0].toFixed(2)}px, ${p.now[1].toFixed(2)}px, 0)`;
    p.el.style.width = `${Math.max(0, p.now[2]).toFixed(2)}px`;
    p.el.style.height = `${Math.max(0, p.now[3]).toFixed(2)}px`;
  };

  // One frame loop. It stops when both pills are at rest.
  let frame = 0, last = 0;
  const tick = (time) => {
    const dt = Math.min(0.05, (time - last) / 1000), steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
    last = time;
    let moving = false;
    for (const p of pills) {
      for (let i = 0; i < 4; i++) {
        for (let s = 0; s < steps; s++) {
          p.vel[i] += (p.spring.stiffness * (p.to[i] - p.now[i]) - p.spring.damping * p.vel[i]) * h;
          p.now[i] += p.vel[i] * h;
        }
        if (Math.abs(p.to[i] - p.now[i]) < 0.05 && Math.abs(p.vel[i]) < 0.2) { p.now[i] = p.to[i]; p.vel[i] = 0; } else moving = true;
      }
      paint(p);
    }
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  // Send a pill to a row. From hidden it appears in place; otherwise it springs there and keeps its velocity.
  const go = (p, row) => {
    if (row === p.row) return;
    const wasHidden = !p.row;
    p.row = row;
    p.el.classList.toggle('is-on', !!row);
    if (!row) return;
    p.to = measure(row);
    if (wasHidden || still.matches) { p.now = [...p.to]; p.vel = [0, 0, 0, 0]; paint(p); } else run();
  };

  const syncSelected = () => go(select, rows().find((r) => r.matches(selected)) || null);

  // The layout moved under the pills (a row collapsed, the panel resized): move with it instead of chasing it.
  const syncLayout = () => {
    for (const p of pills) {
      if (!p.row) continue;
      if (!list.contains(p.row)) { go(p, null); continue; }
      const to = measure(p.row);
      for (let i = 0; i < 4; i++) { p.now[i] += to[i] - p.to[i]; p.to[i] = to[i]; }
      paint(p);
    }
  };

  // Headings and gaps are ignored, so the highlight waits on the last row and then glides across them.
  const onOver = (e) => {
    if (e.pointerType === 'touch') return;
    const row = e.target.closest(item);
    if (row && list.contains(row)) go(hover, row);
  };
  const onLeave = () => go(hover, null);
  list.addEventListener('pointerover', onOver);
  list.addEventListener('pointerleave', onLeave);

  const sizes = new ResizeObserver(syncLayout);
  const watch = () => { sizes.disconnect(); sizes.observe(list); for (const c of list.children) if (!c.classList.contains('glide-pill')) sizes.observe(c); };
  const changes = new MutationObserver((records) => {
    syncSelected();
    if (records.some((r) => r.type === 'childList')) { watch(); syncLayout(); }
  });
  changes.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected', 'aria-pressed'] });
  watch();
  syncSelected();

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect(); changes.disconnect();
    list.removeEventListener('pointerover', onOver);
    list.removeEventListener('pointerleave', onLeave);
    for (const p of pills) p.el.remove();
  };
}
