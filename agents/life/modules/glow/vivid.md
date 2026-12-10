## Glow: Vivid

A brighter, living glow for the hero action, plus a border beam for special surfaces. Still one hero per screen.

- **Hero action:** a shadow in the accent colour (y 8, blur 28, accent at 45–55%) and a 1 px accent ring at 40%.
- **Idle breathing:** while the user is idle on the main screen, the glow opacity slowly rises from 0.4 to 0.65 and falls back (about 2.4 s per cycle, eased). It runs **3 cycles at most per session**, stops on any touch or scroll, and never runs under Reduce Motion.
- **On press:** the glow flares (+0.25 opacity), the button sinks, and on release a quick ring pulse expands outward (scale 1 → 1.25 while the opacity goes from 0.4 to 0, over about 400 ms).
- **Border beam:** use it on at most one surface per screen, such as a featured or live card or a promo tile. A short, soft highlight travels around the border once every 4–6 s. Pause it when it's off screen.
- **Shimmer sweep:** when a primary CTA first appears, a single diagonal light sweep crosses it. It never loops.
<!-- platform:native -->
- **Implementation:** animate glow-layer opacity with Reanimated, and gate loops with `useFocusLoop` (they run only while the screen is focused and visible). Draw the border beam with Skia if it's installed (a rotating sweep gradient masked to the border); otherwise use a rotating gradient view clipped by a rounded container.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** draw the border beam with a `conic-gradient` on a masked pseudo-element (`mask-composite`) and rotate a registered `@property --angle` with CSS keyframes. Pause loops with IntersectionObserver and `prefers-reduced-motion`.
<!-- /platform -->
