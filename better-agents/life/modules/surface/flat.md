## Surface: Flat

Solid surfaces, no blur. Depth comes from a little elevation, hairlines and motion, not from materials.

- Use the existing theme's surface colours exactly. Don't add translucency.
- **Depth scale:** level 0 (page) → level 1 (cards: 1 px hairline at about 8% contrast, with no shadow or a very faint one) → level 2 (floating chrome such as the nav bar, menus and sheets: a soft ambient shadow, roughly y 8, blur 24, 12% black) → level 3 (modals: a deeper shadow plus a dimmed backdrop at 40–60%).
- Floating chrome (the tab bar, a sticky header after scroll) gets level 2. A hairline fades in when content scrolls under it.
- Changes of state animate colour and shadow strength (opacity), never the shadow's geometry during scroll.
- Dark mode: lift surfaces by lightening them (+4–8% luminance per level), not by adding shadows.
