# Life

Motion and micro-interactions that make static apps feel alive.

Life is a composable brief for coding agents (Claude Code, Cursor, Codex). It isn't a code package. You pick the options you want, Life assembles them into one `LIFE.md`, and your agent builds the motion layer inside your own codebase, using your own design.

## How it composes

`manifest.json` is the source of truth. A composed `LIFE.md` is these files joined in order, with `---` between them:

1. `modules/core/intro.md`
2. the chosen **Platform** module
3. the chosen **Motion feel**
4. the chosen **Surface**
5. the chosen **Glow**
6. the chosen **Hover & press** style
7. each chosen **Extra**, in manifest order (an extra whose `platforms` list doesn't include the chosen platform is skipped)
8. each chosen **Component pack**, in manifest order
9. `modules/core/finish.md`

Then:
- **Platform blocks:** keep text between `<!-- platform:X -->` and `<!-- /platform -->` only when X is the chosen platform, drop the other blocks, and remove the markers.
- **Placeholders:** replace `{{CONFIG_SUMMARY}}`, `{{CONFIG_OBJECT}}` and `{{APP_CONTEXT}}` as described in `manifest.json`.
- Collapse 3 or more blank lines into 2.

**Presets** (Minimal, Fluid, Expressive) set every group except Platform, which stays as the user chose it.

## Files

```
life/
  manifest.json
  README.md
  modules/
    core/intro.md, core/finish.md
    platform/native.md, web.md
    feel/fluid.md, snappy.md, calm.md, playful.md
    surface/flat.md, glass.md, liquid-glass.md, neumorphism.md, claymorphism.md
    glow/off.md, soft.md, vivid.md
    interaction/scale.md, lift.md, spotlight.md, magnetic.md, tilt.md
    extras/haptics.md, sound.md, delight.md, shimmer.md, shake.md
    packs/navigation.md, headers.md, buttons-forms.md, lists.md, social.md, commerce.md, overlays.md
```

Every module also works on its own. You can hand a single file such as `surface/glass.md` to an agent working on an existing Life setup.
