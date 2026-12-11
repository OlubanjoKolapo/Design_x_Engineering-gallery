/**
 * Block World 2D: a seeded field of small cells as an SVG string, for PixelCard and anywhere else.
 * No dependencies; works in the browser or on a server. The same seed always gives the same pattern.
 * Colours go straight into the markup (CSS variables work): pass values from your own code, never user input.
 */

const fieldHash = (text        ) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
const fieldRandom = (seed        ) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Cell shapes, drawn from the top-left corner (x, y) at size s. Add your own: a piece of your logo works well. */
export const PIXEL_SHAPES = {
  square: (x        , y        , s        ) => `M${x} ${y}h${s}v${s}h${-s}z`,
  diamond: (x        , y        , s        ) => `M${x + s / 2} ${y}l${s / 2} ${s / 2}l${-s / 2} ${s / 2}l${-s / 2} ${-s / 2}z`,
  dot: (x        , y        , s        ) => `M${x} ${y + s / 2}a${s / 2} ${s / 2} 0 1 0 ${s} 0a${s / 2} ${s / 2} 0 1 0 ${-s} 0z`,
  bar: (x        , y        , s        ) => `M${x} ${y + s * 0.35}h${s}v${s * 0.3}h${-s}z`,
  plus: (x        , y        , s        ) => `M${x + s * 0.38} ${y}h${s * 0.24}v${s * 0.38}h${s * 0.38}v${s * 0.24}h${-s * 0.38}v${s * 0.38}h${-s * 0.24}v${-s * 0.38}h${-s * 0.38}v${-s * 0.24}h${s * 0.38}z`,
};
                                                   

                                 
                                                     
                
                                                                         
                                             
                                                
                 
                               
               
                                            
                
               
                
                
                             
                   
                                                                     
                                                                                                  
                                                             
  

export function pixelField({
  seed = "field",
  from = "right",
  pixel = "currentColor",
  hot = pixel,
  cell = 16,
  gap = 2,
  cols = 44,
  rows = 26,
  density = 0.5,
  shape = "square",
  profile,
}                    = {})         {
  const rand = fieldRandom(fieldHash(seed));
  const draw = typeof shape === "function" ? shape : PIXEL_SHAPES[shape] ?? PIXEL_SHAPES.square;
  const sideways = from === "right" || from === "left";
  let level = 0.35;
  const wander = (across        ) => {
    level = Math.min(0.95, Math.max(0.12, level + (rand() - 0.44) * 0.2));
    return sideways ? level * across * 1.15 : level * 0.62;
  };

  // Cells that look the same share one path, which keeps the page light.
  const groups = new Map                ();
  for (let c = 0; c < cols; c++) {
    const across = cols > 1 ? c / (cols - 1) : 1;
    const reach = Math.min(1, Math.max(0, profile ? profile(across, rand) : wander(from === "left" ? 1 - across : across)));
    const height = Math.round(rows * reach);
    for (let k = 0; k < height; k++) {
      const edge = k / Math.max(1, height);
      if (rand() > density * (0.7 + edge * 0.6)) continue;
      const bright = edge > 0.7 && rand() > 0.8;
      const opacity = Math.ceil((0.1 + rand() * 0.55 * (0.45 + edge * 0.55)) * 10) / 10;
      const row = from === "top" ? k : rows - 1 - k;
      const key = `${bright ? hot : pixel}|${opacity}`;
      groups.set(key, (groups.get(key) ?? "") + draw(c * cell + gap / 2, row * cell + gap / 2, cell - gap));
    }
  }
  const paths = [...groups].map(([key, d]) => {
    const split = key.lastIndexOf("|");
    return `<path d="${d}" style="fill:${key.slice(0, split)}" opacity="${key.slice(split + 1)}"/>`;
  });
  const anchor = from === "top" ? "xMaxYMin" : from === "left" ? "xMinYMax" : "xMaxYMax";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cell} ${rows * cell}" preserveAspectRatio="${anchor} slice" aria-hidden="true" focusable="false">${paths.join("")}</svg>`;
}

/** The mask that fades the texture out before it reaches the words. `reach` is how far (%) it travels. */
export function pixelMask(from                            = "right", reach = 64)         {
  const to = { right: "left", left: "right", top: "bottom", bottom: "top" }[from ?? "right"];
  return `linear-gradient(to ${to}, #000 0%, rgba(0,0,0,.5) ${reach / 2}%, transparent ${reach}%)`;
}
