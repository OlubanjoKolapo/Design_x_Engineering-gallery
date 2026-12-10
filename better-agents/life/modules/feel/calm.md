## Motion feel: Calm

Slow, quiet and editorial. Mostly fades and small drifts. It feels expensive.

- Low-stiffness, critically damped springs. Things drift into place rather than move.
- Prefer opacity and small translations (4–8 px) over scale. Press feedback is a gentle dim more than a squeeze.
- Best for premium, hospitality, fashion and content-led products.

### Tokens (starting values: tune on a real device)

Put these in `tokens/motion.ts`. Every animation in the product reads from these tokens, and none uses its own numbers.

| Token | Use | Value |
|---|---|---|
| `spring.press` | press in/out | stiffness 300, damping 31, mass 0.8 |
| `spring.snappy` | indicators, toggles, chips, tabs | stiffness 180, damping 27, mass 1 |
| `spring.gentle` | sheets, headers, entering content | stiffness 110, damping 21, mass 1 |
| `spring.emphasis` | likes, badges, success moments | stiffness 180, damping 27, mass 1 |
| `duration.fast / base / slow` | opacity, colour | 160 / 280 / 450 ms |
| `easing.standard` | timing curves | `cubic-bezier(0.25, 0.1, 0.25, 1)` |
| `scale.press` | buttons / cards / icons | 0.98 / 0.99 / 0.95 |
| `distance.enter` | entrance translate | 6 px |
| `stagger` | list entrances | 50 ms per item, max 6 items |
| `error` | invalid input | no shake: a red border and message fade in instead |

<!-- platform:native -->
In Reanimated, pass a spring as `withSpring(value, spring.press)` and a timing as `withTiming(value, { duration: duration.base, easing: Easing.bezier(...) })`.
<!-- /platform -->
<!-- platform:web -->
In Motion, pass a spring as `transition={{ type: 'spring', ...spring.press }}`. Mirror the durations and easing as CSS variables (`--life-dur-base`, `--life-ease`), and export a `linear()` easing generated from each spring for CSS-only transitions.
<!-- /platform -->

Under Reduce Motion, every spring becomes a `duration.fast` opacity fade and distances become 0.
