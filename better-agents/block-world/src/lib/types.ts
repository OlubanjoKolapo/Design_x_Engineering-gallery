/**
 * Block World: shared types.
 *
 * A block is [x, y, z, size, colour?, tall?]:
 * - x, y, z  the block's centre in world units (y is up)
 * - size     its width; 0 hides it
 * - colour   optional CSS colour; otherwise the formation's colour is used
 * - tall     optional height as a multiple of size (1 = cube, 4 = a column four blocks high)
 */
export type Vec3 = [number, number, number];
export type Block = [number, number, number, number, string?, number?];

/** Where the camera stands for one formation. Everything is optional: the engine frames the shape for you. */
export type View = {
  /** Direction from the centre to the camera. Default [0.35, 0.3, 1]. */
  dir?: Vec3;
  /** Point the camera looks at. Default: the middle of the shape. */
  centre?: Vec3;
  /** World width and height that must stay in frame. Default: the shape's size plus a margin. */
  fit?: [number, number];
  /** Moves the picture by a fraction of the screen (right, up) to leave room for text. The shape shrinks to stay whole. */
  side?: [number, number];
  /** Overrides for tall screens (width / height below 0.85). */
  phone?: Omit<View, "phone">;
};

export type Formation = {
  /** Optional name, so scenes can refer to it. */
  name?: string;
  blocks: Block[];
  /** Colour for blocks that don't carry their own: one colour, a list (picked per block) or a function. */
  colour?: string | string[] | ((index: number, block: Block) => string);
  /** How much each block glows (0 to 1). Good on dark backgrounds. */
  glow?: number | ((index: number, block: Block) => number);
  /** Background colour while this formation is showing. */
  background?: string;
  view?: View;
  /** How strongly pressing and clicking move this shape (0 turns it off). Default 1. */
  touch?: number;
};

export type Theme = {
  name?: string;
  /** Page and scene background. */
  background?: string;
  /** Block colours: the first is used most, the last most rarely. */
  palette?: string[];
  roughness?: number;
  metalness?: number;
  /** Strength of the soft room reflections. */
  environment?: number;
  /** Main light strength. */
  light?: number;
  /** Shadow colour and strength under the shape. */
  shadow?: { colour?: string; opacity?: number };
  /** Glow for blocks coloured from the palette: one number, or one per palette colour. */
  glow?: number | number[];
  /** Rounded corner radius, as a fraction of a block (0 to 0.5). */
  bevel?: number;
  stagger?: number;
  speed?: number;
  arc?: number;
  wave?: number;
  /** Colours for the 2D companions, as CSS values. */
  ui?: Record<string, string>;
};

export type BlockWorldOptions = Theme & {
  formations: Formation[];
  /** How many blocks exist. Default: the largest formation. */
  count?: number;
  /** Delay spread between blocks (0 moves all at once, 1 is very loose). Default 0.55. */
  stagger?: number;
  /** How quickly the stage follows its target. Default 7. */
  speed?: number;
  /** How far blocks fly while travelling between shapes. Default 1. */
  arc?: number;
  /** Idle ripple. Default 0.04 world units. */
  wave?: number;
  /** Build the first shape block by block. Seconds, or false. Default 2.2. */
  intro?: number | false;
  shadows?: boolean;
  /** Holding down presses a dent near the pointer. Default true. */
  press?: boolean;
  /** Clicking sends a ring outwards. Default true. */
  shock?: boolean;
  /** Camera follows the pointer slightly. Default 0.06. */
  parallax?: number;
  /** Listen to the pointer by itself. Turn off to drive it with setPointer and pulse. Default true. */
  pointer?: boolean;
  /** Field of view in degrees. Default 28. */
  fov?: number;
  maxPixelRatio?: number;
  /** Draw nothing behind the blocks, so the page shows through. */
  transparent?: boolean;
  /** Pause automatically when the canvas is off screen. Default true. */
  autoPause?: boolean;
  onReady?: () => void;
};

export type Pin = { x: number; y: number; visible: boolean };

export type BlockWorld = {
  /** 0 is the first formation, 1 the second, 1.5 halfway between them. */
  setStage(stage: number, options?: { jump?: boolean }): void;
  readonly stage: number;
  readonly target: number;
  /** Pointer position in CSS pixels relative to the canvas; null when it leaves. */
  setPointer(x: number | null, y?: number, down?: boolean): void;
  /** Send a shockwave from a canvas position (defaults to the centre). */
  pulse(x?: number, y?: number): void;
  /** Replace one formation while running, e.g. after someone uploads their logo. Extra blocks beyond `count` are left out. */
  setFormation(index: number, formation: Formation): void;
  /** Change motion settings while running. */
  tune(values: Partial<Pick<BlockWorldOptions, "stagger" | "speed" | "arc" | "wave" | "parallax" | "press" | "shock">>): void;
  /** How many blocks exist. */
  readonly count: number;
  /** Project a 3D point to canvas pixels. */
  pin(point: Vec3): Pin;
  /** Called after every drawn frame. Returns an unsubscribe function. */
  subscribe(fn: (world: BlockWorld) => void): () => void;
  resize(): void;
  start(): void;
  stop(): void;
  readonly running: boolean;
  readonly canvas: HTMLCanvasElement;
  /** The current formations. Change one with setFormation. */
  readonly formations: Formation[];
  /** Current pixel ratio: drops when frames run slow. */
  readonly quality: number;
  dispose(): void;
};
