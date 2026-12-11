## How it works

1. **One mesh, thousands of blocks.** Every block is an instance of one rounded box (`RoundedBoxGeometry`, with vertices merged so corners are shaded once). They are all drawn in a single draw call with a `MeshStandardMaterial` changed through `onBeforeCompile`.
2. **Shapes live in a texture.** Each shape (a *formation*) is a list of blocks, `[x, y, z, size, colour?, tall?]`. All formations are packed into one float `DataTexture`: three rows of texels per formation (position and size, colour and glow, height). The vertex shader reads its own block with `texelFetch` and `gl_InstanceID`.
3. **One number moves everything.** The *stage* says where you are: `2.4` means 40% of the way from formation 2 to formation 3. The shader blends the two. Every block has its own random seed, so blocks set off at slightly different moments, lift, drift and turn on the way. That is what makes shapes **build** and **fold** instead of sliding as one piece.
4. **Scroll drives the stage.** Page sections name the shape they show. As the next section rises into view, the stage eases towards it, and the camera and background colour ease with it. Native scrolling is never taken over.
5. **Every shape is framed for you.** Each formation can set a camera direction, the area that must stay visible and a sideways shift to leave room for text, with separate values for tall phone screens. Leave them out and the engine measures the shape and frames it. The shift uses `camera.setViewOffset`, so perspective doesn't change.
6. **Touch.** Holding down presses a dent into the blocks around the pointer's ray. A click or tap sends a ring outwards. The first shape builds itself block by block. HTML labels can be pinned to 3D points.
7. **Light like a product photo.** Soft `RoomEnvironment` reflections, `NeutralToneMapping` to keep your colours true, one key light with soft shadows. The shadow pass runs the same vertex shader (`customDepthMaterial`), so shadows move with the blocks.
8. **Fast and safe by default.**
   - Shadows are redrawn every second frame.
   - The pixel ratio drops if frames stay slow: resolution goes before smoothness.
   - Blocks with size 0 cost almost nothing, so hide blocks buried inside solid shapes.
   - Frustum culling is off, because the shader moves blocks far from where three.js thinks they are.
   - Drawing pauses when the canvas is off screen or the tab is hidden.
   - Reduced motion jumps straight to each shape and stops the idle ripple.
   - Without WebGL2, a fallback shows instead, and the page still works.
   - Everything is freed on `dispose()`.
