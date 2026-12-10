# Build the "Better Agents" section of Design × Engineering

> **How to use this (for me):** copy this whole `better-agents/` folder into the root of my Design × Engineering gallery repo. Open Claude Code there in **plan mode** and say:
> *"Read better-agents/PROMPT.md and run Phase 0. Don't write code until I approve."*

---

## 0. Settings (edit these before running)

```yaml
section_name: "Better Agents"
section_subtitle: "Skills & UI libraries for coding agents"
section_slug: "/agents"            # index page; each entry lives at /agents/<id>
nav_label: "Agents"
author_byline: "Design Engineer"   # shown above the title, links to my homepage
entries_dir: "better-agents"       # where entry folders live in the repo (life/ is the first)
show_coming_soon: true             # show World Class and WebGL as "Soon" cards
```

## 1. Role and mission

You are a world-class design engineer. You're adding a new section to my personal gallery, **Design × Engineering**, where I publish interaction and design-engineering work.

The section collects the **skills and UI libraries** I write for coding agents: markdown briefs that make an agent build better interfaces. The first entry is **Life**, a composable motion and micro-interaction brief. Two more are coming soon: **World Class** (turns a static website into a world-class design site) and **WebGL** (adds WebGL animation to any site). The structure must make adding them later a matter of dropping in a folder.

The section has two jobs:
1. **Showcase:** it should feel like the best page in the gallery. It's design-engineering work in its own right, so the interactions on the page must prove what Life promises.
2. **Utility:** an engineer (starting with my lead engineer) lands on it, picks options, and copies or downloads exactly the markdown they need in seconds.

## 2. References (structure only: never copy their code, copy text or assets)

- **raphaelsalaja.com/skills:**
  - a quiet editorial header: a byline, an H1, a one-line intro, and the install line right under the title
  - entries grouped by kind (his are "Principles" and "Procedures")
  - each entry shows its command-style name, a one-line description and a **Before/After** demo
  - restrained typography and lots of air
- **libraries.dev (#components):**
  - a filterable **card grid** (All / Libraries / ML models): each card has a looping preview, an icon tile, a title and a one-line tagline, and links to its own page
  - a numbered **"Copy the prompt → Paste into your agent → Make it yours"** strip
  - an FAQ
  - a playground for tuning

Blend them: libraries.dev's grid and how-to strip for discovery, Raphael's calm editorial voice and Before/After demos for depth, all wrapped in **my gallery's existing visual language**. Match my site's fonts, colours, spacing and components first. Only add new tokens if something is genuinely missing, and tell me when you do.

## 3. Inputs in this folder

```
better-agents/
  PROMPT.md               # this file
  tools/compose.mjs       # reference composer: your implementation must match its output exactly
  life/
    manifest.json         # groups, options, defaults, presets, compose rules: the single source of truth
    README.md             # how modules compose
    modules/**.md         # 33 markdown modules
```

Read `life/manifest.json` and `life/README.md` fully before planning. **Do not edit the module text.** It's the product. If you think something in it is wrong, tell me.

## 4. Phase 0: audit (read only, then STOP)

1. **Stack:** the framework and router (Next.js App or Pages Router, Astro, Vite and so on), styling, the animation library, the content system (MDX, a CMS, JSON), the hosting target, and how existing gallery items are modelled and routed.
2. **Design system:** where the tokens live, which existing components to reuse (cards, buttons, tags, code blocks, nav, footer), and how the current gallery grid and detail pages look and behave.
3. **Plan:**
   - the routes and files you'll add
   - the data model for entries
   - how the composer runs (build time and client side)
   - which existing components you'll reuse
   - which new dependencies you need, if any (prefer none, and justify each one)
4. **Risks:** SSR or static-export limits for raw `.md` routes, clipboard and download APIs, and bundle size.

**STOP and wait for approval.**

## 5. Information architecture

| Route | What it is |
|---|---|
| `{section_slug}` | Index: all entries |
| `{section_slug}/life` | Life detail page: showcase, configurator, modules, how to use, FAQ |
| `{section_slug}/life/LIFE.md` | The default composed file (Fluid preset, native platform), served as `text/markdown; charset=utf-8` |
| `{section_slug}/life/modules/<group>/<file>.md` | Every module, served raw |
| `{section_slug}/life/manifest.json` | The manifest, served raw so agents can fetch and compose it themselves |
| `{section_slug}/life/life.zip` | All modules + manifest + README, built at build time |
| `/llms.txt` (append or create) | A short entry listing the section and the raw URLs above |

Add the section to the main nav (`nav_label`), the sitemap and the site's search, if there is one.

**Entry registry:** create one typed data file (for example `src/content/agents.ts`) where each entry has:
- `id`, `name`, `kind` (`skill` | `ui-library`), `status` (`live` | `soon`), `tagline`, `description`
- `preview` (a video, poster or live component), `icon`, `href`
- `manifestPath` (optional: entries with a manifest get the configurator, and single-file entries get only copy and download)

The registry starts with:

| id | name | kind | status | tagline |
|---|---|---|---|---|
| `life` | Life | ui-library | live | "Motion and micro-interactions that make static apps feel alive." |
| `world-class` | World Class | skill | soon | "Turns any static website into a world-class design site." |
| `webgl` | WebGL | skill | soon | "Adds WebGL animation to any site." |

"Soon" entries render as muted cards with a "Soon" tag and no link. They're hidden when `show_coming_soon` is false.

## 6. Index page (`{section_slug}`)

1. **Header (Raphael-calm):**
   - the byline (`author_byline`, linking home)
   - the H1 (`section_name`) and a one-line subtitle (`section_subtitle`)
   - one sentence on what these are: markdown briefs you hand to Claude Code, Cursor or Codex to make them build better interfaces
2. **Filter pills:** All · Skills · UI Libraries, with counts. The active pill's background **slides** between pills (a shared-layout animation) and the filter state is in the URL (`?kind=`). Filtering animates the grid: items fade and scale out, and the rest reflow with a layout animation.
3. **Card grid (libraries.dev-like):**
   - 3 columns on desktop, 2 on tablet, 1 on phones
   - each card has a preview area (a looping muted video or poster, or a small live demo for Life), an icon tile, the name, a one-line tagline, a kind tag, and a "New" or "Soon" tag
   - **Card interactions:** a pointer **spotlight** across the grid (one shared pointer position lighting the card borders), a hover lift of 2 px, the preview playing only on hover or while in view, and a tap scale on touch
   - previews pause off screen, and only the poster shows under Reduce Motion
4. **How it works strip:** three numbered steps: *Pick your options → Copy or download the markdown → Paste it into your coding agent and approve its plan.*
5. **Footer:** the existing site footer.

## 7. Life detail page (`{section_slug}/life`)

### 7.1 Hero
- The name "Life", the tagline, the description from the manifest, and a version tag.
- Primary actions:
  - **Copy prompt** copies the currently configured LIFE.md.
  - **Download LIFE.md**.
  - The secondary action, **Customise ↓**, smooth-scrolls to the configurator.
- **Hero demo:** a live phone frame (with a desktop frame when the platform is set to Web) showing a mini app: a tab bar with a glowing create button, a header, two cards and a CTA. It runs **fully alive** using the default Fluid preset, and it's the first proof of the product. It must be buttery smooth: transform and opacity only, springs via the site's animation library (Motion if present).

### 7.2 Before / After (Raphael-style)
- One demo panel with a **Static ⇄ Alive** segmented toggle. The same mini app is shown both ways: Static has no motion or materials, and Alive has the current configuration.
- Under it, 4–6 short captioned rows. Each caption is one sentence, like "Tab indicator glides instead of jumping."

### 7.3 Configurator: "Build your Life"
- **Presets row:** Minimal · Fluid (Recommended) · Expressive, from `manifest.presets`. Presets set every group except Platform.
- **One section per group, in manifest order:**
  - **Single-choice groups:** a segmented control, or option cards for Surface and Hover & press.
  - **Multi-choice groups:** toggle chips.
  - Every option shows its label and blurb.
  - Options with a `platforms` restriction are disabled for other platforms, with a one-line reason (for example, Haptics is native-only).
- **Option previews (the showcase):**
  - Each **Surface** option card renders a tiny live swatch of that material: real `backdrop-filter` glass over a colourful blurred scene; liquid glass with a pointer-following highlight (the SVG refraction in Chromium, with a fallback elsewhere); neumorphic raised and pressed buttons; a puffy clay chip; and a flat card.
  - Each **Hover & press** card is itself an example of the style: hovering the Tilt card tilts it, Magnetic pulls, Spotlight lights, Lift lifts, Scale scales. On touch, pressing shows the press version.
  - Each **Motion feel** shows a small dot or pill that springs between two positions, using that feel's real spring values from the module's token table (parse the values at build time or hard-code them from the module; the numbers must match).
  - **Glow** options show a button with off, soft or vivid glow (including the breathing animation and the border beam for Vivid).
- **"About your app" textarea** (optional): fills `{{APP_CONTEXT}}`. It has a placeholder such as "City Moshi is a social event-ticketing app: Instagram plus ticketing for organisers and attendees…".
- **Live preview panel:** sticky on desktop and collapsible on mobile. The mini app updates instantly to the selection (feel, surface, glow, hover style, extras such as shimmer and jitter, and packs that toggle the matching parts on or off).
- **Output bar:** sticky at the bottom of the configurator. It shows:
  - a summary such as "Fluid · Glass · Soft glow · Lift · 3 extras · 4 packs · ~330 lines"
  - **Copy prompt** (with a "Copied" state: the check icon morphs in, then reverts after 2 s)
  - **Download LIFE.md**
  - **Download modules (.zip)**, which contains only the chosen modules plus the manifest and README
  - **View raw**, which opens a side sheet showing the composed markdown with syntax highlighting and line count
  - **Copy share link**
- **Selection state lives in the URL** (for example `?p=native&f=fluid&s=glass&g=soft&i=lift&x=haptics,shimmer,shake&k=navigation,headers`), so I can send my engineer a link that opens with my exact configuration. Restore it on load.

### 7.4 Modules
- A list grouped like the manifest. Each module row has its label, its blurb, the file path, **Copy**, **Download** and **View raw** buttons, and an expandable preview of its markdown.
- Above the list: "Every module works on its own: hand a single file to an agent working on an existing Life setup."

### 7.5 How to use
Three numbered steps, styled like libraries.dev's strip:
1. **Copy or download** your LIFE.md.
2. **Put it in your repo root** and tell your agent: *"Read LIFE.md and run Phase 0. Don't write code until I approve."*
3. **Tune it in Life Lab**: the dev-only playground your agent builds.

### 7.6 FAQ
Write the answers yourself, in my voice: short and plain.
- What is this, a package or a prompt? (A prompt, not a package. Your agent writes the code in your codebase.)
- Which agents does it work with?
- React Native or web?
- Does it change my design? (No: it adds behaviour and materials, and everything sits behind a kill switch.)
- What about accessibility and Reduce Motion?
- Can I use only one module?

## 8. Composer requirements
- Port `tools/compose.mjs` into the site as a pure, isomorphic function (TypeScript). It's used at build time to generate the default `LIFE.md`, the raw routes and the zip, and on the client for the configurator.
- **Output must be byte-identical** to `node better-agents/tools/compose.mjs life '<selection json>' '<context>'` for the same input. Add a test that checks all 3 presets × 2 platforms, plus one custom selection, against the reference script.
- Module text is imported at build time (raw imports or `fs` at build). Never fetch it at runtime from another origin.
- Copy uses `navigator.clipboard.writeText`, with a fallback (a hidden textarea plus `execCommand`) and a visible error state if both fail. Downloads use `Blob` and `URL.createObjectURL`, with the filename `LIFE.md` (or `life-modules.zip`). Lazy-load any zip library on the client, only when the zip button is pressed.

## 9. Motion and quality bar for this section
This page *is* the advert for Life, so hold it to Life's own rules:
- **Transform and opacity only:** springs for movement, short curves for fades, everything interruptible. No layout thrash.
- **Respect `prefers-reduced-motion`:** no tilt, magnet, parallax or loops. Posters replace videos, and option previews show static end states.
- **Hover effects only under `(hover: hover) and (pointer: fine)`:** touch gets press feedback.
- **Keyboard:** everything is reachable and operable. Segmented controls and chip groups use the correct ARIA patterns (radiogroup and checkbox group), focus is always visible, and the side sheet traps focus and closes on Escape.
- **Contrast:** text keeps 4.5:1 or more everywhere, including on glass and neumorphic swatches.
- **Performance:**
  - Lighthouse performance score of 90 or more on mobile for both pages, INP under 200 ms, and CLS under 0.05.
  - Videos are `preload="none"` with posters. Heavy previews are lazy-loaded and paused off screen.
- **SEO:** proper titles, descriptions, Open Graph images (a generated OG image per entry if the site already does this), and canonical URLs.
- **Fully responsive:** test at 375, 768, 1024 and 1440 px.

## 10. Adding entries later (document this in the repo)
Write `better-agents/ADDING.md` explaining that, to add **World Class** or **WebGL**:
1. Create `better-agents/<id>/` containing either a single `<ID>.md` (single-file skill) or a `manifest.json` plus `modules/` (composable).
2. Flip the entry's `status` to `live` in the registry and set its preview.
3. Rebuild. The routes, raw files, zip, llms.txt and index card all appear automatically.

## 11. Working agreement
- **Phase 0:** audit and plan. Wait.
- **Phase 1:** the registry, routes, raw `.md`, manifest and zip outputs, the composer port and its tests.
- **Phase 2:** the index page.
- **Phase 3:** the Life detail page: the hero, Before/After, and the How to use and FAQ sections.
- **Phase 4:** the configurator, option previews, the live preview and the output bar.
- **Phase 5:** the polish, performance and accessibility pass, plus `ADDING.md`.

After each phase:
- list what changed and how to check it
- run the build, lint, typecheck and tests

Ask before adding dependencies or changing site-wide layout, nav or styles beyond adding the new nav item. Don't touch other gallery pages.

## 12. Definition of done
- [ ] `{section_slug}` shows Life, plus World Class and WebGL as "Soon", with sliding filter pills and a spotlight grid.
- [ ] `{section_slug}/life` has the live hero demo, Before/After, the configurator with live previews, the modules list, how to use and the FAQ.
- [ ] Any selection → Copy, Download, Zip and Share link all work, and the output matches the reference composer exactly (tests pass).
- [ ] The raw `.md`, `manifest.json` and `life.zip` URLs are served with the correct content types, and `llms.txt` lists them.
- [ ] Reduce Motion, keyboard, contrast and the responsive checks pass, and Lighthouse mobile performance is 90 or above.
- [ ] `ADDING.md` explains how to add the next entry in three steps.
