"use client";
/**
 * Example page in the Editorial preset: warm paper and a single red, slow and loose.
 * Three scenes: a two-line title, a tower, a flat slab. Replace the title, the copy and the colours with your own.
 * Use it in a page:  import EditorialWorld from "@/components/block-world/examples/editorial-world";  →  <EditorialWorld />
 */
import { BlockWorld, BlockScene } from "@/components/block-world/block-world";
import { editorial } from "@/lib/block-world/themes";
import { fromText } from "@/lib/block-world/from-image";
import { grid, stack } from "@/lib/block-world/shapes";
import type { Formation } from "@/lib/block-world/types";

async function formations(): Promise<Formation[]> {
  return [
    { name: "title", blocks: await fromText("Issue\nNo. 4", { width: 7, depth: 2, columns: 72, font: "700 160px Georgia, serif" }), colour: ["#c2452d", "#c2452d", "#c2452d", "#d9caae"], view: { dir: [0.3, 0.1, 1], side: [0.2, 0], phone: { side: [0, 0.2] } } },
    { name: "tower", blocks: stack({ cols: 7, rows: 7, levels: 18 }), view: { dir: [0.8, 0.45, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
    { name: "slab", blocks: grid({ cols: 30, rows: 20, facing: "up" }), view: { dir: [0.2, 1.2, 0.8], side: [0.18, 0], phone: { side: [0, 0.16] } } },
  ];
}

const ink = editorial.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "italic 400 clamp(44px, 6.4vw, 80px)/1 Georgia, serif", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.55, color: editorial.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function EditorialWorld() {
  return (
    <BlockWorld theme={editorial} formations={formations} fallback={<div style={{ height: "100%", background: editorial.background }} />}>
      <BlockScene shape="title" style={words}>
        <h1 style={h}>The quiet issue.</h1>
        <p style={p}>A standfirst for the story. The title sets itself in blocks, slowly.</p>
      </BlockScene>
      <BlockScene shape="tower" style={words}>
        <h2 style={h}>Built up, piece by piece.</h2>
        <p style={p}>A tower of blocks. Its inside is hidden (size 0), so it costs almost nothing.</p>
      </BlockScene>
      <BlockScene shape="slab" height="130svh" style={words}>
        <h2 style={h}>Laid flat.</h2>
        <p style={p}>End on something calm, then let the page continue.</p>
      </BlockScene>
    </BlockWorld>
  );
}
