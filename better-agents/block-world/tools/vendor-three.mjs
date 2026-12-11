// Copies the three.js files the demo pages need from node_modules/three into better-agents/block-world/vendor/three/,
// minified when a terser build is available. Run once after changing the three version:
//   node better-agents/block-world/tools/vendor-three.mjs [path/to/terser]
// The build then serves these files, so the gallery never loads three.js from a CDN.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const THREE = join(ROOT, 'node_modules/three');
const OUT = resolve(HERE, '../vendor/three');
const FILES = {
  'three.core.js': 'build/three.core.js',
  'three.module.js': 'build/three.module.js',
  'addons/geometries/RoundedBoxGeometry.js': 'examples/jsm/geometries/RoundedBoxGeometry.js',
  'addons/utils/BufferGeometryUtils.js': 'examples/jsm/utils/BufferGeometryUtils.js',
  'addons/environments/RoomEnvironment.js': 'examples/jsm/environments/RoomEnvironment.js',
};

let terser = null;
const given = process.argv[2];
if (given) {
  const mod = await import(pathToFileURL(resolve(given)).href);
  terser = mod.minify ? mod : mod.default;
}
const version = JSON.parse(readFileSync(join(THREE, 'package.json'), 'utf8')).version;
rmSync(OUT, { recursive: true, force: true });
for (const [to, from] of Object.entries(FILES)) {
  let code = readFileSync(join(THREE, from), 'utf8');
  if (terser) code = (await terser.minify(code, { module: true, compress: { passes: 2 }, mangle: true, format: { comments: /@license/ } })).code;
  mkdirSync(dirname(join(OUT, to)), { recursive: true });
  writeFileSync(join(OUT, to), code);
  console.log(`${to}  ${(code.length / 1024).toFixed(0)} KB`);
}
writeFileSync(join(OUT, 'VERSION'), `three ${version}${terser ? ' (minified)' : ''}\nMIT licence: https://github.com/mrdoob/three.js/blob/dev/LICENSE\n`);
