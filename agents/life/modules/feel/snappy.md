## Motion feel: Snappy

Quick and precise. Critically damped springs that arrive and stop, like a pro tool.

- Critically damped (ratio 1.0): fast arrival, zero overshoot.
- Shorter distances and quicker fades. Motion confirms, it never performs.
- Best for dense, productivity-style or utility screens.

### Tokens (starting values: tune on a real device)

Put these in `tokens/motion.ts`. Every animation in the product reads from these tokens, and none uses its own numbers.

| Token | Use | Value |
|---|---|---|
| `spring.press` | press in/out | stiffness 600, damping 35, mass 0.5 |
| `spring.snappy` | indicators, toggles, chips, tabs | stiffness 500, damping 45, mass 1 |
| `spring.gentle` | sheets, headers, entering content | stiffness 320, damping 36, mass 1 |
| `spring.emphasis` | likes, badges, success moments | stiffness 500, damping 45, mass 1 |
| `duration.fast / base / slow` | opacity, colour | 90 / 150 / 240 ms |
| `easing.standard` | timing curves | `cubic-bezier(0.3, 0, 0, 1)` |
| `scale.press` | buttons / cards / icons | 0.97 / 0.985 / 0.92 |
| `distance.enter` | entrance translate | 6 px |
| `stagger` | list entrances | 25 ms per item, max 6 items |
| `error` | invalid input | 1 tight shake (amplitude 4 px) |

<!-- platform:native -->
In Reanimated, pass a spring as `withSpring(value, spring.press)` and a timing as `withTiming(value, { duration: duration.base, easing: Easing.bezier(...) })`.
<!-- /platform -->
<!-- platform:web -->
In Motion, pass a spring as `transition={{ type: 'spring', ...spring.press }}`. Mirror the durations and easing as CSS variables (`--life-dur-base`, `--life-ease`), and export a `linear()` easing generated from each spring for CSS-only transitions.
<!-- /platform -->

Under Reduce Motion, every spring becomes a `duration.fast` opacity fade and distances become 0.
