---
title: Engine
tagline: One canvas, thousands of blocks, one number that moves them all.
---
`createBlockWorld` takes a canvas and a list of formations and returns a small API. No framework needed. Every option has a default, so the smallest world is a few lines. Try the playground: change the shape, the count, the colours and the motion.

## Use it

```ts
import { createBlockWorld, grid, sphere, helix } from "@/lib/block-world";

const world = createBlockWorld(canvas, {
  formations: [{ blocks: grid() }, { blocks: sphere() }, { blocks: helix() }],
});
world.start();
world.setStage(1);      // fold the grid into a sphere
world.setStage(1.5);    // halfway between the sphere and the helix
```

Link it to scrolling with `bindScroll`, or drive `setStage` from anything: buttons, a timer, a slider.

```ts
import { bindScroll } from "@/lib/block-world";
// <section data-shape="0">…</section> <section data-shape="1">…</section>
bindScroll(world, document.querySelectorAll("[data-shape]"));
```

A block is `[x, y, z, size, colour?, tall?]`. A formation is:

```ts
{
  name: "logo",                       // optional; scenes can use it instead of the index
  blocks: [[0, 0, 0, 0.3], …],
  colour: "#3346d3",                  // or ["#…", "#…"] (picked per block), or (i, block) => "#…"
  glow: 0,                            // 0 to 2; or (i, block) => number
  background: "#fbfbf9",              // eases in while this shape shows
  view: { dir: [0.35, 0.3, 1], centre: [0, 0, 0], fit: [8, 5], side: [0.2, 0], phone: { side: [0, 0.18] } },
  touch: 1,                           // how much press and ripple move it (0 turns them off)
}
```

## Options

| Option | Default | What it does |
|---|---|---|
| `formations` | required | The shapes, in order. |
| `count` | largest formation | How many blocks exist. Smaller formations hide the rest inside themselves. |
| `palette` | `["#f2f1ee", "#d9d6cf", "#3a5cff"]` | Colours for blocks without their own: most get the first, a few the second, rarely the third. |
| `background` | `#f4f3f0` | Background when a formation sets none. |
| `transparent` | `false` | Draw no background, so the page shows through. |
| `stagger` | `0.55` | How spread out the blocks' departures are. 0 moves them as one; 1 is very loose. |
| `speed` | `7` | How quickly the stage follows its target. |
| `arc` | `1` | How far blocks lift and drift while travelling. |
| `wave` | `0.04` | Idle ripple. 0 turns it off. |
| `intro` | `2.2` | Seconds the first shape takes to build. `false` skips it. |
| `shadows` | `true` | Soft shadow under the shape. |
| `press` / `shock` | `true` | Hold to dent, click to ripple. |
| `pointer` | `true` | Listen to the pointer by itself. Turn off to call `setPointer` and `pulse` yourself. |
| `parallax` | `0.06` | The camera leans towards the pointer. |
| `glow` | `0` | Glow for palette colours: one number, or one per colour. |
| `roughness` / `metalness` | `0.5` / `0` | The blocks' material. |
| `environment` / `light` | `0.55` / `2.6` | Soft reflections and the key light. |
| `shadow` | `{ colour: "#000", opacity: 0.16 }` | Shadow colour and strength. |
| `bevel` | `0.16` | Corner radius as a fraction of a block. |
| `fov` | `28` | Camera field of view, in degrees. |
| `maxPixelRatio` | 1.5 phones, 1.75 desktop | Resolution cap. It drops further by itself if frames run slow. |
| `autoPause` | `true` | Pause while the canvas is off screen. |
| `onReady` | | Called after the first frame. Fade the canvas in here. |

**The world it returns**

| Method | What it does |
|---|---|
| `setStage(n, { jump })` | Go to stage `n`. With `jump`, skip the easing. |
| `stage` / `target` | Where it is now, and where it is going. |
| `start()` / `stop()` | Draw or pause. Hidden tabs and off-screen canvases pause by themselves. |
| `setPointer(x, y, down)` / `pulse(x, y)` | Drive the press and ripple yourself (canvas pixels). |
| `pin([x, y, z])` | Where a 3D point is on the canvas: `{ x, y, visible }`. |
| `subscribe(fn)` | Called after every frame. Returns an unsubscribe function. Use it to move pinned labels. |
| `setFormation(i, formation)` | Replace a shape while running, e.g. after someone uploads a logo. |
| `tune({ stagger, speed, arc, wave })` | Change the motion while running. |
| `resize()` | Measure the canvas again (`bindScroll` does this for you). |
| `dispose()` | Free everything. |

`bindScroll(world, sections, { span, fadeWords, pause, onStage })` returns `{ refresh, unbind }`. Each section names its shape with `data-shape` (a name or an index). An element marked `data-words` inside it fades out as the section leaves.

## When not to use it

- Behind forms, tables or anything people read closely: motion behind text makes it harder to read.
- As decoration with no idea behind it. Give the blocks something to show.
- When the page must work on very old devices only: the engine needs WebGL2, so plan the fallback first.
- For more than about 8,000 blocks on phones. If you need more, test on a real phone first.
