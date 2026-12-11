/**
 * Block World: link page sections to formations, so scrolling moves the blocks.
 *
 *   <section data-shape="logo">…</section>
 *   <section data-shape="globe">…</section>
 *   const unbind = bindScroll(world, document.querySelectorAll("[data-shape]"));
 *
 * Each section names a formation (by name or index). While a section fills the screen its shape holds;
 * as the next section rises into view, the blocks travel to its shape. Native scrolling is never taken over,
 * so it works with or without a smooth-scroll library.
 */
import type { BlockWorld } from "./types";

export type ScrollOptions = {
  /** How much of the screen height the change takes. Default 0.9. */
  span?: number;
  /** Fade an element marked [data-words] in each section as it leaves. Default true. */
  fadeWords?: boolean;
  /** Stop drawing while none of the sections is on screen. Default true. */
  pause?: boolean;
  /** Called with the stage after every scroll update. */
  onStage?: (stage: number) => void;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function bindScroll(world: BlockWorld, sections: Iterable<HTMLElement>, options: ScrollOptions = {}) {
  const { span = 0.9, fadeWords = true, pause = true, onStage } = options;
  const els = [...sections];
  const names = world.formations.map((f) => f.name);
  const shapeOf = (el: HTMLElement) => {
    const s = el.dataset.shape ?? "0";
    const byName = names.indexOf(s);
    return byName >= 0 ? byName : Math.max(0, Math.min(names.length - 1, Number(s) || 0));
  };
  let boxes: { top: number; height: number; shape: number; words: HTMLElement | null }[] = [];
  let vh = innerHeight;

  const measure = () => {
    vh = innerHeight;
    boxes = els.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, height: r.height, shape: shapeOf(el), words: el.querySelector<HTMLElement>("[data-words]") };
    });
  };

  const update = (jump = false) => {
    if (!boxes.length) return;
    const y = scrollY;
    let stage = boxes[0].shape;
    for (let k = 1; k < boxes.length; k++) {
      // The change starts when the next section's top enters the screen and ends as it reaches the top.
      const f = clamp((y - (boxes[k].top - vh * span)) / (vh * span));
      const t = clamp((f - 0.06) / 0.88);
      if (t > 0) stage = boxes[k - 1].shape + (boxes[k].shape - boxes[k - 1].shape) * t;
    }
    world.setStage(stage, { jump });
    onStage?.(stage);

    let seen = false;
    boxes.forEach((b, k) => {
      const inView = y + vh > b.top - 40 && y < b.top + b.height;
      seen ||= inView;
      if (!fadeWords || !b.words || k === boxes.length - 1) return;
      // Words fade before the next shape competes with them.
      const leaving = clamp((y - (b.top + b.height - vh)) / (vh * 0.42));
      b.words.style.opacity = String(1 - leaving);
      b.words.style.visibility = leaving >= 1 ? "hidden" : "";
    });
    if (pause) seen && !document.hidden ? world.start() : world.stop();
  };

  const onScroll = () => update();
  const onResize = () => {
    measure();
    world.resize();
    update();
  };
  measure();
  update(true); // loading part-way down goes straight to the right shape
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);

  return {
    /** Measure again after the layout changes. */
    refresh: onResize,
    unbind() {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      ro.disconnect();
      els.forEach((el) => {
        const w = el.querySelector<HTMLElement>("[data-words]");
        if (w) (w.style.opacity = ""), (w.style.visibility = "");
      });
    },
  };
}
