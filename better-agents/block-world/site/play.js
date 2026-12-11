// Playgrounds for the Engine and Shapes pages.
import * as BW from '../lib/index.js';
import { MARK_SVG, RING_SVG, CITIES, hills, seeded } from './samples.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fmt = (n) => n.toLocaleString('en');
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

function unsupported(root) {
  root.classList.add('bw-none');
  const note = $('.bw-play-note', root);
  if (note) note.textContent = 'This browser has no WebGL2, so the playground can’t run. Everything else on this page works.';
}

/* ------------------------------ Engine ------------------------------ */
export function engine(root = $('#play-engine')) {
  if (!root) return;
  if (!BW.supportsBlockWorld()) return unsupported(root);
  const canvas = $('canvas', root);
  const form = $('form', root);
  const out = $('[data-out]', root);
  const code = $('[data-code]', root);
  let world = null;
  let shape = 0;

  const value = (name) => form.elements[name].value;
  const shapes = (count) => {
    const side = Math.round(Math.sqrt(count / 1.55));
    const tower = Math.max(3, Math.round(Math.cbrt(count / 3)));
    return [
      { name: 'grid', blocks: BW.grid({ cols: Math.round(side * 1.55), rows: side, size: 7 / (side * 1.55) * 0.86, gap: 7 / (side * 1.55) * 0.14 }), view: { dir: [0.3, 0.25, 1] } },
      { name: 'sphere', blocks: BW.sphere({ count, radius: 3.2, size: Math.min(0.3, 9 / Math.sqrt(count)) }) },
      { name: 'helix', blocks: BW.helix({ count, size: Math.min(0.3, 11 / Math.sqrt(count)) }), view: { dir: [0.6, 0.2, 1] } },
      { name: 'tower', blocks: BW.stack({ cols: tower, rows: tower, levels: Math.round(count / (tower * tower)), size: 0.28 }), view: { dir: [0.8, 0.5, 1] } },
      { name: 'scatter', blocks: BW.scatter({ count, size: 0.2 }), view: { dir: [0, 0.15, 1] } },
    ];
  };
  const settings = () => ({
    count: +value('count'),
    palette: [value('c1'), value('c2'), value('c3')],
    background: value('bg'),
    stagger: +value('stagger'),
    speed: +value('speed'),
    arc: +value('arc'),
  });
  const show = () => {
    const s = settings();
    $$('output[for]', form).forEach((o) => (o.value = o.htmlFor.value === 'count' ? fmt(s.count) : form.elements[o.htmlFor.value].value));
    out.textContent = `${fmt(world?.count ?? s.count)} blocks · 1 draw call · stage ${world ? world.stage.toFixed(2) : '0.00'}`;
    code.textContent = `createBlockWorld(canvas, {
  formations,           // ${['grid', 'sphere', 'helix', 'tower', 'scatter'].join(', ')}
  palette: ["${s.palette.join('", "')}"],
  background: "${s.background}",
  stagger: ${s.stagger}, speed: ${s.speed}, arc: ${s.arc},
});`;
  };
  const build = () => {
    const s = settings();
    const stage = world ? world.target : shape;
    world?.dispose();
    world = BW.createBlockWorld(canvas, { formations: shapes(s.count), palette: s.palette, background: s.background, stagger: s.stagger, speed: s.speed, arc: s.arc, intro: world ? false : 2.2, onReady: () => root.classList.add('bw-ready') });
    world.setStage(stage, { jump: true });
    world.subscribe(() => (out.textContent = `${fmt(world.count)} blocks · 1 draw call · stage ${world.stage.toFixed(2)}`));
    world.start();
    show();
  };
  const rebuild = debounce(build, 300);

  $$('[data-shape-btn]', root).forEach((b, i) =>
    b.addEventListener('click', () => {
      shape = i;
      $$('[data-shape-btn]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      world?.setStage(i);
    }),
  );
  form.addEventListener('input', (e) => {
    const n = e.target.name;
    if (['stagger', 'speed', 'arc'].includes(n)) world?.tune({ [n]: +e.target.value });
    else rebuild();
    show();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  new ResizeObserver(() => world?.resize()).observe(canvas);
  build();
}

/* ------------------------------ Shapes ------------------------------ */
export function shapes(root = $('#play-shapes')) {
  if (!root) return;
  if (!BW.supportsBlockWorld()) return unsupported(root);
  // Hidden blocks still cost vertex work, so phones get fewer.
  const COUNT = matchMedia('(max-width: 700px), (pointer: coarse)').matches ? 5000 : 9000;
  const canvas = $('canvas', root);
  const form = $('form', root);
  const out = $('[data-out]', root);
  const status = $('[data-status]', root);
  let slot = 0;
  let source = { kind: 'logo', svg: MARK_SVG, image: null };
  let dataSeed = 4;
  const value = (name) => form.elements[name]?.value;

  const world = BW.createBlockWorld(canvas, {
    count: COUNT,
    formations: [{ blocks: [] }, { blocks: [] }],
    palette: ['#3346d3', '#8792f2', '#eceefc'],
    background: '#f4f2ee',
    shadow: { opacity: 0.16 },
    onReady: () => root.classList.add('bw-ready'),
  });

  async function make() {
    const cols = +value('columns');
    const depth = +value('depth');
    const colour = value('colour') === 'image' ? 'image' : undefined;
    const mode = value('mode');
    if (mode === 'logo') return source.image ? BW.fromImage(source.image, { columns: cols, depth, colour }) : BW.fromSvg(source.svg, { columns: cols, depth, colour, width: 6.4 });
    if (mode === 'word') return BW.fromText(value('word') || ' ', { columns: Math.round(cols * 1.6), depth, font: '800 160px "Source Sans 3", system-ui, sans-serif', width: 8 });
    if (mode === 'data') {
      const kind = value('kind');
      const r = seeded(dataSeed);
      if (kind === 'bars') return BW.fromData(Array.from({ length: 10 }, () => 2 + r() * 10), { kind, colours: ['#3346d3', '#8792f2'] });
      if (kind === 'waffle') return BW.fromData([40 + r() * 20, 20 + r() * 20, 10 + r() * 15], { kind, width: 5, colours: ['#3346d3', '#8792f2', '#ff7a3d'] });
      const h = hills(kind === 'ridge' ? 16 : 30, Math.round(cols * 0.6), dataSeed);
      return BW.fromData(h, { kind, height: 2.4, colours: ['#1f2a5c', '#ff7a3d'] });
    }
    const projection = value('projection');
    if (projection === 'flat') return BW.fromPoints(CITIES.map(([lat, lon], i) => [lat, lon, 1 + ((i * 7) % 9)]), { projection, size: 0.22, colour: '#3346d3' });
    return BW.merge(BW.sphere({ count: 1600, radius: 3.2, size: 0.2 }).map((b) => [...b, '#d9d6cf']), BW.fromPoints(CITIES.map(([lat, lon]) => [lat, lon]), { radius: 3.2, size: 0.2, colour: '#ff7a3d' }));
  }
  const VIEWS = { logo: { dir: [0.35, 0.2, 1] }, word: { dir: [-0.35, 0.2, 1] }, data: { dir: [0.6, 0.7, 1] }, map: { dir: [0.15, 0.3, 1] } };
  let busy = 0;
  async function update() {
    const ticket = ++busy;
    status.textContent = 'Sampling…';
    try {
      let blocks = await make();
      if (ticket !== busy) return;
      const shown = blocks.filter((b) => b[3] > 0).length;
      if (blocks.length > COUNT) blocks = BW.fit(blocks, COUNT);
      slot = 1 - slot;
      world.setFormation(slot, { blocks, view: VIEWS[value('mode')] });
      world.setStage(slot);
      out.textContent = `${fmt(shown)} visible blocks${blocks.length !== shown ? ` (+${fmt(blocks.length - shown)} hidden inside)` : ''}`;
      status.textContent = '';
    } catch (e) {
      status.textContent = `Couldn’t read that: ${e.message}`;
    }
  }
  const later = debounce(update, 280);

  const sync = () => {
    const mode = value('mode');
    $$('[data-when]', root).forEach((el) => (el.hidden = !el.dataset.when.split(' ').includes(mode)));
    $$('output[for]', form).forEach((o) => (o.value = form.elements[o.htmlFor.value].value));
  };
  form.addEventListener('input', (e) => {
    sync();
    if (e.target.type === 'file') return;
    e.target.name === 'mode' || e.target.tagName === 'SELECT' ? update() : later();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  $$('[data-sample]', root).forEach((b) =>
    b.addEventListener('click', () => {
      source = { kind: 'logo', svg: b.dataset.sample === 'ring' ? RING_SVG : MARK_SVG, image: null };
      form.elements.colour.value = b.dataset.sample === 'ring' ? 'palette' : 'image';
      update();
    }),
  );
  $('[data-reshuffle]', root)?.addEventListener('click', () => {
    dataSeed++;
    update();
  });
  form.elements.file.addEventListener('change', async () => {
    const file = form.elements.file.files[0];
    if (!file) return;
    if (file.size > 5e6) return (status.textContent = 'Please pick an image under 5 MB.');
    if (file.type === 'image/svg+xml') source = { kind: 'logo', svg: await file.text(), image: null };
    else source = { kind: 'logo', svg: null, image: await createImageBitmap(file) };
    form.elements.colour.value = 'image';
    update();
  });
  new ResizeObserver(() => world.resize()).observe(canvas);
  sync();
  world.start();
  update();
}
