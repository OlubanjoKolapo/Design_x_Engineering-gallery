"use client";
/**
 * Block World for React and Next.js (App Router): a canvas that stays behind your scenes while they scroll
 * (and scrolls away with the last one), sections that pick the shape, and labels pinned to 3D points.
 *
 *   <BlockWorld formations={async () => [{ name: "logo", blocks: await fromSvg(svg) }, { name: "globe", blocks: sphere() }]}>
 *     <BlockScene shape="logo"><h1>Hello</h1></BlockScene>
 *     <BlockScene shape="globe"><h2>Everywhere</h2></BlockScene>
 *   </BlockWorld>
 *
 * three.js is loaded in the browser only, after the page is interactive, so it never runs on the server
 * and never delays your first paint. Build the formations in a client component: functions can't be
 * passed from a Server Component.
 */
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { BlockWorld as World, BlockWorldOptions, Formation, Theme, Vec3 } from "@/lib/block-world/types";

type State = { world: World | null; ready: boolean; supported: boolean | null };
const Ctx = createContext<State>({ world: null, ready: false, supported: null });

/** The running world (or null while it loads), whether it has drawn, and whether WebGL2 is available. */
export function useBlockWorld() {
  return useContext(Ctx);
}

export type BlockWorldProps = {
  /** Shapes in scroll order. Pass a function (it may be async) to build them in the browser, e.g. with fromSvg. */
  formations: Formation[] | (() => Formation[] | Promise<Formation[]>);
  /** A preset such as `paper` or `night`, or your own theme object. */
  theme?: Theme;
  /** Any other engine option: stagger, speed, intro, shadows… */
  options?: Partial<Omit<BlockWorldOptions, "formations">>;
  /** Shown instead of the canvas when WebGL2 isn't available: a still image of your scene works well. */
  fallback?: ReactNode;
  /** Link scroll position to the scenes. Turn off to drive the stage yourself with world.setStage. Default true. */
  scroll?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

/**
 * Created once. To change the shapes, give it a new `key`.
 */
export function BlockWorld({ formations, theme, options, fallback = null, scroll = true, className, style, children }: BlockWorldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>({ world: null, ready: false, supported: null });
  const props = useRef({ formations, theme, options, scroll });

  useEffect(() => {
    let gone = false;
    let world: World | undefined;
    let unbind: (() => void) | undefined;
    (async () => {
      const lib = await import("@/lib/block-world/engine");
      if (gone) return;
      if (!lib.supportsBlockWorld()) return setState((s) => ({ ...s, supported: false }));
      const p = props.current;
      const forms = typeof p.formations === "function" ? await p.formations() : p.formations;
      if (gone || !canvas.current) return;
      world = lib.createBlockWorld(canvas.current, {
        ...p.theme,
        ...p.options,
        formations: forms,
        onReady: () => {
          p.options?.onReady?.();
          if (!gone) setState((s) => ({ ...s, ready: true }));
        },
      });
      if (p.scroll && root.current) {
        const { bindScroll } = await import("@/lib/block-world/scroll");
        if (gone) return;
        unbind = bindScroll(world, root.current.querySelectorAll<HTMLElement>("[data-shape]")).unbind;
      } else world.start();
      setState((s) => ({ ...s, world: world ?? null, supported: true }));
    })().catch((error) => {
      console.error("Block World could not start:", error);
      if (!gone) setState((s) => ({ ...s, supported: false }));
    });
    return () => {
      gone = true;
      unbind?.();
      world?.dispose();
    };
  }, []);

  return (
    <Ctx.Provider value={state}>
      <div ref={root} className={className} style={{ position: "relative", ...style }}>
        {/* Sticky, not fixed: the stage stops at the end of the last scene, so the rest of your page is never under it. */}
        <div aria-hidden style={{ position: "sticky", top: 0, height: "100svh", overflow: "hidden", zIndex: 0, background: theme?.background }}>
          {state.supported === false ? (
            fallback
          ) : (
            <canvas ref={canvas} style={{ display: "block", width: "100%", height: "100%", opacity: state.ready ? 1 : 0, transition: "opacity .6s ease" }} />
          )}
        </div>
        <div style={{ position: "relative", zIndex: 1, marginTop: "-100svh" }}>{children}</div>
      </div>
    </Ctx.Provider>
  );
}

export type BlockSceneProps = {
  /** The formation to show: its name, or its position in the list. */
  shape: string | number;
  /** How long the scene holds while you scroll. Default 160svh (a little over one and a half screens). */
  height?: string;
  className?: string;
  /** Styles for the sticky inner box that holds your words. */
  style?: CSSProperties;
  children?: ReactNode;
};

/** One chapter of the page. Its children stay on screen while its shape holds, then fade before the next one. */
// Words sit in the middle on wide screens and at the bottom on tall ones, under the shape (which a
// view's `phone` setting moves up). One shared rule: React hoists it to <head> and adds it once.
// --bw-measure is how wide your words may be beside the shape: use it in your own styles.
const SCENE_CSS = `[data-bw-scene]{--bw-measure:38vw}[data-bw-scene]>[data-words]{justify-content:center}
@media (max-width:760px),(max-aspect-ratio:17/20){[data-bw-scene]{--bw-measure:100%}[data-bw-scene]>[data-words]{justify-content:flex-end}[data-bw-scene]>[data-words]::after{content:"";flex:none;height:9svh}}`;

export function BlockScene({ shape, height = "160svh", className, style, children }: BlockSceneProps) {
  return (
    <section data-shape={shape} data-bw-scene="" style={{ position: "relative", minHeight: height }}>
      <style href="block-world-scene" precedence="default">{SCENE_CSS}</style>
      <div data-words className={className} style={{ position: "sticky", top: 0, minHeight: "100svh", display: "flex", flexDirection: "column", ...style }}>
        {children}
      </div>
    </section>
  );
}

export type BlockPinProps = {
  /** A point in the scene, in world units. */
  at: Vec3;
  /** Only show while this formation is on screen (name or index). */
  shape?: string | number;
  className?: string;
  children: ReactNode;
};

/**
 * An HTML label that follows a 3D point. Decorative by default (aria-hidden):
 * put the same information in the scene's text as well.
 */
export function BlockPin({ at, shape, className, children }: BlockPinProps) {
  const { world } = useBlockWorld();
  const el = useRef<HTMLDivElement>(null);
  const point = useRef(at);
  point.current = at;

  useEffect(() => {
    if (!world) return;
    const index = typeof shape === "string" ? world.formations.findIndex((f) => f.name === shape) : shape;
    return world.subscribe((w) => {
      const node = el.current;
      if (!node) return;
      const p = w.pin(point.current);
      const box = w.canvas.getBoundingClientRect(); // the stage scrolls away at the end, so follow it
      const show = p.visible && (index === undefined || index < 0 || Math.abs(w.stage - index) < 0.12);
      node.style.opacity = show ? "1" : "0";
      node.style.transform = `translate3d(${box.left + p.x}px, ${box.top + p.y}px, 0) translate(-50%, -100%)`;
    });
  }, [world, shape]);

  return (
    <div ref={el} aria-hidden className={className} style={{ position: "fixed", left: 0, top: 0, zIndex: 2, opacity: 0, pointerEvents: "none", transition: "opacity .3s ease", willChange: "transform" }}>
      {children}
    </div>
  );
}
