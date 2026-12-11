---
title: Shapes
tagline: Your logo, a word, your data or a map, as blocks.
---
Every helper returns the same thing: a list of blocks, `[x, y, z, size, colour?, tall?]`, centred on the origin and about 8 units wide. Mix them, move them, or write your own: a shape is just an array. Try the playground with your own logo, a word or some numbers.

## Use it

**From a logo or picture.** The most useful helper. Transparent or plain backgrounds are left empty; `colour: "image"` keeps the picture's colours.

```ts
import { fromImage, fromSvg, fromText } from "@/lib/block-world/from-image";

const logo = await fromSvg(svgMarkup, { columns: 48, depth: 3, colour: "image" });
const photo = await fromImage("/team.png", { columns: 64, depth: 1, colour: "image" });
const word = await fromText("Hello", { font: "800 160px Inter, sans-serif", depth: 2 });
```

**From numbers and places.**

```ts
import { fromData, fromPoints } from "@/lib/block-world/from-data";

fromData([12, 18, 9, 22], { kind: "bars" });                       // a column per value
fromData(rows, { kind: "ridge", colours: ["#2f4a3c", "#f0d46a"] });  // one ridgeline per row
fromData(heights, { kind: "terrain" });                            // a height map
fromData([46, 31, 23], { kind: "waffle", colours: ["#…", "#…", "#…"] }); // 100 blocks, each 1%
fromPoints([[51.5, -0.13], [6.52, 3.38]], { projection: "globe" });    // [lat, lon] on a sphere
fromPoints(points, { projection: "flat" });                         // [lat, lon] on a flat map, a third number stacks blocks
```

**Ready-made shapes and tools.**

```ts
import { grid, sphere, helix, scatter, stack, merge, move, centre, fit, bounds } from "@/lib/block-world/shapes";

grid({ cols: 28, rows: 18 });     sphere({ count: 1400 });     helix({ turns: 3.5 });
scatter({ count: 1200 });         stack({ levels: 16 });       // a tower; its inside is hidden for free
merge(sphere(), fromPoints(cities));                           // join shapes
move(shape, { by: [0, 1, 0], scale: 1.2, turn: 30 });          // move, scale, turn
fit(shape, 3000, { mode: "bury" });                            // match an exact block count
```

## Options

| Helper | Options |
|---|---|
| `fromImage(src, o)` | `columns` 56 · `width` 8 · `depth` 2 · `fill` 0.9 · `threshold` 0.5 · `read` "auto", "alpha", "dark" or "light" · `colour` "image" or a colour · `hollow` true |
| `fromSvg(svg, o)` | Same as `fromImage`. Give the SVG a `viewBox`. |
| `fromText(text, o)` | Same, plus `font` (a CSS font) and `lineHeight`. Use `\n` for a second line. |
| `fromData(values, o)` | `kind` bars, ridge, terrain or waffle · `width` 8 · `height` 3.5 · `colours` · `gap` 0.12 |
| `fromPoints(points, o)` | `projection` globe, flat or plane · `radius` 3.4 · `scale` 0.045 · `size` 0.14 · `levels` 6 · `colour` |
| `fit(blocks, count, o)` | `mode`: "hide" adds invisible blocks, "repeat" doubles blocks so more of them travel, "bury" tucks small copies inside blocks (seen only while moving). Too many blocks are thinned evenly. |

Images from other websites need CORS, or the browser won't let the pixels be read: host them yourself. Data helpers and shapes don't need a browser, so they also run on a server or in tests.

## When not to use it

- Photos with fine detail: at 50 to 80 blocks across, faces and small text turn to noise. Logos, icons and bold type work best.
- Real data you haven't checked. Blocks look precise, so the numbers must be. Say what one block means in your text.
- More blocks than you need. Detail costs speed: start at 40 to 60 columns and raise it only if the shape needs it.
