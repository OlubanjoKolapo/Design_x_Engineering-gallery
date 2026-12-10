## Hover & press: Lift

Elements rise toward the user on hover and settle into the surface on press. It feels physical, like picking up a card.

- **Hover (fine pointers only):** move up 2 px (cards up to 4 px) and deepen the shadow (cross-fade a stronger shadow layer from 0 to 1) with `spring.snappy`.
- **Press:** drop back to 0 px, scale to the card or button press token, and fade the deeper shadow out. On release, spring back to the hover or rest state.
- **Long-press (touch):** cards that have quick actions lift instead (scale 1.02 with the deeper shadow) after about 250 ms, then open their actions. Add a haptic if Haptics is chosen.
- **Focus:** the same lift as hover, plus the focus ring.
<!-- platform:web -->
- Put hover inside `@media (hover: hover) and (pointer: fine)`. Fade the shadow on a pseudo-element by opacity, and do the translate with `transform`.
<!-- /platform -->
<!-- platform:native -->
- On phones, use press and long-press only. Run the long-press lift through Gesture Handler (`Gesture.LongPress()` composed with tap) so scrolling still wins.
<!-- /platform -->
