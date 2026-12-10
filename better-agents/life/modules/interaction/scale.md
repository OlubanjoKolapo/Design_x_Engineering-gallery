## Hover & press: Scale

The simplest, most universal feedback.

- **Press (touch, mouse and keyboard):** scale to the press value from the Motion feel tokens (buttons, cards and icons each have their own), plus a slight dim (opacity 0.92), then spring back with `spring.press` on release.
- **Hover (fine pointers only):** scale to 1.02 on buttons and 1.01 on cards, with `spring.snappy`. Icon buttons get a soft circular background that fades in behind the icon.
- **Focus:** a visible focus ring that animates in (from 0 to a 2 px outline offset, with `duration.fast`). Never remove focus rings.
<!-- platform:web -->
- Put hover styles inside `@media (hover: hover) and (pointer: fine)`. Use `:active` and pointer events for press, and also handle the Space and Enter keys.
<!-- /platform -->
<!-- platform:native -->
- Hover applies only when a pointer is present (iPad with a trackpad, Android with a mouse). Use Gesture Handler's `Gesture.Hover()` there. On phones, press is the whole story.
<!-- /platform -->
