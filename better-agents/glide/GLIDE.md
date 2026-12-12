# Glide

A list highlight that moves instead of blinking. Hover a row and a soft pill appears behind it. Move to the next row and the same pill slides there. Click, and a second, stronger pill glides from the old selection to the new one.

You may know it as a sliding highlight, a hover pill, or a shared layout animation (`layoutId` in Motion).

Use it for sidebars, tabs, floating buttons, section links, menus and date pickers. They all run on the same code: see "Other places to use it". Skip it for long data tables and for lists where several rows can be selected at once.

This file says "list" and "row" throughout. A row can be a tab, a button, a link or a day in a calendar.

## For the agent

1. Find the list, tabs or buttons the user named. If they didn't name one, use the main sidebar or navigation list.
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
{{glide.js}}
```

## glide.css

```css
{{glide.css}}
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

Glide never changes the selection. Your code sets `aria-current` (`aria-selected` for tabs, `aria-pressed` for toggle buttons) and the pill follows, whether the change came from a click, the keyboard or the router.

## Other places to use it

The pills spring in x, y, width and height, so nothing in `glide.js` changes. Only the markup and the colours do.

| Use | `glide` goes on | Selected state | Corners and colour |
|---|---|---|---|
| Sidebar or menu | the scrolling list | `aria-current="true"` | 10px, soft |
| Tabs | the `role="tablist"` element | `aria-selected="true"` | Fully round. The selected pill can be solid |
| Floating buttons | the floating bar | `aria-pressed="true"` | Fully round, soft |
| Section links | the links' container | `aria-current="true"` | 10px, soft |
| Date picker | the grid of days | `aria-pressed="true"` | Fully round. The selected pill can be solid |

If only the hover effect is wanted, for example in a menu of actions, never set a selected state. The selected pill stays hidden.

### Tabs

```html
<div class="glide tabs" role="tablist" aria-label="Billing">
  <button type="button" role="tab" data-glide-item aria-selected="true">Monthly</button>
  <button type="button" role="tab" data-glide-item aria-selected="false" tabindex="-1">Yearly</button>
</div>
```

```css
.tabs { --glide-radius: 99px; --glide-select: #ecebe8; display: inline-flex; }
.tabs [aria-selected="true"] { color: #161617; } /* text on a solid pill needs its own colour */
```

Left and right arrow keys move between tabs, and only the selected tab is in the Tab order.

### Floating buttons

```html
<div class="glide floating-bar" role="group" aria-label="Text alignment">
  <button type="button" data-glide-item aria-pressed="true" aria-label="Align left">…</button>
  <button type="button" data-glide-item aria-pressed="false" aria-label="Centre">…</button>
</div>
```

```css
/* The bar keeps its own position: absolute or fixed. The pills still work inside it. */
.glide.floating-bar { position: fixed; bottom: 24px; --glide-radius: 99px; }
```

### Section links

```js
let goal = null; // the section a click is heading to

links.addEventListener('click', (e) => {
  const link = e.target.closest('[data-glide-item]');
  if (!link) return;
  e.preventDefault();
  goal = sectionFor(link);
  setCurrent(link);                           // the pill leaves at once
  goal.scrollIntoView({ behavior: 'smooth' }); // use 'auto' under reduced motion
});

function onScroll() {
  const now = sectionInView();
  if (goal && now !== goal) return;           // don't stop at the sections on the way
  goal = null;
  setCurrent(linkFor(now));
}

// The person takes over scrolling: follow them again.
for (const type of ['wheel', 'touchstart', 'keydown']) addEventListener(type, () => { goal = null; }, { passive: true });
```

Write `sectionFor`, `linkFor`, `sectionInView` and `setCurrent` to suit the page. `setCurrent` moves `aria-current="true"` from the old link to the new one.

### Date picker

Put `glide` on the grid and `data-glide-item` on each day. The highlight moves diagonally between weeks without extra code. Leave empty cells and other months' days unmarked if they can't be picked.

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
| `selected` | `aria-current`, `aria-selected` or `aria-pressed` | Selector that marks the selected row. Glide watches these three attributes, so to use another one, add it to `attributeFilter` too |
| `hoverSpring` | `{ stiffness: 520, damping: 40 }` | Feel of the hover pill |
| `selectSpring` | `{ stiffness: 380, damping: 34 }` | Feel of the selected pill |

Set `--glide-hover`, `--glide-select` and `--glide-radius` in CSS for the colours and corners.

## Check before you finish

- [ ] Sweep the pointer down the list: one highlight slides, and no row flashes its own background.
- [ ] Move across a group heading: the highlight stays, then glides to the next row.
- [ ] Leave the list and come back on a different row: the highlight appears there without flying in.
- [ ] Click two rows quickly: the selected pill changes direction smoothly and lands on the second.
- [ ] For section links, click the last one from the top: the pill goes straight there without stopping on the way.
- [ ] Scroll, resize or collapse part of the list: both pills stay on their rows.
- [ ] Use Tab and Enter: the focus ring is visible and the selected pill follows.
- [ ] Turn on reduced motion: the pills move instantly.
- [ ] Tap on a touch screen: the selection moves and no hover highlight is left behind.
