---
title: Night
tagline: Dark, with blocks that glow. For launches and anything that should feel electric.
---
Near-black ground, slate blocks with a slight sheen, and mint blocks that glow. The glow comes from the palette: one number per colour (`glow: [0, 0.9, 1.6]`), so only the highlight colours light up. The demo shows its example page: a word, a sphere and a scattered field.

## Use it

```tsx
import { night } from "@/lib/block-world/themes";

<BlockWorld theme={night} formations={…}>…</BlockWorld>
// without React: createBlockWorld(canvas, { ...night, formations })
```

Installing this preset (`r/block-world-night.json`, the command at the top of this page) also adds `components/block-world/examples/night-world.tsx`. Put `<NightWorld />` on a page, then replace the word and the copy.

Change the glow colour by changing the palette's second and third colours; to make a single formation glow, give it its own `glow`, such as `glow: (i, block) => (block[4] === "#6ff0cc" ? 1.4 : 0)`.

## Options

| Key | Night |
|---|---|
| `background` | `#07080b` |
| `palette` | `#232736`, `#6ff0cc`, `#d9fff4` |
| `glow` | 0, 0.9, 1.6 (one per palette colour) |
| `roughness` / `metalness` | 0.35 / 0.2 |
| `environment` / `light` | 0.3 / 1.5 |
| `shadow` | black at 0.55 |
| `stagger` / `speed` / `arc` / `wave` | 0.6 / 6 / 1.1 / 0.05 |

## When not to use it

- For long reading pages: light text on near-black for a long time tires the eyes.
- When everything glows. Keep glowing blocks rare, or the effect turns into noise.
