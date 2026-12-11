## Rules for a good block world

**Give the blocks a reason.** Before you build, finish this sentence: "The blocks show ___, and people can ___." Good answers: your logo assembling, real numbers at real scale, places on a map, a product's parts. If the answer is only "it looks cool", use a still image.

**Set up the scene**

- Keep all words in HTML, not in the canvas. They stay sharp, searchable and readable by screen readers. Give each section its own area for text and shift the shape away from it with `side`.
- Frame by size, not by guesswork: give each formation the width and height that must stay visible (`fit`), or let the engine measure it. Check tall phone screens separately (`phone`).
- Keep your colours true: compare a screenshot with your real colour values. `NeutralToneMapping` is on by default for this reason.
- One strong moment at a time. The blocks should support the main message and button, not compete with them.

**Connect it to scrolling**

- One canvas for the whole story, in a sticky stage behind tall HTML sections whose words stay put while the shape holds. Make the stage sticky, not fixed, so it scrolls away with the last scene and never sits under the rest of the page.
- Each section needs a hold: a stretch where nothing changes, so people can read.
- Fade the old words before the next shape competes with them (`[data-words]` does this).
- Measure section positions when the page loads or resizes, not on every scroll.
- If the page loads part-way down, go straight to the right shape.
- Never take over scrolling: no scroll-jacking, and leave touch scrolling alone.
- Pinned labels must hide when their shape isn't showing, and when the canvas stops.

**Performance**

- Load three.js only in the browser, after the page is interactive. The headline and main button must show before it.
- Cap the pixel ratio around 1.5 on phones and 1.75 on desktops. If frames are slow, lower resolution before frame rate.
- Keep the block count honest: 2,000 to 6,000 blocks suit most pages. Hide blocks nobody can see (size 0).
- Stop drawing when the canvas is off screen or the tab is hidden.
- Check the frame rate on a real graphics chip while scrolling, not only at rest. Software rendering can report 60 fps for a blank canvas.

**Accessibility and fallbacks**

- The canvas is decorative: `aria-hidden`. Everything it shows must also be said in the HTML.
- Reduced motion: shapes change instantly, nothing drifts or ripples, and all content stays available.
- Pointer effects (press, ripple, parallax) are extras. Nothing important may depend on them.
- Without WebGL2, show a designed still image (a screenshot of your first shape is fine), never an empty box.

**Lessons learned building it**

- Keep a line break between your shader code and three.js's: its code starts with `#` lines that must begin on a new line.
- Custom vertex movement needs a matching `customDepthMaterial`, or shadows stay where the blocks used to be.
- Remove unused texture coordinates and call `mergeVertices` so each corner is shaded once.
- Turn off frustum culling on the mesh, or blocks vanish when the shader moves them.
- Updating shadows every second frame saves a lot. Check fast movement for lag.
