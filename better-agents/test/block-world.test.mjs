// Block World: the pure helpers (no WebGL needed) and the shadcn registry items people install.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toJs, bundle, registryItem } from '../block-world/tools/build.mjs';
import { ITEMS } from '../block-world/pages.mjs';

const BW = join(dirname(fileURLToPath(import.meta.url)), '..', 'block-world');
const LIB = join(BW, 'src', 'lib');
let lib = {};

// The library is TypeScript; strip the types the same way the build does, then import the result.
before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bw-test-'));
  for (const f of readdirSync(LIB)) if (f.endsWith('.ts')) writeFileSync(join(dir, f.replace(/\.ts$/, '.js')), toJs(readFileSync(join(LIB, f), 'utf8')));
  const load = (f) => import(pathToFileURL(join(dir, f)).href);
  lib = { ...(await load('allocate.js')), ...(await load('shapes.js')), ...(await load('waffle.js')), ...(await load('pixel-field.js')) };
});

test('allocate: whole numbers that always add up to the total', () => {
  assert.deepEqual(lib.allocate([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(lib.allocate([46, 31, 23]), [46, 31, 23]);
  assert.deepEqual(lib.allocate([0, 0]), [0, 0]);
  assert.deepEqual(lib.allocate([-5, 10]), [0, 100]);
  for (const values of [[0.3, 0.3, 0.4], [1, 2, 3, 4, 5, 6, 7], [99.5, 0.5], [1e-9, 1]]) {
    assert.equal(lib.allocate(values).reduce((a, b) => a + b, 0), 100, `sum for ${values}`);
  }
  assert.equal(lib.allocate([2, 3], 7).reduce((a, b) => a + b, 0), 7);
});

test('fit: exact count, visible blocks kept first', () => {
  const shown = lib.grid({ cols: 10, rows: 10 }); // 100 visible
  const hidden = Array.from({ length: 50 }, () => [0, 0, 0, 0]);
  assert.equal(lib.fit(shown, 40).length, 40);
  assert.equal(lib.fit(shown, 250).length, 250);
  // 100 visible + 50 hidden, asked for 120: all 100 visible must survive.
  const mixed = lib.fit(hidden.concat(shown), 120);
  assert.equal(mixed.length, 120);
  assert.equal(mixed.filter((b) => b[3] > 0).length, 100);
  // Padding modes.
  assert.equal(lib.fit(shown, 150).filter((b) => b[3] > 0).length, 100, 'hide adds invisible blocks');
  assert.equal(lib.fit(shown, 150, { mode: 'repeat' }).filter((b) => b[3] > 0).length, 150);
  const buried = lib.fit(shown, 150, { mode: 'bury' }).slice(100);
  assert.ok(buried.every((b) => b[3] > 0 && b[3] < shown[0][3]), 'bury adds smaller copies');
  assert.equal(lib.fit([], 5).length, 5);
});

test('shapes: sizes, seeds and hidden insides', () => {
  assert.equal(lib.grid({ cols: 7, rows: 3 }).length, 21);
  assert.equal(lib.sphere({ count: 500 }).length, 500);
  assert.equal(lib.helix({ count: 300 }).length, 300);
  assert.deepEqual(lib.scatter({ count: 20, seed: 9 }), lib.scatter({ count: 20, seed: 9 }), 'same seed, same scatter');
  const tower = lib.stack({ cols: 5, rows: 5, levels: 4 });
  assert.equal(tower.length, 100);
  assert.ok(tower.some((b) => b[3] === 0), 'buried blocks are hidden');
  assert.ok(tower.every((b) => b.length >= 4 && b.slice(0, 4).every(Number.isFinite)));
  const c = lib.bounds(lib.centre(lib.grid({ cols: 4, rows: 4 })));
  for (const k of [0, 1, 2]) assert.ok(Math.abs(c.centre[k]) < 1e-9, 'centre() puts the middle at the origin');
});

test('waffle: 100 blocks, an accessible summary, escaped labels', () => {
  const html = lib.waffle([{ label: 'A <b>', value: 2 }, { label: 'B', value: 1 }], { title: 'Split' });
  assert.equal((html.match(/<i style="--c:[^"]*;--n:/g) || []).length, 100);
  assert.match(html, /role="img" aria-label="Split: A &lt;b&gt; 67%, B 33%"/);
  assert.ok(!html.includes('A <b>'), 'label HTML is escaped');
});

test('pixelField: same seed, same picture; different seed, different picture', () => {
  const a = lib.pixelField({ seed: 'card' });
  assert.equal(a, lib.pixelField({ seed: 'card' }));
  assert.notEqual(a, lib.pixelField({ seed: 'other' }));
  assert.match(a, /^<svg [^>]*aria-hidden="true"/);
});

test('registry items: valid shadcn items, each one complete on its own', () => {
  for (const name of Object.keys(ITEMS)) {
    const item = registryItem(name);
    JSON.parse(JSON.stringify(item));
    assert.ok(item.name && item.type, `${name}: name and type`);
    assert.ok(item.files.length, `${name}: has files`);
    const targets = new Set(item.files.map((f) => f.target.replace(/^@lib\//, 'lib/').replace(/^@components\//, 'components/')));
    for (const f of item.files) {
      assert.ok(f.path && f.type && f.target && f.content, `${name}: ${f.path} has path, type, target and content`);
      assert.ok(!/mystocks/i.test(f.content), `${name}: ${f.path} is brand-free`);
      // Every import inside the item must point at a file the item ships (or at an npm package).
      const here = f.target.replace(/^@lib\//, 'lib/').replace(/^@components\//, 'components/');
      for (const [, spec] of f.content.matchAll(/(?:from|import)\s+["']([^"']+)["']/g)) {
        if (!spec.startsWith('.') && !spec.startsWith('@/')) continue;
        const path = spec.startsWith('@/') ? spec.slice(2) : join(dirname(here), spec).replace(/\\/g, '/');
        const found = [path, `${path}.ts`, `${path}.tsx`].some((p) => targets.has(p));
        assert.ok(found, `${name}: ${here} imports ${spec}, which the item does not include`);
      }
    }
  }
  assert.ok(registryItem('block-world').dependencies.includes('three'));
});

test('bundle: one module, three as its only import, no brand names', () => {
  const js = bundle();
  const imports = [...js.matchAll(/^import .* from ["']([^"']+)["']/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0 && imports.every((s) => s === 'three' || s.startsWith('three/')), imports.join(', '));
  assert.ok(!/from ["']\.\.?\//.test(js), 'no relative imports left');
  assert.ok(!/mystocks/i.test(js), 'brand-free');
});
