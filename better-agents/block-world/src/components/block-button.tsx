/**
 * BlockButton: a solid button where a turned square sweeps across on hover, like a block sliding into place.
 * Plain CSS; works as a Server Component. For links, put the class on your <a> or <Link>: blockButtonClass("light").
 *
 *   <BlockButton onClick={save}>Save</BlockButton>
 *   <Link href="/start" className={blockButtonClass("line")}>Get started</Link>
 */
import type { ComponentProps } from "react";
import "./block-world.css";

export type BlockTone = "solid" | "light" | "line";

export const blockButtonClass = (tone: BlockTone = "solid", small = false, className?: string) =>
  ["bw-btn", tone !== "solid" && `is-${tone}`, small && "is-small", className].filter(Boolean).join(" ");

export function BlockButton({ tone = "solid", small = false, className, type = "button", ...rest }: ComponentProps<"button"> & { tone?: BlockTone; small?: boolean }) {
  return <button type={type} className={blockButtonClass(tone, small, className)} {...rest} />;
}
