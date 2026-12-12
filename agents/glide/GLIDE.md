# Glide

A list highlight that moves instead of blinking. Hover a row and a soft pill appears behind it. Move to the next row and the same pill slides there. Click, and a second, stronger pill glides from the old selection to the new one.

You may know it as a sliding highlight, a hover pill, or a shared layout animation (`layoutId` in Motion).

Use it for chat sidebars, navigation, menus, tabs and settings lists. Skip it for long data tables and for lists where several rows can be selected at once.

## For the agent

1. Find the list the user named. If they didn't name one, use the main sidebar or navigation list.
2. Add `glide.js` and `glide.css` below, wherever this codebase keeps shared UI code. In a TypeScript project, save the script as `glide.ts` and add types.
3. Mark up the list as shown in "Markup", and remove the rows' own hover, active and selected backgrounds.
4. Map the two colours and the radius to the project's existing tokens. Don't change the layout, spacing, type or copy.
5. Go through "Check before you finish", then tell the user which files changed and how to try it.

Keep the spring values unless the user asks for a different feel.

## How it should feel

| Part | Value | Why |
|---|---|---|
| Hover pill | stiffness 520, damping 40, mass 1 | Quick enough to keep up with the pointer |
| Selected pill | stiffness 380, damping 34, mass 1 | A little heavier, so you see it travel |
| Hover fade | opacity, 180 ms | Only when the pointer enters or leaves the list |
| Text colour | 200 ms | The selected row's text gets slightly stronger |
| Hover colour | 4.5% ink on light, 5% white on dark | Barely there |
| Selected colour | 7.5% ink on light, 8.5% white on dark | Clearly stronger than hover |

These details make it work:

- **It appears in place.** When the pointer enters the list, the hover pill fades in on that row. It never flies in from wherever it was last.
- **It waits over gaps.** Over a heading or a space between groups, the pill stays on the last row. That lets it glide across the gap instead of vanishing.
- **It can be interrupted.** These are live springs, not CSS transitions. Change direction halfway and the pill bends towards the new row with the speed it already has.
- **The two pills stack.** Hovering the selected row shows both, so it gets a touch stronger.

## glide.js

```js
// Glide: one highlight follows the pointer from row to row, a second one glides to the selected row.
// No dependencies. Rows opt in with data-glide-item; the selected row is the one with aria-current or aria-selected.
export function glide(list, {
  item = '[data-glide-item]',
  selected = '[aria-current]:not([aria-current="false"]), [aria-selected="true"]',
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
  changes.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected'] });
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
```

## glide.css

```css
.glide { position: relative; isolation: isolate; }
.glide-pill {
  position: absolute; left: 0; top: 0; z-index: -1; pointer-events: none;
  border-radius: var(--glide-radius, 10px);
  opacity: 0; transition: opacity .18s;
}
.glide-pill.is-on { opacity: 1; }
.glide-hover { background: var(--glide-hover, rgba(20, 20, 30, .045)); }
.glide-select { background: var(--glide-select, rgba(20, 20, 30, .075)); }

/* Rows paint no background of their own: the pills are the only highlight. */
[data-glide-item] { background: none; transition: color .2s; }
[data-glide-item]:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }

/* Dark surfaces */
[data-theme="dark"] .glide { --glide-hover: rgba(255, 255, 255, .05); --glide-select: rgba(255, 255, 255, .085); }
```

For dark mode, change the `[data-theme="dark"]` selector to whatever this project uses.

## Markup

The list gets the `glide` class and each row gets `data-glide-item`. Rows can sit inside groups, and headings need nothing. If the list scrolls, put `glide` on the element that scrolls.

```html
<nav class="glide" id="chats" aria-label="Chats">
  <h3>Today</h3>
  <button type="button" data-glide-item aria-current="true">Weekend in Lisbon</button>
  <button type="button" data-glide-item>Why springs feel smooth</button>
</nav>
```

```js
import { glide } from './glide.js';

const list = document.querySelector('#chats');
const stop = glide(list); // call stop() to remove it

list.addEventListener('click', (e) => {
  const row = e.target.closest('[data-glide-item]');
  if (!row) return;
  list.querySelector('[aria-current]')?.removeAttribute('aria-current');
  row.setAttribute('aria-current', 'true');
});
```

Glide never changes the selection. Your code sets `aria-current` (or `aria-selected` for tabs) and the pill follows, whether the change came from a click, the keyboard or the router.

## React

```jsx
import { useEffect, useRef } from 'react';
import { glide } from './glide';

export function useGlide() {
  const ref = useRef(null);
  useEffect(() => (ref.current ? glide(ref.current) : undefined), []);
  return ref;
}

export function ChatList({ chats, activeId, onOpen }) {
  const ref = useGlide();
  return (
    <nav ref={ref} className="glide" aria-label="Chats">
      {chats.map((chat) => (
        <button key={chat.id} type="button" data-glide-item
          aria-current={chat.id === activeId ? 'true' : undefined}
          onClick={() => onOpen(chat.id)}>
          {chat.title}
        </button>
      ))}
    </nav>
  );
}
```

In Next.js, the file that uses the hook needs `'use client'`.

## Options

`glide(list, options)` accepts:

| Option | Default | Use |
|---|---|---|
| `item` | `[data-glide-item]` | Selector for rows |
| `selected` | `aria-current` or `aria-selected` | Selector that marks the selected row |
| `hoverSpring` | `{ stiffness: 520, damping: 40 }` | Feel of the hover pill |
| `selectSpring` | `{ stiffness: 380, damping: 34 }` | Feel of the selected pill |

Set `--glide-hover`, `--glide-select` and `--glide-radius` in CSS for the colours and corners.

## Check before you finish

- [ ] Sweep the pointer down the list: one highlight slides, and no row flashes its own background.
- [ ] Move across a group heading: the highlight stays, then glides to the next row.
- [ ] Leave the list and come back on a different row: the highlight appears there without flying in.
- [ ] Click two rows quickly: the selected pill changes direction smoothly and lands on the second.
- [ ] Scroll, resize or collapse part of the list: both pills stay on their rows.
- [ ] Use Tab and Enter: the focus ring is visible and the selected pill follows.
- [ ] Turn on reduced motion: the pills move instantly.
- [ ] Tap on a touch screen: the selection moves and no hover highlight is left behind.
