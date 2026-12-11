"use client";
/**
 * PixelChart: a line chart with pixel columns fading beneath it. Hover or drag to read a point.
 *
 *   <PixelChart data={weekly} label="Visits per week, last 48 weeks" format={{ notation: "compact" }} />
 */
import { useEffect, useRef } from "react";
import { pixelChart, type PixelChartOptions } from "@/lib/block-world/pixel-chart";
import "./block-world.css";

export type PixelChartProps = PixelChartOptions & { data: number[]; className?: string };

export function PixelChart({ data, className, ...options }: PixelChartProps) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<ReturnType<typeof pixelChart> | null>(null);
  const opts = useRef(options);
  opts.current = options;

  useEffect(() => {
    if (!el.current) return;
    // Callbacks read the latest props, so the chart is built once.
    chart.current = pixelChart(el.current, data, {
      ...opts.current,
      format: typeof opts.current.format === "function" ? (v, i) => (opts.current.format as (v: number, i: number) => string)(v, i) : opts.current.format,
      onScrub: (i) => opts.current.onScrub?.(i),
    });
    return () => chart.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.height, options.baseline, options.label]);

  useEffect(() => chart.current?.update(data), [data]);

  return <div ref={el} className={className} />;
}
