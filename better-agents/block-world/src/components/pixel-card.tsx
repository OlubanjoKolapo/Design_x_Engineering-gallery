/**
 * PixelCard: a gradient card with fine lines and a seeded pixel field that fades out before the words.
 * Works as a Server Component (no hooks). Same seed = same pattern on every render.
 *
 *   <PixelCard seed="balance" from="right"><h3>Balance</h3><p>$12,400</p></PixelCard>
 */
import type { ComponentProps, ReactNode } from "react";
import { pixelField, pixelMask, type PixelFieldOptions } from "@/lib/block-world/pixel-field";
import "./block-world.css";

export type PixelCardProps = Omit<ComponentProps<"section">, "children"> & {
  /** "deep" is a dark gradient with light text; "light" is pale with dark text. */
  tone?: "deep" | "light";
  /** Changes the pattern: give each card its own. */
  seed?: string;
  /** Edge the texture grows from. Keep the words on the opposite side. */
  from?: PixelFieldOptions["from"];
  /** How far the texture reaches before it has faded (percent). Default 64. */
  reach?: number;
  shape?: PixelFieldOptions["shape"];
  density?: number;
  children: ReactNode;
};

export function PixelCard({ tone = "deep", seed = "card", from = "right", reach = 64, shape = "square", density, className, children, ...rest }: PixelCardProps) {
  const mask = pixelMask(from, reach);
  return (
    <section className={["bw-card", tone === "light" && "is-light", className].filter(Boolean).join(" ")} {...rest}>
      <span
        className="bw-card-layer"
        aria-hidden
        style={{ maskImage: mask, WebkitMaskImage: mask }}
        // Markup built from your own options only, never from user input.
        dangerouslySetInnerHTML={{ __html: pixelField({ seed, from, shape, density, hot: "var(--bw-hot)" }) }}
      />
      {children}
    </section>
  );
}
