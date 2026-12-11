"use client";
/**
 * Example page in the Paper preset: calm white with blue blocks.
 * Three scenes: your logo, a word, a helix. Replace the logo, the word, the copy and (if you like) the colours.
 * Use it in a page:  import PaperWorld from "@/components/block-world/examples/paper-world";  →  <PaperWorld />
 */
import { BlockWorld, BlockScene } from "@/components/block-world/block-world";
import { paper } from "@/lib/block-world/themes";
import { fromSvg, fromText } from "@/lib/block-world/from-image";
import { helix } from "@/lib/block-world/shapes";
import type { Formation } from "@/lib/block-world/types";

// Replace with your logo: any SVG with a viewBox. Its own colours are kept (colour: "image").
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="84" r="52" fill="#ff7a3d"/><rect x="22" y="128" width="156" height="22" rx="11" fill="#1f2a5c"/><rect x="48" y="160" width="104" height="22" rx="11" fill="#3346d3"/></svg>`;

async function formations(): Promise<Formation[]> {
  return [
    { name: "logo", blocks: await fromSvg(LOGO, { columns: 40, depth: 3, colour: "image" }), view: { side: [0.2, 0], phone: { side: [0, 0.2] } } },
    { name: "word", blocks: await fromText("Hello", { width: 7.6, depth: 2 }), view: { dir: [-0.4, 0.2, 1], side: [0.21, 0], phone: { side: [0, 0.18] } } },
    { name: "helix", blocks: helix({ count: 1600 }), background: "#eef0fb", view: { dir: [0.5, 0.15, 1], side: [0.2, 0], phone: { side: [0, 0.18] } } },
  ];
}

const ink = paper.ui!.ink;
const h = { margin: 0, maxWidth: "min(9em, var(--bw-measure))", font: "600 clamp(40px, 6vw, 72px)/1 system-ui, sans-serif", letterSpacing: "-0.03em", color: ink };
const p = { margin: "16px 0 0", maxWidth: 420, fontSize: 18, lineHeight: 1.5, color: paper.ui!.muted };
const words = { padding: "0 6vw", maxWidth: 1200, margin: "0 auto", width: "100%" };

export default function PaperWorld() {
  return (
    <BlockWorld theme={paper} formations={formations} fallback={<div style={{ height: "100%", background: paper.background }} />}>
      <BlockScene shape="logo" style={words}>
        <h1 style={h}>Your headline here.</h1>
        <p style={p}>One sentence on what you make. The blocks build your logo behind it.</p>
      </BlockScene>
      <BlockScene shape="word" style={words}>
        <h2 style={h}>A second idea.</h2>
        <p style={p}>Each section names a shape. Scroll, and the blocks fold into it.</p>
      </BlockScene>
      <BlockScene shape="helix" height="130svh" style={words}>
        <h2 style={h}>And a closing one.</h2>
        <p style={p}>Hold down on the blocks to press into them. Click to send a ripple.</p>
      </BlockScene>
    </BlockWorld>
  );
}
