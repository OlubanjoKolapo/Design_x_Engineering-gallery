## Life Lab (dev-only playground)

Build a hidden playground that only exists in development:
- **Native:** reachable through a long-press on the app version or from the dev menu.
- **Web:** a `/life-lab` route that's excluded from production builds.

It shows every primitive and pattern you built, live, with controls at the top for:
- the motion feel
- the surface
- the glow
- the hover and press style
- each extra

An **A/B switch** toggles `LIFE_ENABLED`, so the product lead can compare "static" against "alive" instantly and lock in the final settings. Whatever is chosen in the Lab is the only source of the defaults in `LifeProvider`.

## Accessibility (applies everywhere)

- **Reduce Motion:** no translate, scale, parallax, tilt, loops or particles. Fades of `duration.fast` or shorter are fine. Haptics and sound stay optional.
- **Touch targets** are 44 pt or more. Focus is always visible on web. Roles and states stay correct on every wrapped component.
- Text keeps a contrast of 4.5:1 or more on every surface (glass, neumorphism and clay included), and control boundaries keep 3:1.
- Nothing important is communicated only by motion, glow, sound or haptics.
- Animations never trap or delay input: the user can always tap through an animation that's still running.

## Working agreement

1. **Phase 1:** foundations: `src/life` (tokens, provider, base `Pressable`, the `Surface` primitive) and Life Lab. Then the first chosen pack, which is Navigation if you selected it.
2. **Phase 2 onwards:** one chosen pack per phase, in this order: Navigation → Headers & scroll → Buttons & forms → Lists & cards → Social → Commerce & tickets → Overlays. Skip any pack that wasn't chosen.
3. **Final phase:** a polish and performance pass, plus `src/life/README.md`, which shows every primitive with do and don't examples.

At the end of each phase:
- List what changed, which files changed and what to test by hand. The human will record before and after videos.
- Run typecheck, lint and the existing tests, and fix anything you broke.

Ask before:
- installing or upgrading packages
- touching native config or build settings
- changing the navigation or route structure
- migrating architecture

Never change business logic, API calls, data shapes, copy or the approved layout. Everything sits behind `LIFE_ENABLED`, which defaults to on and can be turned off instantly.

## Definition of done

- [ ] Every tappable or clickable element responds within one frame through the base `Pressable`.
- [ ] Only the chosen surface, glow, hover and press style, and extras exist, with no leftovers from options that weren't chosen.
- [ ] Every chosen pack's behaviours are implemented and visible in Life Lab.
- [ ] No spinner remains where a skeleton fits, and no image pops in (if Shimmer was chosen).
- [ ] Reduce Motion is respected everywhere, and accessibility checks pass.
- [ ] The Platform performance budget is met on a low-end device in a production build.
- [ ] Setting `LIFE_ENABLED=false` makes the product look and behave exactly as it did before Life.
