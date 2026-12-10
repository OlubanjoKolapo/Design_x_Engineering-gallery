## Surface: Glassmorphism

Frosted, blurred chrome that lets the content glow through. Use it on **chrome only**.

- **Where glass goes:** the nav or tab bar, a header once it's collapsed or scrolled, sheets, menus, popovers, the create menu and toasts. **Never** on cards in a scrolling list, never stacked glass on glass, and never behind long body text.
- **Recipe:**
  - blur of about 20–30 (radius)
  - a tint layer using the theme surface colour at 55–75% opacity (higher in light mode)
  - a 1 px hairline border at about 10–14% white in dark mode or 8% black in light mode
  - a faint inner top highlight (a 1 px line or a gradient from 6% white to 0)
  - a soft ambient shadow
- **Readability:** text on glass must hit 4.5:1 against the *worst-case* content behind it. Raise the tint until it does.
- **Animate in:** the background opacity goes from 0 to 1 over the `duration.base` token as content scrolls under it, about 24 px after scrolling starts. Don't animate the blur radius itself.
<!-- platform:native -->
- **Implementation:**
  - `expo-blur` (`BlurView`), or `@react-native-community/blur` in bare apps.
  - **Android:** check the installed Expo version's `blurMethod` options. Use the RenderNode-based method on Android 12+ (`dimezisBlurViewSdk31Plus` in recent versions), and fall back to a translucent tint view on older Android.
  - Recent `expo-blur` versions blur a `BlurTargetView` on Android. Follow that pattern.
- Wrap all of this in one `Surface` primitive with `variant="glass"`, so screens never touch the blur APIs directly.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:**
  - `backdrop-filter: blur(24px) saturate(160%)`, plus `-webkit-backdrop-filter`.
  - Use `@supports not (backdrop-filter: blur(1px))` to fall back to a near-opaque tint.
  - Glass on large fixed areas is expensive on low-end devices. Keep the glass area small, and don't put it over video or canvas.
- Wrap all of this in one `Surface` primitive with `variant="glass"`.
<!-- /platform -->
