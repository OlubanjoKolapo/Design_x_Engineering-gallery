/**
 * Block World: turn a logo, picture, SVG or word into blocks.
 * Runs in the browser (it draws the image on a small canvas and reads the pixels).
 */
import type { Block } from "./types";

export type ImageOptions = {
  /** Blocks across. Default 56. More columns = more detail and more blocks. */
  columns?: number;
  /** World width of the result. Default 8. */
  width?: number;
  /** Layers of blocks front to back. Default 2. */
  depth?: number;
  /** How much of each cell a block fills (0 to 1). Default 0.9. */
  fill?: number;
  /** How solid a cell must be to get a block (0 to 1). Default 0.5. */
  threshold?: number;
  /** What counts as "ink": transparency, dark pixels or light pixels. Default "auto". */
  read?: "auto" | "alpha" | "dark" | "light";
  /** "image" keeps the picture's colours. A colour string paints every block. Leave it out to use the formation's colour. */
  colour?: "image" | string;
  /** Hide blocks no one can see (inside layers). Default true. */
  hollow?: boolean;
};

type Source = string | HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas;

async function load(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = "anonymous"; // other sites must allow it (CORS), or the pixels can't be read
  img.src = src;
  await img.decode();
  return img;
}

const sizeOf = (s: Exclude<Source, string>) =>
  "naturalWidth" in s ? [s.naturalWidth, s.naturalHeight] : [s.width, s.height];

/** Shrinks in halves, which keeps thin lines that a single big step would lose. */
function shrink(src: CanvasImageSource, w: number, h: number, cols: number, rows: number) {
  let cur: CanvasImageSource = src;
  let cw = w;
  let ch = h;
  while (cw / 2 > cols * 2 && ch / 2 > rows * 2) {
    const next = document.createElement("canvas");
    next.width = Math.round(cw / 2);
    next.height = Math.round(ch / 2);
    const g = next.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(cur, 0, 0, next.width, next.height);
    cur = next;
    cw = next.width;
    ch = next.height;
  }
  const out = document.createElement("canvas");
  out.width = cols;
  out.height = rows;
  const g = out.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(cur, 0, 0, cols, rows);
  return g.getImageData(0, 0, cols, rows).data;
}

/** Sample an image into blocks. Transparent or plain backgrounds are left empty. */
export async function fromImage(source: Source, options: ImageOptions = {}): Promise<Block[]> {
  const { columns = 56, width = 8, depth = 2, fill = 0.9, threshold = 0.5, read = "auto", colour, hollow = true } = options;
  const img = typeof source === "string" ? await load(source) : source;
  const [w, h] = sizeOf(img);
  if (!w || !h) throw new Error("fromImage: the image has no size yet.");
  const cols = Math.max(2, Math.round(columns));
  const rows = Math.max(2, Math.round((cols * h) / w));
  const px = shrink(img as CanvasImageSource, w, h, cols, rows);

  // Decide what "ink" means: transparency if there is any, otherwise whatever differs from the corners.
  let mode = read;
  if (mode === "auto") {
    let clear = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 200) clear++;
    if (clear > (cols * rows) / 20) mode = "alpha";
    else {
      const lum = (i: number) => (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
      const corners = [0, (cols - 1) * 4, (rows - 1) * cols * 4, (rows * cols - 1) * 4].map(lum);
      mode = corners.reduce((a, b) => a + b, 0) / 4 > 0.5 ? "dark" : "light";
    }
  }
  const ink = (i: number) => {
    const a = px[i + 3] / 255;
    if (mode === "alpha") return a;
    const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    return (mode === "dark" ? 1 - l : l) * a;
  };

  const on = new Uint8Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) on[i] = ink(i * 4) >= threshold ? 1 : 0;
  const filled = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && on[r * cols + c] === 1;

  const cell = width / cols;
  const size = cell * fill;
  const hex = (i: number) => "#" + [px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
  const out: Block[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (!filled(c, r)) continue;
      const i = (r * cols + c) * 4;
      const tint = colour === "image" ? hex(i) : colour;
      const edge = !filled(c - 1, r) || !filled(c + 1, r) || !filled(c, r - 1) || !filled(c, r + 1);
      for (let d = 0; d < depth; d++) {
        const inside = hollow && depth > 2 && d > 0 && d < depth - 1 && !edge;
        const b: Block = [(c - (cols - 1) / 2) * cell, ((rows - 1) / 2 - r) * cell, (d - (depth - 1) / 2) * cell, inside ? 0 : size];
        if (tint) b.push(tint);
        out.push(b);
      }
    }
  return out;
}

/** Same as fromImage, for SVG markup. Set a viewBox on the SVG; colours come from its fills. */
export async function fromSvg(svg: string, options: ImageOptions = {}): Promise<Block[]> {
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
export async function fromText(text: string, options: ImageOptions & { font?: string; lineHeight?: number } = {}): Promise<Block[]> {
  const { font = "800 160px system-ui, sans-serif", lineHeight = 1.05, ...rest } = options;
  if (document.fonts?.ready) await document.fonts.ready;
  const lines = text.split("\n");
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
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
