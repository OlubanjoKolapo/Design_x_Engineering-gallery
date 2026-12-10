# LIFE — Motion & Micro-interaction Brief

> **How to use this file:** put it at the root of your repo as `LIFE.md`. Open your coding agent (Claude Code, Cursor or Codex) in **plan mode** and say:
> *"Read LIFE.md end to end and run Phase 0. Don't write code until I approve the audit."*

**Your Life configuration**

- **Platform:** React Native
- **Motion feel:** Fluid
- **Surface:** Glassmorphism
- **Glow:** Soft
- **Hover & press:** Lift
- **Extras:** Haptics, Delight, Shimmer, Jitter
- **Component packs:** Navigation, Headers & scroll, Buttons & forms, Lists & cards, Social, Commerce & tickets, Overlays

```ts
export const lifeSelection = { platform: 'native', feel: 'fluid', surface: 'glass', glow: 'soft', interaction: 'lift', extras: ['haptics', 'delight', 'shimmer', 'shake'], packs: ['navigation', 'headers', 'buttons-forms', 'lists', 'social', 'commerce', 'overlays'] } as const;
```

## 1. Your role and mission

You are a senior product engineer and motion designer with the taste of the teams behind Apple's own apps, Linear, Arc and Airbnb. Your job is to give this product **life**.

**About the product:** City Moshi is a social event-ticketing app: Instagram plus event ticketing. Organisers post events, sell tickets, send announcements, shouts and stories; attendees discover events, follow, like, save, buy tickets and show them at the door.

The design is finished and the build already matches it. The problem is that it feels **static**: nothing answers a touch, nothing glows, nothing flows. You will build **Life**, a small in-house library of motion tokens, primitives and interaction patterns, shaped by the configuration above. Then you'll apply it across the product in phases so every interaction feels considered: fluid, physical, quick, and never flashy for the sake of it.

**Design brief in one line:** *clean, calm and premium, with motion that answers every touch. Simple, not a circus.*

## 2. Principles (non-negotiable)

1. **Off the main thread.** Continuous motion (scroll, drag, press, pointer-follow) must never go through React state on every frame. Use the platform's animation engine as set out in the Platform section.
2. **Springs for movement, curves for fades.** Position and scale use springs, so motion can be interrupted and redirected mid-flight. Opacity and colour use short timing curves.
3. **Interruptible always.** Tapping again mid-animation redirects it smoothly. Nothing queues and nothing snaps.
4. **Animate `transform` and `opacity` only** in hot paths. Never animate width, height, top/left or font size during scroll or gesture. Use scale and translate instead.
5. **Motion has a job.** Every animation either confirms a touch, shows where something came from or went, shows a change of state, or guides the eye. If it does none of these, cut it.
6. **Fast in, gentle out.** Respond within one frame. Most transitions finish in 150–350 ms.
7. **Respect the user.** Honour the OS Reduce Motion setting everywhere: swap movement for quick fades, and stop loops, parallax and particles.
8. **Don't redesign.** Layout, spacing, colours, type and copy stay exactly as designed. Life adds behaviour, depth and surface materials on top, and every addition can be switched off.
9. **Reuse before you add.** Prefer libraries the project already has. Ask before adding or upgrading any dependency.

## 3. Phase 0: audit (read only, then STOP and report)

Don't install, upgrade or edit anything in this phase.

1. Run the stack checks in the **Platform** section.
2. **Inventory** every screen and reusable component a user touches or sees move: navigation, headers, buttons, cards, lists, inputs, sheets, modals, toasts, loading, empty and error states, plus anything covered by the chosen component packs.
3. **Report** a table of: component or screen · file path · behaviour today · proposed Life treatment (from the sections below) · effort (S/M/L) · risk.
4. **Flag blockers:** version constraints, native rebuilds, browser support gaps, and anything in this brief that conflicts with the existing design.

**STOP. Wait for approval before Phase 1.**

---

## Platform: React Native

### Stack checks (Phase 0)
- Expo managed, Expo dev client/prebuild, or bare React Native? Which React Native version?
- Is the **New Architecture** on? **Reanimated 4 needs it.** If the app is still on the old architecture, propose either the latest Reanimated 3 using APIs both versions share, or a separate migration ticket. Don't migrate without approval.
- Which of these are installed, and at what versions: `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` or `react-native-haptic-feedback`, `expo-blur` or `@react-native-community/blur`, `expo-glass-effect`, `@shopify/react-native-skia`, `expo-image`, `@shopify/flash-list`, `@gorhom/bottom-sheet`, `lottie-react-native`, `expo-audio`?
- Navigation: `expo-router` or React Navigation, and which version? Is the tab bar custom or the default one?
- Styling: StyleSheet, NativeWind, Tamagui, Restyle, or something else? Where do theme tokens (colours, radii, spacing, fonts) live?
- Can the change ship over the air, or does it need a native rebuild?

### Engine rules
- Use Reanimated shared values with `useAnimatedStyle`, `useAnimatedScrollHandler` and `useAnimatedReaction`, Reanimated CSS transitions and animations for state-driven changes, and Gesture Handler for touches.
- Don't use the legacy `Animated` API, and don't call `setState` from scroll or gesture callbacks.
- Springs use Reanimated `withSpring({ stiffness, damping, mass })` with the values from the Motion feel section.
- Read Reduce Motion with `useReducedMotion()` and through `LifeProvider`.
- Colour glows use React Native's `boxShadow` style (New Architecture, RN 0.76+), which supports coloured, multiple and inset shadows. Otherwise use iOS shadow props with an Android elevation fallback, or Skia if it's already installed.

### Library layout
Create `src/life/` (or match the repo's conventions), with no business logic inside it:

```
src/life/
  index.ts              # public exports only
  LifeProvider.tsx      # selection + reduced motion + LIFE_ENABLED kill switch
  tokens/motion.ts      # springs, durations, easings, scales, stagger (from Motion feel)
  tokens/depth.ts       # surface, glow and shadow presets, read from the existing theme
  hooks/                # usePressMotion, useScrollChrome, useFocusLoop, useLifeConfig (+ useHaptic if chosen)
  primitives/           # LifePressable, LifeButton, Surface, plus whatever the chosen packs need
  lab/LifeLab.tsx       # dev-only playground (see Life Lab)
  README.md
```

`LifePressable` is the base for every tappable element. It gives scale and opacity feedback on press-in with a spring release, cancels when the finger drags out, never fires accidentally while scrolling, keeps `accessibilityRole` and `accessibilityState`, and makes touch targets at least 44 pt.

### Performance budget
- 60 fps on a mid or low-end Android phone (3–4 GB RAM) **in a release build**, and 120 fps on ProMotion iPhones where possible.
- No dropped frames during a press, a tab switch or a header collapse. Lists must scroll no worse than before.
- Ambient loops pause when they're off screen, when the screen isn't focused (`useIsFocused`) and when the app is in the background.

---

## Motion feel: Fluid

Smooth like butter. Soft springs that settle with the faintest give, like a well-damped drawer.

- Movement glides and settles with a barely visible settle (damping ratio about 0.8).
- Nothing snaps and nothing bounces noticeably. Interrupting an animation just redirects it.
- Default choice for consumer and social products.

### Tokens (starting values: tune on a real device)

Put these in `tokens/motion.ts`. Every animation in the product reads from these tokens, and none uses its own numbers.

| Token | Use | Value |
|---|---|---|
| `spring.press` | press in/out | stiffness 420, damping 26, mass 0.6 |
| `spring.snappy` | indicators, toggles, chips, tabs | stiffness 300, damping 28, mass 1 |
| `spring.gentle` | sheets, headers, entering content | stiffness 170, damping 22, mass 1 |
| `spring.emphasis` | likes, badges, success moments | stiffness 260, damping 18, mass 1 |
| `duration.fast / base / slow` | opacity, colour | 120 / 200 / 320 ms |
| `easing.standard` | timing curves | `cubic-bezier(0.2, 0, 0, 1)` |
| `scale.press` | buttons / cards / icons | 0.96 / 0.98 / 0.9 |
| `distance.enter` | entrance translate | 8 px |
| `stagger` | list entrances | 35 ms per item, max 8 items |
| `error` | invalid input | 1 soft shake (amplitude 6 px) |

In Reanimated, pass a spring as `withSpring(value, spring.press)` and a timing as `withTiming(value, { duration: duration.base, easing: Easing.bezier(...) })`.

Under Reduce Motion, every spring becomes a `duration.fast` opacity fade and distances become 0.

---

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
- **Implementation:**
  - `expo-blur` (`BlurView`), or `@react-native-community/blur` in bare apps.
  - **Android:** check the installed Expo version's `blurMethod` options. Use the RenderNode-based method on Android 12+ (`dimezisBlurViewSdk31Plus` in recent versions), and fall back to a translucent tint view on older Android.
  - Recent `expo-blur` versions blur a `BlurTargetView` on Android. Follow that pattern.
- Wrap all of this in one `Surface` primitive with `variant="glass"`, so screens never touch the blur APIs directly.

---

## Glow: Soft

A quiet accent glow, reserved for **the one main action on a screen** (for example Create, Get tickets, Publish or Checkout). Never use it on more than one element at a time.

- **Recipe:** a shadow in the accent colour (y 6, blur 20, accent at 30–35%) sitting under the button. In dark mode, add a faint 1 px accent ring at 25%.
- **On press:** the glow flares briefly (opacity +0.2 and blur +6, then back, with `spring.press`) as the button sinks.
- **On first appearance:** the glow fades in with the button. No idle animation.
- **Disabled:** no glow.
- **Implementation:** use the `boxShadow` style with the accent colour (New Architecture). Otherwise use iOS `shadowColor` set to the accent, and on Android a Skia glow, or an elevation plus a blurred accent view behind the button. Animate only the glow layer's opacity.

---

## Hover & press: Lift

Elements rise toward the user on hover and settle into the surface on press. It feels physical, like picking up a card.

- **Hover (fine pointers only):** move up 2 px (cards up to 4 px) and deepen the shadow (cross-fade a stronger shadow layer from 0 to 1) with `spring.snappy`.
- **Press:** drop back to 0 px, scale to the card or button press token, and fade the deeper shadow out. On release, spring back to the hover or rest state.
- **Long-press (touch):** cards that have quick actions lift instead (scale 1.02 with the deeper shadow) after about 250 ms, then open their actions. Add a haptic if Haptics is chosen.
- **Focus:** the same lift as hover, plus the focus ring.
- On phones, use press and long-press only. Run the long-press lift through Gesture Handler (`Gesture.LongPress()` composed with tap) so scrolling still wins.

---

## Extra: Haptics

Pair key moments with restrained touch feedback. Put it all behind one `useHaptic()` hook with a user setting (`off | light | full`, default `light`).

| Moment | Haptic |
|---|---|
| Tab change, toggle, chip, picker tick, segmented control | selection |
| Like, save, pull-to-refresh trigger point | light impact |
| Main action press (Create, Publish), long-press lift | medium impact |
| Purchase, publish or send success | notification success |
| Form error, failed action | notification error |

- `light` mode keeps only selection, success and error. `full` adds the impacts.
- Never fire haptics during scroll, more than once per gesture, or on disabled controls.
- Use `expo-haptics` (or `react-native-haptic-feedback` in bare apps). On Android, check that the haptics feel right on a mid-range device. Some feel buzzy, so prefer the selection type there.
- On web, haptics don't apply: skip this section.

---

## Extra: Delight

A handful of memorable moments, each played once and tied to an action the user took. Never decorative loops.

- **Like burst:** the heart pops (scale 0.8 → 1.15 → 1.0 with `spring.emphasis`) as it fills, and 6–10 small dots in the accent colour burst outward and fade within about 500 ms. Double-tapping media shows a large heart at the tap point that pops and fades.
- **Rolling numbers:** counts, prices and totals roll digit by digit (each digit slides vertically with `spring.snappy`) instead of snapping. Build one shared `AnimatedNumber` primitive.
- **Success moments:** purchase, publish and first post play a single short confetti burst (under 1.2 s, 30–60 particles, theme colours, falling with gravity) **once per success**. Never on repeated actions.
- **Pull to refresh:** a custom indicator, such as the product mark filling up with pull distance, that snaps to a quick spin when released.
- **Budget:** at most one delight moment per screen at a time. All of them are off under Reduce Motion (they become a simple fade or colour change).
- **Implementation:** draw particles with Reanimated (a few absolutely positioned views) or Skia if it's installed. Avoid Lottie unless there's no other way, and ask first if it isn't installed.

---

## Extra: Shimmer

Replace spinners with skeletons that match the real layout, so content seems to arrive instead of load.

- **Skeleton blocks** mirror the real component: the same radii and sizes, with text lines at 60–90% width. Use the surface colour lifted or lowered by about 4–6%.
- **The shimmer** is a soft diagonal highlight that sweeps across all the skeletons in sync, about 1.2 s per pass with a 0.4 s pause between passes.
- **Hand-off:** when data arrives, the content cross-fades over the skeleton (using `duration.base`). Never let it pop in.
- **Images:** show a placeholder (a blurhash or the dominant colour), then cross-fade the real image in over about 200 ms. Never pop in.
- Only show skeletons when loading takes longer than about 300 ms. Below that, show nothing, to avoid a flash.
- **Reduce Motion:** keep static skeletons with no sweep.
- **Implementation:** use one `Shimmer` component driven by a single shared value (so everything stays in sync), and the `transition` prop of `expo-image` for image fades.

---

## Extra: Jitter (error shake)

A short horizontal shake that says "that didn't work" without words. Use it **only** for errors and blocked actions.

- **Amplitude and count:** use the `error` token from the Motion feel section (for example, 1 soft shake for Fluid or 3 decaying wiggles for Playful). The shake runs on the field or button that failed, never on the whole screen.
- **At the same time:** the border turns to the error colour, and the error message slides down 4 px and fades in. Add the error haptic if Haptics is chosen.
- **Never** shake for validation while the user is still typing. Shake only on submit or blur.
- **Reduce Motion:** no shake. Show the colour and message only.

---

## Pack: Navigation

The nav bar is touched more than anything else in the product. It ships first and it has to be perfect.

### Tab bar
- **Surface:** the bar floats just above the bottom safe area with full rounding, using the chosen Surface treatment, a hairline and soft shadow.
- **Active indicator:** a pill or soft blob behind the active tab that **slides** between tabs with `spring.snappy`. Measure the tab positions with `onLayout` into shared values. It must never jump, and tapping mid-slide redirects it.
- **Icons:** the active icon scales to 1.08 and crossfades from outline to filled. Its label fades in and rises 2 px. Inactive icons sit at about 60% opacity.
- **Press:** the icon scales to the icon press value, then springs back on release (with a selection haptic if Haptics is chosen). Re-tapping the active tab scrolls to the top, and the icon does a tiny bounce.
- **Hide on scroll:** on feed-like screens, the bar slides out of view while the user scrolls down with intent, and comes back on any upward scroll or near the top. Use a velocity and distance threshold, never every pixel. The bar is always visible at the top of a screen.
- **Badges:** they pop in with `spring.emphasis` (scale 0.6 → 1), and count changes roll.

### Create (primary) button
- It's raised with the chosen Glow treatment, and it's the only glowing element in the navigation.
- **Press:** it scales to 0.9, the glow flares, and a medium haptic plays if Haptics is chosen.
- **Open:** the `+` rotates 45° into an `×`. The create options (for example Post, Story or Event) spring out of the button in a short fan or stack with a stagger of about 30 ms, over a backdrop that fades in with blur or dim. Closing plays the same animation in reverse.

---

## Pack: Headers & scroll

- **Large to compact title:** as content scrolls, the large title scales down and moves into the compact title position (animate the transform, never the font size). The header surface fades in after about 24 px of scroll, along with a hairline divider.
- **Header actions:** icon buttons use the chosen Hover & press treatment, and swap their icon with a quick crossfade (for example, a bookmark filling in).
- **Hero:** detail pages with a cover image get these behaviours:
  - **Stretch:** pulling down past the top scales the image up, anchored at the top. (Native: overscroll. Web: skip this.)
  - **Parallax:** while scrolling up, the image moves at about 0.5× speed and dims slightly.
  - **Hand-off:** the title and actions move into the compact header as the hero leaves the screen.
- **Sticky CTA:** once the main in-page action scrolls off screen, a compact sticky action bar slides up from the bottom (using `spring.gentle`). It slides away again when the original comes back into view.
- **Scroll progress (optional):** on long-form pages, show a 2 px progress line under the header.
- **Implementation:** use one `useScrollChrome()` hook built on `useAnimatedScrollHandler`, which exposes `scrollY` and direction as shared values. Every header and tab-bar reaction is derived with `interpolate` and `Extrapolation.CLAMP`.

---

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

---

## Pack: Lists & cards

- **First-load entrance:** only the first screenful of items fades in and rises by the `distance.enter` value, staggered with the `stagger` token. **Never** animate items that scroll into view later, or recycled cells.
- **Cards:** press scales to the card press value. Cards with quick actions use the long-press lift (as in the Lift treatment, even if another hover style is chosen).
- **Images:** never pop in. Use a placeholder first, then a crossfade (see Shimmer if chosen).
- **Insert, remove and reorder:** new items expand into place and neighbours slide to make room (layout animation). Removed items fade and collapse. The swipe-to-delete gesture follows the finger, then commits or springs back.
- **Pull to refresh:** the indicator follows the pull distance with resistance and snaps when released. Use a custom indicator if Delight is chosen.
- **Empty and error states:** the illustration and text fade in with a small rise. The retry button uses press feedback. Nothing loops.
- **Implementation:** use Reanimated `entering` and `exiting` and `LinearTransition` on FlashList or FlatList items. Disable them on recycled cells: track "has animated" per key, and don't animate cells beyond the first screen. Swipe actions use Gesture Handler `Swipeable` or a custom `Gesture.Pan()`.

---

## Pack: Social

- **Like:** the heart fills with a pop (scale 0.8 → 1.15 → 1.0 with `spring.emphasis`), and the count rolls. Add the Delight burst and double-tap heart if Delight is chosen, and a light haptic if Haptics is chosen. Unliking reverses quietly, with no burst.
- **Follow ↔ Following:** the button width morphs smoothly between the two labels while they crossfade, and the colour changes from filled to outlined. Unfollowing asks for confirmation through a small menu, never a jarring alert.
- **Save / bookmark:** the icon fills with a small bounce. A toast with "View" slides in (see Overlays if chosen).
- **Comments:** new comments expand into place (layout animation). Sending a comment moves it from the input into the list.
- **Stories:**
  - **Tray:** unseen stories have a gradient ring. If Vivid glow is chosen, the ring rotates slowly (about 20 s per turn) only while it's on screen. Seen rings fade to grey.
  - **Open:** the viewer zooms out of the avatar's position and size.
  - **Progress:** the bars fill linearly. Press and hold pauses the story and fades the UI out.
  - **Dismiss:** swiping down is interactive. The story follows the finger, scales down and rounds its corners, then either springs back or closes into the avatar.
  - **Next and previous:** a cube or slide transition between users, driven by the gesture.
- **Reactions and quick replies:** the emoji fly up from the tap point and fade (Delight only).

---

## Pack: Commerce & tickets

- **Price and quantity:** stepper buttons give press feedback, the quantity rolls, and the total rolls along with it. Selecting a tier or seat uses the chip or segmented-control motion.
- **Add to cart / Get tickets:** the main action carries the Glow treatment. On press it goes through the loading-to-success morph from Buttons & forms. A cart badge, if there is one, pops.
- **Checkout:** steps slide horizontally in the direction of progress. Payment-sheet loading uses skeletons, never a blank screen.
- **Purchase success:**
  - The ticket, pass or receipt card slides up and settles with `spring.gentle`.
  - A success haptic plays if Haptics is chosen.
  - One confetti burst plays if Delight is chosen.
  - The "Add to wallet" button follows after a 150 ms delay.
- **Ticket and pass view:**
  - The ticket feels like a physical object: it uses the Lift or Tilt treatment, and the Expressive setting adds device-tilt sheen.
  - A holographic sheen (a gradient that shifts with tilt) appears only on Vivid glow or Tilt.
  - **The QR or barcode never moves:** it stays perfectly still, at full contrast, and at maximum brightness where the platform allows. All effects sit outside the code area.
- **Errors:** a declined payment uses the error treatment (Jitter if chosen) on the pay button, plus a clear message. Never silently reset the form.

---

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
  - Keep native stack transitions. Tab switches get a subtle content crossfade of about 120 ms.
  - Shared elements are allowed only where they're stable on both platforms. Verify that Reanimated's shared transitions are production-ready in the installed version before using them, and flag the risk.

---

## Life Lab (dev-only playground)

Build a hidden playground that only exists in development:
- **Native:** reachable through a long-press on the app version or from the dev menu.
- **Web:** a `/life-lab` route that's excluded from production builds.

It shows every primitive and pattern you built, live, with controls at the top for:
- the motion feel
- the surface
- the glow
- the hover and press style
- each extra

An **A/B switch** toggles `LIFE_ENABLED`, so the product lead can compare "static" against "alive" instantly and lock in the final settings. Whatever is chosen in the Lab is the only source of the defaults in `LifeProvider`.

## Accessibility (applies everywhere)

- **Reduce Motion:** no translate, scale, parallax, tilt, loops or particles. Fades of `duration.fast` or shorter are fine. Haptics and sound stay optional.
- **Touch targets** are 44 pt or more. Focus is always visible on web. Roles and states stay correct on every wrapped component.
- Text keeps a contrast of 4.5:1 or more on every surface (glass, neumorphism and clay included), and control boundaries keep 3:1.
- Nothing important is communicated only by motion, glow, sound or haptics.
- Animations never trap or delay input: the user can always tap through an animation that's still running.

## Working agreement

1. **Phase 1:** foundations: `src/life` (tokens, provider, base `Pressable`, the `Surface` primitive) and Life Lab. Then the first chosen pack, which is Navigation if you selected it.
2. **Phase 2 onwards:** one chosen pack per phase, in this order: Navigation → Headers & scroll → Buttons & forms → Lists & cards → Social → Commerce & tickets → Overlays. Skip any pack that wasn't chosen.
3. **Final phase:** a polish and performance pass, plus `src/life/README.md`, which shows every primitive with do and don't examples.

At the end of each phase:
- List what changed, which files changed and what to test by hand. The human will record before and after videos.
- Run typecheck, lint and the existing tests, and fix anything you broke.

Ask before:
- installing or upgrading packages
- touching native config or build settings
- changing the navigation or route structure
- migrating architecture

Never change business logic, API calls, data shapes, copy or the approved layout. Everything sits behind `LIFE_ENABLED`, which defaults to on and can be turned off instantly.

## Definition of done

- [ ] Every tappable or clickable element responds within one frame through the base `Pressable`.
- [ ] Only the chosen surface, glow, hover and press style, and extras exist, with no leftovers from options that weren't chosen.
- [ ] Every chosen pack's behaviours are implemented and visible in Life Lab.
- [ ] No spinner remains where a skeleton fits, and no image pops in (if Shimmer was chosen).
- [ ] Reduce Motion is respected everywhere, and accessibility checks pass.
- [ ] The Platform performance budget is met on a low-end device in a production build.
- [ ] Setting `LIFE_ENABLED=false` makes the product look and behave exactly as it did before Life.
