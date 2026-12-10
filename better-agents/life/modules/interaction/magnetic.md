## Hover & press: Magnetic

Primary controls lean toward the pointer as it approaches, as if magnetised.

- **Hover (fine pointers only):** inside a radius of about 80 px, the control moves toward the pointer by up to 6 px (its label or icon by up to 10 px, which gives parallax), following the pointer with `spring.snappy`. On leave, it springs back to 0.
- Use it **only** on a few hero controls: the nav bar items, the main CTA and icon buttons in a toolbar. Never on text links or form fields.
- **Press:** the press scale from the Motion feel tokens, while the control stays at its magnetised offset.
- **Touch devices:** no magnet. Use Scale press feedback instead.
<!-- platform:web -->
- Use Motion `useMotionValue` and `useSpring` for x/y, updated from pointermove relative to the element's centre (cache the bounding rect on pointerenter and on resize, never read it on every move).
<!-- /platform -->
<!-- platform:native -->
- Apply the magnet only with an iPad trackpad or an Android mouse (`Gesture.Hover()`). On phones, fall back to Scale.
<!-- /platform -->
