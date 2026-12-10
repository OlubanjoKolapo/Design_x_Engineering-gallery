## Surface: Liquid glass

Glass that behaves like a lens: it bends what's behind it, catches a moving highlight and reacts to touch. Use it on hero chrome only (the nav bar, the primary floating button, sheets). Everywhere else uses the Glassmorphism recipe.

- **Fallback is mandatory.** Wherever real refraction isn't available, render the Glassmorphism recipe instead (blur 24, a tint at 55–75%, a hairline, a top highlight).
- **Highlight:** a soft specular edge (a 1 px gradient border that is brighter at the top) plus a diffuse highlight that shifts slightly with touch position or device tilt (at most 8 px of travel).
- **Touch response:** on press, the surface swells slightly (scale 1.02, using the `spring.press` token) and the highlight brightens. On release it settles back.
- Keep text crisp: never refract text that sits on the glass. Text renders above the effect layer.
<!-- platform:native -->
- **iOS 26+:**
  - Use `expo-glass-effect` (`GlassView`, and `GlassContainer` for groups that merge) when `isLiquidGlassAvailable()` returns true.
  - Don't fade a `GlassView` by setting its opacity, or that of a parent, to 0, because that stops the effect rendering. Use the component's own animate props instead.
- **Android and older iOS:** use the Glassmorphism fallback. Optionally, if Skia is already installed, add a subtle refraction shader on the nav bar only, behind a feature flag.
- If you add a third-party liquid-glass library, ask first, and state its Android behaviour.
<!-- /platform -->
<!-- platform:web -->
- **Chromium:**
  - Approximate refraction with `backdrop-filter: url(#life-refract) blur(8px)`, using an inline SVG filter (`feTurbulence` or a displacement map into `feDisplacementMap`, scale 20–40).
  - Feature-detect it at runtime, and use the plain glass recipe on Safari and Firefox.
- The highlight follows the pointer using a radial gradient positioned with CSS variables (`--x`, `--y`) set from a pointermove listener throttled to `requestAnimationFrame`.
- This effect is expensive. Use it on at most 2 elements per screen, and never on scrolling content.
<!-- /platform -->
