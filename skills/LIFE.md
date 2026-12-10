# LIFE — Motion & Micro-interaction Layer for City Moshi

> **How to use this file (for the engineer):** put this file at the root of the City Moshi mobile repo as `LIFE.md`. Open Claude Code in the repo, switch to **plan mode**, and say:
> *"Read LIFE.md end to end and run Phase 0. Don't write code until I approve the audit."*

---

## 1. Your role and mission

You are a senior React Native engineer and motion designer with the taste of the teams behind Apple's own apps, Airbnb, Linear and Arc. Your job is to give the City Moshi app **life**.

City Moshi is a social event-ticketing app: think Instagram and an event ticketing app in one.
- **Attendees** use it like a social app: a feed of events, stories, likes, follows, saves, buying tickets and showing them at the door.
- **Organisers** post events, sell tickets, send announcements, send "shouts" to people and post stories.

The design is finished and the build matches Figma. The problem is that the app feels **static**. Nothing responds, nothing glows and nothing flows. The nav bar is basic, buttons don't react, headers don't move and scrolling is the only motion.

You will build **Life**, a small in-house library of motion primitives, tokens and interaction patterns. Then you'll apply it across the app in phases so that every touch feels **smooth like butter**: fluid, physical, quick, and never flashy for the sake of it.

**Design brief in one line:** *clean, calm and premium, with motion that answers every touch. Keep it simple, not a circus.*

---

## 2. What "smooth like butter" means here (non-negotiable principles)

1. **Everything runs on the UI thread.** Use Reanimated shared values, `useAnimatedStyle`, `useAnimatedScrollHandler`, Reanimated CSS transitions and Gesture Handler. Never use React state or the legacy `Animated` API on the JS thread for anything continuous like scroll, drag or press.
2. **Springs, not timers.** Movement uses springs so it can be interrupted and redirected mid-flight without snapping. Use timing curves only for opacity and colour.
3. **Interruptible always.** Tapping a tab while the indicator is still moving must redirect it smoothly. No queued animations and no "wait for it to finish".
4. **Animate only `transform` and `opacity`.** You may also animate shadow or glow opacity, but sparingly. Never animate `width`, `height`, `top` or `fontSize` in hot paths. Use scale and translate instead.
5. **Motion has a job.** Every animation must do one of these: confirm a touch, show where something came from or went, show a change of state, or guide the eye. If it does none of these, cut it.
6. **Fast in, gentle out.** Respond to a press within one frame. Most transitions should finish in 180–350 ms.
7. **Feel, not just see.** Pair key moments with haptics, and keep them restrained.
8. **Respect the user.** Honour Reduce Motion. When it's on, swap movement for quick fades, and stop loops, parallax and particle effects.
9. **Don't change the design.** Layout, spacing, colours, type and copy stay exactly as in Figma. Life adds behaviour, depth and surface materials (glass and glow) on top. Each of those can be switched off.

---

## 3. Phase 0: audit (read only, then STOP and report)

Do not install, upgrade or edit anything in this phase.

1. **Stack check:**
   - Expo managed, Expo prebuild/dev client, or bare React Native?
   - Which React Native version?
   - Is the **New Architecture** enabled?
   - Which versions are installed, if any, of `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` (or `react-native-haptic-feedback`), `expo-blur` (or `@react-native-community/blur`), `expo-glass-effect`, `@shopify/react-native-skia`, `expo-image`, `@shopify/flash-list`, `@gorhom/bottom-sheet`, `lottie-react-native`?
   - Navigation: `expo-router` or React Navigation, and which version? Is the tab bar custom or the default?
   - Styling system: StyleSheet, NativeWind, Tamagui, Restyle, or something else? Where do the theme tokens (colours, radii, spacing, fonts) live?
2. **Inventory:** list every screen and every reusable component that a user touches or sees move. At minimum, cover:
   - the tab bar and the Create button
   - headers
   - buttons
   - event cards
   - the feed list
   - the story tray and story viewer
   - the event detail page
   - the ticket purchase flow
   - the ticket/QR view
   - profile
   - follow, like and save actions
   - announcements and shouts
   - sheets and modals
   - inputs and forms
   - toasts and alerts
   - empty, loading and error states
3. **Report back** with a table of: component or screen · file path · how it behaves today · the Life treatment you propose (from §6) · effort (S/M/L) · risk.
4. **Flag blockers:**
   - **Reanimated 4 only runs on the New Architecture.** If the app is on the old architecture, propose either (a) staying on the latest Reanimated 3 and writing Life against APIs both versions share, or (b) a separate migration ticket. Do not migrate without approval.
   - Note anything that would need a native rebuild. Over-the-air (OTA) updates can't ship native changes.

**STOP. Wait for approval before Phase 1.**

---

## 4. Library architecture

Create `src/life/` (or match the repo's conventions) with no app business logic inside it:

```
src/life/
  index.ts                # public exports only
  LifeProvider.tsx        # config context + reduced-motion handling + LIFE_ENABLED kill switch
  tokens/
    motion.ts             # springs, durations, easings, scales, stagger
    depth.ts              # glow and shadow presets, glass presets (read colours from the existing theme)
  hooks/
    usePressMotion.ts     # press-in/out scale + opacity + haptic, returns gesture + animated style
    useHaptic.ts          # one API over the haptics lib, obeys config.haptics
    useLifeConfig.ts
    useScrollChrome.ts    # scroll-driven header collapse / tab bar hide, shared across screens
    useFocusLoop.ts       # runs ambient loops only while the screen is focused and visible
  primitives/
    LifePressable.tsx     # THE base for every tappable thing
    LifeButton.tsx        # primary/secondary/ghost, loading → success morph
    GlowButton.tsx        # accent glow, used sparingly (Create, Get Tickets)
    LifeTabBar.tsx
    LifeHeader.tsx        # large → compact collapsing header
    GlassSurface.tsx      # off | blur | liquid with graceful fallbacks
    Shimmer.tsx           # skeleton loading
    AnimatedNumber.tsx    # rolling counters (likes, tickets, prices)
    FadeInImage.tsx       # placeholder/blurhash → crossfade
    StaggerIn.tsx         # first-screen entrance for lists
    LikeBurst.tsx         # heart pop + small particle burst
    MorphToggle.tsx       # Follow ↔ Following, Save ↔ Saved
    LifeToast.tsx
  lab/
    LifeLab.tsx           # dev-only playground screen (see §7)
  README.md               # how to use each primitive, with do/don't examples
```

Each primitive takes the app's existing styles and children. It wraps the current look rather than replacing it.

---

## 5. Config: the options the product lead picks from

```ts
type LifeConfig = {
  enabled: boolean;                              // kill switch, false = app behaves exactly as today
  intensity: 'subtle' | 'balanced' | 'expressive'; // scales distances, overshoot, particle counts
  personality: 'calm' | 'playful';               // calm = critically damped; playful = a touch of overshoot + wiggle on errors
  glass: 'off' | 'blur' | 'liquid';              // liquid = native iOS Liquid Glass where available, else blur
  glow: 'off' | 'soft' | 'vivid';                // accent glow on hero actions only
  haptics: 'off' | 'light' | 'full';
  sound: 'off' | 'subtle';                       // optional UI ticks on key moments; default off
};

export const defaultLifeConfig: LifeConfig = {
  enabled: true, intensity: 'balanced', personality: 'calm',
  glass: 'blur', glow: 'soft', haptics: 'light', sound: 'off',
};
```

- When the OS has Reduce Motion on, it overrides the config: no translate, scale, parallax, loops or particles. Fades of 150 ms or less are fine.
- When `intensity` is `subtle`, multiply movement distances by about 0.6, use no overshoot and skip ambient loops.
- When it's `expressive`, unlock the "delight" extras marked ✦ in §6.

### Starting motion tokens (tune on a real device)

| Token | Use | Starting value |
|---|---|---|
| `spring.press` | press in/out | damping 18, stiffness 380, mass 0.6 |
| `spring.snappy` | tab indicator, toggles, chips | damping 22, stiffness 300 |
| `spring.gentle` | sheets, headers, cards entering | damping 24, stiffness 170 |
| `spring.bouncy` | playful only: likes, badges | damping 12, stiffness 240 |
| `duration.fast / base / slow` | opacity, colour | 120 / 200 / 320 ms |
| `easing.standard` | timing curves | bezier(0.2, 0, 0, 1) |
| `scale.press` | buttons / cards / icons | 0.96 / 0.98 / 0.90 |
| `stagger` | list entrances | 35 ms per item, max 8 items |

---

## 6. Component specs

### 6.1 Tab bar (highest priority, ship first)
- **Surface:** the bar floats slightly above the bottom safe area with fully rounded corners. It sits on a `GlassSurface`, with a 1 px hairline border, a soft top highlight and a soft ambient shadow. When `glass` is off, use the current solid colour from the theme.
- **Active indicator:** a pill or soft blob behind the active tab that **slides with `spring.snappy`** between tabs. Measure tab positions with `onLayout` into shared values. Never jump.
- **Icons:** the active icon scales from 1 to 1.08 and crossfades from outline to filled (or does a colour change if there's only one icon set). Labels fade and rise 2 px. Inactive icons sit at about 60% opacity.
- **Press:** icon scales to 0.9 on press-in and springs back on release, with a `selection` haptic. Re-tapping the active tab scrolls to top with a small bounce on the icon.
- **Scroll behaviour:** on feed screens, the bar slides down out of view while the user scrolls down with intent, and comes back on any upward scroll or when scrolling stops near the top. Use velocity and a threshold, never every pixel, so it doesn't jitter. It must always be visible at the top of a screen.
- **Badges:** pop in with a little overshoot (from 0.6 to 1.0 scale). Count changes roll using `AnimatedNumber`.
- **Create button (centre):**
  - It's a raised circle with a `GlowButton` accent glow. ✦ When the user is idle on Home, a slow "breathing" glow runs: glow opacity goes from 0.35 to 0.6 and back over about 2.4 s, for 3 cycles at most per session, and stops on scroll or touch.
  - Press: scale to 0.9, the glow flares briefly and there's a `medium` haptic.
  - The `+` rotates 45° into a `×`, and a create menu opens (Event · Story · Announcement · Shout). The options spring up from the button in a short fan or a stack, with a 30 ms stagger, over a backdrop that fades in with blur or dim.
  - Closing plays the same animation in reverse.

### 6.2 Headers
- **Large title → compact:** as content scrolls, the large title scales and translates into the compact bar title. Animate the transform, not the font size. The header background fades from transparent to `GlassSurface` after about 24 px of scroll, and a hairline divider fades in.
- **Header icon buttons** use `LifePressable` with `scale.press` set to the icon value.
- **Event detail hero:**
  - The cover image is **stretchy**: pulling down zooms it, anchored at the top.
  - Scrolling up moves it with parallax at about 0.5× speed and dims it slightly.
  - The title and the CTA bar take over once the hero has scrolled away.
  - A sticky "Get tickets" bar slides up once the in-page CTA leaves the screen.

### 6.3 Buttons (`LifePressable` / `LifeButton` / `GlowButton`)
- **Every tappable element** in the app should end up on `LifePressable`, which gives:
  - scale and a slight opacity change on press-in, released with a spring
  - an optional haptic
  - cancel on drag-out, and no accidental press while scrolling
  - correct `accessibilityRole`, `accessibilityState` and touch targets of 44 pt or more
- **Loading → success morph:** the label fades out and the button contracts into a circle with a spinner. On success it shows a checkmark that draws in, with a `success` haptic, then the button returns to its normal shape. On error the button shakes (that's the "jitter", used only for errors) with an `error` haptic.
- **Glow:** only on the main action of a screen, such as Create, Get Tickets or Publish event.
  - Build it with the accent colour from the theme. Use React Native's `boxShadow` (RN 0.76+, New Architecture) where it's available. Otherwise use iOS shadow props, an Android elevation fallback, or a Skia blur if Skia is already installed.
  - ✦ When a primary CTA first appears, a single shimmer sweeps across it. Never loop it.
- **Disabled state:** the button dims and its press animation turns off. No haptic.

### 6.4 Feed, lists and cards
- **Entrance:** the first screenful of items fades in and rises 8 px with the token stagger. **Never** animate recycled cells on later scrolls, so be careful with FlashList recycling.
- **Cards:** scale to 0.98 on press. A long-press lifts the card slightly (scale 1.02 with a deeper shadow) before opening a quick-actions sheet.
- **Images:** show a placeholder or blurhash first, then crossfade in over about 200 ms (`expo-image` `transition` if it's used). Never pop in.
- **Loading:** replace spinners with `Shimmer` skeletons that match the card layout. The shimmer sweeps slowly, about 1.2 s per pass.
- **Pull to refresh:** ✦ a custom indicator, such as the City Moshi mark filling up with pull distance, with a `light` haptic when it passes the trigger point.
- **Empty states:** the illustration gently fades and scales in. Nothing loops.

### 6.5 Social moments
- **Like:**
  - Tapping the heart pops it (scale 0.8, then 1.15, then 1.0) as it fills, with a `light` haptic.
  - ✦ A small particle burst of 6–10 dots in the accent colour plays.
  - Double-tapping media shows a large heart at the tap point that pops and fades out.
  - The count rolls.
- **Follow ↔ Following:** a width morph using a scale/clip approach or a layout transition, a label crossfade and a colour change.
- **Save / bookmark:** the icon fills with a small bounce.
- **Stories:**
  - Unseen stories have a gradient ring. ✦ The ring rotates very slowly (about 20 s per turn) only while it's on screen.
  - Tapping an avatar opens the viewer, which zooms out of the avatar's position.
  - Progress bars fill smoothly. Press and hold pauses; the UI fades out while paused.
  - Swiping down to dismiss is interactive: the story follows the finger, shrinks and rounds its corners, then springs back or closes.
- **Organiser announcement / shout:** on send, the send icon flies off (translate and fade), a `success` haptic plays and a toast confirms "Sent to N people" with a rolling number.

### 6.6 Tickets and checkout
- **Quantity stepper:** +/− buttons react to presses, the number rolls up or down, and the total price rolls.
- **Purchase success:**
  - The ticket card slides up and settles with `spring.gentle`, with a `success` haptic.
  - ✦ A short, tasteful confetti burst plays once, for under 1.2 s.
- **Ticket / QR view:**
  - The ticket feels like a physical object.
  - ✦ An `expressive`-only holographic sheen moves across the ticket with device tilt (use the gyroscope, clamp it, and stop it when the screen isn't focused).
  - The QR code itself stays perfectly still and high-contrast. Never animate the QR.

### 6.7 Sheets, modals, toasts and navigation
- **Sheets:** rubber-band past their limits and snap with `spring.gentle`. The backdrop fades in using a blur or a dim, depending on the `glass` setting. If `@gorhom/bottom-sheet` exists, configure it; don't rebuild it.
- **Toasts:** drop in from the top with a spring, can be swiped away and dismiss themselves automatically. Their style (success, info or error) matches the haptic that plays with them.
- **Screen transitions:** keep native stack transitions, which already feel right. Switching tabs gets a subtle content crossfade of about 120 ms.
  - Shared-element transitions are allowed only where they're stable on both platforms. Reanimated's shared transitions may still be experimental, so verify that before using them and flag the risk.

### 6.8 Inputs and forms
- **Focus:** the border or glow animates in and the label floats up.
- **Errors:** the field shakes once (playful personality: 3 short wiggles; calm: 1), the error text slides down and an `error` haptic plays.
- **Toggles, chips and segmented controls:** the thumb or indicator slides with `spring.snappy` and a `selection` haptic.

---

## 7. Life Lab (dev-only playground)

Build a hidden screen reachable only in dev builds, through a long-press on the version number or a dev menu item. It should show every primitive live, with controls for every `LifeConfig` option at the top.

This is how the product lead will **choose** the final settings: glass on or off, glow strength, intensity and personality. Include an "A/B" switch that toggles `enabled` so before and after can be compared instantly.

---

## 8. Glass rules
- `GlassSurface` modes:
  - `off`: a solid colour from the theme.
  - `blur`: `expo-blur` (or the community blur package in bare React Native). On Android, use the most capable blur method that the installed version supports. Fall back to a translucent tint on older Android versions, and check the current Expo docs for the method names.
  - `liquid`: `expo-glass-effect`, only when `isLiquidGlassAvailable()` is true (iOS 26+). Everything else falls back to `blur`.
- Use glass **only on chrome**: the tab bar, the collapsed header, sheets, the create menu and toasts. Never put glass on cards in a scrolling list, and never stack glass on glass.
- Always keep text on glass readable at 4.5:1 or better. Add a tint layer if needed.

## 9. Haptics map (when `haptics` isn't `off`)
| Moment | Haptic |
|---|---|
| tab change, toggle, chip, picker tick | selection |
| like, save, pull-to-refresh trigger | light impact |
| Create press, long-press lift | medium impact |
| purchase / publish / send success | notification success |
| form error, failed action | notification error |

`light` mode keeps selection, success and error only. Never use haptics while scrolling, or more than once per gesture.

## 10. Performance budget (must pass before each phase merges)
- 60 fps on a mid/low-end Android device, such as a 3–4 GB RAM phone, **in a release build**, plus 120 fps where ProMotion iPhones allow.
- No dropped frames during a press, a tab switch or a header collapse. Feed scrolling must be no worse than before Life.
- Ambient loops (the breathing glow, the story ring, the ticket sheen) pause when they're off screen, when the app is in the background, or when the screen isn't focused.
- Don't call `setState` from scroll handlers or gesture updates.
- Don't add heavy dependencies without approval. Prefer what's already installed. Lottie is only for a one-off moment if there's no other way.

## 11. Working agreement
- **Phases, each in its own commit or PR:**
  1. Phase 1: the `src/life` foundations, `LifePressable`, the tab bar and Create button, haptics, and Life Lab.
  2. Phase 2: headers, the event hero, feed entrances, image crossfades and skeletons.
  3. Phase 3: social moments (like, follow, save, stories, shouts).
  4. Phase 4: tickets and checkout, sheets, toasts and inputs.
  5. Phase 5: a polish and performance pass, plus the README.
- At the end of each phase, list what changed, which files changed and what to test by hand. I'll record before and after videos on a device.
- Ask before:
  - installing or upgrading any package
  - touching native config
  - changing the navigation structure
  - migrating architecture
- Never change business logic, API calls, data shapes, copy or the Figma layout.
- Run the typecheck, lint and existing tests after every phase, and fix anything you break.
- Wrap everything behind `LifeConfig.enabled` so it can be turned off instantly if anything feels wrong.

## 12. Definition of done
- [ ] Every tappable element responds within one frame, with scale and an optional haptic.
- [ ] The tab bar indicator glides between tabs, can be interrupted, and never jumps.
- [ ] The Create button glows, presses, rotates and opens the create menu smoothly.
- [ ] Headers collapse smoothly, and the event hero stretches and moves with parallax.
- [ ] No spinner remains where a skeleton fits, and no image pops in.
- [ ] Like, follow, save, stories and shouts each have one clear, delightful moment.
- [ ] Reduce Motion is respected everywhere.
- [ ] Life Lab lets each option be toggled live.
- [ ] The performance budget in §10 is met on a low-end Android device in a release build.
- [ ] Setting `enabled: false` makes the app look and behave exactly as it does today.
