/**
 * Waffle: 100 blocks shared out by value. Each block is exactly 1% and the total is always 100.
 * Works as a Server Component (no hooks).
 *
 *   <Waffle title="Where the budget goes" parts={[{ label: "Design", value: 42 }, { label: "Build", value: 35 }, { label: "Research", value: 23 }]} />
 */
import type { CSSProperties } from "react";
import { allocate } from "@/lib/block-world/allocate";
import "./block-world.css";

export type WafflePart = { label: string; value: number; colour?: string };

const STEPS = ["var(--bw-mid)", "var(--bw-bright)", "var(--bw-deep)", "var(--bw-pixel)", "var(--bw-muted)"];

export function Waffle({ parts, title, cols = 10, className }: { parts: WafflePart[]; title?: string; cols?: number; className?: string }) {
  const counts = allocate(parts.map((p) => p.value), 100);
  const colour = (i: number) => parts[i].colour ?? STEPS[i % STEPS.length];
  const summary = parts.map((p, i) => `${p.label} ${counts[i]}%`).join(", ");
  let n = 0;
  return (
    <figure className={["bw-waffle", className].filter(Boolean).join(" ")}>
      {title && (
        <figcaption>
          {title} <small>Each block is 1%</small>
        </figcaption>
      )}
      <div className="bw-waffle-grid" style={{ "--cols": cols } as CSSProperties} role="img" aria-label={`${title ? `${title}: ` : ""}${summary}`}>
        {counts.flatMap((c, i) => Array.from({ length: c }, () => <i key={n} style={{ "--c": colour(i), "--n": n++ } as CSSProperties} />))}
      </div>
      <ul className="bw-waffle-key">
        {parts.map((p, i) => (
          <li key={p.label}>
            <i style={{ "--c": colour(i) } as CSSProperties} />
            <span>{p.label}</span>
            <b>{counts[i]}%</b>
          </li>
        ))}
      </ul>
    </figure>
  );
}
