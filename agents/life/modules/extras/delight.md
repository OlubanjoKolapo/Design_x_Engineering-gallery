## Extra: Delight

A handful of memorable moments, each played once and tied to an action the user took. Never decorative loops.

- **Like burst:** the heart pops (scale 0.8 → 1.15 → 1.0 with `spring.emphasis`) as it fills, and 6–10 small dots in the accent colour burst outward and fade within about 500 ms. Double-tapping media shows a large heart at the tap point that pops and fades.
- **Rolling numbers:** counts, prices and totals roll digit by digit (each digit slides vertically with `spring.snappy`) instead of snapping. Build one shared `AnimatedNumber` primitive.
- **Success moments:** purchase, publish and first post play a single short confetti burst (under 1.2 s, 30–60 particles, theme colours, falling with gravity) **once per success**. Never on repeated actions.
- **Pull to refresh:** a custom indicator, such as the product mark filling up with pull distance, that snaps to a quick spin when released.
- **Budget:** at most one delight moment per screen at a time. All of them are off under Reduce Motion (they become a simple fade or colour change).
<!-- platform:native -->
- **Implementation:** draw particles with Reanimated (a few absolutely positioned views) or Skia if it's installed. Avoid Lottie unless there's no other way, and ask first if it isn't installed.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** draw particles with a lightweight canvas, or a few absolutely positioned elements animated with Motion or WAAPI. Remove them from the DOM when the animation ends.
<!-- /platform -->
