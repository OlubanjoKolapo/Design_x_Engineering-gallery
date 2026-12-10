## Extra: Shimmer

Replace spinners with skeletons that match the real layout, so content seems to arrive instead of load.

- **Skeleton blocks** mirror the real component: the same radii and sizes, with text lines at 60–90% width. Use the surface colour lifted or lowered by about 4–6%.
- **The shimmer** is a soft diagonal highlight that sweeps across all the skeletons in sync, about 1.2 s per pass with a 0.4 s pause between passes.
- **Hand-off:** when data arrives, the content cross-fades over the skeleton (using `duration.base`). Never let it pop in.
- **Images:** show a placeholder (a blurhash or the dominant colour), then cross-fade the real image in over about 200 ms. Never pop in.
- Only show skeletons when loading takes longer than about 300 ms. Below that, show nothing, to avoid a flash.
- **Reduce Motion:** keep static skeletons with no sweep.
<!-- platform:native -->
- **Implementation:** use one `Shimmer` component driven by a single shared value (so everything stays in sync), and the `transition` prop of `expo-image` for image fades.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** use a CSS `linear-gradient` background with an animated `background-position` on a pseudo-element, shared through a CSS variable so all skeletons sync.
<!-- /platform -->
