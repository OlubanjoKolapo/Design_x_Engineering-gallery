// Scroll stories for the hub, React and preset pages. Each story is one block world behind a few page sections.
// The preset stories mirror the example files that ship with each preset (components/block-world/examples/*-world.tsx).
import * as BW from '../lib/index.js';
import { MARK_SVG, CITIES, hills } from './samples.js';

const { fromSvg, fromText, fromData, fromPoints, sphere, merge, helix, scatter, stack, grid } = BW;
const SANS = '800 160px "Source Sans 3", system-ui, sans-serif';
const right = (dir, extra = {}) => ({ dir, side: [0.2, 0], phone: { side: [0, 0.19] }, ...extra });

const STORIES = {
  async hub() {
    const heights = hills(30, 30);
    const [mark, word] = await Promise.all([
      fromSvg(MARK_SVG, { columns: 40, width: 6.4, depth: 3, colour: 'image' }),
      fromText('hello', { width: 7.6, depth: 2, font: SANS, colour: '#ffffff' }),
    ]);
    const terrain = fromData(heights, { kind: 'terrain', width: 8, height: 2.4, colours: ['#2f4a3c', '#f0d46a'] });
    const globe = merge(sphere({ count: 1500, radius: 3.2, size: 0.2 }).map((b) => [...b, '#1b2030']), fromPoints(CITIES.map(([lat, lon]) => [lat, lon]), { radius: 3.2, size: 0.2, colour: '#6ff0cc' }));
    const peak = terrain.reduce((a, b) => (b[1] > a[1] ? b : a));
    const city = globe[1500 + CITIES.findIndex((c) => c[2] === 'Lagos')];
    return {
      options: { shadow: { opacity: 0.18 } },
      formations: [
        { name: 'mark', blocks: mark, background: '#f4f2ee', view: right([0.3, 0.14, 1]) },
        { name: 'word', blocks: word, background: '#2f45e8', view: { ...right([-0.4, 0.2, 1]), side: [0.21, 0], phone: { side: [0, 0.18], dir: [-0.25, 0.15, 1] } } },
        { name: 'terrain', blocks: terrain, background: '#0f1512', view: { ...right([0.65, 0.85, 1]), side: [0.2, -0.03] } },
        { name: 'globe', blocks: globe, background: '#07080b', glow: (i, b) => (b[4] === '#6ff0cc' ? 1.4 : 0), view: right([0.1, 0.25, 1], { centre: [0, 0.3, 0] }), touch: 0.8 },
      ],
      pins: { peak: { at: [peak[0], peak[1] * 2, peak[2]], shape: 2 }, city: { at: city.slice(0, 3), shape: 3 } },
    };
  },

  async react() {
    const lagos = fromPoints([[6.52, 3.38]], { colour: '#6ff0cc', radius: 3.2, size: 0.22 });
    return {
      options: { ...BW.night },
      formations: [
        { name: 'logo', blocks: await fromSvg(MARK_SVG, { columns: 40, width: 6.4, depth: 3, colour: 'image' }), background: '#101216', view: right([0.3, 0.14, 1]) },
        { name: 'globe', blocks: merge(sphere({ count: 1800, radius: 3.2, size: 0.2 }), lagos), view: right([0.05, 0.12, 1]) },
      ],
      pins: { city: { at: lagos[0].slice(0, 3), shape: 1 } },
    };
  },

  async paper() {
    return {
      options: { ...BW.paper },
      formations: [
        { name: 'logo', blocks: await fromSvg(MARK_SVG, { columns: 40, width: 6.4, depth: 3, colour: 'image' }), view: right([0.35, 0.3, 1]) },
        { name: 'word', blocks: await fromText('Hello', { width: 7.6, depth: 2, font: SANS }), view: { ...right([-0.4, 0.2, 1]), side: [0.21, 0] } },
        { name: 'helix', blocks: helix({ count: 1600 }), background: '#eef0fb', view: right([0.5, 0.15, 1]) },
      ],
    };
  },

  async night() {
    return {
      options: { ...BW.night },
      formations: [
        { name: 'word', blocks: await fromText('Launch', { width: 8, depth: 2, font: SANS }), colour: ['#6ff0cc', '#6ff0cc', '#6ff0cc', '#d9fff4'], glow: 0.35, view: right([0.35, 0.15, 1]) },
        { name: 'sphere', blocks: sphere({ count: 2400, radius: 3.2 }), view: right([0.35, 0.3, 1]) },
        { name: 'field', blocks: scatter({ count: 2400, box: [9, 7, 5] }), view: { dir: [0, 0.1, 1], side: [0.2, 0], phone: { side: [0, 0.12] } } },
      ],
    };
  },

  async editorial() {
    return {
      options: { ...BW.editorial },
      formations: [
        { name: 'title', blocks: await fromText('Issue\nNo. 4', { width: 7, depth: 2, columns: 72, font: '700 160px Georgia, serif' }), colour: ['#c2452d', '#c2452d', '#c2452d', '#d9caae'], view: right([0.3, 0.1, 1]) },
        { name: 'tower', blocks: stack({ cols: 7, rows: 7, levels: 18 }), view: right([0.8, 0.45, 1]) },
        { name: 'slab', blocks: grid({ cols: 30, rows: 20, facing: 'up' }), view: { dir: [0.2, 1.2, 0.8], side: [0.18, 0], phone: { side: [0, 0.16] } } },
      ],
    };
  },

  async terrain() {
    const heights = Array.from({ length: 30 }, (_, y) => Array.from({ length: 30 }, (_, x) => Math.sin(x / 5) * Math.cos(y / 6) + Math.exp(-((x - 18) ** 2 + (y - 12) ** 2) / 40)));
    const colours = BW.terrain.palette;
    const bars = fromData([12, 15, 14, 18, 22, 21, 26, 30, 28, 34, 39, 44], { kind: 'bars', colours: [colours[1]] });
    const top = bars.reduce((a, b) => (b[1] > a[1] ? b : a));
    return {
      options: { ...BW.terrain },
      formations: [
        { name: 'terrain', blocks: fromData(heights, { kind: 'terrain', height: 2.4, colours: [colours[0], colours[2]] }), view: { ...right([0.65, 0.85, 1]), side: [0.2, -0.03] } },
        { name: 'bars', blocks: bars, view: right([0.5, 0.35, 1]) },
        { name: 'waffle', blocks: fromData([46, 31, 23], { kind: 'waffle', width: 5, colours: colours.slice().reverse() }), view: right([0.3, 1, 0.9]) },
      ],
      pins: { best: { at: [top[0], top[1] + top[3], top[2]], shape: 1 } },
    };
  },
};

export async function story(root = document.querySelector('.bw-story')) {
  if (!root) return;
  if (!BW.supportsBlockWorld()) return root.classList.add('bw-none');
  const { formations, options = {}, pins = {} } = await STORIES[root.dataset.story || 'hub']();
  const world = BW.createBlockWorld(root.querySelector('canvas'), { ...options, formations, onReady: () => root.classList.add('bw-ready') });

  const labels = [...root.querySelectorAll('[data-pin]')].map((el) => ({ el, ...pins[el.dataset.pin] })).filter((p) => p.at);
  world.subscribe((w) => {
    for (const p of labels) {
      const s = w.pin(p.at);
      p.el.style.opacity = s.visible && Math.abs(w.stage - p.shape) < 0.12 ? '1' : '0';
      p.el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) translate(-50%, -100%)`;
    }
  });
  BW.bindScroll(world, root.querySelectorAll('[data-shape]'));
  if (location.search.includes('debug')) window.__world = world;
  return world;
}
