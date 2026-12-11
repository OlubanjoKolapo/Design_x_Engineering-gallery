---
title: Pixel Card
tagline: A gradient card with fine lines and a seeded pixel field that fades out before the words.
---
The flat cousin of the blocks: for a balance, a featured offer, an empty state or a sign-in header. The pattern comes from a seed, so it's the same on every load and on the server and the browser. Try the shapes, the edge it grows from and the density.

## Use it

```tsx
import { PixelCard } from "@/components/block-world/pixel-card";

<PixelCard seed="balance" from="right">
  <h3>Balance</h3>
  <p>$12,400.00</p>
</PixelCard>

<PixelCard tone="light" seed="welcome" from="bottom" shape="diamond" reach={52}>
  <h3>Welcome back</h3>
</PixelCard>
```

Without React, `pixelField()` returns the SVG as a string:

```ts
import { pixelField, pixelMask } from "@/lib/block-world/pixel-field";
layer.innerHTML = pixelField({ seed: "balance", from: "right", shape: "dot" });
layer.style.maskImage = pixelMask("right", 64);
// <section class="bw-card"><span class="bw-card-layer" aria-hidden="true"></span>…</section>
```

Colours come from CSS variables (`--bw-deep`, `--bw-mid`, `--bw-bright`, `--bw-pixel`, `--bw-hot`, `--bw-line`). Set them yourself, or spread a preset's `themeStyle(night)` on a wrapper.

## Options

| Prop | Default | What it does |
|---|---|---|
| `tone` | `"deep"` | `deep`: dark gradient, light text. `light`: pale, dark text. |
| `seed` | `"card"` | Changes the pattern. Give each card its own. |
| `from` | `"right"` | The edge the texture grows from: `right`, `left`, `top` or `bottom`. Keep the words on the other side. |
| `reach` | `64` | How far (percent) the texture travels before it has faded. |
| `shape` | `"square"` | `square`, `dot`, `diamond`, `bar`, `plus`, or your own `(x, y, size) => svgPath`. |
| `density` | `0.5` | 0 to 1. |
| `pixelField` also takes | | `cell`, `gap`, `cols`, `rows`, `pixel`, `hot`, and `profile(across, random)` to place the cells from your own data. |

## When not to use it

- On every card. Use it for one or two important surfaces per screen; keep lists, tables and forms plain.
- Behind long text. The texture must fade out before the words; check at 360px wide.
- With colours from user input: they go straight into the SVG markup.
