---
title: Terrain
tagline: Dense and quick. Many small blocks, tight timing, for data stories and maps.
---
Deep green ground, moss and sage blocks with a rare gold highlight. A tight stagger and quick speed make charts snap into place rather than drift. The demo shows its example page: a height map, a bar chart and a 3D waffle, with a label pinned to the best month. The numbers are made up.

## Use it

```tsx
import { terrain } from "@/lib/block-world/themes";

<BlockWorld theme={terrain} formations={…}>…</BlockWorld>
// without React: createBlockWorld(canvas, { ...terrain, formations })
```

Installing this preset (`r/block-world-terrain.json`, the command at the top of this page) also adds `components/block-world/examples/terrain-world.tsx`. Put `<TerrainWorld />` on a page, then replace the sample numbers with yours, and say in the text what one block means.

## Options

| Key | Terrain |
|---|---|
| `background` | `#0f1512` |
| `palette` | `#2f4a3c`, `#89b38a`, `#f0d46a` |
| `glow` | 0, 0.04, 0.6 |
| `roughness` / `environment` / `light` | 0.6 / 0.45 / 2 |
| `shadow` | black at 0.45 |
| `bevel` | 0.1 |
| `stagger` / `speed` / `arc` / `wave` | 0.3 / 8 / 0.4 / 0.02 |

## When not to use it

- When the data needs exact reading: a 3D chart shows shape and scale, not values. Put the numbers in text too.
- For a soft, friendly brand: the quick, dense motion reads as technical.
