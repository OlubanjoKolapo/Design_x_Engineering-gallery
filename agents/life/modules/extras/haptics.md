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
