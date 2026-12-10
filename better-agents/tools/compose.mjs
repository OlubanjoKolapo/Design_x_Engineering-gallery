// Reference composer for Life. Usage:
//   node tools/compose.mjs life '{"platform":"web","feel":"fluid",...}' "About my app" > LIFE.md
// The gallery site must produce byte-identical output for the same selection.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function compose(manifest, readModule, selection = {}, appContext = '') {
  const groups = Object.fromEntries(manifest.groups.map((g) => [g.id, g]));
  const sel = {};
  for (const g of manifest.groups) {
    const v = selection[g.id] ?? g.default;
    sel[g.id] = g.type === 'multi' ? (Array.isArray(v) ? v : [v]) : v;
  }
  const platform = sel.platform;
  const pick = (gid) => {
    const g = groups[gid];
    const ids = g.type === 'multi' ? g.options.filter((o) => sel[gid].includes(o.id)) : g.options.filter((o) => o.id === sel[gid]);
    return ids.filter((o) => !o.platforms || o.platforms.includes(platform));
  };
  const parts = [];
  for (const step of manifest.compose.order) {
    if (manifest.compose.always[step]) parts.push(readModule(manifest.compose.always[step]));
    else for (const o of pick(step)) parts.push(readModule(o.file));
  }
  let out = parts.map((t) => t.trim()).join(manifest.compose.separator);
  out = out.replace(/<!-- platform:(\w+) -->\n?([\s\S]*?)<!-- \/platform -->\n?/g, (_, p, body) => (p === platform ? body : ''));
  const summary = manifest.groups.map((g) => {
    const chosen = pick(g.id).map((o) => o.label);
    return `- **${g.label}:** ${chosen.length ? chosen.join(', ') : 'None'}`;
  }).join('\n');
  const obj = '{ ' + manifest.groups.map((g) => {
    const ids = pick(g.id).map((o) => o.id);
    return g.type === 'multi' ? `${g.id}: [${ids.map((i) => `'${i}'`).join(', ')}]` : `${g.id}: '${ids[0]}'`;
  }).join(', ') + ' }';
  const ctx = appContext.trim() || "Infer what the product is and who uses it from the codebase, README and screen names, and state your understanding in the Phase 0 report.";
  out = out.replaceAll('{{CONFIG_SUMMARY}}', summary).replaceAll('{{CONFIG_OBJECT}}', obj).replaceAll('{{APP_CONTEXT}}', ctx);
  return out.replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = process.argv[2] ?? 'life';
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
  const selection = process.argv[3] ? JSON.parse(process.argv[3]) : {};
  process.stdout.write(compose(manifest, (f) => readFileSync(join(dir, f), 'utf8'), selection, process.argv[4] ?? ''));
}
