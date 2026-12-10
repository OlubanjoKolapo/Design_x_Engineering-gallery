## Pack: Lists & cards

- **First-load entrance:** only the first screenful of items fades in and rises by the `distance.enter` value, staggered with the `stagger` token. **Never** animate items that scroll into view later, or recycled cells.
- **Cards:** press scales to the card press value. Cards with quick actions use the long-press lift (as in the Lift treatment, even if another hover style is chosen).
- **Images:** never pop in. Use a placeholder first, then a crossfade (see Shimmer if chosen).
- **Insert, remove and reorder:** new items expand into place and neighbours slide to make room (layout animation). Removed items fade and collapse. The swipe-to-delete gesture follows the finger, then commits or springs back.
- **Pull to refresh:** the indicator follows the pull distance with resistance and snaps when released. Use a custom indicator if Delight is chosen.
- **Empty and error states:** the illustration and text fade in with a small rise. The retry button uses press feedback. Nothing loops.
<!-- platform:native -->
- **Implementation:** use Reanimated `entering` and `exiting` and `LinearTransition` on FlashList or FlatList items. Disable them on recycled cells: track "has animated" per key, and don't animate cells beyond the first screen. Swipe actions use Gesture Handler `Swipeable` or a custom `Gesture.Pan()`.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** use Motion `AnimatePresence` and `layout` for insert, remove and reorder, and IntersectionObserver for the first-screen entrance. Keep `content-visibility: auto` on long lists so off-screen items cost nothing.
<!-- /platform -->
