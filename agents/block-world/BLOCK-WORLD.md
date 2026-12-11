# Block World

> Scroll-driven WebGL scenes built from thousands of blocks, plus 2D pieces that match them.

This file has everything: the technique, the rules, the API of every piece and the full source. An AI assistant can build the effect from this file alone. Replace every example shape, colour and line of copy with your own: the samples (a made-up sun-and-bars mark, the word "Hello", made-up data) are placeholders.

## Install

**React or Next.js, with shadcn:**

```sh
npx shadcn@latest add <gallery-url>/agents/block-world/r/block-world.json
```

`<gallery-url>` is the site this file came from. It copies the files below into `lib/block-world/` and `components/block-world/`.

**Other pieces are separate installs**, same command with another file: `<gallery-url>/agents/block-world/r/pixel-card.json`, `<gallery-url>/agents/block-world/r/pixel-chart.json`, `<gallery-url>/agents/block-world/r/waffle.json`, `<gallery-url>/agents/block-world/r/block-button.json`, `<gallery-url>/agents/block-world/r/block-world-paper.json`, `<gallery-url>/agents/block-world/r/block-world-night.json`, `<gallery-url>/agents/block-world/r/block-world-editorial.json`, `<gallery-url>/agents/block-world/r/block-world-terrain.json`. The `block-world-*` ones add a preset's complete example page.

**By hand:** create every file in the **Source** section at the path shown above it.

Then install three.js: `npm install three` and `npm install -D @types/three`.

**Without React:** `curl -o block-world.js <gallery-url>/agents/block-world/block-world.js` gives the whole library as one ES module. With only this file, build that module yourself: save the `lib/block-world/` files from **Source** (skip `components/`), then run `npx esbuild lib/block-world/index.ts --bundle --format=esm --external:three "--external:three/*" --outfile=block-world.js`.

## Getting started

Block World is code you copy into your project, not a package you depend on. You own it: change the shapes, the colours, even the shader. It needs **three.js** and a browser with **WebGL2** (every current browser has it).

### Next.js or any React app

**1. Add the files.** In your project folder, run the install command shown at the top of this page. It copies the library into `lib/block-world/` and the React components into `components/block-world/`, and installs `three`. If you don't use shadcn yet, it first asks a few setup questions; the defaults are fine. shadcn may drop the opening comment of a file it copies (files that start with `"use client"` keep theirs); the code is unchanged, and the same notes are on these pages. The 2D pieces and the preset examples are separate installs: each page has its own command.

Prefer to do it by hand? Copy the files from the **Source** section of the Engine and React pages into those same folders, then run `npm install three` and `npm install -D @types/three`.

**2. Make your world.** Create `components/world.tsx`. It must be a client component, because the shapes are built in the browser.

```tsx
"use client";
import { BlockWorld, BlockScene } from "@/components/block-world/block-world";
import { paper } from "@/lib/block-world/themes";
import { fromText } from "@/lib/block-world/from-image";
import { sphere } from "@/lib/block-world/shapes";

export default function World() {
  return (
    <BlockWorld
      theme={paper}
      formations={async () => [
        { name: "word", blocks: await fromText("Hello"), view: { side: [0.2, 0] } },
        { name: "ball", blocks: sphere(), view: { side: [0.2, 0] } },
      ]}
    >
      <BlockScene shape="word" style={{ padding: "0 6vw" }}>
        <h1>Hello.</h1>
      </BlockScene>
      <BlockScene shape="ball" style={{ padding: "0 6vw" }}>
        <h2>Now scroll.</h2>
      </BlockScene>
    </BlockWorld>
  );
}
```

**3. Put it on a page.** Your page can stay a Server Component:

```tsx
import World from "@/components/world";

export default function Page() {
  return <World />;
}
```

Run `npm run dev` and scroll: the word builds itself, then folds into a ball.

**4. Make it yours.** Swap `fromText("Hello")` for your logo with `fromSvg(yourSvg, { colour: "image" })`. For a file in `public/`, read it inside the formations function: `const svg = await (await fetch("/logo.svg")).text()`. Then pick a preset or write your own colours, and replace the copy. The Shapes page shows every way to make a shape.

### Any other site (no React)

You need one file, `block-world.js`: the whole library as one ES module. Download it with the `curl` line at the top of this page. If all you have is this guide, build it from the **Source** section: save the files under `lib/block-world/` (skip `components/`, which is for React), then run `npx esbuild lib/block-world/index.ts --bundle --format=esm --external:three "--external:three/*" --outfile=block-world.js`.

three.js comes from your bundler (`npm install three`), or from an import map on a plain HTML page. This page is a complete example: a sticky stage behind two scenes, words beside the shape on wide screens and under it on phones, and a fallback when WebGL2 is missing.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Hello</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #fbfbf9; color: #12142a; }
  /* The stage sticks while the scenes scroll over it, and stops where the last scene ends. */
  .stage { position: sticky; top: 0; height: 100svh; overflow: hidden; }
  .stage canvas { display: block; width: 100%; height: 100%; }
  .scene { position: relative; z-index: 1; min-height: 160svh; }
  .stage + .scene { margin-top: -100svh; }
  /* Words: beside the shape on wide screens, under it on tall ones. */
  [data-words] { position: sticky; top: 0; height: 100svh; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; padding: 0 6vw; }
  [data-words] > * { max-width: 38vw; margin: 0; }
  @media (max-width: 760px), (max-aspect-ratio: 17/20) {
    [data-words] { justify-content: flex-end; padding-bottom: 9svh; }
    [data-words] > * { max-width: none; }
  }
</style>
<script type="importmap">
  { "imports": { "three": "./vendor/three.module.js", "three/examples/jsm/": "./vendor/jsm/" } }
</script>
</head>
<body>
<div class="story">
  <div class="stage" aria-hidden="true"><canvas id="blocks"></canvas></div>
  <section class="scene" data-shape="word"><div data-words><h1>Hello.</h1></div></section>
  <section class="scene" data-shape="ball"><div data-words><h2>Now scroll.</h2></div></section>
</div>
<script type="module">
  import { supportsBlockWorld, createBlockWorld, bindScroll, fromText, sphere, paper } from "./block-world.js";
  if (supportsBlockWorld()) {
    const phone = { side: [0, 0.18] }; // on tall screens the shape moves up, above the words
    const world = createBlockWorld(document.getElementById("blocks"), {
      ...paper,
      formations: [
        { name: "word", blocks: await fromText("Hello"), view: { side: [0.2, 0], phone } },
        { name: "ball", blocks: sphere(), view: { side: [0.2, 0], phone } },
      ],
    });
    bindScroll(world, document.querySelectorAll("[data-shape]"));
  } else {
    document.querySelector(".stage").remove(); // the words still tell the story; a still image works too
  }
</script>
</body>
</html>
```

Copy `three.module.js` (and `three.core.js`, which it imports) from `node_modules/three/build/` into `vendor/`, and the `node_modules/three/examples/jsm/` folder into `vendor/jsm/`. Or point the import map at a CDN you trust. Serve the folder with any static server: modules don't load from `file://`.

### Hand it to your coding agent

Use **Copy prompt** on any page and paste it into Claude Code, Cursor or Codex. The prompt names the files and where they go, and tells the agent to replace the example shapes and colours with yours. **Download .md** gives the agent everything (the technique, the rules, the API and the full source) in one file, so it can build it with nothing else.

### When not to use it

- On pages where people need to get a task done: forms, checkout, settings, dashboards they use every day.
- When it would stand in for real content. The blocks support your message; they never are the message.
- When you can't give it a reason. If "the blocks show ___" has no good answer, a still image is better.
- On very long pages with many scenes. Three to five shapes is plenty.


## How it works

1. **One mesh, thousands of blocks.** Every block is an instance of one rounded box (`RoundedBoxGeometry`, with vertices merged so corners are shaded once). They are all drawn in a single draw call with a `MeshStandardMaterial` changed through `onBeforeCompile`.
2. **Shapes live in a texture.** Each shape (a *formation*) is a list of blocks, `[x, y, z, size, colour?, tall?]`. All formations are packed into one float `DataTexture`: three rows of texels per formation (position and size, colour and glow, height). The vertex shader reads its own block with `texelFetch` and `gl_InstanceID`.
3. **One number moves everything.** The *stage* says where you are: `2.4` means 40% of the way from formation 2 to formation 3. The shader blends the two. Every block has its own random seed, so blocks set off at slightly different moments, lift, drift and turn on the way. That is what makes shapes **build** and **fold** instead of sliding as one piece.
4. **Scroll drives the stage.** Page sections name the shape they show. As the next section rises into view, the stage eases towards it, and the camera and background colour ease with it. Native scrolling is never taken over.
5. **Every shape is framed for you.** Each formation can set a camera direction, the area that must stay visible and a sideways shift to leave room for text, with separate values for tall phone screens. Leave them out and the engine measures the shape and frames it. The shift uses `camera.setViewOffset`, so perspective doesn't change.
6. **Touch.** Holding down presses a dent into the blocks around the pointer's ray. A click or tap sends a ring outwards. The first shape builds itself block by block. HTML labels can be pinned to 3D points.
7. **Light like a product photo.** Soft `RoomEnvironment` reflections, `NeutralToneMapping` to keep your colours true, one key light with soft shadows. The shadow pass runs the same vertex shader (`customDepthMaterial`), so shadows move with the blocks.
8. **Fast and safe by default.**
   - Shadows are redrawn every second frame.
   - The pixel ratio drops if frames stay slow: resolution goes before smoothness.
   - Blocks with size 0 cost almost nothing, so hide blocks buried inside solid shapes.
   - Frustum culling is off, because the shader moves blocks far from where three.js thinks they are.
   - Drawing pauses when the canvas is off screen or the tab is hidden.
   - Reduced motion jumps straight to each shape and stops the idle ripple.
   - Without WebGL2, a fallback shows instead, and the page still works.
   - Everything is freed on `dispose()`.

## Rules for a good block world

**Give the blocks a reason.** Before you build, finish this sentence: "The blocks show ___, and people can ___." Good answers: your logo assembling, real numbers at real scale, places on a map, a product's parts. If the answer is only "it looks cool", use a still image.

**Set up the scene**

- Keep all words in HTML, not in the canvas. They stay sharp, searchable and readable by screen readers. Give each section its own area for text and shift the shape away from it with `side`.
- Frame by size, not by guesswork: give each formation the width and height that must stay visible (`fit`), or let the engine measure it. Check tall phone screens separately (`phone`).
- Keep your colours true: compare a screenshot with your real colour values. `NeutralToneMapping` is on by default for this reason.
- One strong moment at a time. The blocks should support the main message and button, not compete with them.

**Connect it to scrolling**

- One canvas for the whole story, in a sticky stage behind tall HTML sections whose words stay put while the shape holds. Make the stage sticky, not fixed, so it scrolls away with the last scene and never sits under the rest of the page.
- Each section needs a hold: a stretch where nothing changes, so people can read.
- Fade the old words before the next shape competes with them (`[data-words]` does this).
- Measure section positions when the page loads or resizes, not on every scroll.
- If the page loads part-way down, go straight to the right shape.
- Never take over scrolling: no scroll-jacking, and leave touch scrolling alone.
- Pinned labels must hide when their shape isn't showing, and when the canvas stops.

**Performance**

- Load three.js only in the browser, after the page is interactive. The headline and main button must show before it.
- Cap the pixel ratio around 1.5 on phones and 1.75 on desktops. If frames are slow, lower resolution before frame rate.
- Keep the block count honest: 2,000 to 6,000 blocks suit most pages. Hide blocks nobody can see (size 0).
- Stop drawing when the canvas is off screen or the tab is hidden.
- Check the frame rate on a real graphics chip while scrolling, not only at rest. Software rendering can report 60 fps for a blank canvas.

**Accessibility and fallbacks**

- The canvas is decorative: `aria-hidden`. Everything it shows must also be said in the HTML.
- Reduced motion: shapes change instantly, nothing drifts or ripples, and all content stays available.
- Pointer effects (press, ripple, parallax) are extras. Nothing important may depend on them.
- Without WebGL2, show a designed still image (a screenshot of your first shape is fine), never an empty box.

**Lessons learned building it**

- Keep a line break between your shader code and three.js's: its code starts with `#` lines that must begin on a new line.
- Custom vertex movement needs a matching `customDepthMaterial`, or shadows stay where the blocks used to be.
- Remove unused texture coordinates and call `mergeVertices` so each corner is shaded once.
- Turn off frustum culling on the mesh, or blocks vanish when the shader moves them.
- Updating shadows every second frame saves a lot. Check fast movement for lag.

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

# API

## Engine

> One canvas, thousands of blocks, one number that moves them all.

`createBlockWorld` takes a canvas and a list of formations and returns a small API. No framework needed. Every option has a default, so the smallest world is a few lines. Try the playground: change the shape, the count, the colours and the motion.

### Use it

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

### Options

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

## Shapes

> Your logo, a word, your data or a map, as blocks.

Every helper returns the same thing: a list of blocks, `[x, y, z, size, colour?, tall?]`, centred on the origin and about 8 units wide. Mix them, move them, or write your own: a shape is just an array. Try the playground with your own logo, a word or some numbers.

### Use it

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

### Options

| Helper | Options |
|---|---|
| `fromImage(src, o)` | `columns` 56 · `width` 8 · `depth` 2 · `fill` 0.9 · `threshold` 0.5 · `read` "auto", "alpha", "dark" or "light" · `colour` "image" or a colour · `hollow` true |
| `fromSvg(svg, o)` | Same as `fromImage`. Give the SVG a `viewBox`. |
| `fromText(text, o)` | Same, plus `font` (a CSS font) and `lineHeight`. Use `\n` for a second line. |
| `fromData(values, o)` | `kind` bars, ridge, terrain or waffle · `width` 8 · `height` 3.5 · `colours` · `gap` 0.12 |
| `fromPoints(points, o)` | `projection` globe, flat or plane · `radius` 3.4 · `scale` 0.045 · `size` 0.14 · `levels` 6 · `colour` |
| `fit(blocks, count, o)` | `mode`: "hide" adds invisible blocks, "repeat" doubles blocks so more of them travel, "bury" tucks small copies inside blocks (seen only while moving). Too many blocks are thinned evenly. |

Images from other websites need CORS, or the browser won't let the pixels be read: host them yourself. Data helpers and shapes don't need a browser, so they also run on a server or in tests.

## React

> A canvas behind your scenes, sections that pick the shape, labels pinned to 3D points.

Four pieces for React and Next.js (App Router). three.js loads in the browser only, after the page is interactive, so it never runs on the server and never delays the first paint. The scroll story at the top of this page is the same structure.

### Use it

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

### Options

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

## Pixel Card

> A gradient card with fine lines and a seeded pixel field that fades out before the words.

The flat cousin of the blocks: for a balance, a featured offer, an empty state or a sign-in header. The pattern comes from a seed, so it's the same on every load and on the server and the browser. Try the shapes, the edge it grows from and the density.

### Use it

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

### Options

| Prop | Default | What it does |
|---|---|---|
| `tone` | `"deep"` | `deep`: dark gradient, light text. `light`: pale, dark text. |
| `seed` | `"card"` | Changes the pattern. Give each card its own. |
| `from` | `"right"` | The edge the texture grows from: `right`, `left`, `top` or `bottom`. Keep the words on the other side. |
| `reach` | `64` | How far (percent) the texture travels before it has faded. |
| `shape` | `"square"` | `square`, `dot`, `diamond`, `bar`, `plus`, or your own `(x, y, size) => svgPath`. |
| `density` | `0.5` | 0 to 1. |
| `pixelField` also takes | | `cell`, `gap`, `cols`, `rows`, `pixel`, `hot`, and `profile(across, random)` to place the cells from your own data. |

## Pixel Chart

> An exact line on top, fading pixel columns beneath. Hover or drag to read a point.

A line chart made from the same blocks as the 3D scene. The line stays precise; the pixels below give it weight without hiding the shape of the data. It eases between data sets, and keyboard and screen-reader users get the label.

### Use it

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

### Options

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

## Waffle

> 100 blocks shared out by value. Each block is exactly 1%.

A part-of-a-whole chart people can count. Values are rounded down, then the leftover blocks go to the largest remainders, so the total is always exactly 100. Change the numbers to see it re-share.

### Use it

```tsx
import { Waffle } from "@/components/block-world/waffle";

<Waffle
  title="Where the budget goes"
  parts={[
    { label: "Design", value: 42 },
    { label: "Build", value: 35 },
    { label: "Research", value: 23, colour: "#c2452d" },
  ]}
/>
```

Without React, `waffle(parts, { title })` returns the HTML, and `allocate(values, 100)` gives you the exact counts for your own drawing. The same counts drive the 3D version: `fromData(values, { kind: "waffle" })`.

### Options

| Prop | Default | What it does |
|---|---|---|
| `parts` | required | `{ label, value, colour? }`. Values can be anything: they are shared out of 100. |
| `title` | none | Shown above, with "Each block is 1%". |
| `cols` | `10` | Blocks per row. |
| `className` | | On the figure. |

Parts without a colour use steps of the theme (`--bw-mid`, `--bw-bright`, `--bw-deep`…). The grid has an accessible label with every share, and the key repeats them as text.

## Block Button

> A solid button where a turned square sweeps across on hover.

A small piece of the block world on every button: on hover, a square turned 45° slides in from the corner and fills it. It presses in on tap, keeps a clear focus ring, and the sweep is instant with reduced motion. Plain CSS, so it works on links too.

### Use it

```tsx
import { BlockButton, blockButtonClass } from "@/components/block-world/block-button";

<BlockButton onClick={save}>Save changes</BlockButton>
<BlockButton tone="light">Maybe later</BlockButton>
<a href="/start" className={blockButtonClass("line")}>Get started</a>
```

`BlockButton` has no hooks, so it renders fine in a Server Component; an `onClick` (like any event handler) needs a Client Component. Without React, use the classes: `bw-btn`, plus `is-light`, `is-line` or `is-small`. Change the sweep colour with `--bw-sweep`.

### Options

| Prop | Default | What it does |
|---|---|---|
| `tone` | `"solid"` | `solid` (dark), `light` or `line` (outlined). |
| `small` | `false` | 40px tall instead of 48px. |
| `type` | `"button"` | So it never submits a form by accident. |
| Any button prop | | `onClick`, `disabled`, `aria-*`… |

## Paper

> Calm white with blue blocks. Unhurried, clean, product-page friendly.

A preset is one object: colours, light, material and pacing. Swap looks by changing one import. Paper is the quiet one: white ground, cobalt blocks with pale highlights, soft shadows and an unhurried fold. The demo above shows the example page that comes with it: a logo, a word and a helix.

### Use it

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

### Options

| Key | Paper |
|---|---|
| `background` | `#fbfbf9` |
| `palette` | `#3346d3`, `#8792f2`, `#eceefc` |
| `roughness` / `environment` / `light` | 0.45 / 0.55 / 2.6 |
| `shadow` | `#1b2266` at 0.16 |
| `stagger` / `speed` / `arc` / `wave` | 0.55 / 6 / 1 / 0.04 |
| `bevel` | 0.16 |

## Night

> Dark, with blocks that glow. For launches and anything that should feel electric.

Near-black ground, slate blocks with a slight sheen, and mint blocks that glow. The glow comes from the palette: one number per colour (`glow: [0, 0.9, 1.6]`), so only the highlight colours light up. The demo shows its example page: a word, a sphere and a scattered field.

### Use it

```tsx
import { night } from "@/lib/block-world/themes";

<BlockWorld theme={night} formations={…}>…</BlockWorld>
// without React: createBlockWorld(canvas, { ...night, formations })
```

Installing this preset (`r/block-world-night.json`, the command at the top of this page) also adds `components/block-world/examples/night-world.tsx`. Put `<NightWorld />` on a page, then replace the word and the copy.

Change the glow colour by changing the palette's second and third colours; to make a single formation glow, give it its own `glow`, such as `glow: (i, block) => (block[4] === "#6ff0cc" ? 1.4 : 0)`.

### Options

| Key | Night |
|---|---|
| `background` | `#07080b` |
| `palette` | `#232736`, `#6ff0cc`, `#d9fff4` |
| `glow` | 0, 0.9, 1.6 (one per palette colour) |
| `roughness` / `metalness` | 0.35 / 0.2 |
| `environment` / `light` | 0.3 / 1.5 |
| `shadow` | black at 0.55 |
| `stagger` / `speed` / `arc` / `wave` | 0.6 / 6 / 1.1 / 0.05 |

## Editorial

> Warm paper and a single red. Slow, loose and printed-looking.

Cream ground, matte blocks with crisp corners, one red for emphasis. The stagger is loose and the speed slow, so shapes settle like type being set. For magazines, studios and portfolios. The demo shows its example page: a two-line title, a tower and a flat slab.

### Use it

```tsx
import { editorial } from "@/lib/block-world/themes";

<BlockWorld theme={editorial} formations={…}>…</BlockWorld>
// without React: createBlockWorld(canvas, { ...editorial, formations })
```

Installing this preset (`r/block-world-editorial.json`, the command at the top of this page) also adds `components/block-world/examples/editorial-world.tsx`. Put `<EditorialWorld />` on a page, then replace the title and the copy. A bold serif in `fromText` (`font: "700 160px Georgia, serif"`, with `columns: 72` so the serifs survive) suits it. Italics break up at block sizes, so keep them for the HTML words.

### Options

| Key | Editorial |
|---|---|
| `background` | `#efe8dc` |
| `palette` | `#f7f2e8`, `#d9caae`, `#c2452d` |
| `roughness` / `environment` / `light` | 0.82 / 0.7 / 2.2 |
| `shadow` | `#4a3420` at 0.2 |
| `bevel` | 0.08 (crisper corners) |
| `stagger` / `speed` / `arc` / `wave` | 0.8 / 4.5 / 0.6 / 0.02 |

## Terrain

> Dense and quick. Many small blocks, tight timing, for data stories and maps.

Deep green ground, moss and sage blocks with a rare gold highlight. A tight stagger and quick speed make charts snap into place rather than drift. The demo shows its example page: a height map, a bar chart and a 3D waffle, with a label pinned to the best month. The numbers are made up.

### Use it

```tsx
import { terrain } from "@/lib/block-world/themes";

<BlockWorld theme={terrain} formations={…}>…</BlockWorld>
// without React: createBlockWorld(canvas, { ...terrain, formations })
```

Installing this preset (`r/block-world-terrain.json`, the command at the top of this page) also adds `components/block-world/examples/terrain-world.tsx`. Put `<TerrainWorld />` on a page, then replace the sample numbers with yours, and say in the text what one block means.

### Options

| Key | Terrain |
|---|---|
| `background` | `#0f1512` |
| `palette` | `#2f4a3c`, `#89b38a`, `#f0d46a` |
| `glow` | 0, 0.04, 0.6 |
| `roughness` / `environment` / `light` | 0.6 / 0.45 / 2 |
| `shadow` | black at 0.45 |
| `bevel` | 0.1 |
| `stagger` / `speed` / `arc` / `wave` | 0.3 / 8 / 0.4 / 0.02 |

# Source

The `lib/` files import each other with relative paths; the React components import them through the `@/` alias for your project root, so change that if your project uses another alias. The preset examples (`components/block-world/examples/`) are optional.

### `lib/block-world/types.ts`

```ts
/**
 * Block World: shared types.
 *
 * A block is [x, y, z, size, colour?, tall?]:
 * - x, y, z  the block's centre in world units (y is up)
 * - size     its width; 0 hides it
 * - colour   optional CSS colour; otherwise the formation's colour is used
 * - tall     optional height as a multiple of size (1 = cube, 4 = a column four blocks high)
 */
export type Vec3 = [number, number, number];
export type Block = [number, number, number, number, string?, number?];

/** Where the camera stands for one formation. Everything is optional: the engine frames the shape for you. */
export type View = {
  /** Direction from the centre to the camera. Default [0.35, 0.3, 1]. */
  dir?: Vec3;
  /** Point the camera looks at. Default: the middle of the shape. */
  centre?: Vec3;
  /** World width and height that must stay in frame. Default: the shape's size plus a margin. */
  fit?: [number, number];
  /** Moves the picture by a fraction of the screen (right, up) to leave room for text. The shape shrinks to stay whole. */
  side?: [number, number];
  /** Overrides for tall screens (width / height below 0.85). */
  phone?: Omit<View, "phone">;
};

export type Formation = {
  /** Optional name, so scenes can refer to it. */
  name?: string;
  blocks: Block[];
  /** Colour for blocks that don't carry their own: one colour, a list (picked per block) or a function. */
  colour?: string | string[] | ((index: number, block: Block) => string);
  /** How much each block glows (0 to 1). Good on dark backgrounds. */
  glow?: number | ((index: number, block: Block) => number);
  /** Background colour while this formation is showing. */
  background?: string;
  view?: View;
  /** How strongly pressing and clicking move this shape (0 turns it off). Default 1. */
  touch?: number;
};

export type Theme = {
  name?: string;
  /** Page and scene background. */
  background?: string;
  /** Block colours: the first is used most, the last most rarely. */
  palette?: string[];
  roughness?: number;
  metalness?: number;
  /** Strength of the soft room reflections. */
  environment?: number;
  /** Main light strength. */
  light?: number;
  /** Shadow colour and strength under the shape. */
  shadow?: { colour?: string; opacity?: number };
  /** Glow for blocks coloured from the palette: one number, or one per palette colour. */
  glow?: number | number[];
  /** Rounded corner radius, as a fraction of a block (0 to 0.5). */
  bevel?: number;
  stagger?: number;
  speed?: number;
  arc?: number;
  wave?: number;
  /** Colours for the 2D companions, as CSS values. */
  ui?: Record<string, string>;
};

export type BlockWorldOptions = Theme & {
  formations: Formation[];
  /** How many blocks exist. Default: the largest formation. */
  count?: number;
  /** Delay spread between blocks (0 moves all at once, 1 is very loose). Default 0.55. */
  stagger?: number;
  /** How quickly the stage follows its target. Default 7. */
  speed?: number;
  /** How far blocks fly while travelling between shapes. Default 1. */
  arc?: number;
  /** Idle ripple. Default 0.04 world units. */
  wave?: number;
  /** Build the first shape block by block. Seconds, or false. Default 2.2. */
  intro?: number | false;
  shadows?: boolean;
  /** Holding down presses a dent near the pointer. Default true. */
  press?: boolean;
  /** Clicking sends a ring outwards. Default true. */
  shock?: boolean;
  /** Camera follows the pointer slightly. Default 0.06. */
  parallax?: number;
  /** Listen to the pointer by itself. Turn off to drive it with setPointer and pulse. Default true. */
  pointer?: boolean;
  /** Field of view in degrees. Default 28. */
  fov?: number;
  maxPixelRatio?: number;
  /** Draw nothing behind the blocks, so the page shows through. */
  transparent?: boolean;
  /** Pause automatically when the canvas is off screen. Default true. */
  autoPause?: boolean;
  onReady?: () => void;
};

export type Pin = { x: number; y: number; visible: boolean };

export type BlockWorld = {
  /** 0 is the first formation, 1 the second, 1.5 halfway between them. */
  setStage(stage: number, options?: { jump?: boolean }): void;
  readonly stage: number;
  readonly target: number;
  /** Pointer position in CSS pixels relative to the canvas; null when it leaves. */
  setPointer(x: number | null, y?: number, down?: boolean): void;
  /** Send a shockwave from a canvas position (defaults to the centre). */
  pulse(x?: number, y?: number): void;
  /** Replace one formation while running, e.g. after someone uploads their logo. Extra blocks beyond `count` are left out. */
  setFormation(index: number, formation: Formation): void;
  /** Change motion settings while running. */
  tune(values: Partial<Pick<BlockWorldOptions, "stagger" | "speed" | "arc" | "wave" | "parallax" | "press" | "shock">>): void;
  /** How many blocks exist. */
  readonly count: number;
  /** Project a 3D point to canvas pixels. */
  pin(point: Vec3): Pin;
  /** Called after every drawn frame. Returns an unsubscribe function. */
  subscribe(fn: (world: BlockWorld) => void): () => void;
  resize(): void;
  start(): void;
  stop(): void;
  readonly running: boolean;
  readonly canvas: HTMLCanvasElement;
  /** The current formations. Change one with setFormation. */
  readonly formations: Formation[];
  /** Current pixel ratio: drops when frames run slow. */
  readonly quality: number;
  dispose(): void;
};
```

### `lib/block-world/shader.ts`

```ts
/**
 * Block World: the vertex shader that moves every block.
 *
 * Each block reads its place in every formation from one float texture and
 * travels between two formations here, on the GPU. A single number (the stage)
 * drives all of it: 2.4 means "40% of the way from formation 2 to formation 3".
 * Every block has its own random seed, so blocks leave at slightly different
 * times: that is what makes shapes build and fold instead of sliding as one piece.
 */
export const BLOCK_GLSL = /* glsl */ `
uniform highp sampler2D uForms;
uniform int uW, uR;
uniform float uStage, uLast, uStagger, uArc, uSpan, uTime, uIntro, uWave, uTouch;
uniform float uPress, uRadius, uShockAge;
uniform vec3 uRayO, uRayD, uShockAt, uView;
attribute vec4 aSeed;
varying vec3 vBlock;
varying float vGlow;

vec4 bwCell(int f, int c) {
  int id = gl_InstanceID;
  return texelFetch(uForms, ivec2(id % uW, (f * 3 + c) * uR + id / uW), 0);
}
mat3 bwSpin(vec3 a, float t) {
  float s = sin(t), c = cos(t), o = 1.0 - c;
  return mat3(o*a.x*a.x+c,     o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s,
              o*a.x*a.y-a.z*s, o*a.y*a.y+c,     o*a.y*a.z+a.x*s,
              o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c);
}
void placeBlock(in vec3 v, in vec3 n, out vec3 outP, out vec3 outN) {
  float base = clamp(floor(uStage), 0.0, max(0.0, uLast - 1.0));
  int a = int(base);
  int b = int(min(base + 1.0, uLast));
  float f = clamp(uStage - base, 0.0, 1.0);

  vec4 A = bwCell(a, 0), B = bwCell(b, 0);
  vec4 cA = bwCell(a, 1), cB = bwCell(b, 1);
  float tallA = bwCell(a, 2).x, tallB = bwCell(b, 2).x;

  // Each block sets off at its own moment, then eases in and out.
  float t = clamp(f * (1.0 + uStagger) - aSeed.x * uStagger, 0.0, 1.0);
  t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);

  float size = mix(A.w, B.w, t);
  vec3 p = mix(A.xyz, B.xyz, t);
  vec3 dims = vec3(size, size * mix(tallA, tallB, t), size);

  // On the way, blocks lift and drift a little: a flight, not a slide.
  float arc = sin(t * 3.14159265) * uArc * uSpan;
  vec3 drift = aSeed.yzw * 2.0 - 1.0;
  p += drift * vec3(1.1, 0.5, 1.1) * arc;
  p.y += arc * (0.5 + aSeed.y * 1.5);

  // First load: blocks arrive one by one and assemble.
  float k = clamp(uIntro * 1.6 - aSeed.z * 0.6, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 4.0);
  p += (1.0 - k) * uSpan * vec3(drift.x * 5.0, 1.5 + aSeed.y * 5.0, drift.z * 4.0);

  // Idle ripple, toward and away from the viewer.
  p += uView * sin(p.x * 1.3 / uSpan + uTime * 0.7) * sin(p.y * 1.7 / uSpan - uTime * 0.5) * uWave;

  // Holding down presses a dent around the pointer's ray.
  vec3 rel = p - uRayO;
  float d = length(rel - uRayD * dot(rel, uRayD)) / uRadius;
  p += uRayD * exp(-d * d * 1.6) * uPress * uTouch * uRadius * 0.55;

  // A click sends a ring outwards across the shape.
  vec3 q = p - uShockAt;
  q -= uView * dot(q, uView);
  float ring = (length(q) - uShockAge * uRadius * 4.0) / uRadius;
  p += uView * exp(-ring * ring * 2.5) * exp(-uShockAge * 1.6) * uTouch * uRadius * 0.7;

  // Offset from the corners, so bevels stay even on tall blocks.
  float bev = min(min(dims.x, dims.y), dims.z);
  vec3 local = sign(v) * (dims * 0.5 - (0.5 - abs(v)) * bev) * mix(0.2, 1.0, k);
  mat3 R = bwSpin(normalize(drift + vec3(0.001)), (t + 1.0 - k) * 6.2831853);
  outP = size > 0.0 ? R * local + p : vec3(0.0);
  outN = R * n;
  vBlock = mix(cA.rgb, cB.rgb, t);
  vGlow = mix(cA.a, cB.a, t);
}
`; // Keep the line break before this backtick: three.js adds lines that start with # straight after it.
```

### `lib/block-world/engine.ts`

```ts
/**
 * Block World engine: thousands of rounded blocks in one draw call, moving
 * between shapes as a single "stage" number changes.
 *
 *   const world = createBlockWorld(canvas, { formations: [{ blocks: grid() }, { blocks: sphere() }] });
 *   world.start();
 *   world.setStage(1);   // fold the grid into a sphere
 *
 * Needs three.js (built and tested with r187) and WebGL2. Check supportsBlockWorld() first and show a still image if it says no.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BLOCK_GLSL } from "./shader";
import type { Block, BlockWorld, BlockWorldOptions, Formation, Pin, Vec3, View } from "./types";

/** True when this browser can draw a block world (WebGL2). */
export function supportsBlockWorld(): boolean {
  try {
    return typeof document !== "undefined" && !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

const DEFAULT_PALETTE = ["#f2f1ee", "#d9d6cf", "#3a5cff"];
const DEFAULT_DIR: Vec3 = [0.35, 0.3, 1];
const UP = new THREE.Vector3(0, 1, 0);

/** Seeded random numbers, so colours and seeds are the same on every load. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Box = { min: THREE.Vector3; max: THREE.Vector3; centre: THREE.Vector3; span: number };
function boundsOf(blocks: Block[]): Box {
  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const b of blocks) {
    const s = b[3];
    if (!(s > 0)) continue;
    const h = (s * (b[5] ?? 1)) / 2;
    min.min(new THREE.Vector3(b[0] - s / 2, b[1] - h, b[2] - s / 2));
    max.max(new THREE.Vector3(b[0] + s / 2, b[1] + h, b[2] + s / 2));
  }
  if (min.x === Infinity) min.set(-1, -1, -1), max.set(1, 1, 1);
  const centre = min.clone().add(max).multiplyScalar(0.5);
  return { min, max, centre, span: max.clone().sub(min).length() };
}

type Frame = { dir: THREE.Vector3; centre: THREE.Vector3; w: number; h: number; side: [number, number] };

/** Camera framing for one formation, wide and tall versions. Fills in anything the view leaves out. */
function framingOf(view: View | undefined, box: Box, tall: boolean): Frame {
  const v = tall ? { ...view, ...view?.phone } : view ?? {};
  const dir = new THREE.Vector3(...(v.dir ?? view?.dir ?? DEFAULT_DIR)).normalize();
  const centre = v.centre ? new THREE.Vector3(...v.centre) : box.centre.clone();
  let fit = v.fit;
  if (!fit) {
    // Measure the box as the camera will see it, then leave a margin.
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    let w = 0;
    let h = 0;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(centre);
      w = Math.max(w, Math.abs(c.dot(right)) * 2);
      h = Math.max(h, Math.abs(c.dot(up)) * 2);
    }
    fit = [w * 1.4, h * 1.4];
  }
  return { dir, centre, w: fit[0], h: fit[1], side: v.side ?? [0, 0] };
}

export function createBlockWorld(canvas: HTMLCanvasElement, options: BlockWorldOptions): BlockWorld {
  const o = { ...options };
  const formations = [...o.formations];
  if (!canvas || !formations?.length) throw new Error("createBlockWorld needs a canvas and at least one formation.");
  const palette = o.palette?.length ? o.palette : DEFAULT_PALETTE;
  const count = Math.max(1, o.count ?? Math.max(...formations.map((f) => f.blocks.length)));

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let still = motion.matches;
  const small = matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  const transparent = !!o.transparent;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent, powerPreference: "high-performance" });
  let ratio = Math.min(devicePixelRatio || 1, o.maxPixelRatio ?? (small ? 1.5 : 1.75));
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps your colours close to their real values
  const shadows = o.shadows !== false;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn every second frame below
  if (transparent) renderer.setClearColor(0x000000, 0);

  /* ------------------------------ formations → one texture ------------------------------ */
  // Three rows of texels per formation: [x, y, z, size], [r, g, b, glow], [tall, 0, 0, 0].
  const W = Math.min(count, 2048);
  const R = Math.ceil(count / W);
  const height = formations.length * 3 * R;
  if (height > renderer.capabilities.maxTextureSize) {
    renderer.dispose();
    throw new Error(`Too many blocks or formations for this device (${count} blocks × ${formations.length} formations).`);
  }
  const data = new Float32Array(W * height * 4);
  const colour = new THREE.Color();
  const texel = (f: number, row: number, i: number) => (((f * 3 + row) * R + Math.floor(i / W)) * W + (i % W)) * 4;
  const pack = (form: Formation, f: number) => {
    const blocks = form.blocks;
    const n = blocks.length;
    const pick = random(9001 + f * 131);
    for (let i = 0; i < count; i++) {
      const own = i < n ? blocks[i] : undefined;
      // Spare blocks wait, hidden, inside a block of this shape, so they grow from it in the next one.
      const at = own ?? blocks[i % Math.max(1, n)] ?? [0, 0, 0, 0];
      const block = at as Block;
      data.set([block[0], block[1], block[2], own ? Math.max(0, own[3]) : 0], texel(f, 0, i));
      const r = pick();
      let c = block[4];
      let slot = -1;
      if (!c) {
        const fc = form.colour;
        if (typeof fc === "function") c = fc(i, block);
        else if (Array.isArray(fc)) c = fc[Math.floor(r * fc.length)];
        else if (fc) c = fc;
        else {
          slot = r < 0.8 || palette.length < 2 ? 0 : r < 0.97 || palette.length < 3 ? 1 : 2;
          c = palette[slot];
        }
      }
      colour.set(c);
      const g = form.glow ?? (Array.isArray(o.glow) ? o.glow[Math.max(0, slot)] ?? 0 : o.glow) ?? 0;
      data.set([colour.r, colour.g, colour.b, typeof g === "function" ? g(i, block) : g], texel(f, 1, i));
      data.set([block[5] ?? 1, 0, 0, 0], texel(f, 2, i));
    }
  };
  formations.forEach(pack);
  const forms = new THREE.DataTexture(data, W, height, THREE.RGBAFormat, THREE.FloatType);
  forms.needsUpdate = true;

  const boxes = formations.map((f) => boundsOf(f.blocks));
  let span = Math.max(...boxes.map((b) => b.span)) / 10;

  /* ------------------------------ scene ------------------------------ */
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.05);
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = o.environment ?? 0.55;

  const key = new THREE.DirectionalLight("#ffffff", o.light ?? 2.6);
  const keyDir = new THREE.Vector3(-0.45, 0.85, 0.6).normalize();
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.setScalar(small ? 1024 : 1536);
    key.shadow.normalBias = 0.02;
    key.shadow.bias = -0.0006;
    key.shadow.radius = 5;
  }
  scene.add(key, key.target);

  const backgrounds = formations.map((f) => new THREE.Color(f.background ?? o.background ?? "#f4f3f0"));
  const background = backgrounds[0].clone();
  if (!transparent) scene.background = background;

  const uniforms: Record<string, THREE.IUniform> = {
    uForms: { value: forms },
    uW: { value: W },
    uR: { value: R },
    uStage: { value: 0 },
    uLast: { value: formations.length - 1 },
    uStagger: { value: o.stagger ?? 0.55 },
    uArc: { value: o.arc ?? 1 },
    uSpan: { value: span },
    uTime: { value: 0 },
    uIntro: { value: o.intro === false || still ? 1 : 0 },
    uWave: { value: 0 },
    uTouch: { value: 1 },
    uPress: { value: 0 },
    uRadius: { value: 1 },
    uShockAge: { value: 99 },
    uRayO: { value: new THREE.Vector3(0, 0, 999) },
    uRayD: { value: new THREE.Vector3(0, 0, -1) },
    uShockAt: { value: new THREE.Vector3() },
    uView: { value: new THREE.Vector3(0, 0, 1) },
  };

  // Shared corners let the GPU reuse each vertex instead of shading it three times.
  const raw = new RoundedBoxGeometry(1, 1, 1, 1, Math.min(0.5, o.bevel ?? 0.16));
  raw.deleteAttribute("uv");
  const box = mergeVertices(raw);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(box.getIndex());
  geometry.setAttribute("position", box.getAttribute("position"));
  geometry.setAttribute("normal", box.getAttribute("normal"));
  geometry.instanceCount = count;
  const seeds = new Float32Array(count * 4);
  const seedRandom = random(11);
  for (let i = 0; i < seeds.length; i++) seeds[i] = seedRandom();
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));

  const material = new THREE.MeshStandardMaterial({ roughness: o.roughness ?? 0.5, metalness: o.metalness ?? 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      BLOCK_GLSL +
      shader.vertexShader
        .replace("#include <beginnormal_vertex>", "vec3 blockP; vec3 objectNormal; placeBlock(position, normal, blockP, objectNormal);")
        .replace("#include <begin_vertex>", "vec3 transformed = blockP;");
    shader.fragmentShader =
      "varying vec3 vBlock;\nvarying float vGlow;\n" +
      shader.fragmentShader
        .replace("#include <color_fragment>", "diffuseColor.rgb = vBlock;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vBlock * vGlow;");
  };
  // Shadows must move exactly like the blocks, so the depth pass runs the same shader.
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      BLOCK_GLSL + shader.vertexShader.replace("#include <begin_vertex>", "vec3 transformed; vec3 unusedN; placeBlock(position, vec3(0.0, 1.0, 0.0), transformed, unusedN);");
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = shadows;
  mesh.frustumCulled = false; // the shader moves blocks, so three.js can't know where they are
  scene.add(mesh);

  const floorMaterial = new THREE.ShadowMaterial({ color: o.shadow?.colour ?? "#000000", opacity: o.shadow?.opacity ?? 0.16 });
  const floorGeometry = new THREE.PlaneGeometry(1, 1);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.visible = shadows;
  scene.add(floor);

  /* ------------------------------ camera ------------------------------ */
  const camera = new THREE.PerspectiveCamera(o.fov ?? 28, 1, 0.05, 1000);
  let width = 1;
  let viewH = 1;
  let frames: Frame[] = [];
  const reframe = () => {
    const tall = width / viewH < 0.85;
    frames = formations.map((f, i) => framingOf(f.view, boxes[i], tall));
  };
  const dir = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const look = new THREE.Vector2();
  let visibleHeight = 10;
  const distanceFor = (f: Frame) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // A picture moved aside has less room on one side, so the shape must fit in what is left.
    const w = f.w / Math.max(0.2, 1 - 2 * Math.abs(f.side[0]));
    const h = f.h / Math.max(0.2, 1 - 2 * Math.abs(f.side[1]));
    return Math.max(h / (2 * tan), w / (2 * tan * camera.aspect));
  };
  function place(stage: number) {
    const i = THREE.MathUtils.clamp(Math.floor(stage), 0, Math.max(0, frames.length - 2));
    const a = frames[i];
    const b = frames[Math.min(i + 1, frames.length - 1)];
    const t = THREE.MathUtils.smoothstep(stage - i, 0, 1);
    dir.lerpVectors(a.dir, b.dir, t);
    const parallax = still ? 0 : o.parallax ?? 0.06;
    dir.applyAxisAngle(UP, -look.x * parallax);
    dir.y += look.y * parallax * 0.8;
    dir.normalize();
    centre.lerpVectors(a.centre, b.centre, t);
    const dist = THREE.MathUtils.lerp(distanceFor(a), distanceFor(b), t);
    visibleHeight = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.copy(centre).addScaledVector(dir, dist);
    camera.lookAt(centre);
    const sx = THREE.MathUtils.lerp(a.side[0], b.side[0], t);
    const sy = THREE.MathUtils.lerp(a.side[1], b.side[1], t);
    camera.setViewOffset(width, viewH, -sx * width, sy * viewH, width, viewH);
    camera.updateMatrixWorld();
    (uniforms.uView.value as THREE.Vector3).copy(dir);

    // Ground and light follow the shape that is showing.
    const ba = boxes[i];
    const bb = boxes[Math.min(i + 1, boxes.length - 1)];
    const floorY = THREE.MathUtils.lerp(ba.min.y, bb.min.y, t) - span * 0.02;
    const reach = Math.max(ba.span, bb.span);
    floor.position.set(centre.x, floorY, centre.z);
    floor.scale.setScalar(reach * 6);
    key.target.position.copy(centre);
    key.position.copy(centre).addScaledVector(keyDir, reach * 1.6);
    key.target.updateMatrixWorld();
    if (shadows) {
      const c = key.shadow.camera;
      c.left = c.bottom = -reach * 0.65;
      c.right = c.top = reach * 0.65;
      c.near = reach * 0.1;
      c.far = reach * 3.5;
      c.updateProjectionMatrix();
    }
    const touchA = formations[i].touch ?? 1;
    const touchB = formations[Math.min(i + 1, formations.length - 1)].touch ?? 1;
    uniforms.uTouch.value = THREE.MathUtils.lerp(touchA, touchB, t);
  }

  /* ------------------------------ pointer ------------------------------ */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, inside: false, down: false };
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const aim = (x: number, y: number) => {
    ndc.set((x / width) * 2 - 1, 1 - (y / viewH) * 2);
    ray.setFromCamera(ndc, camera);
  };

  function setPointer(x: number | null, y = 0, down = false) {
    if (x === null) {
      pointer.inside = false;
      pointer.down = false;
      return;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.inside = x >= 0 && y >= 0 && x <= width && y <= viewH;
    pointer.down = down && pointer.inside;
    dirty = true;
  }
  function pulse(x = width / 2, y = viewH / 2) {
    if (still || o.shock === false) return;
    aim(x, y);
    plane.setFromNormalAndCoplanarPoint(dir, centre);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    (uniforms.uShockAt.value as THREE.Vector3).copy(hit);
    uniforms.uShockAge.value = 0;
    dirty = true;
  }

  // Built-in pointer handling: hold to press, click or tap to send a ring. Links, buttons and fields keep their clicks.
  const skip = (e: Event) => e.target instanceof Element && !!e.target.closest("a, button, input, select, textarea, label, summary, [data-blocks-ignore]");
  const local = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top] as const;
  };
  let tap: { x: number; y: number; t: number } | null = null;
  const onMove = (e: PointerEvent) => {
    const [x, y] = local(e);
    setPointer(x, y, pointer.down && e.pointerType === "mouse");
  };
  const onDown = (e: PointerEvent) => {
    if (skip(e)) return;
    const [x, y] = local(e);
    if (e.pointerType === "mouse") {
      setPointer(x, y, e.button === 0);
      if (pointer.inside && e.button === 0) pulse(x, y);
    } else tap = { x, y, t: performance.now() };
  };
  const onUp = (e: PointerEvent) => {
    pointer.down = false;
    if (tap && e.pointerType !== "mouse") {
      const [x, y] = local(e);
      if (Math.hypot(x - tap.x, y - tap.y) < 12 && performance.now() - tap.t < 400) pulse(x, y);
      tap = null;
      setPointer(null);
    }
  };
  const onLeave = () => setPointer(null);
  const onCancel = () => {
    tap = null;
    setPointer(null);
  };
  if (o.pointer !== false) {
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    addEventListener("pointerup", onUp, { passive: true });
    addEventListener("pointercancel", onCancel, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }

  /* ------------------------------ frame loop ------------------------------ */
  let target = 0;
  let stage = 0;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let average = 1 / 60;
  let count2 = 0;
  let wanted = false;
  let onScreen = true;
  let dirty = true;
  let ready = false;
  const listeners = new Set<(w: BlockWorld) => void>();

  function draw(dt: number) {
    const ease = (rate: number) => (still || dt === 0 ? 1 : 1 - Math.exp(-rate * dt));
    const before = stage;
    stage += (target - stage) * ease(o.speed ?? 7);
    if (Math.abs(target - stage) < 0.0005) stage = target;
    const moving = stage !== before || uniforms.uIntro.value < 1 || uniforms.uShockAge.value < 4;
    if (still && !moving && !dirty) return; // nothing to redraw: save the battery
    dirty = false;

    uniforms.uStage.value = stage;
    uniforms.uTime.value += dt;
    uniforms.uShockAge.value += dt;
    uniforms.uIntro.value = Math.min(1, uniforms.uIntro.value + dt / (o.intro || 2.2));
    uniforms.uWave.value = still ? 0 : (o.wave ?? 0.04) * span;
    look.x += ((pointer.inside ? ndc.x : 0) - look.x) * ease(3);
    look.y += ((pointer.inside ? -ndc.y : 0) - look.y) * ease(3);

    const i = Math.min(Math.floor(stage), backgrounds.length - 2);
    if (i >= 0) background.lerpColors(backgrounds[i], backgrounds[i + 1], THREE.MathUtils.clamp(stage - i, 0, 1));
    place(stage);

    uniforms.uRadius.value = visibleHeight * 0.09;
    const pressing = pointer.down && o.press !== false && !still;
    uniforms.uPress.value += ((pressing ? 1 : 0) - uniforms.uPress.value) * ease(6);
    if (pointer.inside) {
      aim(pointer.x, pointer.y);
      (uniforms.uRayO.value as THREE.Vector3).copy(ray.ray.origin);
      (uniforms.uRayD.value as THREE.Vector3).lerp(ray.ray.direction, ease(12)).normalize();
    }

    renderer.shadowMap.needsUpdate = shadows && (dt === 0 || still || count2++ % 2 === 0);
    renderer.render(scene, camera);
    listeners.forEach((fn) => fn(api));
    if (!ready) {
      ready = true;
      o.onReady?.();
    }
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    // The first frame's timestamp can be a little before performance.now(), so never let time run backwards.
    const dt = Math.max(0, (now - last) / 1000);
    last = Math.max(last, now);
    // If frames stay slow, lower the resolution instead of the frame rate.
    // A smoothed frame time, so frames that alternate between fast and slow still count as slow.
    if (dt > 0 && dt < 0.2 && !still) {
      average += (dt - average) * 0.05;
      slow = average > 0.02 ? slow + dt : 0; // seconds spent under about 50 fps
      if (slow > 1 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.84);
        renderer.setPixelRatio(ratio);
        slow = 0;
        average = 1 / 60;
      }
    }
    draw(Math.min(dt, 0.05));
  }
  const running = () => raf !== 0;
  function run() {
    if (raf || !wanted || !onScreen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    listeners.forEach((fn) => fn(api)); // lets pins hide themselves
  }
  const onVisibility = () => (document.hidden ? pause() : run());
  document.addEventListener("visibilitychange", onVisibility);
  const onMotion = () => {
    still = motion.matches;
    if (still) uniforms.uIntro.value = 1;
    dirty = true;
  };
  motion.addEventListener("change", onMotion);
  const io =
    o.autoPause !== false && "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          onScreen ? run() : pause();
        })
      : null;
  io?.observe(canvas);

  function resize() {
    const b = canvas.getBoundingClientRect();
    width = Math.max(1, b.width);
    viewH = Math.max(1, b.height);
    renderer.setSize(width, viewH, false);
    camera.aspect = width / viewH;
    camera.updateProjectionMatrix();
    reframe();
    dirty = true;
    if (!raf) draw(0);
  }
  resize();

  const api: BlockWorld = {
    setStage(value, { jump = false } = {}) {
      if (!Number.isFinite(value)) return;
      target = THREE.MathUtils.clamp(value, 0, formations.length - 1);
      if (jump || still) stage = target;
      dirty = true;
      if (!raf) draw(0);
    },
    get stage() {
      return stage;
    },
    get target() {
      return target;
    },
    setPointer,
    pulse,
    setFormation(index, form) {
      if (index < 0 || index >= formations.length) throw new Error(`setFormation: there is no formation ${index}.`);
      if (form.blocks.length > count) console.warn(`setFormation: ${form.blocks.length} blocks, but this world has ${count}. The rest are left out.`);
      formations[index] = form;
      pack(form, index);
      forms.needsUpdate = true;
      boxes[index] = boundsOf(form.blocks);
      span = Math.max(...boxes.map((b) => b.span)) / 10;
      uniforms.uSpan.value = span;
      backgrounds[index].set(form.background ?? o.background ?? "#f4f3f0");
      reframe();
      dirty = true;
      if (!raf) draw(0);
    },
    tune(values) {
      Object.assign(o, values);
      if (values.stagger !== undefined) uniforms.uStagger.value = values.stagger;
      if (values.arc !== undefined) uniforms.uArc.value = values.arc;
      dirty = true;
    },
    pin(point: Vec3): Pin {
      const v = new THREE.Vector3(...point).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (0.5 - v.y * 0.5) * viewH;
      return { x, y, visible: running() && v.z < 1 && x > -40 && y > -40 && x < width + 40 && y < viewH + 40 };
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    resize,
    start() {
      wanted = true;
      run();
    },
    stop() {
      wanted = false;
      pause();
    },
    get running() {
      return running();
    },
    canvas,
    formations,
    get quality() {
      return ratio;
    },
    get count() {
      return count;
    },
    dispose() {
      wanted = false;
      pause();
      listeners.clear();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      [forms, raw, box, geometry, material, depth, floorGeometry, floorMaterial, env, room, key].forEach((item) => item.dispose());
      renderer.dispose();
    },
  };
  return api;
}

export type { Block, BlockWorld, BlockWorldOptions, Formation, Pin, Vec3, View };
```

### `lib/block-world/scroll.ts`

```ts
/**
 * Block World: link page sections to formations, so scrolling moves the blocks.
 *
 *   <section data-shape="logo">…</section>
 *   <section data-shape="globe">…</section>
 *   const unbind = bindScroll(world, document.querySelectorAll("[data-shape]"));
 *
 * Each section names a formation (by name or index). While a section fills the screen its shape holds;
 * as the next section rises into view, the blocks travel to its shape. Native scrolling is never taken over,
 * so it works with or without a smooth-scroll library.
 */
import type { BlockWorld } from "./types";

export type ScrollOptions = {
  /** How much of the screen height the change takes. Default 0.9. */
  span?: number;
  /** Fade an element marked [data-words] in each section as it leaves. Default true. */
  fadeWords?: boolean;
  /** Stop drawing while none of the sections is on screen. Default true. */
  pause?: boolean;
  /** Called with the stage after every scroll update. */
  onStage?: (stage: number) => void;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function bindScroll(world: BlockWorld, sections: Iterable<HTMLElement>, options: ScrollOptions = {}) {
  const { span = 0.9, fadeWords = true, pause = true, onStage } = options;
  const els = [...sections];
  const names = world.formations.map((f) => f.name);
  const shapeOf = (el: HTMLElement) => {
    const s = el.dataset.shape ?? "0";
    const byName = names.indexOf(s);
    return byName >= 0 ? byName : Math.max(0, Math.min(names.length - 1, Number(s) || 0));
  };
  let boxes: { top: number; height: number; shape: number; words: HTMLElement | null }[] = [];
  let vh = innerHeight;

  const measure = () => {
    vh = innerHeight;
    boxes = els.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, height: r.height, shape: shapeOf(el), words: el.querySelector<HTMLElement>("[data-words]") };
    });
  };

  const update = (jump = false) => {
    if (!boxes.length) return;
    const y = scrollY;
    let stage = boxes[0].shape;
    for (let k = 1; k < boxes.length; k++) {
      // The change starts when the next section's top enters the screen and ends as it reaches the top.
      const f = clamp((y - (boxes[k].top - vh * span)) / (vh * span));
      const t = clamp((f - 0.06) / 0.88);
      if (t > 0) stage = boxes[k - 1].shape + (boxes[k].shape - boxes[k - 1].shape) * t;
    }
    world.setStage(stage, { jump });
    onStage?.(stage);

    let seen = false;
    boxes.forEach((b, k) => {
      const inView = y + vh > b.top - 40 && y < b.top + b.height;
      seen ||= inView;
      if (!fadeWords || !b.words || k === boxes.length - 1) return;
      // Words fade before the next shape competes with them.
      const leaving = clamp((y - (b.top + b.height - vh)) / (vh * 0.42));
      b.words.style.opacity = String(1 - leaving);
      b.words.style.visibility = leaving >= 1 ? "hidden" : "";
    });
    if (pause) seen && !document.hidden ? world.start() : world.stop();
  };

  const onScroll = () => update();
  const onResize = () => {
    measure();
    world.resize();
    update();
  };
  measure();
  update(true); // loading part-way down goes straight to the right shape
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);

  return {
    /** Measure again after the layout changes. */
    refresh: onResize,
    unbind() {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      ro.disconnect();
      els.forEach((el) => {
        const w = el.querySelector<HTMLElement>("[data-words]");
        if (w) (w.style.opacity = ""), (w.style.visibility = "");
      });
    },
  };
}
```

### `lib/block-world/shapes.ts`

```ts
/**
 * Block World: ready-made shapes and tools for any list of blocks.
 * Every helper returns Block[] ([x, y, z, size, colour?, tall?]) centred on the origin, about 8 units wide.
 * No three.js needed here, so these also run on a server or in tests.
 */
import type { Block, Vec3 } from "./types";

/** Seeded random numbers: the same seed gives the same shape on every load. */
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A flat wall or a slab of blocks. */
export function grid({ cols = 28, rows = 18, layers = 1, size = 0.26, gap = 0.04, facing = "front" }: { cols?: number; rows?: number; layers?: number; size?: number; gap?: number; facing?: "front" | "up" } = {}): Block[] {
  const step = size + gap;
  const out: Block[] = [];
  for (let l = 0; l < layers; l++)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const inner = layers > 2 && l > 0 && l < layers - 1 && r > 0 && r < rows - 1 && c > 0 && c < cols - 1;
        const a = (c - (cols - 1) / 2) * step;
        const b = (r - (rows - 1) / 2) * step;
        const d = (l - (layers - 1) / 2) * step;
        out.push(facing === "up" ? [a, d, b, inner ? 0 : size] : [a, b, d, inner ? 0 : size]);
      }
  return out;
}

/** An even shell of blocks (or a solid ball with `solid`). */
export function sphere({ count = 1400, radius = 3.4, size = 0.26, solid = false }: { count?: number; radius?: number; size?: number; solid?: boolean } = {}): Block[] {
  const out: Block[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const rand = seeded(7);
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden;
    const k = solid ? Math.cbrt(rand()) * radius : radius;
    out.push([Math.cos(a) * r * k, y * k, Math.sin(a) * r * k, size]);
  }
  return out;
}

/** Strands winding upwards. */
export function helix({ count = 1200, turns = 3.5, radius = 2.2, height = 8, strands = 2, size = 0.24 }: { count?: number; turns?: number; radius?: number; height?: number; strands?: number; size?: number } = {}): Block[] {
  const out: Block[] = [];
  const per = Math.ceil(count / strands);
  for (let s = 0; s < strands; s++)
    for (let i = 0; i < per && out.length < count; i++) {
      const t = i / Math.max(1, per - 1);
      const a = t * turns * Math.PI * 2 + (s / strands) * Math.PI * 2;
      const wobble = ((i * 7919) % 13) / 13 - 0.5; // a little thickness
      out.push([Math.cos(a) * (radius + wobble * 0.3), (t - 0.5) * height, Math.sin(a) * (radius + wobble * 0.3), size]);
    }
  return out;
}

/** A loose cloud inside a box. */
export function scatter({ count = 1200, box = [11, 6, 5], size = 0.2, seed = 3 }: { count?: number; box?: Vec3; size?: number; seed?: number } = {}): Block[] {
  const rand = seeded(seed);
  return Array.from({ length: count }, () => [(rand() - 0.5) * box[0], (rand() - 0.5) * box[1], (rand() - 0.5) * box[2], size * (0.55 + rand() * 0.6)] as Block);
}

/** A solid tower. Blocks hidden inside it get size 0, so they cost nothing to draw. */
export function stack({ cols = 6, rows = 6, levels = 16, size = 0.3, gap = 0.02 }: { cols?: number; rows?: number; levels?: number; size?: number; gap?: number } = {}): Block[] {
  const step = size + gap;
  const out: Block[] = [];
  for (let y = 0; y < levels; y++)
    for (let z = 0; z < rows; z++)
      for (let x = 0; x < cols; x++) {
        const inner = x > 0 && x < cols - 1 && z > 0 && z < rows - 1 && y < levels - 1;
        out.push([(x - (cols - 1) / 2) * step, (y - (levels - 1) / 2) * step, (z - (rows - 1) / 2) * step, inner ? 0 : size]);
      }
  return out;
}

/** Join several lists into one shape. */
export function merge(...lists: Block[][]): Block[] {
  return lists.flat();
}

/** Smallest box around the visible blocks. */
export function bounds(blocks: Block[]) {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const b of blocks) {
    if (!(b[3] > 0)) continue;
    const half = [b[3] / 2, (b[3] * (b[5] ?? 1)) / 2, b[3] / 2];
    for (let k = 0; k < 3; k++) {
      const v = b[k] as number;
      min[k] = Math.min(min[k], v - half[k]);
      max[k] = Math.max(max[k], v + half[k]);
    }
  }
  if (min[0] === Infinity) return { min: [0, 0, 0] as Vec3, max: [0, 0, 0] as Vec3, size: [0, 0, 0] as Vec3, centre: [0, 0, 0] as Vec3 };
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] as Vec3, centre: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2] as Vec3 };
}

/** Move, scale or turn a shape. `turn` is in degrees around the vertical axis. */
export function move(blocks: Block[], { by = [0, 0, 0], scale = 1, turn = 0 }: { by?: Vec3; scale?: number; turn?: number } = {}): Block[] {
  const a = (turn * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return blocks.map((b) => {
    const x = b[0] * scale;
    const z = b[2] * scale;
    const out = [x * c + z * s + by[0], b[1] * scale + by[1], -x * s + z * c + by[2], b[3] * scale] as Block;
    if (b[4] !== undefined || b[5] !== undefined) out.push(b[4], b[5]);
    return out;
  });
}

/** Centre a shape on a point (default the origin). With `ground`, its lowest block sits on y = 0 instead. */
export function centre(blocks: Block[], { at = [0, 0, 0], ground = false }: { at?: Vec3; ground?: boolean } = {}): Block[] {
  const box = bounds(blocks);
  return move(blocks, { by: [at[0] - box.centre[0], ground ? at[1] - box.min[1] : at[1] - box.centre[1], at[2] - box.centre[2]] });
}

/**
 * Match a shape to an exact block count.
 * - Too many blocks: keeps an even sample, visible blocks first.
 * - Too few: "hide" adds invisible blocks, "repeat" doubles blocks up so more of them travel,
 *   "bury" tucks smaller copies inside existing blocks (they show while travelling, never at rest).
 */
export function fit(blocks: Block[], count: number, { mode = "hide" }: { mode?: "hide" | "repeat" | "bury" } = {}): Block[] {
  const shown = blocks.filter((b) => b[3] > 0);
  const sample = (list: Block[], n: number) => Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]);
  if (shown.length >= count) return sample(shown, count);
  if (blocks.length >= count) return shown.concat(sample(blocks.filter((b) => !(b[3] > 0)), count - shown.length));
  if (!shown.length) return blocks.concat(Array.from({ length: count - blocks.length }, () => [0, 0, 0, 0] as Block));
  const extra = Array.from({ length: count - blocks.length }, (_, i) => {
    const b = shown[(i * 7919) % shown.length];
    const copy = b.slice() as Block;
    copy[3] = mode === "hide" ? 0 : mode === "bury" ? b[3] * 0.7 : b[3];
    return copy;
  });
  return blocks.concat(extra);
}
```

### `lib/block-world/from-image.ts`

```ts
/**
 * Block World: turn a logo, picture, SVG or word into blocks.
 * Runs in the browser (it draws the image on a small canvas and reads the pixels).
 */
import type { Block } from "./types";

export type ImageOptions = {
  /** Blocks across. Default 56. More columns = more detail and more blocks. */
  columns?: number;
  /** World width of the result. Default 8. */
  width?: number;
  /** Layers of blocks front to back. Default 2. */
  depth?: number;
  /** How much of each cell a block fills (0 to 1). Default 0.9. */
  fill?: number;
  /** How solid a cell must be to get a block (0 to 1). Default 0.5. */
  threshold?: number;
  /** What counts as "ink": transparency, dark pixels or light pixels. Default "auto". */
  read?: "auto" | "alpha" | "dark" | "light";
  /** "image" keeps the picture's colours. A colour string paints every block. Leave it out to use the formation's colour. */
  colour?: "image" | string;
  /** Hide blocks no one can see (inside layers). Default true. */
  hollow?: boolean;
};

type Source = string | HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas;

async function load(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = "anonymous"; // other sites must allow it (CORS), or the pixels can't be read
  img.src = src;
  await img.decode();
  return img;
}

const sizeOf = (s: Exclude<Source, string>) =>
  "naturalWidth" in s ? [s.naturalWidth, s.naturalHeight] : [s.width, s.height];

/** Shrinks in halves, which keeps thin lines that a single big step would lose. */
function shrink(src: CanvasImageSource, w: number, h: number, cols: number, rows: number) {
  let cur: CanvasImageSource = src;
  let cw = w;
  let ch = h;
  while (cw / 2 > cols * 2 && ch / 2 > rows * 2) {
    const next = document.createElement("canvas");
    next.width = Math.round(cw / 2);
    next.height = Math.round(ch / 2);
    const g = next.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(cur, 0, 0, next.width, next.height);
    cur = next;
    cw = next.width;
    ch = next.height;
  }
  const out = document.createElement("canvas");
  out.width = cols;
  out.height = rows;
  const g = out.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(cur, 0, 0, cols, rows);
  return g.getImageData(0, 0, cols, rows).data;
}

/** Sample an image into blocks. Transparent or plain backgrounds are left empty. */
export async function fromImage(source: Source, options: ImageOptions = {}): Promise<Block[]> {
  const { columns = 56, width = 8, depth = 2, fill = 0.9, threshold = 0.5, read = "auto", colour, hollow = true } = options;
  const img = typeof source === "string" ? await load(source) : source;
  const [w, h] = sizeOf(img);
  if (!w || !h) throw new Error("fromImage: the image has no size yet.");
  const cols = Math.max(2, Math.round(columns));
  const rows = Math.max(2, Math.round((cols * h) / w));
  const px = shrink(img as CanvasImageSource, w, h, cols, rows);

  // Decide what "ink" means: transparency if there is any, otherwise whatever differs from the corners.
  let mode = read;
  if (mode === "auto") {
    let clear = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 200) clear++;
    if (clear > (cols * rows) / 20) mode = "alpha";
    else {
      const lum = (i: number) => (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
      const corners = [0, (cols - 1) * 4, (rows - 1) * cols * 4, (rows * cols - 1) * 4].map(lum);
      mode = corners.reduce((a, b) => a + b, 0) / 4 > 0.5 ? "dark" : "light";
    }
  }
  const ink = (i: number) => {
    const a = px[i + 3] / 255;
    if (mode === "alpha") return a;
    const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    return (mode === "dark" ? 1 - l : l) * a;
  };

  const on = new Uint8Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) on[i] = ink(i * 4) >= threshold ? 1 : 0;
  const filled = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && on[r * cols + c] === 1;

  const cell = width / cols;
  const size = cell * fill;
  const hex = (i: number) => "#" + [px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
  const out: Block[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (!filled(c, r)) continue;
      const i = (r * cols + c) * 4;
      const tint = colour === "image" ? hex(i) : colour;
      const edge = !filled(c - 1, r) || !filled(c + 1, r) || !filled(c, r - 1) || !filled(c, r + 1);
      for (let d = 0; d < depth; d++) {
        const inside = hollow && depth > 2 && d > 0 && d < depth - 1 && !edge;
        const b: Block = [(c - (cols - 1) / 2) * cell, ((rows - 1) / 2 - r) * cell, (d - (depth - 1) / 2) * cell, inside ? 0 : size];
        if (tint) b.push(tint);
        out.push(b);
      }
    }
  return out;
}

/** Same as fromImage, for SVG markup. Set a viewBox on the SVG; colours come from its fills. */
export async function fromSvg(svg: string, options: ImageOptions = {}): Promise<Block[]> {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.documentElement;
  const box = (root.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  const vw = box[2] || parseFloat(root.getAttribute("width") ?? "") || 300;
  const vh = box[3] || parseFloat(root.getAttribute("height") ?? "") || 150;
  // Draw it large, so the samples are clean.
  const scale = 1024 / Math.max(vw, vh);
  root.setAttribute("width", String(Math.round(vw * scale)));
  root.setAttribute("height", String(Math.round(vh * scale)));
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" }));
  try {
    return await fromImage(url, { read: "alpha", ...options });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A word or short phrase in blocks. Use \n for a second line. */
export async function fromText(text: string, options: ImageOptions & { font?: string; lineHeight?: number } = {}): Promise<Block[]> {
  const { font = "800 160px system-ui, sans-serif", lineHeight = 1.05, ...rest } = options;
  if (document.fonts?.ready) await document.fonts.ready;
  const lines = text.split("\n");
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  g.font = font;
  const px = parseFloat(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? "160");
  const wide = Math.max(...lines.map((l) => g.measureText(l).width));
  c.width = Math.ceil(wide + px * 0.2);
  c.height = Math.ceil(px * lineHeight * lines.length + px * 0.2);
  g.font = font; // resizing the canvas resets the context
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillStyle = "#000";
  lines.forEach((l, i) => g.fillText(l, c.width / 2, px * 0.1 + px * lineHeight * (i + 0.5)));
  return fromImage(c, { read: "alpha", columns: Math.round((c.width / px) * 14), ...rest });
}
```

### `lib/block-world/from-data.ts`

```ts
/**
 * Block World: shapes from numbers and places.
 * No three.js and no DOM, so these also run on a server or in tests.
 * When a shape shows real data, say what one block means in the page's text.
 */
import type { Block } from "./types";
import { allocate } from "./allocate";

const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const range = (vals: number[]) => {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of vals) (lo = Math.min(lo, v)), (hi = Math.max(hi, v));
  return hi - lo < 1e-9 ? [lo - 1, hi] : [lo, hi];
};

export type DataOptions = {
  /** World width. Default 8. */
  width?: number;
  /** Height of the largest value. Default 3.5. */
  height?: number;
  /** Colours: for bars and waffles one per series or category; for ridge and terrain [low, high] (hex). */
  colours?: string[];
  /** Gap between blocks as a fraction of a block. Default 0.12. */
  gap?: number;
};

/**
 * - bars:    number[]: a column of stacked cubes per value
 * - ridge:   number[][]: one ridgeline per row, rows go back in depth
 * - terrain: number[][]: a height map, one column per cell
 * - waffle:  number[]: 100 blocks shared out by value (each block is 1%)
 */
export function fromData(values: number[] | number[][], options: DataOptions & { kind: "bars" | "ridge" | "terrain" | "waffle" }): Block[] {
  const { kind, width = 8, height = 3.5, colours, gap = 0.12 } = options;
  const out: Block[] = [];

  if (kind === "bars" || kind === "waffle") {
    const vals = values as number[];
    if (kind === "waffle") {
      const counts = allocate(vals, 100);
      const cell = width / 10;
      let n = 0;
      counts.forEach((c, cat) => {
        for (let k = 0; k < c; k++, n++) {
          const x = n % 10;
          const z = Math.floor(n / 10);
          const b: Block = [(x - 4.5) * cell, cell * (1 - gap) * 0.5, (z - 4.5) * cell, cell * (1 - gap)];
          if (colours?.length) b.push(colours[cat % colours.length]);
          out.push(b);
        }
      });
      return out;
    }
    const levels = 14;
    const max = Math.max(...vals, 1e-9);
    const across = 2; // each bar is two blocks wide and deep
    const cell = width / (vals.length * (across + 1) - 1);
    vals.forEach((v, i) => {
      const n = Math.max(1, Math.round((v / max) * levels));
      const unit = Math.min(cell, height / levels);
      for (let y = 0; y < n; y++)
        for (let a = 0; a < across; a++)
          for (let d = 0; d < across; d++) {
            const x = (i * (across + 1) + a) * cell - width / 2 + cell / 2;
            const b: Block = [x, (y + 0.5) * unit, (d - 0.5) * cell, Math.min(cell, unit) * (1 - gap)];
            if (colours?.length) b.push(colours[i % colours.length]);
            out.push(b);
          }
    });
    return out;
  }

  const grid = values as number[][];
  const [lo, hi] = range(grid.flat());
  const rows = grid.length;
  const cols = Math.max(...grid.map((r) => r.length));
  const cell = width / cols;
  const depthStep = kind === "ridge" ? cell * 2.2 : cell;
  const [low, high] = colours?.length ? [colours[0], colours[colours.length - 1]] : [undefined, undefined];
  grid.forEach((row, r) =>
    row.forEach((v, c) => {
      const t = (v - lo) / (hi - lo);
      const h = Math.max(cell * 0.4, 0.08 * height + t * height);
      const size = cell * (1 - gap);
      const b: Block = [(c - (cols - 1) / 2) * cell, h / 2, (r - (rows - 1) / 2) * depthStep, size];
      b[4] = low && high ? mix(low, high, t) : undefined;
      b[5] = h / size;
      out.push(b);
    }),
  );
  return out;
}

export type PointOptions = {
  /** "globe": [lat, lon] on a sphere. "flat": [lat, lon] on a flat map. "plane": your own [x, z] positions. */
  projection?: "globe" | "flat" | "plane";
  /** Globe radius. Default 3.4. */
  radius?: number;
  /** Flat map: world units per degree. Default 0.045 (the whole world is about 16 units wide). */
  scale?: number;
  size?: number;
  /** Height for the largest value, in blocks. Default 6. */
  levels?: number;
  colour?: string;
};

/** Places blocks at points. A third number per point stacks blocks there (a value, a count). */
export function fromPoints(points: Array<[number, number] | [number, number, number]>, options: PointOptions = {}): Block[] {
  const { projection = "globe", radius = 3.4, scale = 0.045, size = 0.14, levels = 6, colour } = options;
  const max = Math.max(1e-9, ...points.map((p) => p[2] ?? 0));
  const out: Block[] = [];
  for (const p of points) {
    const n = p[2] === undefined ? 1 : Math.max(1, Math.round((p[2] / max) * levels));
    if (projection === "globe") {
      const lat = (p[0] * Math.PI) / 180;
      const lon = (p[1] * Math.PI) / 180;
      const dir = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
      for (let k = 0; k < n; k++) {
        const r = radius + size * (k + 0.5);
        const b: Block = [dir[0] * r, dir[1] * r, dir[2] * r, size];
        if (colour) b.push(colour);
        out.push(b);
      }
    } else {
      const [x, z] = projection === "flat" ? [p[1] * scale, -p[0] * scale] : [p[0], p[1]];
      const b: Block = [x, (size * n) / 2, z, size, colour, n];
      out.push(b);
    }
  }
  return out;
}
```

### `lib/block-world/allocate.ts`

```ts
/** Block World: exact whole-number shares, for waffles and any "each block is 1%" chart. No dependencies. */
/** Shares a total out as whole blocks: rounds down, then gives the leftovers to the largest remainders. Always sums to `total`. */
export function allocate(values: number[], total = 100): number[] {
  const sum = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (!sum) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / sum) * total);
  const whole = exact.map(Math.floor);
  let spare = total - whole.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - whole[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; spare > 0; k = (k + 1) % order.length, spare--) whole[order[k][1]]++;
  return whole;
}
```

### `lib/block-world/themes.ts`

```ts
/**
 * Block World presets. Each is one object: spread it into createBlockWorld (or pass it to <BlockWorld theme>)
 * and the 2D companions pick up the same colours through CSS variables (see themeStyle).
 * Copy one and change it: these are starting points, not a brand.
 */
import type { Theme } from "./types";

/** Calm white with blue blocks. Unhurried, clean, product-page friendly. */
export const paper: Theme = {
  name: "Paper",
  background: "#fbfbf9",
  palette: ["#3346d3", "#8792f2", "#eceefc"],
  roughness: 0.45,
  environment: 0.55,
  light: 2.6,
  shadow: { colour: "#1b2266", opacity: 0.16 },
  bevel: 0.16,
  stagger: 0.55,
  speed: 6,
  arc: 1,
  wave: 0.04,
  ui: { ink: "#12142a", muted: "#5d6072", paper: "#fbfbf9", deep: "#1a2690", mid: "#3346d3", bright: "#8b97ff", pixel: "#d4d8fc", hot: "#ffffff", line: "rgba(255,255,255,.22)" },
};

/** Dark, with blocks that glow. For launches, night modes and anything that should feel electric. */
export const night: Theme = {
  name: "Night",
  background: "#07080b",
  palette: ["#232736", "#6ff0cc", "#d9fff4"],
  glow: [0, 0.9, 1.6],
  roughness: 0.35,
  metalness: 0.2,
  environment: 0.3,
  light: 1.5,
  shadow: { colour: "#000000", opacity: 0.55 },
  bevel: 0.18,
  stagger: 0.6,
  speed: 6,
  arc: 1.1,
  wave: 0.05,
  ui: { ink: "#eef3f1", muted: "#8b948f", paper: "#07080b", deep: "#07080b", mid: "#10231e", bright: "#1f5b4b", pixel: "#6ff0cc", hot: "#d9fff4", line: "rgba(111,240,204,.16)" },
};

/** Warm paper and a single red. Slow, loose and printed-looking: magazines, studios, portfolios. */
export const editorial: Theme = {
  name: "Editorial",
  background: "#efe8dc",
  palette: ["#f7f2e8", "#d9caae", "#c2452d"],
  roughness: 0.82,
  environment: 0.7,
  light: 2.2,
  shadow: { colour: "#4a3420", opacity: 0.2 },
  bevel: 0.08,
  stagger: 0.8,
  speed: 4.5,
  arc: 0.6,
  wave: 0.02,
  ui: { ink: "#2a2118", muted: "#76695a", paper: "#efe8dc", deep: "#8e2e1d", mid: "#c2452d", bright: "#e7a27a", pixel: "#f4d9c4", hot: "#fff6ea", line: "rgba(255,246,234,.2)" },
};

/** Dense and quick: many small blocks, tight timing. For dashboards, data stories and maps. */
export const terrain: Theme = {
  name: "Terrain",
  background: "#0f1512",
  palette: ["#2f4a3c", "#89b38a", "#f0d46a"],
  glow: [0, 0.04, 0.6],
  roughness: 0.6,
  environment: 0.45,
  light: 2,
  shadow: { colour: "#000000", opacity: 0.45 },
  bevel: 0.1,
  stagger: 0.3,
  speed: 8,
  arc: 0.4,
  wave: 0.02,
  ui: { ink: "#e8efe6", muted: "#8a988c", paper: "#0f1512", deep: "#0f1512", mid: "#1d3027", bright: "#3d6b52", pixel: "#89b38a", hot: "#f0d46a", line: "rgba(137,179,138,.16)" },
};

export const themes = { paper, night, editorial, terrain };

/** CSS variables for the 2D companions (PixelCard, PixelChart, Waffle, BlockButton). Put them on any wrapper. */
export function themeStyle(theme: Theme): Record<string, string> {
  return Object.fromEntries(Object.entries(theme.ui ?? {}).map(([k, v]) => [`--bw-${k}`, v]));
}
```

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

### `lib/block-world/waffle.ts`

```ts
/**
 * Block World 2D: a 100-block allocation chart. Each block is exactly 1%, and the total is always 100.
 * Returns HTML, so it works in the browser, on a server and in any framework.
 */
import { allocate } from "./allocate";

export type WafflePart = { label: string; value: number; colour?: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Fallback colours when a part has none: steps of the theme's main colour. */
const STEPS = ["var(--bw-mid, #3346d3)", "var(--bw-bright, #8b97ff)", "var(--bw-deep, #1a2690)", "var(--bw-pixel, #d4d8fc)", "var(--bw-muted, #5d6072)"];

export function waffle(parts: WafflePart[], { title = "", cols = 10 }: { title?: string; cols?: number } = {}): string {
  const counts = allocate(parts.map((p) => p.value), 100);
  const colour = (i: number) => esc(parts[i].colour ?? STEPS[i % STEPS.length]);
  let n = 0;
  const cells = counts
    .flatMap((c, i) => Array.from({ length: c }, () => `<i style="--c:${colour(i)};--n:${n++}"></i>`))
    .join("");
  const summary = parts.map((p, i) => `${p.label} ${counts[i]}%`).join(", ");
  const legend = parts
    .map((p, i) => `<li><i style="--c:${colour(i)}"></i><span>${esc(p.label)}</span><b>${counts[i]}%</b></li>`)
    .join("");
  return `<figure class="bw-waffle">${title ? `<figcaption>${esc(title)} <small>Each block is 1%</small></figcaption>` : ""}<div class="bw-waffle-grid" style="--cols:${cols}" role="img" aria-label="${esc(`${title ? title + ": " : ""}${summary}`)}">${cells}</div><ul class="bw-waffle-key">${legend}</ul></figure>`;
}
```

### `lib/block-world/index.ts`

```ts
/** Block World: everything in one import. */
export { createBlockWorld, supportsBlockWorld } from "./engine";
export { bindScroll } from "./scroll";
export { grid, sphere, helix, scatter, stack, merge, bounds, move, centre, fit, seeded } from "./shapes";
export { fromImage, fromSvg, fromText } from "./from-image";
export { fromData, fromPoints } from "./from-data";
export { allocate } from "./allocate";
export { pixelField, PIXEL_SHAPES } from "./pixel-field";
export { pixelChart } from "./pixel-chart";
export { waffle } from "./waffle";
export { paper, night, editorial, terrain, themes, themeStyle } from "./themes";
export type { Block, BlockWorld, BlockWorldOptions, Formation, Pin, Theme, Vec3, View } from "./types";
export type { ImageOptions } from "./from-image";
export type { DataOptions, PointOptions } from "./from-data";
export type { ScrollOptions } from "./scroll";
export type { PixelFieldOptions } from "./pixel-field";
export type { PixelChartOptions } from "./pixel-chart";
export type { WafflePart } from "./waffle";
```

### `components/block-world/block-world.tsx`

```tsx
"use client";
/**
 * Block World for React and Next.js (App Router): a canvas that stays behind your scenes while they scroll
 * (and scrolls away with the last one), sections that pick the shape, and labels pinned to 3D points.
 *
 *   <BlockWorld formations={async () => [{ name: "logo", blocks: await fromSvg(svg) }, { name: "globe", blocks: sphere() }]}>
 *     <BlockScene shape="logo"><h1>Hello</h1></BlockScene>
 *     <BlockScene shape="globe"><h2>Everywhere</h2></BlockScene>
 *   </BlockWorld>
 *
 * three.js is loaded in the browser only, after the page is interactive, so it never runs on the server
 * and never delays your first paint. Build the formations in a client component: functions can't be
 * passed from a Server Component.
 */
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { BlockWorld as World, BlockWorldOptions, Formation, Theme, Vec3 } from "@/lib/block-world/types";

type State = { world: World | null; ready: boolean; supported: boolean | null };
const Ctx = createContext<State>({ world: null, ready: false, supported: null });

/** The running world (or null while it loads), whether it has drawn, and whether WebGL2 is available. */
export function useBlockWorld() {
  return useContext(Ctx);
}

export type BlockWorldProps = {
  /** Shapes in scroll order. Pass a function (it may be async) to build them in the browser, e.g. with fromSvg. */
  formations: Formation[] | (() => Formation[] | Promise<Formation[]>);
  /** A preset such as `paper` or `night`, or your own theme object. */
  theme?: Theme;
  /** Any other engine option: stagger, speed, intro, shadows… */
  options?: Partial<Omit<BlockWorldOptions, "formations">>;
  /** Shown instead of the canvas when WebGL2 isn't available: a still image of your scene works well. */
  fallback?: ReactNode;
  /** Link scroll position to the scenes. Turn off to drive the stage yourself with world.setStage. Default true. */
  scroll?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

/**
 * Created once. To change the shapes, give it a new `key`.
 */
export function BlockWorld({ formations, theme, options, fallback = null, scroll = true, className, style, children }: BlockWorldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>({ world: null, ready: false, supported: null });
  const props = useRef({ formations, theme, options, scroll });

  useEffect(() => {
    let gone = false;
    let world: World | undefined;
    let unbind: (() => void) | undefined;
    (async () => {
      const lib = await import("@/lib/block-world/engine");
      if (gone) return;
      if (!lib.supportsBlockWorld()) return setState((s) => ({ ...s, supported: false }));
      const p = props.current;
      const forms = typeof p.formations === "function" ? await p.formations() : p.formations;
      if (gone || !canvas.current) return;
      world = lib.createBlockWorld(canvas.current, {
        ...p.theme,
        ...p.options,
        formations: forms,
        onReady: () => {
          p.options?.onReady?.();
          if (!gone) setState((s) => ({ ...s, ready: true }));
        },
      });
      if (p.scroll && root.current) {
        const { bindScroll } = await import("@/lib/block-world/scroll");
        if (gone) return;
        unbind = bindScroll(world, root.current.querySelectorAll<HTMLElement>("[data-shape]")).unbind;
      } else world.start();
      setState((s) => ({ ...s, world: world ?? null, supported: true }));
    })().catch((error) => {
      console.error("Block World could not start:", error);
      if (!gone) setState((s) => ({ ...s, supported: false }));
    });
    return () => {
      gone = true;
      unbind?.();
      world?.dispose();
    };
  }, []);

  return (
    <Ctx.Provider value={state}>
      <div ref={root} className={className} style={{ position: "relative", ...style }}>
        {/* Sticky, not fixed: the stage stops at the end of the last scene, so the rest of your page is never under it. */}
        <div aria-hidden style={{ position: "sticky", top: 0, height: "100svh", overflow: "hidden", zIndex: 0, background: theme?.background }}>
          {state.supported === false ? (
            fallback
          ) : (
            <canvas ref={canvas} style={{ display: "block", width: "100%", height: "100%", opacity: state.ready ? 1 : 0, transition: "opacity .6s ease" }} />
          )}
        </div>
        <div style={{ position: "relative", zIndex: 1, marginTop: "-100svh" }}>{children}</div>
      </div>
    </Ctx.Provider>
  );
}

export type BlockSceneProps = {
  /** The formation to show: its name, or its position in the list. */
  shape: string | number;
  /** How long the scene holds while you scroll. Default 160svh (a little over one and a half screens). */
  height?: string;
  className?: string;
  /** Styles for the sticky inner box that holds your words. */
  style?: CSSProperties;
  children?: ReactNode;
};

/** One chapter of the page. Its children stay on screen while its shape holds, then fade before the next one. */
// Words sit in the middle on wide screens and at the bottom on tall ones, under the shape (which a
// view's `phone` setting moves up). One shared rule: React hoists it to <head> and adds it once.
// --bw-measure is how wide your words may be beside the shape: use it in your own styles.
const SCENE_CSS = `[data-bw-scene]{--bw-measure:38vw}[data-bw-scene]>[data-words]{justify-content:center}
@media (max-width:760px),(max-aspect-ratio:17/20){[data-bw-scene]{--bw-measure:100%}[data-bw-scene]>[data-words]{justify-content:flex-end}[data-bw-scene]>[data-words]::after{content:"";flex:none;height:9svh}}`;

export function BlockScene({ shape, height = "160svh", className, style, children }: BlockSceneProps) {
  return (
    <section data-shape={shape} data-bw-scene="" style={{ position: "relative", minHeight: height }}>
      <style href="block-world-scene" precedence="default">{SCENE_CSS}</style>
      <div data-words className={className} style={{ position: "sticky", top: 0, minHeight: "100svh", display: "flex", flexDirection: "column", ...style }}>
        {children}
      </div>
    </section>
  );
}

export type BlockPinProps = {
  /** A point in the scene, in world units. */
  at: Vec3;
  /** Only show while this formation is on screen (name or index). */
  shape?: string | number;
  className?: string;
  children: ReactNode;
};

/**
 * An HTML label that follows a 3D point. Decorative by default (aria-hidden):
 * put the same information in the scene's text as well.
 */
export function BlockPin({ at, shape, className, children }: BlockPinProps) {
  const { world } = useBlockWorld();
  const el = useRef<HTMLDivElement>(null);
  const point = useRef(at);
  point.current = at;

  useEffect(() => {
    if (!world) return;
    const index = typeof shape === "string" ? world.formations.findIndex((f) => f.name === shape) : shape;
    return world.subscribe((w) => {
      const node = el.current;
      if (!node) return;
      const p = w.pin(point.current);
      const box = w.canvas.getBoundingClientRect(); // the stage scrolls away at the end, so follow it
      const show = p.visible && (index === undefined || index < 0 || Math.abs(w.stage - index) < 0.12);
      node.style.opacity = show ? "1" : "0";
      node.style.transform = `translate3d(${box.left + p.x}px, ${box.top + p.y}px, 0) translate(-50%, -100%)`;
    });
  }, [world, shape]);

  return (
    <div ref={el} aria-hidden className={className} style={{ position: "fixed", left: 0, top: 0, zIndex: 2, opacity: 0, pointerEvents: "none", transition: "opacity .3s ease", willChange: "transform" }}>
      {children}
    </div>
  );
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

### `components/block-world/waffle.tsx`

```tsx
/**
 * Waffle: 100 blocks shared out by value. Each block is exactly 1% and the total is always 100.
 * Works as a Server Component (no hooks).
 *
 *   <Waffle title="Where the budget goes" parts={[{ label: "Design", value: 42 }, { label: "Build", value: 35 }, { label: "Research", value: 23 }]} />
 */
import type { CSSProperties } from "react";
import { allocate } from "@/lib/block-world/allocate";
import "./block-world.css";

export type WafflePart = { label: string; value: number; colour?: string };

const STEPS = ["var(--bw-mid)", "var(--bw-bright)", "var(--bw-deep)", "var(--bw-pixel)", "var(--bw-muted)"];

export function Waffle({ parts, title, cols = 10, className }: { parts: WafflePart[]; title?: string; cols?: number; className?: string }) {
  const counts = allocate(parts.map((p) => p.value), 100);
  const colour = (i: number) => parts[i].colour ?? STEPS[i % STEPS.length];
  const summary = parts.map((p, i) => `${p.label} ${counts[i]}%`).join(", ");
  let n = 0;
  return (
    <figure className={["bw-waffle", className].filter(Boolean).join(" ")}>
      {title && (
        <figcaption>
          {title} <small>Each block is 1%</small>
        </figcaption>
      )}
      <div className="bw-waffle-grid" style={{ "--cols": cols } as CSSProperties} role="img" aria-label={`${title ? `${title}: ` : ""}${summary}`}>
        {counts.flatMap((c, i) => Array.from({ length: c }, () => <i key={n} style={{ "--c": colour(i), "--n": n++ } as CSSProperties} />))}
      </div>
      <ul className="bw-waffle-key">
        {parts.map((p, i) => (
          <li key={p.label}>
            <i style={{ "--c": colour(i) } as CSSProperties} />
            <span>{p.label}</span>
            <b>{counts[i]}%</b>
          </li>
        ))}
      </ul>
    </figure>
  );
}
```

### `components/block-world/block-button.tsx`

```tsx
/**
 * BlockButton: a solid button where a turned square sweeps across on hover, like a block sliding into place.
 * Plain CSS; works as a Server Component. For links, put the class on your <a> or <Link>: blockButtonClass("light").
 *
 *   <BlockButton onClick={save}>Save</BlockButton>
 *   <Link href="/start" className={blockButtonClass("line")}>Get started</Link>
 */
import type { ComponentProps } from "react";
import "./block-world.css";

export type BlockTone = "solid" | "light" | "line";

export const blockButtonClass = (tone: BlockTone = "solid", small = false, className?: string) =>
  ["bw-btn", tone !== "solid" && `is-${tone}`, small && "is-small", className].filter(Boolean).join(" ");

export function BlockButton({ tone = "solid", small = false, className, type = "button", ...rest }: ComponentProps<"button"> & { tone?: BlockTone; small?: boolean }) {
  return <button type={type} className={blockButtonClass(tone, small, className)} {...rest} />;
}
```

### `components/block-world/examples/paper-world.tsx`

```tsx
"use client";
/**
 * Example page in the Paper preset: calm white with blue blocks.
 * Three scenes: your logo, a word, a helix. Replace the logo, the word, the copy and (if you like) the colours.
 * Use it in a page:  import PaperWorld from "@/components/block-world/examples/paper-world";  →  <PaperWorld />
 */
import { BlockWorld, BlockScene } from "@/components/block-world/block-world";
import { paper } from "@/lib/block-world/themes";
import { fromSvg, fromText } from "@/lib/block-world/from-image";
import { helix } from "@/lib/block-world/shapes";
import type { Formation } from "@/lib/block-world/types";

// Replace with your logo: any SVG with a viewBox. Its own colours are kept (colour: "image").
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="84" r="52" fill="#ff7a3d"/><rect x="22" y="128" width="156" height="22" rx="11" fill="#1f2a5c"/><rect x="48" y="160" width="104" height="22" rx="11" fill="#3346d3"/></svg>`;

async function formations(): Promise<Formation[]> {
  return [
    { name: "logo", blocks: await fromSvg(LOGO, { columns: 40, depth: 3, colour: "image" }), view: { side: [0.2, 0], phone: { side: [0, 0.2] } } },
    { name: "word", blocks: await fromText("Hello", { width: 7.6, depth: 2 }), view: { dir: [-0.4, 0.2, 1], side: [0.21, 0], phone: { side: [0, 0.18] } } },
    { name: "helix", blocks: helix({ count: 1600 }), background: "#eef0fb", view: { dir: [0.5, 0.15, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
  ];
}

const ink = paper.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "600 clamp(40px, 6vw, 72px)/1 system-ui, sans-serif", letterSpacing: "-0.03em", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.5, color: paper.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function PaperWorld() {
  return (
    <BlockWorld theme={paper} formations={formations} fallback={<div style={{ height: "100%", background: paper.background }} />}>
      <BlockScene shape="logo" style={words}>
        <h1 style={h}>Your headline here.</h1>
        <p style={p}>One sentence on what you make. The blocks build your logo behind it.</p>
      </BlockScene>
      <BlockScene shape="word" style={words}>
        <h2 style={h}>A second idea.</h2>
        <p style={p}>Each section names a shape. Scroll, and the blocks fold into it.</p>
      </BlockScene>
      <BlockScene shape="helix" height="130svh" style={words}>
        <h2 style={h}>And a closing one.</h2>
        <p style={p}>Hold down on the blocks to press into them. Click to send a ripple.</p>
      </BlockScene>
    </BlockWorld>
  );
}
```

### `components/block-world/examples/night-world.tsx`

```tsx
"use client";
/**
 * Example page in the Night preset: dark, with blocks that glow.
 * Three scenes: a word, a glowing sphere, a scattered field. Replace the word, the copy and the colours with your own.
 * Use it in a page:  import NightWorld from "@/components/block-world/examples/night-world";  →  <NightWorld />
 */
import { BlockWorld, BlockScene } from "@/components/block-world/block-world";
import { night } from "@/lib/block-world/themes";
import { fromText } from "@/lib/block-world/from-image";
import { scatter, sphere } from "@/lib/block-world/shapes";
import type { Formation } from "@/lib/block-world/types";

async function formations(): Promise<Formation[]> {
  return [
    { name: "word", blocks: await fromText("Launch", { width: 8, depth: 2 }), colour: ["#6ff0cc", "#6ff0cc", "#6ff0cc", "#d9fff4"], glow: 0.35, view: { dir: [0.35, 0.15, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
    { name: "sphere", blocks: sphere({ count: 2400, radius: 3.2 }), view: { side: [0.2, 0], phone: { side: [0, 0.18] } } },
    { name: "field", blocks: scatter({ count: 2400, box: [9, 7, 5] }), view: { dir: [0, 0.1, 1], side: [0.2, 0], phone: { side: [0, 0.12] } } },
  ];
}

const ink = night.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "600 clamp(40px, 6vw, 72px)/1 system-ui, sans-serif", letterSpacing: "-0.03em", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.5, color: night.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function NightWorld() {
  return (
    <BlockWorld theme={night} formations={formations} fallback={<div style={{ height: "100%", background: night.background }} />}>
      <BlockScene shape="word" style={words}>
        <h1 style={h}>Something new is coming.</h1>
        <p style={p}>One sentence about the launch. The word builds itself as the page loads.</p>
      </BlockScene>
      <BlockScene shape="sphere" style={words}>
        <h2 style={h}>It all comes together.</h2>
        <p style={p}>The blocks gather into a sphere. A few of them glow.</p>
      </BlockScene>
      <BlockScene shape="field" height="130svh" style={words}>
        <h2 style={h}>Then it goes everywhere.</h2>
        <p style={p}>Close with your main action, in HTML, where everyone can use it.</p>
      </BlockScene>
    </BlockWorld>
  );
}
```

### `components/block-world/examples/editorial-world.tsx`

```tsx
"use client";
/**
 * Example page in the Editorial preset: warm paper and a single red, slow and loose.
 * Three scenes: a two-line title, a tower, a flat slab. Replace the title, the copy and the colours with your own.
 * Use it in a page:  import EditorialWorld from "@/components/block-world/examples/editorial-world";  →  <EditorialWorld />
 */
import { BlockWorld, BlockScene } from "@/components/block-world/block-world";
import { editorial } from "@/lib/block-world/themes";
import { fromText } from "@/lib/block-world/from-image";
import { grid, stack } from "@/lib/block-world/shapes";
import type { Formation } from "@/lib/block-world/types";

async function formations(): Promise<Formation[]> {
  return [
    { name: "title", blocks: await fromText("Issue\nNo. 4", { width: 7, depth: 2, columns: 72, font: "700 160px Georgia, serif" }), colour: ["#c2452d", "#c2452d", "#c2452d", "#d9caae"], view: { dir: [0.3, 0.1, 1], side: [0.2, 0], phone: { side: [0, 0.2] } } },
    { name: "tower", blocks: stack({ cols: 7, rows: 7, levels: 18 }), view: { dir: [0.8, 0.45, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
    { name: "slab", blocks: grid({ cols: 30, rows: 20, facing: "up" }), view: { dir: [0.2, 1.2, 0.8], side: [0.18, 0], phone: { side: [0, 0.16] } } },
  ];
}

const ink = editorial.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "italic 400 clamp(44px, 6.4vw, 80px)/1 Georgia, serif", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.55, color: editorial.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function EditorialWorld() {
  return (
    <BlockWorld theme={editorial} formations={formations} fallback={<div style={{ height: "100%", background: editorial.background }} />}>
      <BlockScene shape="title" style={words}>
        <h1 style={h}>The quiet issue.</h1>
        <p style={p}>A standfirst for the story. The title sets itself in blocks, slowly.</p>
      </BlockScene>
      <BlockScene shape="tower" style={words}>
        <h2 style={h}>Built up, piece by piece.</h2>
        <p style={p}>A tower of blocks. Its inside is hidden (size 0), so it costs almost nothing.</p>
      </BlockScene>
      <BlockScene shape="slab" height="130svh" style={words}>
        <h2 style={h}>Laid flat.</h2>
        <p style={p}>End on something calm, then let the page continue.</p>
      </BlockScene>
    </BlockWorld>
  );
}
```

### `components/block-world/examples/terrain-world.tsx`

```tsx
"use client";
/**
 * Example page in the Terrain preset: dense, quick, for data stories.
 * Three scenes: a height map, a bar chart, a 3D waffle. The numbers below are made up: replace them with yours,
 * and say in the text what one block means.
 * Use it in a page:  import TerrainWorld from "@/components/block-world/examples/terrain-world";  →  <TerrainWorld />
 */
import { BlockWorld, BlockScene, BlockPin } from "@/components/block-world/block-world";
import { terrain } from "@/lib/block-world/themes";
import { fromData } from "@/lib/block-world/from-data";
import type { Formation } from "@/lib/block-world/types";

// Made-up sample data. A height map is rows of numbers; bars and waffles are lists.
const HEIGHTS = Array.from({ length: 30 }, (_, y) => Array.from({ length: 30 }, (_, x) => Math.sin(x / 5) * Math.cos(y / 6) + Math.exp(-((x - 18) ** 2 + (y - 12) ** 2) / 40)));
const MONTHLY = [12, 15, 14, 18, 22, 21, 26, 30, 28, 34, 39, 44];
const SHARES = [46, 31, 23];

const COLOURS = terrain.palette!;
const bars = fromData(MONTHLY, { kind: "bars", colours: [COLOURS[1]] });
// The pin sits on the highest block of the bar chart.
const top = bars.reduce((a, b) => (b[1] > a[1] ? b : a));
const formations: Formation[] = [
  { name: "terrain", blocks: fromData(HEIGHTS, { kind: "terrain", height: 2.4, colours: [COLOURS[0], COLOURS[2]] }), view: { dir: [0.65, 0.85, 1], side: [0.2, -0.03], phone: { side: [0, 0.16] } } },
  { name: "bars", blocks: bars, view: { dir: [0.5, 0.35, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
  { name: "waffle", blocks: fromData(SHARES, { kind: "waffle", width: 5, colours: COLOURS.slice().reverse() }), view: { dir: [0.3, 1, 0.9], side: [0.2, 0], phone: { side: [0, 0.18] } } },
];

const ink = terrain.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "600 clamp(40px, 6vw, 72px)/1 system-ui, sans-serif", letterSpacing: "-0.03em", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.5, color: terrain.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function TerrainWorld() {
  return (
    <BlockWorld theme={terrain} formations={formations} fallback={<div style={{ height: "100%", background: terrain.background }} />}>
      <BlockScene shape="terrain" style={words}>
        <h1 style={h}>Where the activity is.</h1>
        <p style={p}>Each column is one cell of the map; taller and yellower means more. (Sample data.)</p>
      </BlockScene>
      <BlockScene shape="bars" style={words}>
        <h2 style={h}>Growing every month.</h2>
        <p style={p}>12 months, from 12 to 44. Each layer of blocks is about 3 units.</p>
      </BlockScene>
      <BlockScene shape="waffle" height="130svh" style={words}>
        <h2 style={h}>Shared out, exactly.</h2>
        <p style={p}>100 blocks, each 1%: 46% first, 31% second, 23% third.</p>
      </BlockScene>
      <BlockPin at={[top[0], top[1] + top[3], top[2]]} shape="bars">
        <span style={{ padding: "6px 10px", borderRadius: 99, background: "#000a", color: "#fff", font: "600 13px system-ui" }}>Best month</span>
      </BlockPin>
    </BlockWorld>
  );
}
```
