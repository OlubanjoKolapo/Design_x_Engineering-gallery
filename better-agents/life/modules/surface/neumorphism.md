## Surface: Neumorphism

Soft UI: controls look pressed out of, or into, the same material as the background, lit from the top left.

- **Base:** the control colour **equals** the background colour (usually a mid-light neutral, roughly L 88–92%, or a deep neutral in dark mode).
- **Raised:**
  - two shadows: a light one at the top left (−6, −6, blur 14, white at 70%) and a dark one at the bottom right (6, 6, blur 14, the background darkened by about 18%)
  - radius 16–24
- **Pressed:** swap to inset shadows of the same pair. The transition is the interaction itself, animated with `spring.press` through shadow opacity (cross-fade two layers, one raised and one inset; don't tween the shadow geometry).
- **Accessibility is the catch:**
  - Neumorphism is low-contrast by nature. Use it for **controls only** (buttons, toggles, steppers, the nav bar, chips). Keep cards and content on flat surfaces.
  - Every control still needs a 3:1 boundary or icon contrast. Add a 1 px edge if needed.
  - Text keeps 4.5:1.
  - Focus rings are a solid accent colour, never just a shadow.
- **Selected and active state:** the control is inset, and its icon or label switches to the accent colour.
- Use at most one accent colour. Neumorphism falls apart with many colours.
<!-- platform:native -->
- **Implementation:**
  - Use the `boxShadow` style with two comma-separated shadows, plus `inset` for the pressed state (New Architecture).
  - Otherwise stack two views with iOS shadows. On Android, use Skia for the dual shadow, or a pre-rendered 9-patch if Skia isn't available.
  - Don't recompute shadows inside scroll handlers.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** use `box-shadow` with two values, plus `inset` for the pressed state. Cross-fade two pseudo-elements (`::before` raised, `::after` inset) by opacity so the press stays on the compositor.
<!-- /platform -->
