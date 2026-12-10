## Motion feel: Playful

Bouncy and warm. Springs overshoot and wobble back, and errors get a little wiggle.

- Under-damped (ratio about 0.55): visible overshoot on enter, press release and toggles.
- Big moments (like, purchase, publish) may squash and stretch slightly.
- Best for social, youth, games and celebration moments. Keep text and data screens calmer.

### Tokens (starting values: tune on a real device)

Put these in `tokens/motion.ts`. Every animation in the product reads from these tokens, and none uses its own numbers.

| Token | Use | Value |
|---|---|---|
| `spring.press` | press in/out | stiffness 420, damping 17, mass 0.6 |
| `spring.snappy` | indicators, toggles, chips, tabs | stiffness 320, damping 20, mass 1 |
| `spring.gentle` | sheets, headers, entering content | stiffness 200, damping 16, mass 1 |
| `spring.emphasis` | likes, badges, success moments | stiffness 260, damping 11, mass 1 |
| `duration.fast / base / slow` | opacity, colour | 120 / 220 / 340 ms |
| `easing.standard` | timing curves | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| `scale.press` | buttons / cards / icons | 0.94 / 0.97 / 0.86 |
| `distance.enter` | entrance translate | 12 px |
| `stagger` | list entrances | 40 ms per item, max 8 items |
| `error` | invalid input | 3 quick wiggles that decay (amplitude 8 → 2 px) |

<!-- platform:native -->
In Reanimated, pass a spring as `withSpring(value, spring.press)` and a timing as `withTiming(value, { duration: duration.base, easing: Easing.bezier(...) })`.
<!-- /platform -->
<!-- platform:web -->
In Motion, pass a spring as `transition={{ type: 'spring', ...spring.press }}`. Mirror the durations and easing as CSS variables (`--life-dur-base`, `--life-ease`), and export a `linear()` easing generated from each spring for CSS-only transitions.
<!-- /platform -->

Under Reduce Motion, every spring becomes a `duration.fast` opacity fade and distances become 0.
