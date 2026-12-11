/**
 * Block World: shapes from numbers and places.
 * No three.js and no DOM, so these also run on a server or in tests.
 * When a shape shows real data, say what one block means in the page's text.
 */
                                     
import { allocate } from "./allocate.js";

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
