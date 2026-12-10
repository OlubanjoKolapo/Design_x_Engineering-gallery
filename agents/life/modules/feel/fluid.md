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

<!-- platform:native -->
In Reanimated, pass a spring as `withSpring(value, spring.press)` and a timing as `withTiming(value, { duration: duration.base, easing: Easing.bezier(...) })`.
<!-- /platform -->
<!-- platform:web -->
In Motion, pass a spring as `transition={{ type: 'spring', ...spring.press }}`. Mirror the durations and easing as CSS variables (`--life-dur-base`, `--life-ease`), and export a `linear()` easing generated from each spring for CSS-only transitions.
<!-- /platform -->

Under Reduce Motion, every spring becomes a `duration.fast` opacity fade and distances become 0.
