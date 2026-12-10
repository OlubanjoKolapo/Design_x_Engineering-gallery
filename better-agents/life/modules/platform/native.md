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
