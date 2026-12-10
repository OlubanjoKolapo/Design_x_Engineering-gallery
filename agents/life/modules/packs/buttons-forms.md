## Pack: Buttons & forms

### Buttons
- **Every** tappable or clickable element in the product should end up on the base `Pressable` primitive, with the chosen Hover & press treatment. Remove one-off press styles.
- **Variants:** primary, secondary, ghost and destructive share the same motion and differ only in colour. Glow applies to the main primary action only.
- **Loading to success morph:** the label fades out and the button contracts to a circle (scale with a radius change, or a width change clipped by the layout) with a spinner. On success, a checkmark draws in (stroke dash), then the button returns to its label. On error, it uses the error treatment (Jitter if chosen, otherwise a colour flash).
- **Disabled:** the button dims to about 45% and its press motion and haptics turn off. The disabled state still announces itself to assistive technology.

### Inputs
- **Focus:** the border or ring animates in (an accent colour change plus a 2 px ring that fades in), and the label floats up and shrinks (with a transform) using `spring.snappy`.
- **Typing:** no animation per keystroke. Character counters roll only when they're near the limit.
- **Validation:** shown on blur or submit, never mid-typing. The error message slides down and fades in, and the success tick draws in.
- **Password reveal and clear buttons:** the icons crossfade.

### Toggles, chips and segmented controls
- The thumb or indicator slides with `spring.snappy`, and the colour changes over `duration.fast`. Add a selection haptic if Haptics is chosen.
- When a chip is selected, its check icon scales in and the chip widens smoothly to fit it.
- **Steppers:** the plus and minus buttons give press feedback, and the number rolls.
