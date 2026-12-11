# Block World: Pixel Card

> A gradient card with fine lines and a seeded pixel field that fades out before the words.

Block World is a small library for scroll-driven WebGL scenes made of thousands of rounded blocks, plus 2D pieces that match them. This file has everything needed to build **Pixel Card**: what it is, how to use it, the rules that make it work, and the full source. Replace the example shapes, colours and copy with your own.

The flat cousin of the blocks: for a balance, a featured offer, an empty state or a sign-in header. The pattern comes from a seed, so it's the same on every load and on the server and the browser. Try the shapes, the edge it grows from and the density.

## Install

**React or Next.js, with shadcn:**

```sh
npx shadcn@latest add <gallery-url>/agents/block-world/r/pixel-card.json
```

`<gallery-url>` is the site this file came from. It copies the files below into `lib/block-world/` and `components/block-world/`.

**By hand:** create every file in the **Source** section at the path shown above it.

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

### `lib/block-world/pixel-field.ts`

```ts
/**
 * Block World 2D: a seeded field of small cells as an SVG string, for PixelCard and anywhere else.
 * No dependencies; works in the browser or on a server. The same seed always gives the same pattern.
 * Colours go straight into the markup (CSS variables work): pass values from your own code, never user input.
 */

const fieldHash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
const fieldRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Cell shapes, drawn from the top-left corner (x, y) at size s. Add your own: a piece of your logo works well. */
export const PIXEL_SHAPES = {
  square: (x: number, y: number, s: number) => `M${x} ${y}h${s}v${s}h${-s}z`,
  diamond: (x: number, y: number, s: number) => `M${x + s / 2} ${y}l${s / 2} ${s / 2}l${-s / 2} ${s / 2}l${-s / 2} ${-s / 2}z`,
  dot: (x: number, y: number, s: number) => `M${x} ${y + s / 2}a${s / 2} ${s / 2} 0 1 0 ${s} 0a${s / 2} ${s / 2} 0 1 0 ${-s} 0z`,
  bar: (x: number, y: number, s: number) => `M${x} ${y + s * 0.35}h${s}v${s * 0.3}h${-s}z`,
  plus: (x: number, y: number, s: number) => `M${x + s * 0.38} ${y}h${s * 0.24}v${s * 0.38}h${s * 0.38}v${s * 0.24}h${-s * 0.38}v${s * 0.38}h${-s * 0.24}v${-s * 0.38}h${-s * 0.38}v${-s * 0.24}h${s * 0.38}z`,
};
export type PixelShape = keyof typeof PIXEL_SHAPES;

export type PixelFieldOptions = {
  /** Changes the pattern. Give each card its own. */
  seed?: string;
  /** The edge the texture grows from. Put the text on the other side. */
  from?: "right" | "left" | "top" | "bottom";
  /** Main cell colour. Default currentColor. */
  pixel?: string;
  /** Rare highlight colour. */
  hot?: string;
  /** Grid size in SVG units. Default 16. */
  cell?: number;
  gap?: number;
  cols?: number;
  rows?: number;
  /** 0 to 1. Default 0.5. */
  density?: number;
  shape?: PixelShape | ((x: number, y: number, s: number) => string);
  /** How far the texture reaches at each column (0 to 1): bring in your own idea or real data. */
  profile?: (across: number, random: () => number) => number;
};

export function pixelField({
  seed = "field",
  from = "right",
  pixel = "currentColor",
  hot = pixel,
  cell = 16,
  gap = 2,
  cols = 44,
  rows = 26,
  density = 0.5,
  shape = "square",
  profile,
}: PixelFieldOptions = {}): string {
  const rand = fieldRandom(fieldHash(seed));
  const draw = typeof shape === "function" ? shape : PIXEL_SHAPES[shape] ?? PIXEL_SHAPES.square;
  const sideways = from === "right" || from === "left";
  let level = 0.35;
  const wander = (across: number) => {
    level = Math.min(0.95, Math.max(0.12, level + (rand() - 0.44) * 0.2));
    return sideways ? level * across * 1.15 : level * 0.62;
  };

  // Cells that look the same share one path, which keeps the page light.
  const groups = new Map<string, string>();
  for (let c = 0; c < cols; c++) {
    const across = cols > 1 ? c / (cols - 1) : 1;
    const reach = Math.min(1, Math.max(0, profile ? profile(across, rand) : wander(from === "left" ? 1 - across : across)));
    const height = Math.round(rows * reach);
    for (let k = 0; k < height; k++) {
      const edge = k / Math.max(1, height);
      if (rand() > density * (0.7 + edge * 0.6)) continue;
      const bright = edge > 0.7 && rand() > 0.8;
      const opacity = Math.ceil((0.1 + rand() * 0.55 * (0.45 + edge * 0.55)) * 10) / 10;
      const row = from === "top" ? k : rows - 1 - k;
      const key = `${bright ? hot : pixel}|${opacity}`;
      groups.set(key, (groups.get(key) ?? "") + draw(c * cell + gap / 2, row * cell + gap / 2, cell - gap));
    }
  }
  const paths = [...groups].map(([key, d]) => {
    const split = key.lastIndexOf("|");
    return `<path d="${d}" style="fill:${key.slice(0, split)}" opacity="${key.slice(split + 1)}"/>`;
  });
  const anchor = from === "top" ? "xMaxYMin" : from === "left" ? "xMinYMax" : "xMaxYMax";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cell} ${rows * cell}" preserveAspectRatio="${anchor} slice" aria-hidden="true" focusable="false">${paths.join("")}</svg>`;
}

/** The mask that fades the texture out before it reaches the words. `reach` is how far (%) it travels. */
export function pixelMask(from: PixelFieldOptions["from"] = "right", reach = 64): string {
  const to = { right: "left", left: "right", top: "bottom", bottom: "top" }[from ?? "right"];
  return `linear-gradient(to ${to}, #000 0%, rgba(0,0,0,.5) ${reach / 2}%, transparent ${reach}%)`;
}
```

### `components/block-world/pixel-card.tsx`

```tsx
/**
 * PixelCard: a gradient card with fine lines and a seeded pixel field that fades out before the words.
 * Works as a Server Component (no hooks). Same seed = same pattern on every render.
 *
 *   <PixelCard seed="balance" from="right"><h3>Balance</h3><p>$12,400</p></PixelCard>
 */
import type { ComponentProps, ReactNode } from "react";
import { pixelField, pixelMask, type PixelFieldOptions } from "@/lib/block-world/pixel-field";
import "./block-world.css";

export type PixelCardProps = Omit<ComponentProps<"section">, "children"> & {
  /** "deep" is a dark gradient with light text; "light" is pale with dark text. */
  tone?: "deep" | "light";
  /** Changes the pattern: give each card its own. */
  seed?: string;
  /** Edge the texture grows from. Keep the words on the opposite side. */
  from?: PixelFieldOptions["from"];
  /** How far the texture reaches before it has faded (percent). Default 64. */
  reach?: number;
  shape?: PixelFieldOptions["shape"];
  density?: number;
  children: ReactNode;
};

export function PixelCard({ tone = "deep", seed = "card", from = "right", reach = 64, shape = "square", density, className, children, ...rest }: PixelCardProps) {
  const mask = pixelMask(from, reach);
  return (
    <section className={["bw-card", tone === "light" && "is-light", className].filter(Boolean).join(" ")} {...rest}>
      <span
        className="bw-card-layer"
        aria-hidden
        style={{ maskImage: mask, WebkitMaskImage: mask }}
        // Markup built from your own options only, never from user input.
        dangerouslySetInnerHTML={{ __html: pixelField({ seed, from, shape, density, hot: "var(--bw-hot)" }) }}
      />
      {children}
    </section>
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
