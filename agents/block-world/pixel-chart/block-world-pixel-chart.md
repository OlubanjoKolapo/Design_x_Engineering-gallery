# Block World: Pixel Chart

> An exact line on top, fading pixel columns beneath. Hover or drag to read a point.

Block World is a small library for scroll-driven WebGL scenes made of thousands of rounded blocks, plus 2D pieces that match them. This file has everything needed to build **Pixel Chart**: what it is, how to use it, the rules that make it work, and the full source. Replace the example shapes, colours and copy with your own.

A line chart made from the same blocks as the 3D scene. The line stays precise; the pixels below give it weight without hiding the shape of the data. It eases between data sets, and keyboard and screen-reader users get the label.

## Install

**React or Next.js, with shadcn:**

```sh
npx shadcn@latest add <gallery-url>/agents/block-world/r/pixel-chart.json
```

`<gallery-url>` is the site this file came from. It copies the files below into `lib/block-world/` and `components/block-world/`.

**By hand:** create every file in the **Source** section at the path shown above it.

## Use it

```tsx
import { PixelChart } from "@/components/block-world/pixel-chart";

<PixelChart
  data={weekly}
  label="Visits per week over the last year, from 9,800 to 14,200"
  format={{ notation: "compact", maximumFractionDigits: 1 }}
  baseline={weekly[0]}
/>
```

Without React:

```ts
import { pixelChart } from "@/lib/block-world/pixel-chart";
const chart = pixelChart(element, weekly, { label: "Visits per week…", format: (v) => `${v}` });
chart.update(nextWeek);   // eases to the new values
chart.destroy();
```

Colours: `--bw-chart-line`, `--bw-chart-pixel`, `--bw-chart-rule` and `--bw-chart-ring` on the element (they default to the theme's `--bw-mid` and `--bw-paper`), or pass `colours`.

## Options

| Prop | Default | What it does |
|---|---|---|
| `data` | required | The numbers, oldest first. |
| `label` | required | What screen readers hear. Say what it shows and its range. |
| `height` | `220` | In CSS pixels. |
| `cell` | 10, or 7 when narrow | Pixel size. |
| `baseline` | none | A dotted reference line, such as a target or the starting value. |
| `format` | none | Text for the tooltip at a point: `Intl.NumberFormat` options (works from a Server Component), or a function `(value, index) => string` (only from a Client Component, because functions can't be passed from the server). No `format`, no tooltip. |
| `onScrub` | | Called with the index under the pointer, or `null`. Show the value somewhere bigger. |
| `colours` | CSS variables | `{ line, pixel, rule, ring }`. |

## When not to use it

- For comparing several series: it draws one line. Use a regular chart for many.
- When exact values matter more than the trend. Show a table as well, or put the key numbers in text.
- In dense dashboards where every chart would get the effect: save it for the one that matters.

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

### `lib/block-world/pixel-chart.ts`

```ts
/**
 * Block World 2D: a line chart with fading pixel columns beneath it. Drag or hover to read a point.
 * No dependencies. Draws on a canvas inside the element you give it; colours come from CSS variables.
 *
 *   const chart = pixelChart(el, [12, 14, 13, 18], { label: "Visits per week", format: (v) => `${v}k` });
 *   chart.update(newData);  chart.destroy();
 */

export type PixelChartOptions = {
  /** Read aloud by screen readers. Say what the chart shows and its range. */
  label: string;
  height?: number;
  /** Pixel size in CSS pixels. Default: 10, or 7 on narrow charts. */
  cell?: number;
  /** A dotted reference line, e.g. a target or a starting value. */
  baseline?: number | null;
  /**
   * Text for the tooltip at point i: a function, or Intl.NumberFormat options such as
   * { notation: "compact", maximumFractionDigits: 1 } (plain data, so a Server Component can pass it).
   */
  format?: ((value: number, index: number) => string) | Intl.NumberFormatOptions;
  /** Called with the index under the pointer, or null. */
  onScrub?: (index: number | null) => void;
  /** Colours; default to the --bw-* CSS variables on the element. */
  colours?: { line?: string; pixel?: string; rule?: string; ring?: string };
};

const NOISE = Array.from({ length: 1024 }, (_, i) => {
  let h = 2166136261 ^ i;
  h = Math.imul(h ^ (h >>> 13), 1597334677);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
});

function rgb(colour: string, el: HTMLElement) {
  const probe = document.createElement("span");
  probe.style.color = colour;
  el.appendChild(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return (c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).join(",");
}

export function pixelChart(el: HTMLElement, data: number[], options: PixelChartOptions) {
  const o = options;
  const height = o.height ?? 220;
  el.classList.add("bw-chart");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", o.label);
  el.style.height = `${height}px`;
  const canvas = document.createElement("canvas");
  const tip = document.createElement("span");
  tip.className = "bw-chart-tip";
  tip.hidden = true;
  el.append(canvas, tip);
  const g = canvas.getContext("2d")!;

  let values = data.slice();
  let shown: number[] = [];
  let goal: number[] = [];
  let hover: number | null = null;
  let w = 0;
  let raf = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let lo = 0;
  let hi = 1;

  const css = getComputedStyle(el);
  const pick = (key: "line" | "pixel" | "rule" | "ring", fallback: string) => o.colours?.[key] ?? (css.getPropertyValue(`--bw-chart-${key}`).trim() || fallback);
  let colours = { line: "", pixel: "", rule: "", ring: "" };
  const readColours = () => {
    colours = { line: pick("line", "#3346d3"), pixel: rgb(pick("pixel", "#3346d3"), el), rule: pick("rule", "rgba(0,0,0,.08)"), ring: pick("ring", "#ffffff") };
  };

  const scale = () => {
    const all = o.baseline == null ? values : [...values, o.baseline];
    lo = Math.min(...all);
    hi = Math.max(...all);
    if (hi - lo < 1e-9) (lo -= 1), (hi += 1);
    goal = values.map((v) => (v - lo) / (hi - lo));
    if (still.matches || shown.length !== goal.length) shown = still.matches ? goal.slice() : goal.map(() => 0);
  };

  function draw() {
    let moving = false;
    for (let i = 0; i < shown.length; i++) {
      const d = goal[i] - shown[i];
      if (Math.abs(d) > 0.0008) (shown[i] += d * 0.16), (moving = true);
      else shown[i] = goal[i];
    }
    const cell = o.cell ?? (w < 520 ? 7 : 10);
    const size = cell - 2;
    const top = 18;
    const floor = Math.round(height * 0.16);
    const inset = 8;
    const n = shown.length;
    const X = (i: number) => (i / Math.max(1, n - 1)) * (w - inset);
    const Y = (v: number) => top + (1 - v) * (height - top - floor);
    g.clearRect(0, 0, w, height);
    if (n < 2) return;
    const cut = hover == null ? Infinity : X(hover);

    g.fillStyle = colours.rule;
    for (let x = cell * 4 - 1; x < w; x += cell * 4) g.fillRect(x, top, 1, height - top);

    // Pixels under the line: bright near it, fading towards the floor.
    for (let k = 0, cols = Math.ceil(w / cell); k < cols; k++) {
      const x = k * cell;
      const at = Math.min(n - 1, ((x + size / 2) / (w - inset)) * (n - 1));
      const i0 = Math.floor(at);
      const v = shown[i0] + ((shown[i0 + 1] ?? shown[i0]) - shown[i0]) * (at - i0);
      const y0 = Y(v) + 5;
      const depth = height - y0;
      const dim = x > cut ? 0.3 : 1;
      for (let y = Math.ceil(y0 / cell) * cell; y < height; y += cell) {
        const fade = 1 - (y - y0) / depth;
        const a = Math.pow(fade, 1.7) * (0.22 + 0.78 * NOISE[(k * 37 + (y / cell) * 101) % 1024]) * dim;
        if (a < 0.03) continue;
        g.fillStyle = `rgba(${colours.pixel},${a.toFixed(3)})`;
        g.fillRect(x, y, size, size);
      }
    }

    if (o.baseline != null) {
      g.strokeStyle = colours.line;
      g.globalAlpha = 0.45;
      g.setLineDash([2, 4]);
      g.lineWidth = 1;
      g.beginPath();
      const by = Y((o.baseline - lo) / (hi - lo));
      g.moveTo(0, by);
      g.lineTo(w, by);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }

    const trace = (from: number, to: number, alpha: number) => {
      g.globalAlpha = alpha;
      g.strokeStyle = colours.line;
      g.lineWidth = 2.25;
      g.lineJoin = "round";
      g.beginPath();
      for (let i = from; i <= to; i++) (i === from ? g.moveTo(X(i), Y(shown[i])) : g.lineTo(X(i), Y(shown[i])));
      g.stroke();
      g.globalAlpha = 1;
    };
    const end = n - 1;
    trace(0, hover ?? end, 1);
    if (hover != null && hover < end) trace(hover, end, 0.35);

    // The marker is a turned square, like the blocks.
    const m = hover ?? end;
    if (hover != null) {
      g.fillStyle = colours.line;
      g.globalAlpha = 0.35;
      g.fillRect(X(m) - 0.5, 0, 1, height);
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(X(m), Y(shown[m]));
    g.rotate(Math.PI / 4);
    g.fillStyle = colours.ring;
    g.fillRect(-7, -7, 14, 14);
    g.fillStyle = colours.line;
    g.fillRect(-4.5, -4.5, 9, 9);
    g.restore();
    raf = moving ? requestAnimationFrame(draw) : 0;
  }
  const redraw = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  };

  const resize = () => {
    w = Math.round(el.getBoundingClientRect().width);
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${height}px`;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    redraw();
  };

  const setHover = (i: number | null) => {
    if (i === hover) return;
    hover = i;
    o.onScrub?.(i);
    if (i == null || !o.format) tip.hidden = true;
    else {
      tip.hidden = false;
      tip.textContent = typeof o.format === "function" ? o.format(values[i], i) : new Intl.NumberFormat(undefined, o.format).format(values[i]);
      tip.style.left = `${Math.min(w - 48, Math.max(48, (i / Math.max(1, values.length - 1)) * (w - 8)))}px`;
    }
    redraw();
  };
  const at = (clientX: number) => {
    const r = el.getBoundingClientRect();
    setHover(Math.round(Math.min(1, Math.max(0, (clientX - r.left) / (r.width - 8))) * (values.length - 1)));
  };
  const onMove = (e: PointerEvent) => at(e.clientX);
  const onLeave = () => setHover(null);
  const onUp = (e: PointerEvent) => e.pointerType !== "mouse" && setHover(null);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerdown", onMove);
  el.addEventListener("pointerleave", onLeave);
  el.addEventListener("pointercancel", onLeave);
  el.addEventListener("pointerup", onUp);
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  readColours();
  scale();
  resize();

  return {
    update(next: number[]) {
      values = next.slice();
      scale();
      redraw();
    },
    /** Read the --bw-* colours again, e.g. after a theme change. */
    restyle() {
      readColours();
      redraw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointercancel", onLeave);
      el.removeEventListener("pointerup", onUp);
      canvas.remove();
      tip.remove();
    },
  };
}
```

### `components/block-world/pixel-chart.tsx`

```tsx
"use client";
/**
 * PixelChart: a line chart with pixel columns fading beneath it. Hover or drag to read a point.
 *
 *   <PixelChart data={weekly} label="Visits per week, last 48 weeks" format={{ notation: "compact" }} />
 */
import { useEffect, useRef } from "react";
import { pixelChart, type PixelChartOptions } from "@/lib/block-world/pixel-chart";
import "./block-world.css";

export type PixelChartProps = PixelChartOptions & { data: number[]; className?: string };

export function PixelChart({ data, className, ...options }: PixelChartProps) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<ReturnType<typeof pixelChart> | null>(null);
  const opts = useRef(options);
  opts.current = options;

  useEffect(() => {
    if (!el.current) return;
    // Callbacks read the latest props, so the chart is built once.
    chart.current = pixelChart(el.current, data, {
      ...opts.current,
      format: typeof opts.current.format === "function" ? (v, i) => (opts.current.format as (v: number, i: number) => string)(v, i) : opts.current.format,
      onScrub: (i) => opts.current.onScrub?.(i),
    });
    return () => chart.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.height, options.baseline, options.label]);

  useEffect(() => chart.current?.update(data), [data]);

  return <div ref={el} className={className} />;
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
