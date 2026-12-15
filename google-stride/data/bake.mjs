// Bakes the demo's routes: node google-stride/data/bake.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchRoutes } from '../js/router.js';
import { START, PLACES, HOME, LOOPS } from '../js/places.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tryRoutes = async (...a) => { for (let i = 0; ; i++) try { return await fetchRoutes(...a); } catch (e) { if (i > 4) throw e; await wait(3000 * (i + 1)); } };
const out = { to: {}, loops: {} };
for (const p of [...PLACES, HOME]) {
  out.to[p.id] = {};
  for (const mode of ['drive', 'moto', 'run', 'walk']) { out.to[p.id][mode] = await tryRoutes([START.at, p.at], mode); await wait(900); }
  console.log(p.id, out.to[p.id].run.map((r) => `${r.label} ${r.dist} m, +${r.up} m, ${Math.round(r.time / 60)} min`).join(' | '), '| drive', Math.round(out.to[p.id].drive[0].time / 60), 'walk', Math.round(out.to[p.id].walk[0].time / 60));
}
for (const l of LOOPS) {
  const [r] = await tryRoutes(l.via, 'run');
  out.loops[l.id] = { ...r, label: undefined };
  console.log(l.id, r.dist, 'm +' + r.up, Math.round(r.time / 60), 'min'); await wait(900);
}
const json = JSON.stringify(out);
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'routes.json'), json);
console.log((json.length / 1024).toFixed(0), 'KB');
