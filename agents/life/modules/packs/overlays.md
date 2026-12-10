## Pack: Overlays

- **Bottom sheets:** they rise with `spring.gentle`, rubber-band past their limits, and snap to detents. The backdrop fades in using the chosen Surface treatment (blur on Glassmorphism or Liquid glass, otherwise a dim at 40–60%). Dragging down dismisses with velocity.
- **Modals and dialogs:** they scale from 0.96 to 1 and fade in (`spring.gentle`), and the backdrop fades in. They close faster than they open (`duration.fast`). Focus is trapped inside, they close on Escape or back, and focus returns to the trigger.
- **Menus and popovers:** they grow from their anchor (the transform origin sits at the trigger), and items stagger in at about 15 ms each. The selected item's highlight slides.
- **Toasts:**
  - They drop in from the top (on native) or slide up from the bottom (on web) with a spring.
  - They can be swiped away and close themselves after 3–5 s. The timer pauses on hover or press.
  - Several toasts stack with depth: each older toast is scaled 0.95 and moved 8 px.
  - The toast style (success, info or error) matches the haptic if Haptics is chosen.
- **Screen and page transitions:**
<!-- platform:native -->
  - Keep native stack transitions. Tab switches get a subtle content crossfade of about 120 ms.
  - Shared elements are allowed only where they're stable on both platforms. Verify that Reanimated's shared transitions are production-ready in the installed version before using them, and flag the risk.
<!-- /platform -->
<!-- platform:web -->
  - Use the View Transitions API for route changes where it's supported (a crossfade, plus shared elements via `view-transition-name` on hero images and titles), and fall back to an instant change.
  - Never block navigation on an animation.
<!-- /platform -->
