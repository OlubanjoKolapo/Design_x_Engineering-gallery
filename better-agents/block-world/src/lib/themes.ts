/**
 * Block World presets. Each is one object: spread it into createBlockWorld (or pass it to <BlockWorld theme>)
 * and the 2D companions pick up the same colours through CSS variables (see themeStyle).
 * Copy one and change it: these are starting points, not a brand.
 */
import type { Theme } from "./types";

/** Calm white with blue blocks. Unhurried, clean, product-page friendly. */
export const paper: Theme = {
  name: "Paper",
  background: "#fbfbf9",
  palette: ["#3346d3", "#8792f2", "#eceefc"],
  roughness: 0.45,
  environment: 0.55,
  light: 2.6,
  shadow: { colour: "#1b2266", opacity: 0.16 },
  bevel: 0.16,
  stagger: 0.55,
  speed: 6,
  arc: 1,
  wave: 0.04,
  ui: { ink: "#12142a", muted: "#5d6072", paper: "#fbfbf9", deep: "#1a2690", mid: "#3346d3", bright: "#8b97ff", pixel: "#d4d8fc", hot: "#ffffff", line: "rgba(255,255,255,.22)" },
};

/** Dark, with blocks that glow. For launches, night modes and anything that should feel electric. */
export const night: Theme = {
  name: "Night",
  background: "#07080b",
  palette: ["#232736", "#6ff0cc", "#d9fff4"],
  glow: [0, 0.9, 1.6],
  roughness: 0.35,
  metalness: 0.2,
  environment: 0.3,
  light: 1.5,
  shadow: { colour: "#000000", opacity: 0.55 },
  bevel: 0.18,
  stagger: 0.6,
  speed: 6,
  arc: 1.1,
  wave: 0.05,
  ui: { ink: "#eef3f1", muted: "#8b948f", paper: "#07080b", deep: "#07080b", mid: "#10231e", bright: "#1f5b4b", pixel: "#6ff0cc", hot: "#d9fff4", line: "rgba(111,240,204,.16)" },
};

/** Warm paper and a single red. Slow, loose and printed-looking: magazines, studios, portfolios. */
export const editorial: Theme = {
  name: "Editorial",
  background: "#efe8dc",
  palette: ["#f7f2e8", "#d9caae", "#c2452d"],
  roughness: 0.82,
  environment: 0.7,
  light: 2.2,
  shadow: { colour: "#4a3420", opacity: 0.2 },
  bevel: 0.08,
  stagger: 0.8,
  speed: 4.5,
  arc: 0.6,
  wave: 0.02,
  ui: { ink: "#2a2118", muted: "#76695a", paper: "#efe8dc", deep: "#8e2e1d", mid: "#c2452d", bright: "#e7a27a", pixel: "#f4d9c4", hot: "#fff6ea", line: "rgba(255,246,234,.2)" },
};

/** Dense and quick: many small blocks, tight timing. For dashboards, data stories and maps. */
export const terrain: Theme = {
  name: "Terrain",
  background: "#0f1512",
  palette: ["#2f4a3c", "#89b38a", "#f0d46a"],
  glow: [0, 0.04, 0.6],
  roughness: 0.6,
  environment: 0.45,
  light: 2,
  shadow: { colour: "#000000", opacity: 0.45 },
  bevel: 0.1,
  stagger: 0.3,
  speed: 8,
  arc: 0.4,
  wave: 0.02,
  ui: { ink: "#e8efe6", muted: "#8a988c", paper: "#0f1512", deep: "#0f1512", mid: "#1d3027", bright: "#3d6b52", pixel: "#89b38a", hot: "#f0d46a", line: "rgba(137,179,138,.16)" },
};

export const themes = { paper, night, editorial, terrain };

/** CSS variables for the 2D companions (PixelCard, PixelChart, Waffle, BlockButton). Put them on any wrapper. */
export function themeStyle(theme: Theme): Record<string, string> {
  return Object.fromEntries(Object.entries(theme.ui ?? {}).map(([k, v]) => [`--bw-${k}`, v]));
}
