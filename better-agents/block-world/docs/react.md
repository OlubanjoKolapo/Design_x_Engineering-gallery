---
title: React
tagline: A canvas behind your scenes, sections that pick the shape, labels pinned to 3D points.
---
Four pieces for React and Next.js (App Router). three.js loads in the browser only, after the page is interactive, so it never runs on the server and never delays the first paint. The scroll story at the top of this page is the same structure.

## Use it

Build the formations in a client component (functions can't be passed from a Server Component), then wrap your sections:

```tsx
"use client";
import { BlockWorld, BlockScene, BlockPin, useBlockWorld } from "@/components/block-world/block-world";
import { night } from "@/lib/block-world/themes";
import { fromSvg } from "@/lib/block-world/from-image";
import { fromPoints } from "@/lib/block-world/from-data";
import { sphere, merge } from "@/lib/block-world/shapes";

const lagos = fromPoints([[6.52, 3.38]], { colour: "#6ff0cc" }); // [latitude, longitude]
const [x, y, z] = lagos[0];

export default function Story({ logo }: { logo: string }) {
  return (
    <BlockWorld
      theme={night}
      formations={async () => [
        { name: "logo", blocks: await fromSvg(logo, { colour: "image" }), view: { side: [0.2, 0], phone: { side: [0, 0.2] } } },
        { name: "globe", blocks: merge(sphere(), lagos) },
      ]}
      fallback={<img src="/still.png" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
    >
      <BlockScene shape="logo"><h1>We build things.</h1></BlockScene>
      <BlockScene shape="globe"><h2>Everywhere.</h2><p>Our first office is in Lagos.</p></BlockScene>
      <BlockPin at={[x, y, z]} shape="globe"><span className="pin">Lagos</span></BlockPin>
    </BlockWorld>
  );
}
```

Read the world from anywhere inside, e.g. to drive the stage from buttons:

```tsx
function Controls() {
  const { world, ready, supported } = useBlockWorld();
  return <button onClick={() => world?.setStage(0)} disabled={!ready}>Back to the start</button>;
}
```

Pass `scroll={false}` to `BlockWorld` to drive the stage yourself.

## Options

**`<BlockWorld>`**

| Prop | Default | What it does |
|---|---|---|
| `formations` | required | The shapes in scroll order, or a function (it may be async) that builds them in the browser. |
| `theme` | | A preset (`paper`, `night`, `editorial`, `terrain`) or your own theme object. |
| `options` | | Any engine option: `stagger`, `speed`, `intro`, `shadows`… |
| `fallback` | nothing | Shown instead of the canvas without WebGL2, filling the stage behind your words. Use a still image of your first shape (or your logo), placed where the shape would be, such as the right half on wide screens, so it never sits under the text. |
| `scroll` | `true` | Link scroll position to the scenes. |
| `className` / `style` | | On the wrapper around your content. |

It is created once. To change the shapes, give it a new `key`, or call `world.setFormation`.

**`<BlockScene>`**

| Prop | Default | What it does |
|---|---|---|
| `shape` | required | The formation's name or index. |
| `height` | `160svh` | How long the scene holds while scrolling. |
| `className` / `style` | | On the sticky box that holds your words. |

The words sit in the middle of wide screens and at the bottom of tall ones (phones), under the shape: give each formation a `view.phone` that moves it up, such as `phone: { side: [0, 0.18] }`. Beside the shape, keep the words narrow with `maxWidth: "var(--bw-measure)"`: it is 38vw on wide screens and the full width on tall ones.

**`<BlockPin>`**

| Prop | Default | What it does |
|---|---|---|
| `at` | required | A point in the scene, `[x, y, z]`, in world units. |
| `shape` | | Only show while this formation is on screen. |
| `className` | | Style the label however you like. |

Pins are decorative (`aria-hidden`): say the same thing in the scene's text. Don't put them inside an element with a `transform`, because that breaks `position: fixed`.

**`useBlockWorld()`** returns `{ world, ready, supported }`: the running world (null while it loads), whether the first frame is drawn, and whether WebGL2 is available (null until known).

## When not to use it

- Inside a layout that every page shares. Put it on the pages that tell a story, usually a home or launch page.
- With content that must be readable in the canvas. All words go in the scenes, as HTML.
- On a page that animates elsewhere at the same time. One strong moving thing per screen.
