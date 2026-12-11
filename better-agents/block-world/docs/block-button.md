---
title: Block Button
tagline: A solid button where a turned square sweeps across on hover.
---
A small piece of the block world on every button: on hover, a square turned 45° slides in from the corner and fills it. It presses in on tap, keeps a clear focus ring, and the sweep is instant with reduced motion. Plain CSS, so it works on links too.

## Use it

```tsx
import { BlockButton, blockButtonClass } from "@/components/block-world/block-button";

<BlockButton onClick={save}>Save changes</BlockButton>
<BlockButton tone="light">Maybe later</BlockButton>
<a href="/start" className={blockButtonClass("line")}>Get started</a>
```

`BlockButton` has no hooks, so it renders fine in a Server Component; an `onClick` (like any event handler) needs a Client Component. Without React, use the classes: `bw-btn`, plus `is-light`, `is-line` or `is-small`. Change the sweep colour with `--bw-sweep`.

## Options

| Prop | Default | What it does |
|---|---|---|
| `tone` | `"solid"` | `solid` (dark), `light` or `line` (outlined). |
| `small` | `false` | 40px tall instead of 48px. |
| `type` | `"button"` | So it never submits a form by accident. |
| Any button prop | | `onClick`, `disabled`, `aria-*`… |

## When not to use it

- For every button on a busy screen. Use it for the main action and one or two others.
- For destructive actions: the playful sweep sends the wrong signal. Use a plain, clearly labelled button.
- On touch-only screens, the sweep never shows (there is no hover); that's fine, the press still does.
