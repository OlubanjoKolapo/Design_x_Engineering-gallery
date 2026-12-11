---
title: Waffle
tagline: 100 blocks shared out by value. Each block is exactly 1%.
---
A part-of-a-whole chart people can count. Values are rounded down, then the leftover blocks go to the largest remainders, so the total is always exactly 100. Change the numbers to see it re-share.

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
