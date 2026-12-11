"use client";
/**
 * Example page in the Terrain preset: dense, quick, for data stories.
 * Three scenes: a height map, a bar chart, a 3D waffle. The numbers below are made up: replace them with yours,
 * and say in the text what one block means.
 * Use it in a page:  import TerrainWorld from "@/components/block-world/examples/terrain-world";  →  <TerrainWorld />
 */
import { BlockWorld, BlockScene, BlockPin } from "@/components/block-world/block-world";
import { terrain } from "@/lib/block-world/themes";
import { fromData } from "@/lib/block-world/from-data";
import type { Formation } from "@/lib/block-world/types";

// Made-up sample data. A height map is rows of numbers; bars and waffles are lists.
const HEIGHTS = Array.from({ length: 30 }, (_, y) => Array.from({ length: 30 }, (_, x) => Math.sin(x / 5) * Math.cos(y / 6) + Math.exp(-((x - 18) ** 2 + (y - 12) ** 2) / 40)));
const MONTHLY = [12, 15, 14, 18, 22, 21, 26, 30, 28, 34, 39, 44];
const SHARES = [46, 31, 23];

const COLOURS = terrain.palette!;
const bars = fromData(MONTHLY, { kind: "bars", colours: [COLOURS[1]] });
// The pin sits on the highest block of the bar chart.
const top = bars.reduce((a, b) => (b[1] > a[1] ? b : a));
const formations: Formation[] = [
  { name: "terrain", blocks: fromData(HEIGHTS, { kind: "terrain", height: 2.4, colours: [COLOURS[0], COLOURS[2]] }), view: { dir: [0.65, 0.85, 1], side: [0.2, -0.03], phone: { side: [0, 0.16] } } },
  { name: "bars", blocks: bars, view: { dir: [0.5, 0.35, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
  { name: "waffle", blocks: fromData(SHARES, { kind: "waffle", width: 5, colours: COLOURS.slice().reverse() }), view: { dir: [0.3, 1, 0.9], side: [0.2, 0], phone: { side: [0, 0.18] } } },
];

const ink = terrain.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "600 clamp(40px, 6vw, 72px)/1 system-ui, sans-serif", letterSpacing: "-0.03em", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.5, color: terrain.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function TerrainWorld() {
  return (
    <BlockWorld theme={terrain} formations={formations} fallback={<div style={{ height: "100%", background: terrain.background }} />}>
      <BlockScene shape="terrain" style={words}>
        <h1 style={h}>Where the activity is.</h1>
        <p style={p}>Each column is one cell of the map; taller and yellower means more. (Sample data.)</p>
      </BlockScene>
      <BlockScene shape="bars" style={words}>
        <h2 style={h}>Growing every month.</h2>
        <p style={p}>12 months, from 12 to 44. Each layer of blocks is about 3 units.</p>
      </BlockScene>
      <BlockScene shape="waffle" height="130svh" style={words}>
        <h2 style={h}>Shared out, exactly.</h2>
        <p style={p}>100 blocks, each 1%: 46% first, 31% second, 23% third.</p>
      </BlockScene>
      <BlockPin at={[top[0], top[1] + top[3], top[2]]} shape="bars">
        <span style={{ padding: "6px 10px", borderRadius: 99, background: "#000a", color: "#fff", font: "600 13px system-ui" }}>Best month</span>
      </BlockPin>
    </BlockWorld>
  );
}
