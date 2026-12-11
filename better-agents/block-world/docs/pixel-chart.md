---
title: Pixel Chart
tagline: An exact line on top, fading pixel columns beneath. Hover or drag to read a point.
---
A line chart made from the same blocks as the 3D scene. The line stays precise; the pixels below give it weight without hiding the shape of the data. It eases between data sets, and keyboard and screen-reader users get the label.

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
