## Pack: Navigation

The nav bar is touched more than anything else in the product. It ships first and it has to be perfect.

<!-- platform:native -->
### Tab bar
- **Surface:** the bar floats just above the bottom safe area with full rounding, using the chosen Surface treatment, a hairline and soft shadow.
- **Active indicator:** a pill or soft blob behind the active tab that **slides** between tabs with `spring.snappy`. Measure the tab positions with `onLayout` into shared values. It must never jump, and tapping mid-slide redirects it.
- **Icons:** the active icon scales to 1.08 and crossfades from outline to filled. Its label fades in and rises 2 px. Inactive icons sit at about 60% opacity.
- **Press:** the icon scales to the icon press value, then springs back on release (with a selection haptic if Haptics is chosen). Re-tapping the active tab scrolls to the top, and the icon does a tiny bounce.
- **Hide on scroll:** on feed-like screens, the bar slides out of view while the user scrolls down with intent, and comes back on any upward scroll or near the top. Use a velocity and distance threshold, never every pixel. The bar is always visible at the top of a screen.
- **Badges:** they pop in with `spring.emphasis` (scale 0.6 → 1), and count changes roll.
<!-- /platform -->
<!-- platform:web -->
### Nav bar
- **Surface:** a sticky top bar (or a floating pill nav) using the chosen Surface treatment. It's transparent at the top of the page, and the surface and hairline fade in after about 24 px of scroll.
- **Active indicator:** a pill behind the active link that slides between items with `spring.snappy` (Motion `layoutId`, or a CSS `anchor()`/transform approach). Hovering previews the move by shifting a fainter hover pill to the hovered link.
- **Links:** the hover colour transitions over `duration.fast`. Keyboard focus moves the hover pill too.
- **Hide on scroll:** on long pages, the bar tucks away while scrolling down and returns on scroll up. Use scroll-driven CSS or a passive listener with a threshold.
- **Mobile menu:** it opens from the trigger with a clip-path or scale-and-fade (using `spring.gentle`), and items stagger in. Trap focus inside it, close it on Escape, and lock scroll behind it.
<!-- /platform -->

### Create (primary) button
- It's raised with the chosen Glow treatment, and it's the only glowing element in the navigation.
- **Press:** it scales to 0.9, the glow flares, and a medium haptic plays if Haptics is chosen.
- **Open:** the `+` rotates 45° into an `×`. The create options (for example Post, Story or Event) spring out of the button in a short fan or stack with a stagger of about 30 ms, over a backdrop that fades in with blur or dim. Closing plays the same animation in reverse.
