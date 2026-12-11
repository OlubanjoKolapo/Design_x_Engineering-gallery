"use client";
/**
 * Example page in the Night preset: dark, with blocks that glow.
 * Three scenes: a word, a glowing sphere, a scattered field. Replace the word, the copy and the colours with your own.
 * Use it in a page:  import NightWorld from "@/components/block-world/examples/night-world";  →  <NightWorld />
 */
import { BlockWorld, BlockScene } from "@/components/block-world/block-world";
import { night } from "@/lib/block-world/themes";
import { fromText } from "@/lib/block-world/from-image";
import { scatter, sphere } from "@/lib/block-world/shapes";
import type { Formation } from "@/lib/block-world/types";

async function formations(): Promise<Formation[]> {
  return [
    { name: "word", blocks: await fromText("Launch", { width: 8, depth: 2 }), colour: ["#6ff0cc", "#6ff0cc", "#6ff0cc", "#d9fff4"], glow: 0.35, view: { dir: [0.35, 0.15, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
    { name: "sphere", blocks: sphere({ count: 2400, radius: 3.2 }), view: { side: [0.2, 0], phone: { side: [0, 0.18] } } },
    { name: "field", blocks: scatter({ count: 2400, box: [9, 7, 5] }), view: { dir: [0, 0.1, 1], side: [0.2, 0], phone: { side: [0, 0.12] } } },
  ];
}

const ink = night.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "600 clamp(40px, 6vw, 72px)/1 system-ui, sans-serif", letterSpacing: "-0.03em", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.5, color: night.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function NightWorld() {
  return (
    <BlockWorld theme={night} formations={formations} fallback={<div style={{ height: "100%", background: night.background }} />}>
      <BlockScene shape="word" style={words}>
        <h1 style={h}>Something new is coming.</h1>
        <p style={p}>One sentence about the launch. The word builds itself as the page loads.</p>
      </BlockScene>
      <BlockScene shape="sphere" style={words}>
        <h2 style={h}>It all comes together.</h2>
        <p style={p}>The blocks gather into a sphere. A few of them glow.</p>
      </BlockScene>
      <BlockScene shape="field" height="130svh" style={words}>
        <h2 style={h}>Then it goes everywhere.</h2>
        <p style={p}>Close with your main action, in HTML, where everyone can use it.</p>
      </BlockScene>
    </BlockWorld>
  );
}
