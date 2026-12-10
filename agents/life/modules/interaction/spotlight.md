## Hover & press: Spotlight

A soft light follows the pointer across cards and borders, as if a lamp is moving over the surface.

- **Hover (fine pointers only):** a radial gradient (about 300 px wide, white or accent at 8–12%) tracks the pointer inside the card. A matching brighter spotlight lights the 1 px border near the pointer. Both fade in on enter and out on leave over `duration.base`.
- **Press (touch):** the spotlight appears at the touch point and expands quickly (scale 0.6 → 1 while the opacity goes from 0.18 to 0, over about 450 ms), like a soft ripple of light. Add the press scale from the Motion feel tokens.
- **Groups:** in grids, the border spotlight can span neighbouring cards (one shared pointer position), so light seems to move across the whole grid.
- Use it on cards, tiles and large buttons only. Small controls use the Scale treatment.
<!-- platform:web -->
- Set CSS variables `--x` and `--y` from a single pointermove listener on the grid container, throttled to `requestAnimationFrame`. Paint with `radial-gradient(... at var(--x) var(--y))` on pseudo-elements. Don't use React state.
<!-- /platform -->
<!-- platform:native -->
- Draw the touch ripple-light with an absolutely positioned gradient view (or a Skia radial gradient) placed at the touch point from the gesture event, animated with Reanimated. Pointer hover tracking on iPad uses `Gesture.Hover()`.
<!-- /platform -->
