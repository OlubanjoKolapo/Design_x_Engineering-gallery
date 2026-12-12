# Adding an entry to Agents

Every page, raw file, zip and `llms.txt` line under `agents/` is generated from this folder. Adding **World Class**, **WebGL** or anything else takes three steps.

## 1. Add the folder

Create `better-agents/<id>/` (the `id` from the registry, for example `world-class`). Use one of three shapes:

- **Single-file skill:** one markdown file named `<ID>.md`, for example `better-agents/world-class/WORLD-CLASS.md`. The page gets Copy prompt, Download and View raw.
- **Composable:** a `manifest.json` plus a `modules/` folder, shaped like `better-agents/life/` (groups, options, presets, `compose` rules, and an optional `README.md`). The page also gets the configurator, the modules list and a zip.

- **Simple page (one interaction):** like `better-agents/glide/`. A brief (`GLIDE.md`), a short `PROMPT.md` and the code files, plus `simple: { prompt, parts, demo }` in the registry. The page is only a preview, the prompt and a download. Write `{{glide.js}}` in the brief where the code goes; the build fills it in. The preview markup is in `simpleDemos` (and `simpleUses` for more examples) in `tools/build.mjs`, and its script is in `site/`.

## 2. Flip it live in the registry

In `better-agents/registry.mjs`, change the entry's `status` to `'live'`, set `href: '<id>/'`, and set its `preview`:

- `{ type: 'video', src, poster }` for a looping muted clip (it loads with `preload="none"` and plays on hover or while in view)
- `{ type: 'poster', src }` for a still image
- `{ type: 'art', art }` to keep the CSS poster

For a composable entry, also add `manifestPath: 'manifest.json'`. If you want short share links, add `params` (one short URL key per group).

## 3. Rebuild

```sh
npm run build:agents   # writes agents/ and the Agents block in llms.txt
npm test               # composer parity + build outputs
```

The index card, `agents/<id>/`, the raw `.md` (and `manifest.json`, the modules and `<id>.zip` for composable entries) and the `llms.txt` lines all appear automatically. Commit `better-agents/` and `agents/` together.

## Good to know

- **Don't edit `agents/` by hand.** The build deletes and rewrites it.
- **Module text is the product.** Raw routes serve it byte for byte, and `npm test` checks the site's composer against `tools/compose.mjs`.
- **OG images:** drop a 1200×630 `better-agents/site/og/<id>.jpg` and rebuild.
- **Canonical URLs:** set `settings.site_url` in the registry once the gallery has a domain.
- **Live demo:** only Life has one (`preview: { type: 'live' }` and `site/life-demo.js`). Other entries show their preview in the hero instead.
