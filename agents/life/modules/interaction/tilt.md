## Hover & press: Tilt

Cards tilt in 3D toward the pointer or finger, with a glare that slides across them. Use it for showcase items: event or product cards, tickets and passes.

- **Hover (fine pointers only):** rotate X and Y by up to 6° toward the pointer (perspective 800 px), with a glare (a linear gradient, white at 0–18%) positioned opposite the tilt. Smooth it with `spring.snappy`, and spring back to flat on leave.
- **Press (touch):** tilt up to 4° toward the touch point while the finger is down, then spring back flat on release.
- **Optional device tilt (Expressive only):** on ticket or pass screens, follow the gyroscope with a clamped range of ±5°. Pause it when the screen isn't focused.
- Never tilt text-heavy cards, forms or anything inside a scrolling list on touch devices. Under Reduce Motion, turn tilt off completely.
<!-- platform:web -->
- Use Motion values for rotateX and rotateY from pointer position (cache the rect), with `transform-style: preserve-3d` on the card and the glare on a pseudo-element.
<!-- /platform -->
<!-- platform:native -->
- Map gesture coordinates to `rotateX`/`rotateY` in `useAnimatedStyle` (with `perspective` in the transform array). For device tilt, use `useAnimatedSensor(SensorType.ROTATION)` from Reanimated.
<!-- /platform -->
