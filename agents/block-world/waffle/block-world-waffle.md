# Block World: Waffle

> 100 blocks shared out by value. Each block is exactly 1%.

Block World is a small library for scroll-driven WebGL scenes made of thousands of rounded blocks, plus 2D pieces that match them. This file has everything needed to build **Waffle**: what it is, how to use it, the rules that make it work, and the full source. Replace the example shapes, colours and copy with your own.

A part-of-a-whole chart people can count. Values are rounded down, then the leftover blocks go to the largest remainders, so the total is always exactly 100. Change the numbers to see it re-share.

## Install

**React or Next.js, with shadcn:**

```sh
npx shadcn@latest add <gallery-url>/agents/block-world/r/waffle.json
```

`<gallery-url>` is the site this file came from. It copies the files below into `lib/block-world/` and `components/block-world/`.

**By hand:** create every file in the **Source** section at the path shown above it.

## Use it

```tsx
import { Waffle } from "@/components/block-world/waffle";

<Waffle
  title="Where the budget goes"
  parts={[
    { label: "Design", value: 42 },
    { label: "Build", value: 35 },
    { label: "Research", value: 23, colour: "#c2452d" },
  ]}
/>
```

Without React, `waffle(parts, { title })` returns the HTML, and `allocate(values, 100)` gives you the exact counts for your own drawing. The same counts drive the 3D version: `fromData(values, { kind: "waffle" })`.

## Options

| Prop | Default | What it does |
|---|---|---|
| `parts` | required | `{ label, value, colour? }`. Values can be anything: they are shared out of 100. |
| `title` | none | Shown above, with "Each block is 1%". |
| `cols` | `10` | Blocks per row. |
| `className` | | On the figure. |

Parts without a colour use steps of the theme (`--bw-mid`, `--bw-bright`, `--bw-deep`…). The grid has an accessible label with every share, and the key repeats them as text.

## When not to use it

- For more than five or six parts: the colours become hard to tell apart.
- For tiny shares. Anything under 1% gets no block; say it in text.
- When the parts don't add up to a meaningful whole.

## Rules for the 2D companions

These pieces make the rest of a site feel like it belongs to the 3D scene: the same blocks, flattened.

- **Keep texture away from text.** Put the words on the calm side and fade the pixels out before them (`from` and `reach`). Check at 360px and 390px wide: narrow cards move things around. If they meet, fade from the top or bottom instead, or shorten the reach.
- **Use related colours.** Shift between nearby tones of one colour, plus one rare highlight. Jumping between unrelated colours looks like a stock gradient.
- **Vary the opacity.** Most cells quiet, a few bright. Even opacity looks like a chessboard.
- **Use a fixed seed** per card, so the pattern is the same on every load and on the server and the browser. Never `Math.random()` while rendering.
- **Use it sparingly.** A balance, a featured offer, an empty state, a sign-in header. Keep tables, forms and long lists plain.
- **Keep decoration separate from data.** Decorative texture is `aria-hidden`. When blocks are data (a waffle chart), say the scale ("each block is 1%"), make the total exact, and give the numbers in text too.
- **Motion with a purpose.** Blocks may rise in once when a chart appears. Avoid constant twinkling beside text, and respect reduced motion.
- **Make it yours.** Change the cell shape (square, dot, diamond, bar, plus, or a piece of your logo), what places the cells (a rising profile, your data), the line direction, the colours and the cell size.

## Source

Every file needed, with the path it goes to in your project. The `lib/` files import each other with relative paths; the React components import them through the `@/` alias for your project root (`@/lib/block-world/…`), so change that if your project uses another alias.

### `lib/block-world/allocate.ts`

```ts
/** Block World: exact whole-number shares, for waffles and any "each block is 1%" chart. No dependencies. */
/** Shares a total out as whole blocks: rounds down, then gives the leftovers to the largest remainders. Always sums to `total`. */
export function allocate(values: number[], total = 100): number[] {
  const sum = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (!sum) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / sum) * total);
  const whole = exact.map(Math.floor);
  let spare = total - whole.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - whole[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; spare > 0; k = (k + 1) % order.length, spare--) whole[order[k][1]]++;
  return whole;
}
```

### `components/block-world/waffle.tsx`

```tsx
/**
 * Waffle: 100 blocks shared out by value. Each block is exactly 1% and the total is always 100.
 * Works as a Server Component (no hooks).
 *
 *   <Waffle title="Where the budget goes" parts={[{ label: "Design", value: 42 }, { label: "Build", value: 35 }, { label: "Research", value: 23 }]} />
 */
import type { CSSProperties } from "react";
import { allocate } from "@/lib/block-world/allocate";
import "./block-world.css";

export type WafflePart = { label: string; value: number; colour?: string };

const STEPS = ["var(--bw-mid)", "var(--bw-bright)", "var(--bw-deep)", "var(--bw-pixel)", "var(--bw-muted)"];

export function Waffle({ parts, title, cols = 10, className }: { parts: WafflePart[]; title?: string; cols?: number; className?: string }) {
  const counts = allocate(parts.map((p) => p.value), 100);
  const colour = (i: number) => parts[i].colour ?? STEPS[i % STEPS.length];
  const summary = parts.map((p, i) => `${p.label} ${counts[i]}%`).join(", ");
  let n = 0;
  return (
    <figure className={["bw-waffle", className].filter(Boolean).join(" ")}>
      {title && (
        <figcaption>
          {title} <small>Each block is 1%</small>
        </figcaption>
      )}
      <div className="bw-waffle-grid" style={{ "--cols": cols } as CSSProperties} role="img" aria-label={`${title ? `${title}: ` : ""}${summary}`}>
        {counts.flatMap((c, i) => Array.from({ length: c }, () => <i key={n} style={{ "--c": colour(i), "--n": n++ } as CSSProperties} />))}
      </div>
      <ul className="bw-waffle-key">
        {parts.map((p, i) => (
          <li key={p.label}>
            <i style={{ "--c": colour(i) } as CSSProperties} />
            <span>{p.label}</span>
            <b>{counts[i]}%</b>
          </li>
        ))}
      </ul>
    </figure>
  );
}
```

### `components/block-world/block-world.css`

```css
/* Block World 2D companions: PixelCard, PixelChart, Waffle, BlockButton.
   Colours are CSS variables, so a theme (themeStyle) or your own values restyle everything at once. */
:root {
  --bw-ink: #12142a;
  --bw-muted: #5d6072;
  --bw-paper: #fbfbf9;
  --bw-deep: #1a2690;
  --bw-mid: #3346d3;
  --bw-bright: #8b97ff;
  --bw-pixel: #d4d8fc;
  --bw-hot: #ffffff;
  --bw-line: rgba(255, 255, 255, .22);
  --bw-radius: 20px;
}

/* ---------- PixelCard: gradient, fine lines, a seeded pixel field fading out before the words ---------- */
.bw-card {
  position: relative; isolation: isolate; overflow: hidden; border-radius: var(--bw-radius); padding: 28px;
  color: #fff; background: linear-gradient(140deg, var(--bw-deep) 0%, var(--bw-mid) 55%, var(--bw-bright) 125%);
}
.bw-card.is-light { color: var(--bw-ink); background: linear-gradient(140deg, var(--bw-paper) 0%, var(--bw-paper) 45%, var(--bw-pixel) 125%); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .07); }
.bw-card-layer { position: absolute; inset: 0; z-index: -1; pointer-events: none; color: var(--bw-pixel); }
.bw-card.is-light .bw-card-layer { color: var(--bw-mid); }
.bw-card-layer::before { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, var(--bw-line) 0 1px, transparent 1px 32px); background-position: right top; }
.bw-card.is-light .bw-card-layer::before { background-image: repeating-linear-gradient(90deg, rgba(0, 0, 0, .07) 0 1px, transparent 1px 32px); }
.bw-card-layer svg { position: absolute; inset: 0; width: 100%; height: 100%; }

/* ---------- PixelChart ---------- */
.bw-chart { position: relative; width: 100%; cursor: crosshair; touch-action: pan-y; user-select: none; -webkit-user-select: none;
  --bw-chart-line: var(--bw-mid); --bw-chart-pixel: var(--bw-mid); --bw-chart-rule: rgba(0, 0, 0, .07); --bw-chart-ring: var(--bw-paper); }
.bw-chart canvas { position: absolute; inset: 0; }
.bw-chart-tip { position: absolute; top: 0; transform: translateX(-50%); padding: 5px 9px; border-radius: 8px; background: var(--bw-ink); color: var(--bw-paper); font: 600 13px/1.2 system-ui, sans-serif; font-variant-numeric: tabular-nums; pointer-events: none; white-space: nowrap; }

/* ---------- Waffle: 100 blocks, each 1% ---------- */
.bw-waffle { margin: 0; color: var(--bw-ink); }
.bw-waffle figcaption { margin-bottom: 14px; font-weight: 600; }
.bw-waffle figcaption small { margin-left: 8px; font-weight: 400; color: var(--bw-muted); }
.bw-waffle-grid { display: grid; grid-template-columns: repeat(var(--cols, 10), 1fr); gap: 4px; max-width: 360px; }
.bw-waffle-grid i { aspect-ratio: 1; border-radius: 4px; background: var(--c); }
.bw-waffle-key { display: grid; gap: 8px; margin: 18px 0 0; padding: 0; list-style: none; max-width: 360px; }
.bw-waffle-key li { display: flex; align-items: center; gap: 10px; }
.bw-waffle-key i { width: 12px; height: 12px; border-radius: 3px; background: var(--c); flex: none; }
.bw-waffle-key span { flex: 1; color: var(--bw-muted); }
.bw-waffle-key b { font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: no-preference) {
  .bw-waffle-grid i { animation: bw-block .5s cubic-bezier(.16, 1, .3, 1) both; animation-delay: calc(var(--n) * 7ms); }
  @keyframes bw-block { from { transform: scale(.2) rotate(45deg); opacity: 0; } }
}

/* ---------- BlockButton: a turned square sweeps across on hover ---------- */
.bw-btn {
  position: relative; isolation: isolate; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  height: 48px; padding: 0 20px; border: 0; border-radius: 12px; cursor: pointer; text-decoration: none; white-space: nowrap;
  font: 600 15px/1 inherit; background: var(--bw-ink); color: var(--bw-paper); --bw-sweep: var(--bw-mid);
  transition: transform .15s ease-out, color .25s ease-out;
}
.bw-btn::before {
  content: ""; position: absolute; z-index: -1; left: 50%; top: 50%; width: 160%; aspect-ratio: 1; background: var(--bw-sweep);
  transform: translate(-50%, -50%) translate(-90%, 90%) rotate(45deg); transition: transform .5s cubic-bezier(.16, 1, .3, 1);
}
.bw-btn:active { transform: scale(.97); }
.bw-btn:focus-visible { outline: 2px solid var(--bw-mid); outline-offset: 3px; }
.bw-btn.is-light { background: var(--bw-paper); color: var(--bw-ink); --bw-sweep: var(--bw-pixel); }
.bw-btn.is-line { background: transparent; color: var(--bw-ink); box-shadow: inset 0 0 0 1.5px currentColor; --bw-sweep: var(--bw-pixel); }
.bw-btn.is-small { height: 40px; padding: 0 14px; font-size: 14px; border-radius: 10px; }
.bw-btn:disabled { opacity: .45; pointer-events: none; }
@media (hover: hover) and (pointer: fine) {
  .bw-btn:hover::before { transform: translate(-50%, -50%) rotate(45deg); }
}
@media (prefers-reduced-motion: reduce) {
  .bw-btn::before { transition-duration: .01ms; }
}
```
