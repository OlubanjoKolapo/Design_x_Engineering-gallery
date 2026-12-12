// Build outputs: raw routes are byte-identical to the source, LIFE.md is the default compose, the zip is valid.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 as nodeCrc } from 'node:zlib';
import { build, parseTokens } from '../tools/build.mjs';
import { compose } from '../tools/compose.mjs';
import { zip, crc32 } from '../site/zip.js';

const BA = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(BA, '..');
const OUT = join(ROOT, 'agents', 'life');
const manifest = JSON.parse(readFileSync(join(BA, 'life', 'manifest.json'), 'utf8'));
const src = (f) => readFileSync(join(BA, 'life', f), 'utf8');

before(() => build());

test('LIFE.md is the default compose (Fluid preset, native)', () => {
  assert.equal(readFileSync(join(OUT, 'LIFE.md'), 'utf8'), compose(manifest, src, {}, ''));
});

test('every module, the manifest and the README are served raw and unchanged', () => {
  const files = new Set([...Object.values(manifest.compose.always), ...manifest.groups.flatMap((g) => g.options.map((o) => o.file))]);
  assert.equal(files.size, 33);
  for (const f of files) assert.equal(readFileSync(join(OUT, f), 'utf8'), src(f), f);
  assert.equal(readFileSync(join(OUT, 'manifest.json'), 'utf8'), src('manifest.json'));
  assert.equal(readFileSync(join(OUT, 'README.md'), 'utf8'), src('README.md'));
});

/** minimal reader: walks the central directory, checks every CRC */
function unzip(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const end = buf.length - 22;
  assert.equal(dv.getUint32(end, true), 0x06054b50, 'end of central directory');
  const n = dv.getUint16(end + 10, true);
  let p = dv.getUint32(end + 16, true);
  const out = {};
  for (let i = 0; i < n; i++) {
    assert.equal(dv.getUint32(p, true), 0x02014b50);
    const crc = dv.getUint32(p + 16, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl));
    const data = buf.subarray(off + 30 + dv.getUint16(off + 26, true), off + 30 + dv.getUint16(off + 26, true) + size);
    assert.equal(nodeCrc(data), crc, `crc ${name}`);
    out[name] = new TextDecoder().decode(data);
    p += 46 + nl;
  }
  return out;
}

test('life.zip holds all 33 modules + manifest + README, with valid CRCs', () => {
  const files = unzip(new Uint8Array(readFileSync(join(OUT, 'life.zip'))));
  assert.equal(Object.keys(files).length, 35);
  assert.equal(files['life/modules/surface/glass.md'], src('modules/surface/glass.md'));
  assert.equal(files['life/manifest.json'], src('manifest.json'));
});

test('zip writer CRC matches zlib, and output is deterministic', () => {
  const data = new TextEncoder().encode('Life ✨ — motion');
  assert.equal(crc32(data), nodeCrc(data));
  assert.deepEqual(zip([{ name: 'a.md', data: 'x' }]), zip([{ name: 'a.md', data: 'x' }]));
});

test('spring tokens are parsed from the feel modules', () => {
  const fluid = parseTokens(src('modules/feel/fluid.md'));
  assert.deepEqual(fluid.snappy, { k: 300, c: 28, m: 1 });
  assert.deepEqual(fluid.press, { k: 420, c: 26, m: 0.6 });
  assert.deepEqual(fluid.dur, { fast: 120, base: 200, slow: 320 });
  assert.deepEqual(fluid.error, { n: 1, a0: 6, a1: 3 });
  assert.deepEqual(parseTokens(src('modules/feel/playful.md')).error, { n: 3, a0: 8, a1: 2 });
  assert.equal(parseTokens(src('modules/feel/calm.md')).error.n, 0);
  assert.deepEqual(parseTokens(src('modules/feel/snappy.md')).scale, { button: 0.97, card: 0.985, icon: 0.92 });
});

test('Glide: the brief carries the exact code the preview runs, and the page shows the prompt', () => {
  const g = (f) => readFileSync(join(ROOT, 'agents', 'glide', f), 'utf8');
  const md = g('GLIDE.md'), page = g('index.html');
  assert.ok(md.includes(g('glide.js').trimEnd()) && md.includes(g('glide.css').trimEnd()));
  assert.ok(!md.includes('{{'), 'every slot is filled');
  assert.ok(page.includes('Copy prompt') && page.includes('Add the Glide highlight to'));
  assert.ok(readFileSync(join(ROOT, 'llms.txt'), 'utf8').includes('(agents/glide/GLIDE.md)'));
});

test('pages, llms.txt and raw links exist', () => {
  for (const f of ['agents/index.html', 'agents/life/index.html', 'agents/life/bundle.js', 'llms.txt']) assert.ok(existsSync(join(ROOT, f)), f);
  const llms = readFileSync(join(ROOT, 'llms.txt'), 'utf8');
  for (const u of ['agents/life/LIFE.md', 'agents/life/manifest.json', 'agents/life/life.zip', 'agents/life/modules/feel/fluid.md']) assert.ok(llms.includes(`(${u})`), u);
  assert.equal((llms.match(/better-agents:start/g) || []).length, 1, 'block is replaced, not appended twice');
});
