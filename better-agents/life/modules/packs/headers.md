## Pack: Headers & scroll

- **Large to compact title:** as content scrolls, the large title scales down and moves into the compact title position (animate the transform, never the font size). The header surface fades in after about 24 px of scroll, along with a hairline divider.
- **Header actions:** icon buttons use the chosen Hover & press treatment, and swap their icon with a quick crossfade (for example, a bookmark filling in).
- **Hero:** detail pages with a cover image get these behaviours:
  - **Stretch:** pulling down past the top scales the image up, anchored at the top. (Native: overscroll. Web: skip this.)
  - **Parallax:** while scrolling up, the image moves at about 0.5× speed and dims slightly.
  - **Hand-off:** the title and actions move into the compact header as the hero leaves the screen.
- **Sticky CTA:** once the main in-page action scrolls off screen, a compact sticky action bar slides up from the bottom (using `spring.gentle`). It slides away again when the original comes back into view.
- **Scroll progress (optional):** on long-form pages, show a 2 px progress line under the header.
<!-- platform:native -->
- **Implementation:** use one `useScrollChrome()` hook built on `useAnimatedScrollHandler`, which exposes `scrollY` and direction as shared values. Every header and tab-bar reaction is derived with `interpolate` and `Extrapolation.CLAMP`.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** prefer CSS scroll-driven animations (`animation-timeline: scroll()` or `view()`) with a fallback to Motion `useScroll` and `useTransform`. Never use scroll listeners that set React state.
<!-- /platform -->
