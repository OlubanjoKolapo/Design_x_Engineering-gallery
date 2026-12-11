---
title: Getting started
tagline: From an empty project to a scrolling block world in five minutes.
---
Block World is code you copy into your project, not a package you depend on. You own it: change the shapes, the colours, even the shader. It needs **three.js** and a browser with **WebGL2** (every current browser has it).

## Next.js or any React app

**1. Add the files.** In your project folder, run the install command shown at the top of this page. It copies the library into `lib/block-world/` and the React components into `components/block-world/`, and installs `three`. If you don't use shadcn yet, it first asks a few setup questions; the defaults are fine. shadcn may drop the opening comment of a file it copies (files that start with `"use client"` keep theirs); the code is unchanged, and the same notes are on these pages. The 2D pieces and the preset examples are separate installs: each page has its own command.

Prefer to do it by hand? Copy the files from the **Source** section of the [Engine](../engine/) and [React](../react/) pages into those same folders, then run `npm install three` and `npm install -D @types/three`.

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

**4. Make it yours.** Swap `fromText("Hello")` for your logo with `fromSvg(yourSvg, { colour: "image" })`. For a file in `public/`, read it inside the formations function: `const svg = await (await fetch("/logo.svg")).text()`. Then pick a preset or write your own colours, and replace the copy. The [Shapes](../shapes/) page shows every way to make a shape.

## Any other site (no React)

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

## Hand it to your coding agent

Use **Copy prompt** on any page and paste it into Claude Code, Cursor or Codex. The prompt names the files and where they go, and tells the agent to replace the example shapes and colours with yours. **Download .md** gives the agent everything (the technique, the rules, the API and the full source) in one file, so it can build it with nothing else.

## When not to use it

- On pages where people need to get a task done: forms, checkout, settings, dashboards they use every day.
- When it would stand in for real content. The blocks support your message; they never are the message.
- When you can't give it a reason. If "the blocks show ___" has no good answer, a still image is better.
- On very long pages with many scenes. Three to five shapes is plenty.
