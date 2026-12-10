## Platform: Web (React)

### Stack checks (Phase 0)
- Framework and router: Next.js (App or Pages Router), Vite, Remix, Astro islands or something else? Which React version? Is there SSR or React Server Components?
- Animation: is `motion` (formerly Framer Motion), GSAP, `@react-spring/web`, `react-aria`, Radix or Headless UI already installed?
- Styling: Tailwind, CSS Modules, vanilla-extract, styled-components, or something else? Where do the design tokens live (CSS variables, a Tailwind config, a theme object)?
- Which browsers do you need to support? Check `backdrop-filter`, the View Transitions API, scroll-driven animations (`animation-timeline`) and CSS `linear()` easing against them.

### Engine rules
- **Pure CSS first.** Use CSS transitions, `@keyframes`, scroll-driven animations and the View Transitions API wherever they do the job. They run on the compositor and cost nothing in JavaScript.
- **Motion for physics.** Use `motion` (`motion/react`) when you need springs, gestures, layout animation, shared elements (`layoutId`) or pointer-follow. Drive pointer and scroll effects with `useMotionValue`, `useSpring` and `useTransform`, never with React state.
- Springs use `transition={{ type: 'spring', stiffness, damping, mass }}` with the values from the Motion feel section. Where pure CSS needs a spring, generate a `linear()` easing from the same values.
- Respect `prefers-reduced-motion` in CSS (`@media (prefers-reduced-motion: reduce)`) and in JS (`useReducedMotion()` from Motion).
- Hover effects go inside `@media (hover: hover) and (pointer: fine)` only. Touch devices get press feedback instead.
- Keep everything SSR-safe: no `window` access during render, and animations that start only after hydration.

### Library layout
Create `src/life/` (or match the repo's conventions):

```
src/life/
  index.ts
  LifeProvider.tsx      # selection + reduced motion + LIFE_ENABLED kill switch
  tokens/motion.ts      # springs, durations, easings (+ CSS variables in life.css)
  tokens/depth.ts       # surface, glow and shadow presets from the existing tokens
  life.css              # CSS custom properties, keyframes, utilities
  hooks/                # usePressMotion, usePointer, useScrollChrome, useInView loop gate
  primitives/           # Pressable, Button, Surface, plus whatever the chosen packs need
  lab/LifeLab.tsx       # dev-only route (see Life Lab)
  README.md
```

`Pressable` is the base for every clickable element. It uses real `<button>` and `<a>` elements, keeps a visible `:focus-visible` ring, and gives press feedback for both pointer and keyboard (Space and Enter).

### Performance budget
- 60 fps (120 fps on high-refresh displays) on a mid-range Android phone in Chrome and on a 2019-era laptop. Check with the DevTools Performance panel at 4× CPU throttling.
- Interaction to Next Paint (INP) under 200 ms. Animations must not cause layout shift (CLS).
- Use `will-change` only while an element is animating, then remove it.
- Lazy-load heavy effects (WebGL, large SVG filters), and gate loops with IntersectionObserver and `document.visibilityState`.
- Keep the bundle lean: import Motion features selectively (`LazyMotion` or `m`) where the bundle size matters.
