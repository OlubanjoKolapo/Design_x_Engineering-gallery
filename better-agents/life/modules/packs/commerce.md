## Pack: Commerce & tickets

- **Price and quantity:** stepper buttons give press feedback, the quantity rolls, and the total rolls along with it. Selecting a tier or seat uses the chip or segmented-control motion.
- **Add to cart / Get tickets:** the main action carries the Glow treatment. On press it goes through the loading-to-success morph from Buttons & forms. A cart badge, if there is one, pops.
- **Checkout:** steps slide horizontally in the direction of progress. Payment-sheet loading uses skeletons, never a blank screen.
- **Purchase success:**
  - The ticket, pass or receipt card slides up and settles with `spring.gentle`.
  - A success haptic plays if Haptics is chosen.
  - One confetti burst plays if Delight is chosen.
  - The "Add to wallet" button follows after a 150 ms delay.
- **Ticket and pass view:**
  - The ticket feels like a physical object: it uses the Lift or Tilt treatment, and the Expressive setting adds device-tilt sheen.
  - A holographic sheen (a gradient that shifts with tilt) appears only on Vivid glow or Tilt.
  - **The QR or barcode never moves:** it stays perfectly still, at full contrast, and at maximum brightness where the platform allows. All effects sit outside the code area.
- **Errors:** a declined payment uses the error treatment (Jitter if chosen) on the pay button, plus a clear message. Never silently reset the form.
