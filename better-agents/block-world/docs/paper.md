---
title: Paper
tagline: Calm white with blue blocks. Unhurried, clean, product-page friendly.
---
A preset is one object: colours, light, material and pacing. Swap looks by changing one import. Paper is the quiet one: white ground, cobalt blocks with pale highlights, soft shadows and an unhurried fold. The demo above shows the example page that comes with it: a logo, a word and a helix.

## Use it

```tsx
import { paper } from "@/lib/block-world/themes";

<BlockWorld theme={paper} formations={…}>…</BlockWorld>
// without React: createBlockWorld(canvas, { ...paper, formations })
```

Installing this preset (`r/block-world-paper.json`, the command at the top of this page) also adds `components/block-world/examples/paper-world.tsx`, a complete three-scene page. Put `<PaperWorld />` on a page, then replace the logo, the word and the copy.

Make it yours by copying the object and changing it:

```ts
export const ours = { ...paper, palette: ["#0f766e", "#5eead4", "#f0fdfa"], background: "#fbfefd" };
```

For the 2D companions, spread `themeStyle(paper)` on a wrapper to set the `--bw-*` colours.

## Options

| Key | Paper |
|---|---|
| `background` | `#fbfbf9` |
| `palette` | `#3346d3`, `#8792f2`, `#eceefc` |
| `roughness` / `environment` / `light` | 0.45 / 0.55 / 2.6 |
| `shadow` | `#1b2266` at 0.16 |
| `stagger` / `speed` / `arc` / `wave` | 0.55 / 6 / 1 / 0.04 |
| `bevel` | 0.16 |

## When not to use it

- On a dark site: the white ground will glare. Try Night.
- When your brand already has a strong colour: copy the preset and swap the palette rather than adding blue next to it.
