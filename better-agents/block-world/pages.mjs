// Block World: the list of pages, what each one ships, and the registry items. Text lives in docs/<id>.md.

const LIB = ['types', 'shader', 'engine', 'scroll', 'shapes', 'from-image', 'from-data', 'allocate', 'themes', 'pixel-field', 'pixel-chart', 'waffle', 'index'].map((f) => `lib/${f}.ts`);
const CSS = 'components/block-world.css';

/** shadcn registry items. Each is self-contained, so no item needs another item's URL. */
export const ITEMS = {
  'block-world': { title: 'Block World', description: 'Scroll-driven WebGL scenes built from thousands of blocks: the engine, shape helpers, themes and React components.', files: [...LIB, 'components/block-world.tsx'], dependencies: ['three'], devDependencies: ['@types/three'] },
  'pixel-card': { title: 'Pixel Card', description: 'A gradient card with fine lines and a seeded pixel field that fades out before the words.', files: ['lib/pixel-field.ts', 'components/pixel-card.tsx', CSS] },
  'pixel-chart': { title: 'Pixel Chart', description: 'A line chart with fading pixel columns beneath it.', files: ['lib/pixel-chart.ts', 'components/pixel-chart.tsx', CSS] },
  waffle: { title: 'Waffle', description: 'A 100-block allocation chart: each block is exactly 1%.', files: ['lib/allocate.ts', 'components/waffle.tsx', CSS] },
  'block-button': { title: 'Block Button', description: 'A button where a turned square sweeps across on hover.', files: ['components/block-button.tsx', CSS] },
};
for (const p of ['paper', 'night', 'editorial', 'terrain']) {
  ITEMS[`block-world-${p}`] = { title: `Block World: ${p[0].toUpperCase()}${p.slice(1)}`, description: `The Block World ${p} preset with a complete example page to make your own.`, files: [...ITEMS['block-world'].files, `components/examples/${p}-world.tsx`], dependencies: ['three'], devDependencies: ['@types/three'] };
}

/** Where each source file lands in a project, and the shadcn placeholder for it. */
export const target = (f) => (f.startsWith('lib/') ? `lib/block-world/${f.slice(4)}` : `components/block-world/${f.slice(11)}`);
export const shadcnTarget = (f) => (f.startsWith('lib/') ? `@lib/block-world/${f.slice(4)}` : `@components/block-world/${f.slice(11)}`);

const story = (id, scenes, pins = []) => ({ type: 'story', id, scenes, pins });

/**
 * group: the sub-nav group. show: the files the page's Source section lists (and Copy code copies).
 * item: the registry item its install line adds. rules: which rules go in its .md.
 * steps: what the copied prompt asks the agent to build.
 */
export const PAGES = [
  { id: 'getting-started', group: 'Start', item: 'block-world', show: [], rules: '3d', demo: null,
    steps: 'Create components/world.tsx (a client component) with <BlockWorld> and two or three <BlockScene> sections, and render it on the home page.' },
  { id: 'engine', group: '3D', item: 'block-world', show: ['lib/types.ts', 'lib/shader.ts', 'lib/engine.ts', 'lib/scroll.ts'], rules: '3d', demo: { type: 'play', id: 'engine' },
    steps: 'Use createBlockWorld and bindScroll on the page where the blocks should appear. Pick one idea for what the blocks show.' },
  { id: 'shapes', group: '3D', item: 'block-world', show: ['lib/shapes.ts', 'lib/from-image.ts', 'lib/from-data.ts', 'lib/allocate.ts'], rules: '3d', demo: { type: 'play', id: 'shapes' },
    steps: 'Build the formations from our own material: our logo with fromSvg or fromImage, our headline with fromText, and our real numbers with fromData if the page has any.' },
  { id: 'react', group: '3D', item: 'block-world', show: ['components/block-world.tsx'], rules: '3d',
    demo: story('react', [
      { shape: 'logo', tone: 'dark', eyebrow: '<BlockScene shape="logo">', h: 'We build <em>things</em>.', p: 'This story is the code below: a <code>BlockWorld</code> with two scenes, a theme and a pin. Your words stay in HTML; the canvas sits behind them.' },
      { shape: 'globe', tone: 'dark', eyebrow: '<BlockScene shape="globe">', h: 'Every<em>where</em>.', p: 'Our first office is in Lagos. The label follows its block as the camera moves, and hides when the scene changes.' },
    ], [{ id: 'city', text: 'Lagos' }]),
    steps: 'Create a client component that wraps the page sections in <BlockWorld>, with one <BlockScene> per idea and <BlockPin> labels where they help.' },
  { id: 'pixel-card', group: '2D', item: 'pixel-card', show: ['lib/pixel-field.ts', 'components/pixel-card.tsx', CSS], rules: '2d', demo: { type: 'flat', id: 'pixel-card' },
    steps: 'Use PixelCard for one or two key surfaces (for example a hero card, a balance or an empty state), never for every card.' },
  { id: 'pixel-chart', group: '2D', item: 'pixel-chart', show: ['lib/pixel-chart.ts', 'components/pixel-chart.tsx', CSS], rules: '2d', demo: { type: 'flat', id: 'pixel-chart' },
    steps: 'Use PixelChart for the one chart that matters most, with a label that says what it shows and its range.' },
  { id: 'waffle', group: '2D', item: 'waffle', show: ['lib/allocate.ts', 'components/waffle.tsx', CSS], rules: '2d', demo: { type: 'flat', id: 'waffle' },
    steps: 'Use Waffle where we show parts of a whole, with our real values and labels.' },
  { id: 'block-button', group: '2D', item: 'block-button', show: ['components/block-button.tsx', CSS], rules: '2d', demo: { type: 'flat', id: 'block-button' },
    steps: 'Use BlockButton (or blockButtonClass on links) for the main action and one or two others, not for every button.' },
  { id: 'paper', group: 'Presets', item: 'block-world-paper', show: ['lib/themes.ts', 'components/examples/paper-world.tsx'], rules: '3d',
    demo: story('paper', [
      { shape: 'logo', tone: 'light', eyebrow: 'Paper · 1 of 3', h: 'Your headline <em>here</em>.', p: 'One sentence on what you make. The blocks build your logo behind it.' },
      { shape: 'word', tone: 'light', eyebrow: 'Paper · 2 of 3', h: 'A second <em>idea</em>.', p: 'Each section names a shape. Scroll, and the blocks fold into it.' },
      { shape: 'helix', tone: 'light', eyebrow: 'Paper · 3 of 3', h: 'And a closing <em>one</em>.', p: 'Hold down on the blocks to press into them. Click to send a ripple.' },
    ]),
    steps: 'Render <PaperWorld /> from components/block-world/examples/paper-world.tsx on the home page, then make it ours.' },
  { id: 'night', group: 'Presets', item: 'block-world-night', show: ['lib/themes.ts', 'components/examples/night-world.tsx'], rules: '3d',
    demo: story('night', [
      { shape: 'word', tone: 'dark', eyebrow: 'Night · 1 of 3', h: 'Something new is <em>coming</em>.', p: 'One sentence about the launch. The word builds itself as the page loads.' },
      { shape: 'sphere', tone: 'dark', eyebrow: 'Night · 2 of 3', h: 'It all comes <em>together</em>.', p: 'The blocks gather into a sphere. A few of them glow.' },
      { shape: 'field', tone: 'dark', eyebrow: 'Night · 3 of 3', h: 'Then it goes <em>everywhere</em>.', p: 'Close with your main action, in HTML, where everyone can use it.' },
    ]),
    steps: 'Render <NightWorld /> from components/block-world/examples/night-world.tsx on the launch page, then make it ours.' },
  { id: 'editorial', group: 'Presets', item: 'block-world-editorial', show: ['lib/themes.ts', 'components/examples/editorial-world.tsx'], rules: '3d',
    demo: story('editorial', [
      { shape: 'title', tone: 'light', eyebrow: 'Editorial · 1 of 3', h: 'The quiet <em>issue</em>.', p: 'A standfirst for the story. The title sets itself in blocks, slowly.' },
      { shape: 'tower', tone: 'light', eyebrow: 'Editorial · 2 of 3', h: 'Built up, piece by <em>piece</em>.', p: 'A tower of blocks. Its inside is hidden (size 0), so it costs almost nothing.' },
      { shape: 'slab', tone: 'light', eyebrow: 'Editorial · 3 of 3', h: 'Laid <em>flat</em>.', p: 'End on something calm, then let the page continue.' },
    ]),
    steps: 'Render <EditorialWorld /> from components/block-world/examples/editorial-world.tsx, then make it ours.' },
  { id: 'terrain', group: 'Presets', item: 'block-world-terrain', show: ['lib/themes.ts', 'components/examples/terrain-world.tsx'], rules: '3d',
    demo: story('terrain', [
      { shape: 'terrain', tone: 'dark', eyebrow: 'Terrain · 1 of 3', h: 'Where the activity <em>is</em>.', p: 'Each column is one cell of the map; taller and yellower means more. (Made-up data.)' },
      { shape: 'bars', tone: 'dark', eyebrow: 'Terrain · 2 of 3', h: 'Growing every <em>month</em>.', p: '12 months, from 12 to 44. Each layer of blocks is about 3 units. (Made-up data.)' },
      { shape: 'waffle', tone: 'dark', eyebrow: 'Terrain · 3 of 3', h: 'Shared out, <em>exactly</em>.', p: '100 blocks, each 1%: 46% first, 31% second, 23% third.' },
    ], [{ id: 'best', text: 'Best month' }]),
    steps: 'Render <TerrainWorld /> from components/block-world/examples/terrain-world.tsx where we tell a data story, then make it ours with our real numbers.' },
];

export const HUB_STORY = story('hub', [
  { shape: 'mark', tone: 'light', eyebrow: '01 · fromSvg', h: 'Your logo, <em>in blocks</em>.', p: 'A made-up mark sampled into 3 layers of blocks, keeping its own colours. Drop in your SVG or PNG and it builds the same way.', hint: 'Hold down to press into it. Click to send a ripple.' },
  { shape: 'word', tone: 'dark', eyebrow: '02 · fromText', h: 'Any word <em>you like</em>.', p: 'The same blocks fly apart and land as type. Each one leaves at its own moment, so the word builds instead of sliding in.' },
  { shape: 'terrain', tone: 'dark', eyebrow: '03 · fromData', h: 'Numbers with <em>depth</em>.', p: 'A height map turns into columns, coloured from low to high. This one is made-up data; yours can be anything in rows.' },
  { shape: 'globe', tone: 'dark', eyebrow: '04 · fromPoints', h: 'Places, <em>pinned</em>.', p: '40 of the world’s large cities on a globe of blocks. HTML labels stay pinned to 3D points as the camera moves.' },
], [{ id: 'peak', text: 'Highest point' }, { id: 'city', text: 'Lagos' }]);
