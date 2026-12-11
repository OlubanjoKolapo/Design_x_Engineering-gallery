---
title: Editorial
tagline: Warm paper and a single red. Slow, loose and printed-looking.
---
Cream ground, matte blocks with crisp corners, one red for emphasis. The stagger is loose and the speed slow, so shapes settle like type being set. For magazines, studios and portfolios. The demo shows its example page: a two-line title, a tower and a flat slab.

## Use it

```tsx
import { editorial } from "@/lib/block-world/themes";

<BlockWorld theme={editorial} formations={…}>…</BlockWorld>
// without React: createBlockWorld(canvas, { ...editorial, formations })
```

Installing this preset (`r/block-world-editorial.json`, the command at the top of this page) also adds `components/block-world/examples/editorial-world.tsx`. Put `<EditorialWorld />` on a page, then replace the title and the copy. A bold serif in `fromText` (`font: "700 160px Georgia, serif"`, with `columns: 72` so the serifs survive) suits it. Italics break up at block sizes, so keep them for the HTML words.

## Options

| Key | Editorial |
|---|---|
| `background` | `#efe8dc` |
| `palette` | `#f7f2e8`, `#d9caae`, `#c2452d` |
| `roughness` / `environment` / `light` | 0.82 / 0.7 / 2.2 |
| `shadow` | `#4a3420` at 0.2 |
| `bevel` | 0.08 (crisper corners) |
| `stagger` / `speed` / `arc` / `wave` | 0.8 / 4.5 / 0.6 / 0.02 |

## When not to use it

- For products that should feel fast and technical: the slow pacing reads as calm, not quick. Try Terrain.
- With thin, light type in the blocks: matte cream on cream needs bold shapes to read.
