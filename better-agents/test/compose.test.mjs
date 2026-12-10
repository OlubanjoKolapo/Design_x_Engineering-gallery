// Parity: the site's composer must be byte-identical to the reference CLI (better-agents/tools/compose.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compose, normalize, toParams, fromParams, matchPreset, applyPreset } from '../site/compose.js';

const BA = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(BA, 'life');
const manifest = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8'));
const readModule = (f) => readFileSync(join(DIR, f), 'utf8');
const keys = { platform: 'p', feel: 'f', surface: 's', glow: 'g', interaction: 'i', extras: 'x', packs: 'k' };

/** Run the reference CLI exactly as documented: node tools/compose.mjs life '<json>' '<context>' */
const reference = (sel, ctx = '') => execFileSync(process.execPath, ['tools/compose.mjs', 'life', JSON.stringify(sel), ctx], { cwd: BA, encoding: 'utf8', maxBuffer: 8 << 20 });

const cases = [];
for (const preset of manifest.presets) for (const platform of ['native', 'web']) cases.push([`${preset.id} × ${platform}`, { ...preset.selection, platform }, '']);
cases.push(['custom: web, calm, neumorphism, haptics skipped, no packs, $ in context', {
  platform: 'web', feel: 'calm', surface: 'neumorphism', glow: 'vivid', interaction: 'tilt', extras: ['haptics', 'sound', 'shake'], packs: [],
}, '  A $5 ticketing app for "night owls" & organisers.\n']);
cases.push(['empty selection (defaults)', {}, '']);

for (const [name, sel, ctx] of cases) {
  test(`byte-identical to the reference CLI: ${name}`, () => {
    const ref = reference(sel, ctx);
    const ours = compose(manifest, readModule, sel, ctx);
    assert.ok(ref.length > 1000, 'reference produced output');
    assert.equal(ours, ref);
  });
}

test('normalize drops unknown ids and keeps manifest order', () => {
  const s = normalize(manifest, { feel: 'nope', extras: ['shake', 'bogus', 'haptics'], packs: [] });
  assert.equal(s.feel, 'fluid');
  assert.deepEqual(s.extras, ['haptics', 'shake']);
  assert.deepEqual(s.packs, []);
});

test('URL params round-trip, including an empty multi group', () => {
  const sel = normalize(manifest, { platform: 'web', feel: 'snappy', surface: 'glass', glow: 'off', interaction: 'tilt', extras: [], packs: ['navigation', 'overlays'] });
  const q = toParams(manifest, sel, keys);
  assert.equal(q, 'p=web&f=snappy&s=glass&g=off&i=tilt&x=&k=navigation,overlays');
  assert.deepEqual(fromParams(manifest, new URLSearchParams(q), keys), sel);
});

test('the example link from the brief restores', () => {
  const sel = fromParams(manifest, new URLSearchParams('?p=native&f=fluid&s=glass&g=soft&i=lift&x=haptics,shimmer,shake&k=navigation,headers'), keys);
  assert.deepEqual(sel.packs, ['navigation', 'headers']);
  assert.equal(compose(manifest, readModule, sel), reference(sel));
});

test('presets keep the platform and are detected', () => {
  const sel = applyPreset(manifest, normalize(manifest, { platform: 'web' }), manifest.presets.find((p) => p.id === 'expressive'));
  assert.equal(sel.platform, 'web');
  assert.equal(matchPreset(manifest, sel)?.id, 'expressive');
  assert.equal(matchPreset(manifest, normalize(manifest))?.id, 'fluid');
});
