/**
 * Block World 0.1.0: scroll-driven WebGL scenes built from thousands of blocks.
 * One file, no framework. Needs three.js (r170+): from your bundler, or an import map for "three" and "three/examples/jsm/".
 * Docs, demos and the React version: the Block World pages in the Design × Engineering gallery.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// ---- shader.ts ----
/**
 * Block World: the vertex shader that moves every block.
 *
 * Each block reads its place in every formation from one float texture and
 * travels between two formations here, on the GPU. A single number (the stage)
 * drives all of it: 2.4 means "40% of the way from formation 2 to formation 3".
 * Every block has its own random seed, so blocks leave at slightly different
 * times: that is what makes shapes build and fold instead of sliding as one piece.
 */
export const BLOCK_GLSL = /* glsl */ `
uniform highp sampler2D uForms;
uniform int uW, uR;
uniform float uStage, uLast, uStagger, uArc, uSpan, uTime, uIntro, uWave, uTouch;
uniform float uPress, uRadius, uShockAge;
uniform vec3 uRayO, uRayD, uShockAt, uView;
attribute vec4 aSeed;
varying vec3 vBlock;
varying float vGlow;

vec4 bwCell(int f, int c) {
  int id = gl_InstanceID;
  return texelFetch(uForms, ivec2(id % uW, (f * 3 + c) * uR + id / uW), 0);
}
mat3 bwSpin(vec3 a, float t) {
  float s = sin(t), c = cos(t), o = 1.0 - c;
  return mat3(o*a.x*a.x+c,     o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s,
              o*a.x*a.y-a.z*s, o*a.y*a.y+c,     o*a.y*a.z+a.x*s,
              o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c);
}
void placeBlock(in vec3 v, in vec3 n, out vec3 outP, out vec3 outN) {
  float base = clamp(floor(uStage), 0.0, max(0.0, uLast - 1.0));
  int a = int(base);
  int b = int(min(base + 1.0, uLast));
  float f = clamp(uStage - base, 0.0, 1.0);

  vec4 A = bwCell(a, 0), B = bwCell(b, 0);
  vec4 cA = bwCell(a, 1), cB = bwCell(b, 1);
  float tallA = bwCell(a, 2).x, tallB = bwCell(b, 2).x;

  // Each block sets off at its own moment, then eases in and out.
  float t = clamp(f * (1.0 + uStagger) - aSeed.x * uStagger, 0.0, 1.0);
  t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);

  float size = mix(A.w, B.w, t);
  vec3 p = mix(A.xyz, B.xyz, t);
  vec3 dims = vec3(size, size * mix(tallA, tallB, t), size);

  // On the way, blocks lift and drift a little: a flight, not a slide.
  float arc = sin(t * 3.14159265) * uArc * uSpan;
  vec3 drift = aSeed.yzw * 2.0 - 1.0;
  p += drift * vec3(1.1, 0.5, 1.1) * arc;
  p.y += arc * (0.5 + aSeed.y * 1.5);

  // First load: blocks arrive one by one and assemble.
  float k = clamp(uIntro * 1.6 - aSeed.z * 0.6, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 4.0);
  p += (1.0 - k) * uSpan * vec3(drift.x * 5.0, 1.5 + aSeed.y * 5.0, drift.z * 4.0);

  // Idle ripple, toward and away from the viewer.
  p += uView * sin(p.x * 1.3 / uSpan + uTime * 0.7) * sin(p.y * 1.7 / uSpan - uTime * 0.5) * uWave;

  // Holding down presses a dent around the pointer's ray.
  vec3 rel = p - uRayO;
  float d = length(rel - uRayD * dot(rel, uRayD)) / uRadius;
  p += uRayD * exp(-d * d * 1.6) * uPress * uTouch * uRadius * 0.55;

  // A click sends a ring outwards across the shape.
  vec3 q = p - uShockAt;
  q -= uView * dot(q, uView);
  float ring = (length(q) - uShockAge * uRadius * 4.0) / uRadius;
  p += uView * exp(-ring * ring * 2.5) * exp(-uShockAge * 1.6) * uTouch * uRadius * 0.7;

  // Offset from the corners, so bevels stay even on tall blocks.
  float bev = min(min(dims.x, dims.y), dims.z);
  vec3 local = sign(v) * (dims * 0.5 - (0.5 - abs(v)) * bev) * mix(0.2, 1.0, k);
  mat3 R = bwSpin(normalize(drift + vec3(0.001)), (t + 1.0 - k) * 6.2831853);
  outP = size > 0.0 ? R * local + p : vec3(0.0);
  outN = R * n;
  vBlock = mix(cA.rgb, cB.rgb, t);
  vGlow = mix(cA.a, cB.a, t);
}
`; // Keep the line break before this backtick: three.js adds lines that start with # straight after it.

// ---- allocate.ts ----
/** Block World: exact whole-number shares, for waffles and any "each block is 1%" chart. No dependencies. */
/** Shares a total out as whole blocks: rounds down, then gives the leftovers to the largest remainders. Always sums to `total`. */
export function allocate(values          , total = 100)           {
  const sum = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (!sum) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / sum) * total);
  const whole = exact.map(Math.floor);
  let spare = total - whole.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - whole[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; spare > 0; k = (k + 1) % order.length, spare--) whole[order[k][1]]++;
  return whole;
}

// ---- shapes.ts ----
/**
 * Block World: ready-made shapes and tools for any list of blocks.
 * Every helper returns Block[] ([x, y, z, size, colour?, tall?]) centred on the origin, about 8 units wide.
 * No three.js needed here, so these also run on a server or in tests.
 */
                                           

/** Seeded random numbers: the same seed gives the same shape on every load. */
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A flat wall or a slab of blocks. */
export function grid({ cols = 28, rows = 18, layers = 1, size = 0.26, gap = 0.04, facing = "front" }                                                                                                          = {})          {
  const step = size + gap;
  const out          = [];
  for (let l = 0; l < layers; l++)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const inner = layers > 2 && l > 0 && l < layers - 1 && r > 0 && r < rows - 1 && c > 0 && c < cols - 1;
        const a = (c - (cols - 1) / 2) * step;
        const b = (r - (rows - 1) / 2) * step;
        const d = (l - (layers - 1) / 2) * step;
        out.push(facing === "up" ? [a, d, b, inner ? 0 : size] : [a, b, d, inner ? 0 : size]);
      }
  return out;
}

/** An even shell of blocks (or a solid ball with `solid`). */
export function sphere({ count = 1400, radius = 3.4, size = 0.26, solid = false }                                                                      = {})          {
  const out          = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const rand = seeded(7);
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden;
    const k = solid ? Math.cbrt(rand()) * radius : radius;
    out.push([Math.cos(a) * r * k, y * k, Math.sin(a) * r * k, size]);
  }
  return out;
}

/** Strands winding upwards. */
export function helix({ count = 1200, turns = 3.5, radius = 2.2, height = 8, strands = 2, size = 0.24 }                                                                                                        = {})          {
  const out          = [];
  const per = Math.ceil(count / strands);
  for (let s = 0; s < strands; s++)
    for (let i = 0; i < per && out.length < count; i++) {
      const t = i / Math.max(1, per - 1);
      const a = t * turns * Math.PI * 2 + (s / strands) * Math.PI * 2;
      const wobble = ((i * 7919) % 13) / 13 - 0.5; // a little thickness
      out.push([Math.cos(a) * (radius + wobble * 0.3), (t - 0.5) * height, Math.sin(a) * (radius + wobble * 0.3), size]);
    }
  return out;
}

/** A loose cloud inside a box. */
export function scatter({ count = 1200, box = [11, 6, 5], size = 0.2, seed = 3 }                                                               = {})          {
  const rand = seeded(seed);
  return Array.from({ length: count }, () => [(rand() - 0.5) * box[0], (rand() - 0.5) * box[1], (rand() - 0.5) * box[2], size * (0.55 + rand() * 0.6)]         );
}

/** A solid tower. Blocks hidden inside it get size 0, so they cost nothing to draw. */
export function stack({ cols = 6, rows = 6, levels = 16, size = 0.3, gap = 0.02 }                                                                                 = {})          {
  const step = size + gap;
  const out          = [];
  for (let y = 0; y < levels; y++)
    for (let z = 0; z < rows; z++)
      for (let x = 0; x < cols; x++) {
        const inner = x > 0 && x < cols - 1 && z > 0 && z < rows - 1 && y < levels - 1;
        out.push([(x - (cols - 1) / 2) * step, (y - (levels - 1) / 2) * step, (z - (rows - 1) / 2) * step, inner ? 0 : size]);
      }
  return out;
}

/** Join several lists into one shape. */
export function merge(...lists           )          {
  return lists.flat();
}

/** Smallest box around the visible blocks. */
export function bounds(blocks         ) {
  const min       = [Infinity, Infinity, Infinity];
  const max       = [-Infinity, -Infinity, -Infinity];
  for (const b of blocks) {
    if (!(b[3] > 0)) continue;
    const half = [b[3] / 2, (b[3] * (b[5] ?? 1)) / 2, b[3] / 2];
    for (let k = 0; k < 3; k++) {
      const v = b[k]          ;
      min[k] = Math.min(min[k], v - half[k]);
      max[k] = Math.max(max[k], v + half[k]);
    }
  }
  if (min[0] === Infinity) return { min: [0, 0, 0]        , max: [0, 0, 0]        , size: [0, 0, 0]        , centre: [0, 0, 0]         };
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]]        , centre: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]         };
}

/** Move, scale or turn a shape. `turn` is in degrees around the vertical axis. */
export function move(blocks         , { by = [0, 0, 0], scale = 1, turn = 0 }                                               = {})          {
  const a = (turn * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return blocks.map((b) => {
    const x = b[0] * scale;
    const z = b[2] * scale;
    const out = [x * c + z * s + by[0], b[1] * scale + by[1], -x * s + z * c + by[2], b[3] * scale]         ;
    if (b[4] !== undefined || b[5] !== undefined) out.push(b[4], b[5]);
    return out;
  });
}

/** Centre a shape on a point (default the origin). With `ground`, its lowest block sits on y = 0 instead. */
export function centre(blocks         , { at = [0, 0, 0], ground = false }                                  = {})          {
  const box = bounds(blocks);
  return move(blocks, { by: [at[0] - box.centre[0], ground ? at[1] - box.min[1] : at[1] - box.centre[1], at[2] - box.centre[2]] });
}

/**
 * Match a shape to an exact block count.
 * - Too many blocks: keeps an even sample, visible blocks first.
 * - Too few: "hide" adds invisible blocks, "repeat" doubles blocks up so more of them travel,
 *   "bury" tucks smaller copies inside existing blocks (they show while travelling, never at rest).
 */
export function fit(blocks         , count        , { mode = "hide" }                                        = {})          {
  const shown = blocks.filter((b) => b[3] > 0);
  const sample = (list         , n        ) => Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]);
  if (shown.length >= count) return sample(shown, count);
  if (blocks.length >= count) return shown.concat(sample(blocks.filter((b) => !(b[3] > 0)), count - shown.length));
  if (!shown.length) return blocks.concat(Array.from({ length: count - blocks.length }, () => [0, 0, 0, 0]         ));
  const extra = Array.from({ length: count - blocks.length }, (_, i) => {
    const b = shown[(i * 7919) % shown.length];
    const copy = b.slice()         ;
    copy[3] = mode === "hide" ? 0 : mode === "bury" ? b[3] * 0.7 : b[3];
    return copy;
  });
  return blocks.concat(extra);
}

// ---- from-image.ts ----
/**
 * Block World: turn a logo, picture, SVG or word into blocks.
 * Runs in the browser (it draws the image on a small canvas and reads the pixels).
 */
                                     

                            
                                                                               
                   
                                              
                 
                                                   
                 
                                                                   
                
                                                                       
                     
                                                                                         
                                             
                                                                                                                             
                            
                                                                  
                   
  

                                                                                            

async function load(src        )                            {
  const img = new Image();
  img.crossOrigin = "anonymous"; // other sites must allow it (CORS), or the pixels can't be read
  img.src = src;
  await img.decode();
  return img;
}

const sizeOf = (s                         ) =>
  "naturalWidth" in s ? [s.naturalWidth, s.naturalHeight] : [s.width, s.height];

/** Shrinks in halves, which keeps thin lines that a single big step would lose. */
function shrink(src                   , w        , h        , cols        , rows        ) {
  let cur                    = src;
  let cw = w;
  let ch = h;
  while (cw / 2 > cols * 2 && ch / 2 > rows * 2) {
    const next = document.createElement("canvas");
    next.width = Math.round(cw / 2);
    next.height = Math.round(ch / 2);
    const g = next.getContext("2d") ;
    g.imageSmoothingQuality = "high";
    g.drawImage(cur, 0, 0, next.width, next.height);
    cur = next;
    cw = next.width;
    ch = next.height;
  }
  const out = document.createElement("canvas");
  out.width = cols;
  out.height = rows;
  const g = out.getContext("2d", { willReadFrequently: true }) ;
  g.imageSmoothingQuality = "high";
  g.drawImage(cur, 0, 0, cols, rows);
  return g.getImageData(0, 0, cols, rows).data;
}

/** Sample an image into blocks. Transparent or plain backgrounds are left empty. */
export async function fromImage(source        , options               = {})                   {
  const { columns = 56, width = 8, depth = 2, fill = 0.9, threshold = 0.5, read = "auto", colour, hollow = true } = options;
  const img = typeof source === "string" ? await load(source) : source;
  const [w, h] = sizeOf(img);
  if (!w || !h) throw new Error("fromImage: the image has no size yet.");
  const cols = Math.max(2, Math.round(columns));
  const rows = Math.max(2, Math.round((cols * h) / w));
  const px = shrink(img                     , w, h, cols, rows);

  // Decide what "ink" means: transparency if there is any, otherwise whatever differs from the corners.
  let mode = read;
  if (mode === "auto") {
    let clear = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 200) clear++;
    if (clear > (cols * rows) / 20) mode = "alpha";
    else {
      const lum = (i        ) => (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
      const corners = [0, (cols - 1) * 4, (rows - 1) * cols * 4, (rows * cols - 1) * 4].map(lum);
      mode = corners.reduce((a, b) => a + b, 0) / 4 > 0.5 ? "dark" : "light";
    }
  }
  const ink = (i        ) => {
    const a = px[i + 3] / 255;
    if (mode === "alpha") return a;
    const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    return (mode === "dark" ? 1 - l : l) * a;
  };

  const on = new Uint8Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) on[i] = ink(i * 4) >= threshold ? 1 : 0;
  const filled = (c        , r        ) => c >= 0 && r >= 0 && c < cols && r < rows && on[r * cols + c] === 1;

  const cell = width / cols;
  const size = cell * fill;
  const hex = (i        ) => "#" + [px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
  const out          = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (!filled(c, r)) continue;
      const i = (r * cols + c) * 4;
      const tint = colour === "image" ? hex(i) : colour;
      const edge = !filled(c - 1, r) || !filled(c + 1, r) || !filled(c, r - 1) || !filled(c, r + 1);
      for (let d = 0; d < depth; d++) {
        const inside = hollow && depth > 2 && d > 0 && d < depth - 1 && !edge;
        const b        = [(c - (cols - 1) / 2) * cell, ((rows - 1) / 2 - r) * cell, (d - (depth - 1) / 2) * cell, inside ? 0 : size];
        if (tint) b.push(tint);
        out.push(b);
      }
    }
  return out;
}

/** Same as fromImage, for SVG markup. Set a viewBox on the SVG; colours come from its fills. */
export async function fromSvg(svg        , options               = {})                   {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.documentElement;
  const box = (root.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  const vw = box[2] || parseFloat(root.getAttribute("width") ?? "") || 300;
  const vh = box[3] || parseFloat(root.getAttribute("height") ?? "") || 150;
  // Draw it large, so the samples are clean.
  const scale = 1024 / Math.max(vw, vh);
  root.setAttribute("width", String(Math.round(vw * scale)));
  root.setAttribute("height", String(Math.round(vh * scale)));
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" }));
  try {
    return await fromImage(url, { read: "alpha", ...options });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A word or short phrase in blocks. Use \n for a second line. */
export async function fromText(text        , options                                                        = {})                   {
  const { font = "800 160px system-ui, sans-serif", lineHeight = 1.05, ...rest } = options;
  if (document.fonts?.ready) await document.fonts.ready;
  const lines = text.split("\n");
  const c = document.createElement("canvas");
  const g = c.getContext("2d") ;
  g.font = font;
  const px = parseFloat(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? "160");
  const wide = Math.max(...lines.map((l) => g.measureText(l).width));
  c.width = Math.ceil(wide + px * 0.2);
  c.height = Math.ceil(px * lineHeight * lines.length + px * 0.2);
  g.font = font; // resizing the canvas resets the context
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillStyle = "#000";
  lines.forEach((l, i) => g.fillText(l, c.width / 2, px * 0.1 + px * lineHeight * (i + 0.5)));
  return fromImage(c, { read: "alpha", columns: Math.round((c.width / px) * 14), ...rest });
}

// ---- from-data.ts ----
/**
 * Block World: shapes from numbers and places.
 * No three.js and no DOM, so these also run on a server or in tests.
 * When a shape shows real data, say what one block means in the page's text.
 */
                                     

const mix = (a        , b        , t        ) => {
  const p = (h        ) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const range = (vals          ) => {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of vals) (lo = Math.min(lo, v)), (hi = Math.max(hi, v));
  return hi - lo < 1e-9 ? [lo - 1, hi] : [lo, hi];
};

                           
                                
                 
                                                  
                  
                                                                                                           
                     
                                                                   
               
  

/**
 * - bars:    number[]: a column of stacked cubes per value
 * - ridge:   number[][]: one ridgeline per row, rows go back in depth
 * - terrain: number[][]: a height map, one column per cell
 * - waffle:  number[]: 100 blocks shared out by value (each block is 1%)
 */
export function fromData(values                       , options                                                                 )          {
  const { kind, width = 8, height = 3.5, colours, gap = 0.12 } = options;
  const out          = [];

  if (kind === "bars" || kind === "waffle") {
    const vals = values            ;
    if (kind === "waffle") {
      const counts = allocate(vals, 100);
      const cell = width / 10;
      let n = 0;
      counts.forEach((c, cat) => {
        for (let k = 0; k < c; k++, n++) {
          const x = n % 10;
          const z = Math.floor(n / 10);
          const b        = [(x - 4.5) * cell, cell * (1 - gap) * 0.5, (z - 4.5) * cell, cell * (1 - gap)];
          if (colours?.length) b.push(colours[cat % colours.length]);
          out.push(b);
        }
      });
      return out;
    }
    const levels = 14;
    const max = Math.max(...vals, 1e-9);
    const across = 2; // each bar is two blocks wide and deep
    const cell = width / (vals.length * (across + 1) - 1);
    vals.forEach((v, i) => {
      const n = Math.max(1, Math.round((v / max) * levels));
      const unit = Math.min(cell, height / levels);
      for (let y = 0; y < n; y++)
        for (let a = 0; a < across; a++)
          for (let d = 0; d < across; d++) {
            const x = (i * (across + 1) + a) * cell - width / 2 + cell / 2;
            const b        = [x, (y + 0.5) * unit, (d - 0.5) * cell, Math.min(cell, unit) * (1 - gap)];
            if (colours?.length) b.push(colours[i % colours.length]);
            out.push(b);
          }
    });
    return out;
  }

  const grid = values              ;
  const [lo, hi] = range(grid.flat());
  const rows = grid.length;
  const cols = Math.max(...grid.map((r) => r.length));
  const cell = width / cols;
  const depthStep = kind === "ridge" ? cell * 2.2 : cell;
  const [low, high] = colours?.length ? [colours[0], colours[colours.length - 1]] : [undefined, undefined];
  grid.forEach((row, r) =>
    row.forEach((v, c) => {
      const t = (v - lo) / (hi - lo);
      const h = Math.max(cell * 0.4, 0.08 * height + t * height);
      const size = cell * (1 - gap);
      const b        = [(c - (cols - 1) / 2) * cell, h / 2, (r - (rows - 1) / 2) * depthStep, size];
      b[4] = low && high ? mix(low, high, t) : undefined;
      b[5] = h / size;
      out.push(b);
    }),
  );
  return out;
}

                            
                                                                                                               
                                          
                                   
                  
                                                                                                  
                 
                
                                                            
                  
                  
  

/** Places blocks at points. A third number per point stacks blocks there (a value, a count). */
export function fromPoints(points                                                    , options               = {})          {
  const { projection = "globe", radius = 3.4, scale = 0.045, size = 0.14, levels = 6, colour } = options;
  const max = Math.max(1e-9, ...points.map((p) => p[2] ?? 0));
  const out          = [];
  for (const p of points) {
    const n = p[2] === undefined ? 1 : Math.max(1, Math.round((p[2] / max) * levels));
    if (projection === "globe") {
      const lat = (p[0] * Math.PI) / 180;
      const lon = (p[1] * Math.PI) / 180;
      const dir = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
      for (let k = 0; k < n; k++) {
        const r = radius + size * (k + 0.5);
        const b        = [dir[0] * r, dir[1] * r, dir[2] * r, size];
        if (colour) b.push(colour);
        out.push(b);
      }
    } else {
      const [x, z] = projection === "flat" ? [p[1] * scale, -p[0] * scale] : [p[0], p[1]];
      const b        = [x, (size * n) / 2, z, size, colour, n];
      out.push(b);
    }
  }
  return out;
}

// ---- pixel-field.ts ----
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

// ---- pixel-chart.ts ----
/**
 * Block World 2D: a line chart with fading pixel columns beneath it. Drag or hover to read a point.
 * No dependencies. Draws on a canvas inside the element you give it; colours come from CSS variables.
 *
 *   const chart = pixelChart(el, [12, 14, 13, 18], { label: "Visits per week", format: (v) => `${v}k` });
 *   chart.update(newData);  chart.destroy();
 */

                                 
                                                                              
                
                  
                                                                      
                
                                                                    
                           
     
                                                                                      
                                                                                                       
     
                                                                                 
                                                          
                                           
                                                                     
                                                                            
  

const NOISE = Array.from({ length: 1024 }, (_, i) => {
  let h = 2166136261 ^ i;
  h = Math.imul(h ^ (h >>> 13), 1597334677);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
});

function rgb(colour        , el             ) {
  const probe = document.createElement("span");
  probe.style.color = colour;
  el.appendChild(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return (c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).join(",");
}

export function pixelChart(el             , data          , options                   ) {
  const o = options;
  const height = o.height ?? 220;
  el.classList.add("bw-chart");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", o.label);
  el.style.height = `${height}px`;
  const canvas = document.createElement("canvas");
  const tip = document.createElement("span");
  tip.className = "bw-chart-tip";
  tip.hidden = true;
  el.append(canvas, tip);
  const g = canvas.getContext("2d") ;

  let values = data.slice();
  let shown           = [];
  let goal           = [];
  let hover                = null;
  let w = 0;
  let raf = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let lo = 0;
  let hi = 1;

  const css = getComputedStyle(el);
  const pick = (key                                    , fallback        ) => o.colours?.[key] ?? (css.getPropertyValue(`--bw-chart-${key}`).trim() || fallback);
  let colours = { line: "", pixel: "", rule: "", ring: "" };
  const readColours = () => {
    colours = { line: pick("line", "#3346d3"), pixel: rgb(pick("pixel", "#3346d3"), el), rule: pick("rule", "rgba(0,0,0,.08)"), ring: pick("ring", "#ffffff") };
  };

  const scale = () => {
    const all = o.baseline == null ? values : [...values, o.baseline];
    lo = Math.min(...all);
    hi = Math.max(...all);
    if (hi - lo < 1e-9) (lo -= 1), (hi += 1);
    goal = values.map((v) => (v - lo) / (hi - lo));
    if (still.matches || shown.length !== goal.length) shown = still.matches ? goal.slice() : goal.map(() => 0);
  };

  function draw() {
    let moving = false;
    for (let i = 0; i < shown.length; i++) {
      const d = goal[i] - shown[i];
      if (Math.abs(d) > 0.0008) (shown[i] += d * 0.16), (moving = true);
      else shown[i] = goal[i];
    }
    const cell = o.cell ?? (w < 520 ? 7 : 10);
    const size = cell - 2;
    const top = 18;
    const floor = Math.round(height * 0.16);
    const inset = 8;
    const n = shown.length;
    const X = (i        ) => (i / Math.max(1, n - 1)) * (w - inset);
    const Y = (v        ) => top + (1 - v) * (height - top - floor);
    g.clearRect(0, 0, w, height);
    if (n < 2) return;
    const cut = hover == null ? Infinity : X(hover);

    g.fillStyle = colours.rule;
    for (let x = cell * 4 - 1; x < w; x += cell * 4) g.fillRect(x, top, 1, height - top);

    // Pixels under the line: bright near it, fading towards the floor.
    for (let k = 0, cols = Math.ceil(w / cell); k < cols; k++) {
      const x = k * cell;
      const at = Math.min(n - 1, ((x + size / 2) / (w - inset)) * (n - 1));
      const i0 = Math.floor(at);
      const v = shown[i0] + ((shown[i0 + 1] ?? shown[i0]) - shown[i0]) * (at - i0);
      const y0 = Y(v) + 5;
      const depth = height - y0;
      const dim = x > cut ? 0.3 : 1;
      for (let y = Math.ceil(y0 / cell) * cell; y < height; y += cell) {
        const fade = 1 - (y - y0) / depth;
        const a = Math.pow(fade, 1.7) * (0.22 + 0.78 * NOISE[(k * 37 + (y / cell) * 101) % 1024]) * dim;
        if (a < 0.03) continue;
        g.fillStyle = `rgba(${colours.pixel},${a.toFixed(3)})`;
        g.fillRect(x, y, size, size);
      }
    }

    if (o.baseline != null) {
      g.strokeStyle = colours.line;
      g.globalAlpha = 0.45;
      g.setLineDash([2, 4]);
      g.lineWidth = 1;
      g.beginPath();
      const by = Y((o.baseline - lo) / (hi - lo));
      g.moveTo(0, by);
      g.lineTo(w, by);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }

    const trace = (from        , to        , alpha        ) => {
      g.globalAlpha = alpha;
      g.strokeStyle = colours.line;
      g.lineWidth = 2.25;
      g.lineJoin = "round";
      g.beginPath();
      for (let i = from; i <= to; i++) (i === from ? g.moveTo(X(i), Y(shown[i])) : g.lineTo(X(i), Y(shown[i])));
      g.stroke();
      g.globalAlpha = 1;
    };
    const end = n - 1;
    trace(0, hover ?? end, 1);
    if (hover != null && hover < end) trace(hover, end, 0.35);

    // The marker is a turned square, like the blocks.
    const m = hover ?? end;
    if (hover != null) {
      g.fillStyle = colours.line;
      g.globalAlpha = 0.35;
      g.fillRect(X(m) - 0.5, 0, 1, height);
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(X(m), Y(shown[m]));
    g.rotate(Math.PI / 4);
    g.fillStyle = colours.ring;
    g.fillRect(-7, -7, 14, 14);
    g.fillStyle = colours.line;
    g.fillRect(-4.5, -4.5, 9, 9);
    g.restore();
    raf = moving ? requestAnimationFrame(draw) : 0;
  }
  const redraw = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  };

  const resize = () => {
    w = Math.round(el.getBoundingClientRect().width);
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${height}px`;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    redraw();
  };

  const setHover = (i               ) => {
    if (i === hover) return;
    hover = i;
    o.onScrub?.(i);
    if (i == null || !o.format) tip.hidden = true;
    else {
      tip.hidden = false;
      tip.textContent = typeof o.format === "function" ? o.format(values[i], i) : new Intl.NumberFormat(undefined, o.format).format(values[i]);
      tip.style.left = `${Math.min(w - 48, Math.max(48, (i / Math.max(1, values.length - 1)) * (w - 8)))}px`;
    }
    redraw();
  };
  const at = (clientX        ) => {
    const r = el.getBoundingClientRect();
    setHover(Math.round(Math.min(1, Math.max(0, (clientX - r.left) / (r.width - 8))) * (values.length - 1)));
  };
  const onMove = (e              ) => at(e.clientX);
  const onLeave = () => setHover(null);
  const onUp = (e              ) => e.pointerType !== "mouse" && setHover(null);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerdown", onMove);
  el.addEventListener("pointerleave", onLeave);
  el.addEventListener("pointercancel", onLeave);
  el.addEventListener("pointerup", onUp);
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  readColours();
  scale();
  resize();

  return {
    update(next          ) {
      values = next.slice();
      scale();
      redraw();
    },
    /** Read the --bw-* colours again, e.g. after a theme change. */
    restyle() {
      readColours();
      redraw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointercancel", onLeave);
      el.removeEventListener("pointerup", onUp);
      canvas.remove();
      tip.remove();
    },
  };
}

// ---- waffle.ts ----
/**
 * Block World 2D: a 100-block allocation chart. Each block is exactly 1%, and the total is always 100.
 * Returns HTML, so it works in the browser, on a server and in any framework.
 */

                                                                           

const esc = (s        ) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Fallback colours when a part has none: steps of the theme's main colour. */
const STEPS = ["var(--bw-mid, #3346d3)", "var(--bw-bright, #8b97ff)", "var(--bw-deep, #1a2690)", "var(--bw-pixel, #d4d8fc)", "var(--bw-muted, #5d6072)"];

export function waffle(parts              , { title = "", cols = 10 }                                    = {})         {
  const counts = allocate(parts.map((p) => p.value), 100);
  const colour = (i        ) => esc(parts[i].colour ?? STEPS[i % STEPS.length]);
  let n = 0;
  const cells = counts
    .flatMap((c, i) => Array.from({ length: c }, () => `<i style="--c:${colour(i)};--n:${n++}"></i>`))
    .join("");
  const summary = parts.map((p, i) => `${p.label} ${counts[i]}%`).join(", ");
  const legend = parts
    .map((p, i) => `<li><i style="--c:${colour(i)}"></i><span>${esc(p.label)}</span><b>${counts[i]}%</b></li>`)
    .join("");
  return `<figure class="bw-waffle">${title ? `<figcaption>${esc(title)} <small>Each block is 1%</small></figcaption>` : ""}<div class="bw-waffle-grid" style="--cols:${cols}" role="img" aria-label="${esc(`${title ? title + ": " : ""}${summary}`)}">${cells}</div><ul class="bw-waffle-key">${legend}</ul></figure>`;
}

// ---- themes.ts ----
/**
 * Block World presets. Each is one object: spread it into createBlockWorld (or pass it to <BlockWorld theme>)
 * and the 2D companions pick up the same colours through CSS variables (see themeStyle).
 * Copy one and change it: these are starting points, not a brand.
 */
                                     

/** Calm white with blue blocks. Unhurried, clean, product-page friendly. */
export const paper        = {
  name: "Paper",
  background: "#fbfbf9",
  palette: ["#3346d3", "#8792f2", "#eceefc"],
  roughness: 0.45,
  environment: 0.55,
  light: 2.6,
  shadow: { colour: "#1b2266", opacity: 0.16 },
  bevel: 0.16,
  stagger: 0.55,
  speed: 6,
  arc: 1,
  wave: 0.04,
  ui: { ink: "#12142a", muted: "#5d6072", paper: "#fbfbf9", deep: "#1a2690", mid: "#3346d3", bright: "#8b97ff", pixel: "#d4d8fc", hot: "#ffffff", line: "rgba(255,255,255,.22)" },
};

/** Dark, with blocks that glow. For launches, night modes and anything that should feel electric. */
export const night        = {
  name: "Night",
  background: "#07080b",
  palette: ["#232736", "#6ff0cc", "#d9fff4"],
  glow: [0, 0.9, 1.6],
  roughness: 0.35,
  metalness: 0.2,
  environment: 0.3,
  light: 1.5,
  shadow: { colour: "#000000", opacity: 0.55 },
  bevel: 0.18,
  stagger: 0.6,
  speed: 6,
  arc: 1.1,
  wave: 0.05,
  ui: { ink: "#eef3f1", muted: "#8b948f", paper: "#07080b", deep: "#07080b", mid: "#10231e", bright: "#1f5b4b", pixel: "#6ff0cc", hot: "#d9fff4", line: "rgba(111,240,204,.16)" },
};

/** Warm paper and a single red. Slow, loose and printed-looking: magazines, studios, portfolios. */
export const editorial        = {
  name: "Editorial",
  background: "#efe8dc",
  palette: ["#f7f2e8", "#d9caae", "#c2452d"],
  roughness: 0.82,
  environment: 0.7,
  light: 2.2,
  shadow: { colour: "#4a3420", opacity: 0.2 },
  bevel: 0.08,
  stagger: 0.8,
  speed: 4.5,
  arc: 0.6,
  wave: 0.02,
  ui: { ink: "#2a2118", muted: "#76695a", paper: "#efe8dc", deep: "#8e2e1d", mid: "#c2452d", bright: "#e7a27a", pixel: "#f4d9c4", hot: "#fff6ea", line: "rgba(255,246,234,.2)" },
};

/** Dense and quick: many small blocks, tight timing. For dashboards, data stories and maps. */
export const terrain        = {
  name: "Terrain",
  background: "#0f1512",
  palette: ["#2f4a3c", "#89b38a", "#f0d46a"],
  glow: [0, 0.04, 0.6],
  roughness: 0.6,
  environment: 0.45,
  light: 2,
  shadow: { colour: "#000000", opacity: 0.45 },
  bevel: 0.1,
  stagger: 0.3,
  speed: 8,
  arc: 0.4,
  wave: 0.02,
  ui: { ink: "#e8efe6", muted: "#8a988c", paper: "#0f1512", deep: "#0f1512", mid: "#1d3027", bright: "#3d6b52", pixel: "#89b38a", hot: "#f0d46a", line: "rgba(137,179,138,.16)" },
};

export const themes = { paper, night, editorial, terrain };

/** CSS variables for the 2D companions (PixelCard, PixelChart, Waffle, BlockButton). Put them on any wrapper. */
export function themeStyle(theme       )                         {
  return Object.fromEntries(Object.entries(theme.ui ?? {}).map(([k, v]) => [`--bw-${k}`, v]));
}

// ---- engine.ts ----
/**
 * Block World engine: thousands of rounded blocks in one draw call, moving
 * between shapes as a single "stage" number changes.
 *
 *   const world = createBlockWorld(canvas, { formations: [{ blocks: grid() }, { blocks: sphere() }] });
 *   world.start();
 *   world.setStage(1);   // fold the grid into a sphere
 *
 * Needs three.js (built and tested with r187) and WebGL2. Check supportsBlockWorld() first and show a still image if it says no.
 */
                                                                                                

/** True when this browser can draw a block world (WebGL2). */
export function supportsBlockWorld()          {
  try {
    return typeof document !== "undefined" && !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

const DEFAULT_PALETTE = ["#f2f1ee", "#d9d6cf", "#3a5cff"];
const DEFAULT_DIR       = [0.35, 0.3, 1];
const UP = new THREE.Vector3(0, 1, 0);

/** Seeded random numbers, so colours and seeds are the same on every load. */
function random(seed        ) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

                                                                                           
function boundsOf(blocks         )      {
  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const b of blocks) {
    const s = b[3];
    if (!(s > 0)) continue;
    const h = (s * (b[5] ?? 1)) / 2;
    min.min(new THREE.Vector3(b[0] - s / 2, b[1] - h, b[2] - s / 2));
    max.max(new THREE.Vector3(b[0] + s / 2, b[1] + h, b[2] + s / 2));
  }
  if (min.x === Infinity) min.set(-1, -1, -1), max.set(1, 1, 1);
  const centre = min.clone().add(max).multiplyScalar(0.5);
  return { min, max, centre, span: max.clone().sub(min).length() };
}

                                                                                                         

/** Camera framing for one formation, wide and tall versions. Fills in anything the view leaves out. */
function framingOf(view                  , box     , tall         )        {
  const v = tall ? { ...view, ...view?.phone } : view ?? {};
  const dir = new THREE.Vector3(...(v.dir ?? view?.dir ?? DEFAULT_DIR)).normalize();
  const centre = v.centre ? new THREE.Vector3(...v.centre) : box.centre.clone();
  let fit = v.fit;
  if (!fit) {
    // Measure the box as the camera will see it, then leave a margin.
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    let w = 0;
    let h = 0;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(centre);
      w = Math.max(w, Math.abs(c.dot(right)) * 2);
      h = Math.max(h, Math.abs(c.dot(up)) * 2);
    }
    fit = [w * 1.4, h * 1.4];
  }
  return { dir, centre, w: fit[0], h: fit[1], side: v.side ?? [0, 0] };
}

export function createBlockWorld(canvas                   , options                   )             {
  const o = { ...options };
  const formations = [...o.formations];
  if (!canvas || !formations?.length) throw new Error("createBlockWorld needs a canvas and at least one formation.");
  const palette = o.palette?.length ? o.palette : DEFAULT_PALETTE;
  const count = Math.max(1, o.count ?? Math.max(...formations.map((f) => f.blocks.length)));

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let still = motion.matches;
  const small = matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  const transparent = !!o.transparent;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent, powerPreference: "high-performance" });
  let ratio = Math.min(devicePixelRatio || 1, o.maxPixelRatio ?? (small ? 1.5 : 1.75));
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps your colours close to their real values
  const shadows = o.shadows !== false;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn every second frame below
  if (transparent) renderer.setClearColor(0x000000, 0);

  /* ------------------------------ formations → one texture ------------------------------ */
  // Three rows of texels per formation: [x, y, z, size], [r, g, b, glow], [tall, 0, 0, 0].
  const W = Math.min(count, 2048);
  const R = Math.ceil(count / W);
  const height = formations.length * 3 * R;
  if (height > renderer.capabilities.maxTextureSize) {
    renderer.dispose();
    throw new Error(`Too many blocks or formations for this device (${count} blocks × ${formations.length} formations).`);
  }
  const data = new Float32Array(W * height * 4);
  const colour = new THREE.Color();
  const texel = (f        , row        , i        ) => (((f * 3 + row) * R + Math.floor(i / W)) * W + (i % W)) * 4;
  const pack = (form           , f        ) => {
    const blocks = form.blocks;
    const n = blocks.length;
    const pick = random(9001 + f * 131);
    for (let i = 0; i < count; i++) {
      const own = i < n ? blocks[i] : undefined;
      // Spare blocks wait, hidden, inside a block of this shape, so they grow from it in the next one.
      const at = own ?? blocks[i % Math.max(1, n)] ?? [0, 0, 0, 0];
      const block = at         ;
      data.set([block[0], block[1], block[2], own ? Math.max(0, own[3]) : 0], texel(f, 0, i));
      const r = pick();
      let c = block[4];
      let slot = -1;
      if (!c) {
        const fc = form.colour;
        if (typeof fc === "function") c = fc(i, block);
        else if (Array.isArray(fc)) c = fc[Math.floor(r * fc.length)];
        else if (fc) c = fc;
        else {
          slot = r < 0.8 || palette.length < 2 ? 0 : r < 0.97 || palette.length < 3 ? 1 : 2;
          c = palette[slot];
        }
      }
      colour.set(c);
      const g = form.glow ?? (Array.isArray(o.glow) ? o.glow[Math.max(0, slot)] ?? 0 : o.glow) ?? 0;
      data.set([colour.r, colour.g, colour.b, typeof g === "function" ? g(i, block) : g], texel(f, 1, i));
      data.set([block[5] ?? 1, 0, 0, 0], texel(f, 2, i));
    }
  };
  formations.forEach(pack);
  const forms = new THREE.DataTexture(data, W, height, THREE.RGBAFormat, THREE.FloatType);
  forms.needsUpdate = true;

  const boxes = formations.map((f) => boundsOf(f.blocks));
  let span = Math.max(...boxes.map((b) => b.span)) / 10;

  /* ------------------------------ scene ------------------------------ */
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.05);
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = o.environment ?? 0.55;

  const key = new THREE.DirectionalLight("#ffffff", o.light ?? 2.6);
  const keyDir = new THREE.Vector3(-0.45, 0.85, 0.6).normalize();
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.setScalar(small ? 1024 : 1536);
    key.shadow.normalBias = 0.02;
    key.shadow.bias = -0.0006;
    key.shadow.radius = 5;
  }
  scene.add(key, key.target);

  const backgrounds = formations.map((f) => new THREE.Color(f.background ?? o.background ?? "#f4f3f0"));
  const background = backgrounds[0].clone();
  if (!transparent) scene.background = background;

  const uniforms                                 = {
    uForms: { value: forms },
    uW: { value: W },
    uR: { value: R },
    uStage: { value: 0 },
    uLast: { value: formations.length - 1 },
    uStagger: { value: o.stagger ?? 0.55 },
    uArc: { value: o.arc ?? 1 },
    uSpan: { value: span },
    uTime: { value: 0 },
    uIntro: { value: o.intro === false || still ? 1 : 0 },
    uWave: { value: 0 },
    uTouch: { value: 1 },
    uPress: { value: 0 },
    uRadius: { value: 1 },
    uShockAge: { value: 99 },
    uRayO: { value: new THREE.Vector3(0, 0, 999) },
    uRayD: { value: new THREE.Vector3(0, 0, -1) },
    uShockAt: { value: new THREE.Vector3() },
    uView: { value: new THREE.Vector3(0, 0, 1) },
  };

  // Shared corners let the GPU reuse each vertex instead of shading it three times.
  const raw = new RoundedBoxGeometry(1, 1, 1, 1, Math.min(0.5, o.bevel ?? 0.16));
  raw.deleteAttribute("uv");
  const box = mergeVertices(raw);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(box.getIndex());
  geometry.setAttribute("position", box.getAttribute("position"));
  geometry.setAttribute("normal", box.getAttribute("normal"));
  geometry.instanceCount = count;
  const seeds = new Float32Array(count * 4);
  const seedRandom = random(11);
  for (let i = 0; i < seeds.length; i++) seeds[i] = seedRandom();
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));

  const material = new THREE.MeshStandardMaterial({ roughness: o.roughness ?? 0.5, metalness: o.metalness ?? 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      BLOCK_GLSL +
      shader.vertexShader
        .replace("#include <beginnormal_vertex>", "vec3 blockP; vec3 objectNormal; placeBlock(position, normal, blockP, objectNormal);")
        .replace("#include <begin_vertex>", "vec3 transformed = blockP;");
    shader.fragmentShader =
      "varying vec3 vBlock;\nvarying float vGlow;\n" +
      shader.fragmentShader
        .replace("#include <color_fragment>", "diffuseColor.rgb = vBlock;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vBlock * vGlow;");
  };
  // Shadows must move exactly like the blocks, so the depth pass runs the same shader.
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      BLOCK_GLSL + shader.vertexShader.replace("#include <begin_vertex>", "vec3 transformed; vec3 unusedN; placeBlock(position, vec3(0.0, 1.0, 0.0), transformed, unusedN);");
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = shadows;
  mesh.frustumCulled = false; // the shader moves blocks, so three.js can't know where they are
  scene.add(mesh);

  const floorMaterial = new THREE.ShadowMaterial({ color: o.shadow?.colour ?? "#000000", opacity: o.shadow?.opacity ?? 0.16 });
  const floorGeometry = new THREE.PlaneGeometry(1, 1);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.visible = shadows;
  scene.add(floor);

  /* ------------------------------ camera ------------------------------ */
  const camera = new THREE.PerspectiveCamera(o.fov ?? 28, 1, 0.05, 1000);
  let width = 1;
  let viewH = 1;
  let frames          = [];
  const reframe = () => {
    const tall = width / viewH < 0.85;
    frames = formations.map((f, i) => framingOf(f.view, boxes[i], tall));
  };
  const dir = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const look = new THREE.Vector2();
  let visibleHeight = 10;
  const distanceFor = (f       ) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // A picture moved aside has less room on one side, so the shape must fit in what is left.
    const w = f.w / Math.max(0.2, 1 - 2 * Math.abs(f.side[0]));
    const h = f.h / Math.max(0.2, 1 - 2 * Math.abs(f.side[1]));
    return Math.max(h / (2 * tan), w / (2 * tan * camera.aspect));
  };
  function place(stage        ) {
    const i = THREE.MathUtils.clamp(Math.floor(stage), 0, Math.max(0, frames.length - 2));
    const a = frames[i];
    const b = frames[Math.min(i + 1, frames.length - 1)];
    const t = THREE.MathUtils.smoothstep(stage - i, 0, 1);
    dir.lerpVectors(a.dir, b.dir, t);
    const parallax = still ? 0 : o.parallax ?? 0.06;
    dir.applyAxisAngle(UP, -look.x * parallax);
    dir.y += look.y * parallax * 0.8;
    dir.normalize();
    centre.lerpVectors(a.centre, b.centre, t);
    const dist = THREE.MathUtils.lerp(distanceFor(a), distanceFor(b), t);
    visibleHeight = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.copy(centre).addScaledVector(dir, dist);
    camera.lookAt(centre);
    const sx = THREE.MathUtils.lerp(a.side[0], b.side[0], t);
    const sy = THREE.MathUtils.lerp(a.side[1], b.side[1], t);
    camera.setViewOffset(width, viewH, -sx * width, sy * viewH, width, viewH);
    camera.updateMatrixWorld();
    (uniforms.uView.value                 ).copy(dir);

    // Ground and light follow the shape that is showing.
    const ba = boxes[i];
    const bb = boxes[Math.min(i + 1, boxes.length - 1)];
    const floorY = THREE.MathUtils.lerp(ba.min.y, bb.min.y, t) - span * 0.02;
    const reach = Math.max(ba.span, bb.span);
    floor.position.set(centre.x, floorY, centre.z);
    floor.scale.setScalar(reach * 6);
    key.target.position.copy(centre);
    key.position.copy(centre).addScaledVector(keyDir, reach * 1.6);
    key.target.updateMatrixWorld();
    if (shadows) {
      const c = key.shadow.camera;
      c.left = c.bottom = -reach * 0.65;
      c.right = c.top = reach * 0.65;
      c.near = reach * 0.1;
      c.far = reach * 3.5;
      c.updateProjectionMatrix();
    }
    const touchA = formations[i].touch ?? 1;
    const touchB = formations[Math.min(i + 1, formations.length - 1)].touch ?? 1;
    uniforms.uTouch.value = THREE.MathUtils.lerp(touchA, touchB, t);
  }

  /* ------------------------------ pointer ------------------------------ */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, inside: false, down: false };
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const aim = (x        , y        ) => {
    ndc.set((x / width) * 2 - 1, 1 - (y / viewH) * 2);
    ray.setFromCamera(ndc, camera);
  };

  function setPointer(x               , y = 0, down = false) {
    if (x === null) {
      pointer.inside = false;
      pointer.down = false;
      return;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.inside = x >= 0 && y >= 0 && x <= width && y <= viewH;
    pointer.down = down && pointer.inside;
    dirty = true;
  }
  function pulse(x = width / 2, y = viewH / 2) {
    if (still || o.shock === false) return;
    aim(x, y);
    plane.setFromNormalAndCoplanarPoint(dir, centre);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    (uniforms.uShockAt.value                 ).copy(hit);
    uniforms.uShockAge.value = 0;
    dirty = true;
  }

  // Built-in pointer handling: hold to press, click or tap to send a ring. Links, buttons and fields keep their clicks.
  const skip = (e       ) => e.target instanceof Element && !!e.target.closest("a, button, input, select, textarea, label, summary, [data-blocks-ignore]");
  const local = (e              ) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top]         ;
  };
  let tap                                             = null;
  const onMove = (e              ) => {
    const [x, y] = local(e);
    setPointer(x, y, pointer.down && e.pointerType === "mouse");
  };
  const onDown = (e              ) => {
    if (skip(e)) return;
    const [x, y] = local(e);
    if (e.pointerType === "mouse") {
      setPointer(x, y, e.button === 0);
      if (pointer.inside && e.button === 0) pulse(x, y);
    } else tap = { x, y, t: performance.now() };
  };
  const onUp = (e              ) => {
    pointer.down = false;
    if (tap && e.pointerType !== "mouse") {
      const [x, y] = local(e);
      if (Math.hypot(x - tap.x, y - tap.y) < 12 && performance.now() - tap.t < 400) pulse(x, y);
      tap = null;
      setPointer(null);
    }
  };
  const onLeave = () => setPointer(null);
  const onCancel = () => {
    tap = null;
    setPointer(null);
  };
  if (o.pointer !== false) {
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    addEventListener("pointerup", onUp, { passive: true });
    addEventListener("pointercancel", onCancel, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }

  /* ------------------------------ frame loop ------------------------------ */
  let target = 0;
  let stage = 0;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let average = 1 / 60;
  let count2 = 0;
  let wanted = false;
  let onScreen = true;
  let dirty = true;
  let ready = false;
  const listeners = new Set                         ();

  function draw(dt        ) {
    const ease = (rate        ) => (still || dt === 0 ? 1 : 1 - Math.exp(-rate * dt));
    const before = stage;
    stage += (target - stage) * ease(o.speed ?? 7);
    if (Math.abs(target - stage) < 0.0005) stage = target;
    const moving = stage !== before || uniforms.uIntro.value < 1 || uniforms.uShockAge.value < 4;
    if (still && !moving && !dirty) return; // nothing to redraw: save the battery
    dirty = false;

    uniforms.uStage.value = stage;
    uniforms.uTime.value += dt;
    uniforms.uShockAge.value += dt;
    uniforms.uIntro.value = Math.min(1, uniforms.uIntro.value + dt / (o.intro || 2.2));
    uniforms.uWave.value = still ? 0 : (o.wave ?? 0.04) * span;
    look.x += ((pointer.inside ? ndc.x : 0) - look.x) * ease(3);
    look.y += ((pointer.inside ? -ndc.y : 0) - look.y) * ease(3);

    const i = Math.min(Math.floor(stage), backgrounds.length - 2);
    if (i >= 0) background.lerpColors(backgrounds[i], backgrounds[i + 1], THREE.MathUtils.clamp(stage - i, 0, 1));
    place(stage);

    uniforms.uRadius.value = visibleHeight * 0.09;
    const pressing = pointer.down && o.press !== false && !still;
    uniforms.uPress.value += ((pressing ? 1 : 0) - uniforms.uPress.value) * ease(6);
    if (pointer.inside) {
      aim(pointer.x, pointer.y);
      (uniforms.uRayO.value                 ).copy(ray.ray.origin);
      (uniforms.uRayD.value                 ).lerp(ray.ray.direction, ease(12)).normalize();
    }

    renderer.shadowMap.needsUpdate = shadows && (dt === 0 || still || count2++ % 2 === 0);
    renderer.render(scene, camera);
    listeners.forEach((fn) => fn(api));
    if (!ready) {
      ready = true;
      o.onReady?.();
    }
  }
  function loop(now        ) {
    raf = requestAnimationFrame(loop);
    // The first frame's timestamp can be a little before performance.now(), so never let time run backwards.
    const dt = Math.max(0, (now - last) / 1000);
    last = Math.max(last, now);
    // If frames stay slow, lower the resolution instead of the frame rate.
    // A smoothed frame time, so frames that alternate between fast and slow still count as slow.
    if (dt > 0 && dt < 0.2 && !still) {
      average += (dt - average) * 0.05;
      slow = average > 0.02 ? slow + dt : 0; // seconds spent under about 50 fps
      if (slow > 1 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.84);
        renderer.setPixelRatio(ratio);
        slow = 0;
        average = 1 / 60;
      }
    }
    draw(Math.min(dt, 0.05));
  }
  const running = () => raf !== 0;
  function run() {
    if (raf || !wanted || !onScreen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    listeners.forEach((fn) => fn(api)); // lets pins hide themselves
  }
  const onVisibility = () => (document.hidden ? pause() : run());
  document.addEventListener("visibilitychange", onVisibility);
  const onMotion = () => {
    still = motion.matches;
    if (still) uniforms.uIntro.value = 1;
    dirty = true;
  };
  motion.addEventListener("change", onMotion);
  const io =
    o.autoPause !== false && "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          onScreen ? run() : pause();
        })
      : null;
  io?.observe(canvas);

  function resize() {
    const b = canvas.getBoundingClientRect();
    width = Math.max(1, b.width);
    viewH = Math.max(1, b.height);
    renderer.setSize(width, viewH, false);
    camera.aspect = width / viewH;
    camera.updateProjectionMatrix();
    reframe();
    dirty = true;
    if (!raf) draw(0);
  }
  resize();

  const api             = {
    setStage(value, { jump = false } = {}) {
      if (!Number.isFinite(value)) return;
      target = THREE.MathUtils.clamp(value, 0, formations.length - 1);
      if (jump || still) stage = target;
      dirty = true;
      if (!raf) draw(0);
    },
    get stage() {
      return stage;
    },
    get target() {
      return target;
    },
    setPointer,
    pulse,
    setFormation(index, form) {
      if (index < 0 || index >= formations.length) throw new Error(`setFormation: there is no formation ${index}.`);
      if (form.blocks.length > count) console.warn(`setFormation: ${form.blocks.length} blocks, but this world has ${count}. The rest are left out.`);
      formations[index] = form;
      pack(form, index);
      forms.needsUpdate = true;
      boxes[index] = boundsOf(form.blocks);
      span = Math.max(...boxes.map((b) => b.span)) / 10;
      uniforms.uSpan.value = span;
      backgrounds[index].set(form.background ?? o.background ?? "#f4f3f0");
      reframe();
      dirty = true;
      if (!raf) draw(0);
    },
    tune(values) {
      Object.assign(o, values);
      if (values.stagger !== undefined) uniforms.uStagger.value = values.stagger;
      if (values.arc !== undefined) uniforms.uArc.value = values.arc;
      dirty = true;
    },
    pin(point      )      {
      const v = new THREE.Vector3(...point).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (0.5 - v.y * 0.5) * viewH;
      return { x, y, visible: running() && v.z < 1 && x > -40 && y > -40 && x < width + 40 && y < viewH + 40 };
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    resize,
    start() {
      wanted = true;
      run();
    },
    stop() {
      wanted = false;
      pause();
    },
    get running() {
      return running();
    },
    canvas,
    formations,
    get quality() {
      return ratio;
    },
    get count() {
      return count;
    },
    dispose() {
      wanted = false;
      pause();
      listeners.clear();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      [forms, raw, box, geometry, material, depth, floorGeometry, floorMaterial, env, room, key].forEach((item) => item.dispose());
      renderer.dispose();
    },
  };
  return api;
}

// ---- scroll.ts ----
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
                                          

                             
                                                                     
                
                                                                                        
                      
                                                                            
                  
                                                         
                                    
  

const clamp = (v        ) => Math.min(1, Math.max(0, v));

export function bindScroll(world            , sections                       , options                = {}) {
  const { span = 0.9, fadeWords = true, pause = true, onStage } = options;
  const els = [...sections];
  const names = world.formations.map((f) => f.name);
  const shapeOf = (el             ) => {
    const s = el.dataset.shape ?? "0";
    const byName = names.indexOf(s);
    return byName >= 0 ? byName : Math.max(0, Math.min(names.length - 1, Number(s) || 0));
  };
  let boxes                                                                              = [];
  let vh = innerHeight;

  const measure = () => {
    vh = innerHeight;
    boxes = els.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, height: r.height, shape: shapeOf(el), words: el.querySelector             ("[data-words]") };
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
        const w = el.querySelector             ("[data-words]");
        if (w) (w.style.opacity = ""), (w.style.visibility = "");
      });
    },
  };
}
