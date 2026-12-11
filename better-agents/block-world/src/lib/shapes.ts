/**
 * Block World: ready-made shapes and tools for any list of blocks.
 * Every helper returns Block[] ([x, y, z, size, colour?, tall?]) centred on the origin, about 8 units wide.
 * No three.js needed here, so these also run on a server or in tests.
 */
import type { Block, Vec3 } from "./types";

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
export function grid({ cols = 28, rows = 18, layers = 1, size = 0.26, gap = 0.04, facing = "front" }: { cols?: number; rows?: number; layers?: number; size?: number; gap?: number; facing?: "front" | "up" } = {}): Block[] {
  const step = size + gap;
  const out: Block[] = [];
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
export function sphere({ count = 1400, radius = 3.4, size = 0.26, solid = false }: { count?: number; radius?: number; size?: number; solid?: boolean } = {}): Block[] {
  const out: Block[] = [];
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
export function helix({ count = 1200, turns = 3.5, radius = 2.2, height = 8, strands = 2, size = 0.24 }: { count?: number; turns?: number; radius?: number; height?: number; strands?: number; size?: number } = {}): Block[] {
  const out: Block[] = [];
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
export function scatter({ count = 1200, box = [11, 6, 5], size = 0.2, seed = 3 }: { count?: number; box?: Vec3; size?: number; seed?: number } = {}): Block[] {
  const rand = seeded(seed);
  return Array.from({ length: count }, () => [(rand() - 0.5) * box[0], (rand() - 0.5) * box[1], (rand() - 0.5) * box[2], size * (0.55 + rand() * 0.6)] as Block);
}

/** A solid tower. Blocks hidden inside it get size 0, so they cost nothing to draw. */
export function stack({ cols = 6, rows = 6, levels = 16, size = 0.3, gap = 0.02 }: { cols?: number; rows?: number; levels?: number; size?: number; gap?: number } = {}): Block[] {
  const step = size + gap;
  const out: Block[] = [];
  for (let y = 0; y < levels; y++)
    for (let z = 0; z < rows; z++)
      for (let x = 0; x < cols; x++) {
        const inner = x > 0 && x < cols - 1 && z > 0 && z < rows - 1 && y < levels - 1;
        out.push([(x - (cols - 1) / 2) * step, (y - (levels - 1) / 2) * step, (z - (rows - 1) / 2) * step, inner ? 0 : size]);
      }
  return out;
}

/** Join several lists into one shape. */
export function merge(...lists: Block[][]): Block[] {
  return lists.flat();
}

/** Smallest box around the visible blocks. */
export function bounds(blocks: Block[]) {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const b of blocks) {
    if (!(b[3] > 0)) continue;
    const half = [b[3] / 2, (b[3] * (b[5] ?? 1)) / 2, b[3] / 2];
    for (let k = 0; k < 3; k++) {
      const v = b[k] as number;
      min[k] = Math.min(min[k], v - half[k]);
      max[k] = Math.max(max[k], v + half[k]);
    }
  }
  if (min[0] === Infinity) return { min: [0, 0, 0] as Vec3, max: [0, 0, 0] as Vec3, size: [0, 0, 0] as Vec3, centre: [0, 0, 0] as Vec3 };
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] as Vec3, centre: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2] as Vec3 };
}

/** Move, scale or turn a shape. `turn` is in degrees around the vertical axis. */
export function move(blocks: Block[], { by = [0, 0, 0], scale = 1, turn = 0 }: { by?: Vec3; scale?: number; turn?: number } = {}): Block[] {
  const a = (turn * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return blocks.map((b) => {
    const x = b[0] * scale;
    const z = b[2] * scale;
    const out = [x * c + z * s + by[0], b[1] * scale + by[1], -x * s + z * c + by[2], b[3] * scale] as Block;
    if (b[4] !== undefined || b[5] !== undefined) out.push(b[4], b[5]);
    return out;
  });
}

/** Centre a shape on a point (default the origin). With `ground`, its lowest block sits on y = 0 instead. */
export function centre(blocks: Block[], { at = [0, 0, 0], ground = false }: { at?: Vec3; ground?: boolean } = {}): Block[] {
  const box = bounds(blocks);
  return move(blocks, { by: [at[0] - box.centre[0], ground ? at[1] - box.min[1] : at[1] - box.centre[1], at[2] - box.centre[2]] });
}

/**
 * Match a shape to an exact block count.
 * - Too many blocks: keeps an even sample, visible blocks first.
 * - Too few: "hide" adds invisible blocks, "repeat" doubles blocks up so more of them travel,
 *   "bury" tucks smaller copies inside existing blocks (they show while travelling, never at rest).
 */
export function fit(blocks: Block[], count: number, { mode = "hide" }: { mode?: "hide" | "repeat" | "bury" } = {}): Block[] {
  const shown = blocks.filter((b) => b[3] > 0);
  const sample = (list: Block[], n: number) => Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]);
  if (shown.length >= count) return sample(shown, count);
  if (blocks.length >= count) return shown.concat(sample(blocks.filter((b) => !(b[3] > 0)), count - shown.length));
  if (!shown.length) return blocks.concat(Array.from({ length: count - blocks.length }, () => [0, 0, 0, 0] as Block));
  const extra = Array.from({ length: count - blocks.length }, (_, i) => {
    const b = shown[(i * 7919) % shown.length];
    const copy = b.slice() as Block;
    copy[3] = mode === "hide" ? 0 : mode === "bury" ? b[3] * 0.7 : b[3];
    return copy;
  });
  return blocks.concat(extra);
}
