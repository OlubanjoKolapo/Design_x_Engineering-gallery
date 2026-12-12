Add the Glide highlight to [my sidebar, tabs, floating buttons, section links or date picker: say which].

If GLIDE.md is in this repo, read it first and use its code as written. If it isn't, build from this description.

What it does:
- Hovering a row shows a soft rounded highlight behind it. Moving to another row doesn't fade one out and another in: the same highlight slides there.
- The selected row has its own, slightly stronger highlight. Clicking another row makes it glide over from the old one.

How to build it:
- Use two absolutely positioned pills inside the list, behind the rows. Remove the rows' own hover and selected backgrounds.
- Drive position and size with live springs, not CSS easing, so a pill keeps its velocity when it's redirected halfway. Hover: stiffness 520, damping 40. Selected: stiffness 380, damping 34. Mass 1.
- When the pointer enters the list, the hover pill appears in place and fades in over 180 ms. It only slides between rows. When the pointer leaves, it fades out where it is.
- Over headings and gaps, the hover pill waits on the last row.
- Take the selected row from aria-current, aria-selected or aria-pressed, so clicks, the keyboard and routing all move it.
- A "row" can be a tab, a button, a link or a day. The pills animate x, y, width and height, so the same code works in every direction.
- For section links, clicking a link selects it straight away. Ignore scroll updates until the page reaches that section, so the pill doesn't stop at every section on the way.
- Ignore touch for hover. Under reduced motion, move the pills instantly. Keep a visible focus ring.
- The pills stay on their rows when the list scrolls, resizes or collapses.

Use my existing colours and corner radius, and don't change anything else about the component. When you're done, tell me which files changed and how to try it.
