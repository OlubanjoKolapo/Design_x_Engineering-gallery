## Rules for the 2D companions

These pieces make the rest of a site feel like it belongs to the 3D scene: the same blocks, flattened.

- **Keep texture away from text.** Put the words on the calm side and fade the pixels out before them (`from` and `reach`). Check at 360px and 390px wide: narrow cards move things around. If they meet, fade from the top or bottom instead, or shorten the reach.
- **Use related colours.** Shift between nearby tones of one colour, plus one rare highlight. Jumping between unrelated colours looks like a stock gradient.
- **Vary the opacity.** Most cells quiet, a few bright. Even opacity looks like a chessboard.
- **Use a fixed seed** per card, so the pattern is the same on every load and on the server and the browser. Never `Math.random()` while rendering.
- **Use it sparingly.** A balance, a featured offer, an empty state, a sign-in header. Keep tables, forms and long lists plain.
- **Keep decoration separate from data.** Decorative texture is `aria-hidden`. When blocks are data (a waffle chart), say the scale ("each block is 1%"), make the total exact, and give the numbers in text too.
- **Motion with a purpose.** Blocks may rise in once when a chart appears. Avoid constant twinkling beside text, and respect reduced motion.
- **Make it yours.** Change the cell shape (square, dot, diamond, bar, plus, or a piece of your logo), what places the cells (a rising profile, your data), the line direction, the colours and the cell size.
