## Glow: Soft

A quiet accent glow, reserved for **the one main action on a screen** (for example Create, Get tickets, Publish or Checkout). Never use it on more than one element at a time.

- **Recipe:** a shadow in the accent colour (y 6, blur 20, accent at 30–35%) sitting under the button. In dark mode, add a faint 1 px accent ring at 25%.
- **On press:** the glow flares briefly (opacity +0.2 and blur +6, then back, with `spring.press`) as the button sinks.
- **On first appearance:** the glow fades in with the button. No idle animation.
- **Disabled:** no glow.
<!-- platform:native -->
- **Implementation:** use the `boxShadow` style with the accent colour (New Architecture). Otherwise use iOS `shadowColor` set to the accent, and on Android a Skia glow, or an elevation plus a blurred accent view behind the button. Animate only the glow layer's opacity.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** use a `box-shadow` in the accent colour on a pseudo-element, and animate the pseudo-element's `opacity`, never `box-shadow` itself.
<!-- /platform -->
