/**
 * Block World 2D: a 100-block allocation chart. Each block is exactly 1%, and the total is always 100.
 * Returns HTML, so it works in the browser, on a server and in any framework.
 */
import { allocate } from "./allocate.js";

                                                                           

const esc = (s        ) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Fallback colours when a part has none: steps of the theme's main colour. */
const STEPS = ["var(--bw-mid, #3346d3)", "var(--bw-bright, #8b97ff)", "var(--bw-deep, #1a2690)", "var(--bw-pixel, #d4d8fc)", "var(--bw-muted, #5d6072)"];

export function waffle(parts              , { title = "", cols = 10 }                                    = {})         {
  const counts = allocate(parts.map((p) => p.value), 100);
  const colour = (i        ) => esc(parts[i].colour ?? STEPS[i % STEPS.length]);
  let n = 0;
  const cells = counts
    .flatMap((c, i) => Array.from({ length: c }, () => `<i style="--c:${colour(i)};--n:${n++}"></i>`))
    .join("");
  const summary = parts.map((p, i) => `${p.label} ${counts[i]}%`).join(", ");
  const legend = parts
    .map((p, i) => `<li><i style="--c:${colour(i)}"></i><span>${esc(p.label)}</span><b>${counts[i]}%</b></li>`)
    .join("");
  return `<figure class="bw-waffle">${title ? `<figcaption>${esc(title)} <small>Each block is 1%</small></figcaption>` : ""}<div class="bw-waffle-grid" style="--cols:${cols}" role="img" aria-label="${esc(`${title ? title + ": " : ""}${summary}`)}">${cells}</div><ul class="bw-waffle-key">${legend}</ul></figure>`;
}
