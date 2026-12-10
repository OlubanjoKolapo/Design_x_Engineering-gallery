// @ts-check
// Isomorphic composer for Better Agents entries (Node build + browser configurator).
// compose() must stay byte-identical to better-agents/tools/compose.mjs: the test suite checks it.
// No Node or DOM APIs in this file.

/**
 * @typedef {{ id: string, label: string, blurb: string, file: string, platforms?: string[] }} Option
 * @typedef {{ id: string, label: string, type: 'single' | 'multi', default: string | string[], options: Option[] }} Group
 * @typedef {{ id: string, label: string, blurb: string, recommended?: boolean, selection: Record<string, string | string[]> }} Preset
 * @typedef {{
 *   id: string, name: string, version: string, tagline: string, description: string, outputFile: string,
 *   compose: { order: string[], always: Record<string, string>, separator: string },
 *   groups: Group[], presets: Preset[]
 * }} Manifest
 * @typedef {Record<string, string | string[]>} Selection
 */

const DEFAULT_CONTEXT = "Infer what the product is and who uses it from the codebase, README and screen names, and state your understanding in the Phase 0 report.";

/**
 * Compose the brief. Mirrors tools/compose.mjs line for line.
 * @param {Manifest} manifest
 * @param {(file: string) => string} readModule
 * @param {Selection} [selection]
 * @param {string} [appContext]
 * @returns {string}
 */
export function compose(manifest, readModule, selection = {}, appContext = '') {
  const groups = Object.fromEntries(manifest.groups.map((g) => [g.id, g]));
  /** @type {Record<string, any>} */
  const sel = {};
  for (const g of manifest.groups) {
    const v = selection[g.id] ?? g.default;
    sel[g.id] = g.type === 'multi' ? (Array.isArray(v) ? v : [v]) : v;
  }
  const platform = sel.platform;
  /** @param {string} gid */
  const pick = (gid) => {
    const g = groups[gid];
    const ids = g.type === 'multi' ? g.options.filter((o) => sel[gid].includes(o.id)) : g.options.filter((o) => o.id === sel[gid]);
    return ids.filter((o) => !o.platforms || o.platforms.includes(platform));
  };
  /** @type {string[]} */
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
  const ctx = appContext.trim() || DEFAULT_CONTEXT;
  out = out.replaceAll('{{CONFIG_SUMMARY}}', summary).replaceAll('{{CONFIG_OBJECT}}', obj).replaceAll('{{APP_CONTEXT}}', ctx);
  return out.replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/**
 * A full, valid selection: every group filled, unknown ids dropped, defaults where missing.
 * @param {Manifest} manifest
 * @param {Selection} [input]
 * @returns {Selection}
 */
export function normalize(manifest, input = {}) {
  /** @type {Selection} */
  const out = {};
  for (const g of manifest.groups) {
    const ids = new Set(g.options.map((o) => o.id));
    const v = input[g.id];
    if (g.type === 'multi') {
      const arr = Array.isArray(v) ? v.filter((id) => ids.has(id)) : null;
      // keep manifest order so URLs and output are stable
      out[g.id] = arr ? g.options.map((o) => o.id).filter((id) => arr.includes(id)) : [.../** @type {string[]} */ (g.default)];
    } else {
      out[g.id] = typeof v === 'string' && ids.has(v) ? v : /** @type {string} */ (g.default);
    }
  }
  return out;
}

/**
 * Options of a group that actually apply on the chosen platform.
 * @param {Manifest} manifest @param {Selection} sel @param {string} gid
 */
export function chosen(manifest, sel, gid) {
  const g = manifest.groups.find((x) => x.id === gid);
  if (!g) return [];
  const v = sel[gid];
  const list = g.type === 'multi' ? g.options.filter((o) => /** @type {string[]} */ (v).includes(o.id)) : g.options.filter((o) => o.id === v);
  return list.filter((o) => !o.platforms || o.platforms.includes(/** @type {string} */ (sel.platform)));
}

/** @param {Option} o @param {string} platform */
export const availableOn = (o, platform) => !o.platforms || o.platforms.includes(platform);

/**
 * Selection <-> URL params. `keys` maps group id -> short param name.
 * Multi groups always serialise (an empty value means "none"), so a link restores exactly.
 * @param {Manifest} manifest @param {Selection} sel @param {Record<string, string>} keys
 */
export function toParams(manifest, sel, keys) {
  const p = new URLSearchParams();
  for (const g of manifest.groups) {
    const v = sel[g.id];
    p.set(keys[g.id] || g.id, Array.isArray(v) ? v.join(',') : v);
  }
  return p.toString().replace(/%2C/g, ',');
}

/** @param {Manifest} manifest @param {URLSearchParams} params @param {Record<string, string>} keys */
export function fromParams(manifest, params, keys) {
  /** @type {Selection} */
  const raw = {};
  for (const g of manifest.groups) {
    const v = params.get(keys[g.id] || g.id);
    if (v === null) continue;
    raw[g.id] = g.type === 'multi' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v;
  }
  return normalize(manifest, raw);
}

/**
 * Which preset (if any) the selection matches. Platform is ignored, like the presets themselves.
 * @param {Manifest} manifest @param {Selection} sel
 */
export function matchPreset(manifest, sel) {
  return manifest.presets.find((p) => Object.entries(p.selection).every(([gid, v]) => {
    const cur = sel[gid];
    return Array.isArray(v) ? Array.isArray(cur) && v.length === cur.length && v.every((x) => cur.includes(x)) : cur === v;
  })) || null;
}

/** @param {Manifest} manifest @param {Selection} sel @param {Preset} preset */
export function applyPreset(manifest, sel, preset) {
  return normalize(manifest, { ...sel, ...preset.selection, platform: sel.platform });
}

/** Count lines the way an editor would. @param {string} text */
export const lineCount = (text) => text.replace(/\n$/, '').split('\n').length;
