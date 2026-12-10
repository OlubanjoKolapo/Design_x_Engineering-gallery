## Surface: Claymorphism

Puffy, rounded and tactile, like soft clay toys. Friendly and playful. It pairs best with the Playful or Fluid feel.

- **Shape:** large radii (24–32 on cards, fully rounded on buttons and chips), with generous padding.
- **Recipe:**
  - a soft outer drop shadow (y 12, blur 28, accent or neutral at 18–25%)
  - an inner highlight at the top (inset 0 6 12, white at 35–45%)
  - an inner shade at the bottom (inset 0 −6 12, black at 8–12%)
  - The fill is a light, saturated pastel or a tint of the accent colour.
- **Press:** the element squashes slightly (scaleY 0.96, scaleX 1.02, using `spring.press`), the inner shade deepens, and on release it springs back with a tiny overshoot.
- **Use it on:** buttons, chips, the nav bar, empty-state illustrations and small cards. Keep long reading surfaces and dense data flat.
- **Contrast:** pastel fills often fail with white text. Use dark text on light clay, and check for 4.5:1.
<!-- platform:native -->
- **Implementation:** use `boxShadow` with one outer and two inset shadows (New Architecture), or Skia. Under the old architecture, fall back to an outer shadow plus a top gradient highlight view.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** use one `box-shadow` with three values (one outer, two inset), with radius from the tokens. The squash on press is a transform only.
<!-- /platform -->
