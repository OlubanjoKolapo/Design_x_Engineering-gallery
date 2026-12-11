// Block World section of the Better Agents build. Called by better-agents/tools/build.mjs; writes agents/block-world/:
// the hub and one page per piece, a Markdown brief per page, the shadcn registry (r/), a single-file bundle
// (block-world.js), the library as browser modules (lib/) and a vendored copy of three.js.
import { readFileSync, readdirSync, statSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import { PAGES, ITEMS, HUB_STORY, target, shadcnTarget } from '../pages.mjs';

const HERE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(HERE, 'src');
const SITE = join(HERE, 'site');
const DOCS = join(HERE, 'docs');
const VENDOR = join(HERE, 'vendor/three');
const VERSION = '0.1.0';

const lf = (s) => s.replace(/\r\n/g, '\n');
const read = (p) => lf(readFileSync(p, 'utf8'));
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const src = (f) => read(join(SRC, f));
const fence = (s) => (s.includes('```') ? '~~~~' : '```');
const langOf = (f) => (f.endsWith('.css') ? 'css' : f.endsWith('.tsx') ? 'tsx' : 'ts');
const is3d = (p) => p.rules === '3d';

/* ------------------------------ TypeScript → browser JavaScript ------------------------------ */
const quiet = (fn) => {
  const warn = process.emitWarning;
  process.emitWarning = (w, ...rest) => (/stripTypeScriptTypes|Type Stripping/.test(String(w)) ? undefined : warn.call(process, w, ...rest));
  try { return fn(); } finally { process.emitWarning = warn; }
};
/** Types stripped by Node itself; relative imports get their .js extension. */
export function toJs(ts) {
  const js = quiet(() => stripTypeScriptTypes(ts, { mode: 'strip' }));
  return js.replace(/(from\s+["'])(\.\.?\/[^"']+?)(["'])/g, (m, a, p, b) => (p.endsWith('.js') ? m : `${a}${p}.js${b}`));
}
/** The whole library as one ES module, for sites without React: `curl -o block-world.js …`. */
export function bundle() {
  const order = ['shader', 'allocate', 'shapes', 'from-image', 'from-data', 'pixel-field', 'pixel-chart', 'waffle', 'themes', 'engine', 'scroll'];
  const imports = new Set();
  const body = order.map((f) => {
    const js = quiet(() => stripTypeScriptTypes(src(`lib/${f}.ts`), { mode: 'strip' }))
      .replace(/^import[^;]*?from\s+["']\.\/[^"']+["'];?\n/gm, '')
      .replace(/^import[^;]*?from\s+["']three[^"']*["'];?\n/gm, (m) => (imports.add(m.trim()), ''))
      .replace(/^export (?:type )?\{[^}]*\}(?: from [^;]+)?;?\s*$/gm, '')
      .replace(/\n{3,}/g, '\n\n');
    return `// ---- ${f}.ts ----\n${js.trim()}\n`;
  });
  return `/**\n * Block World ${VERSION}: scroll-driven WebGL scenes built from thousands of blocks.\n * One file, no framework. Needs three.js (r170+): from your bundler, or an import map for "three" and "three/examples/jsm/".\n * Docs, demos and the React version: the Block World pages in the Design × Engineering gallery.\n */\n${[...imports].join('\n')}\n\n${body.join('\n')}`;
}

/* ------------------------------ docs: Markdown → HTML ------------------------------ */
function doc(id) {
  const raw = read(join(DOCS, `${id}.md`));
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = Object.fromEntries((m ? m[1] : '').split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  const body = m ? raw.slice(m[0].length) : raw;
  const parts = body.split(/^## /m);
  return { meta, intro: parts[0].trim(), sections: parts.slice(1).map((s) => ({ title: s.slice(0, s.indexOf('\n')).trim(), body: s.slice(s.indexOf('\n') + 1).trim() })), body };
}
const shared = (name) => read(join(DOCS, `_${name}.md`)).trim();

/** Light syntax colouring: comments, strings, keywords. */
function hl(code) {
  const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(import|from|export|default|const|let|function|return|async|await|new|type|if|else|for|of|in|true|false|null|undefined)\b/g;
  let out = '';
  let last = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(last, m.index));
    out += `<span class="${m[1] ? 'c' : m[2] ? 's' : 'k'}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}
function inline(s) {
  const codes = [];
  let t = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  t = esc(t)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}
export function mdToHtml(md) {
  const lines = md.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const f = line.match(/^(```|~~~~)(\w*)/);
    if (f) {
      const end = lines.indexOf(f[1], i + 1);
      const code = lines.slice(i + 1, end).join('\n');
      out.push(`<div class="bw-codebox"><pre class="bw-code" tabindex="0"><code>${hl(code)}</code></pre><button class="btn ghost small icon bw-copy" type="button" aria-label="Copy code" data-copy-code>${COPY}</button></div>`);
      i = end + 1;
      continue;
    }
    const h = line.match(/^(#{2,4}) (.*)/);
    if (h) { out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`); i++; continue; }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = (r) => r.slice(1, -1).split(/(?<!\\)\|/).map((c) => inline(c.trim()));
      const [head, , ...rest] = rows;
      out.push(`<div class="bw-table"><table><thead><tr>${cells(head).map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rest.map((r) => `<tr>${cells(r).map((c, k, all) => (k ? `<td${k < all.length - 1 ? ` data-label="${cells(head)[k].replace(/<[^>]+>/g, '')}"` : ''}>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const li = line.match(/^(\s*)(-|\d+\.) (.*)/);
    if (li) {
      const ordered = /\d/.test(li[2]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)(-|\d+\.) (.*)/);
        if (m && m[1].length === 0) items.push({ text: m[3], sub: [] });
        else if (m && items.length) items.at(-1).sub.push(m[3]);
        else if (lines[i].trim() && /^\s+/.test(lines[i]) && items.length) items.at(-1).text += ' ' + lines[i].trim();
        else break;
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((it) => `<li>${inline(it.text)}${it.sub.length ? `<ul>${it.sub.map((s) => `<li>${inline(s)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</${tag}>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(```|~~~~|#{2,4} |\||\s*(-|\d+\.) )/.test(lines[i])) para.push(lines[i++]);
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

const COPY = '<span class="ic-swap" aria-hidden="true"><svg class="ic-base" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg><svg class="ic-done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5 10 17l8.5-9.5"/></svg></span>';

/* ------------------------------ briefs, prompts, registry ------------------------------ */
const mdName = (p) => `block-world-${p.id}.md`;
const sourceMd = (files) => files.map((f) => { const c = src(f); const fn = fence(c); return `### \`${target(f)}\`\n\n${fn}${langOf(f)}\n${c.trimEnd()}\n${fn}`; }).join('\n\n');

function installMd(item, site) {
  const base = site ? `${site}agents/block-world/` : '<gallery-url>/agents/block-world/';
  const deps = ITEMS[item].dependencies ? '\n\nThen install three.js: `npm install three` and `npm install -D @types/three`.' : '';
  const others = item === 'block-world' ? `\n\n**Other pieces are separate installs**, same command with another file: ${Object.keys(ITEMS).filter((k) => k !== 'block-world').map((k) => `\`${base}r/${k}.json\``).join(', ')}. The \`block-world-*\` ones add a preset's complete example page.` : '';
  return `## Install\n\n**React or Next.js, with shadcn:**\n\n\`\`\`sh\nnpx shadcn@latest add ${base}r/${item}.json\n\`\`\`\n\n${site ? '' : '`<gallery-url>` is the site this file came from. '}It copies the files below into \`lib/block-world/\` and \`components/block-world/\`.\n\n${others ? others.slice(2) + '\n\n' : ''}**By hand:** create every file in the **Source** section at the path shown above it.${deps}${ITEMS[item].dependencies ? `\n\n**Without React:** \`curl -o block-world.js ${base}block-world.js\` gives the whole library as one ES module. With only this file, build that module yourself: save the \`lib/block-world/\` files from **Source** (skip \`components/\`), then run \`npx esbuild lib/block-world/index.ts --bundle --format=esm --external:three "--external:three/*" --outfile=block-world.js\`.` : ''}`;
}

/** Links between gallery pages mean nothing in a downloaded file: keep their words, drop the link. */
const unlink = (md) => md.replace(/\[([^\]]+)\]\((?:\.\.?\/)[^)]*\)/g, '$1');

function pageMd(p, d, site) {
  const rules = p.rules === '3d' ? `${shared('technique')}\n\n${shared('rules-3d')}` : shared('rules-2d');
  return `# Block World: ${d.meta.title}\n\n> ${d.meta.tagline}\n\nBlock World is a small library for scroll-driven WebGL scenes made of thousands of rounded blocks, plus 2D pieces that match them. This file has everything needed to build **${d.meta.title}**: what it is, how to use it, the rules that make it work, and the full source. Replace the example shapes, colours and copy with your own.\n\n${d.intro}\n\n${installMd(p.item, site)}\n\n${d.body.slice(d.body.indexOf('## ')).trim()}\n\n${rules}\n\n## Source\n\nEvery file needed, with the path it goes to in your project. The \`lib/\` files import each other with relative paths; the React components import them through the \`@/\` alias for your project root (\`@/lib/block-world/…\`), so change that if your project uses another alias.\n\n${sourceMd(ITEMS[p.item].files)}\n`;
}

function fullMd(docs, site) {
  const api = PAGES.filter((p) => p.id !== 'getting-started').map((p) => {
    const d = docs[p.id];
    const keep = d.sections.filter((s) => s.title !== 'When not to use it').map((s) => `### ${s.title}\n\n${s.body.replace(/^## /gm, '#### ')}`).join('\n\n');
    return `## ${d.meta.title}\n\n> ${d.meta.tagline}\n\n${d.intro}\n\n${keep}`;
  }).join('\n\n');
  const all = [...new Set([...ITEMS['block-world'].files, ...Object.values(ITEMS).flatMap((i) => i.files)])];
  const gs = docs['getting-started'];
  return `# Block World\n\n> Scroll-driven WebGL scenes built from thousands of blocks, plus 2D pieces that match them.\n\nThis file has everything: the technique, the rules, the API of every piece and the full source. An AI assistant can build the effect from this file alone. Replace every example shape, colour and line of copy with your own: the samples (a made-up sun-and-bars mark, the word "Hello", made-up data) are placeholders.\n\n${installMd('block-world', site)}\n\n## Getting started\n\n${gs.body.replace(/^## /gm, '### ')}\n\n${shared('technique')}\n\n${shared('rules-3d')}\n\n${shared('rules-2d')}\n\n# API\n\n${api}\n\n# Source\n\nThe \`lib/\` files import each other with relative paths; the React components import them through the \`@/\` alias for your project root, so change that if your project uses another alias. The preset examples (\`components/block-world/examples/\`) are optional.\n\n${sourceMd(all)}\n`;
}

function prompt(p, d) {
  const files = ITEMS[p.item].files.map(target);
  const three = ITEMS[p.item].dependencies ? ' Then install three and @types/three (the shadcn command does this for you).' : '';
  const check = is3d(p)
    ? 'keep every word in HTML, keep the canvas aria-hidden, show a still image when WebGL2 is missing (placed where the shape would be, not under the words), and check it on a phone. Reduced motion is handled by the engine: do not add animation of your own'
    : 'fade the texture out before any text, keep decoration aria-hidden, put real numbers in text too, and check it at 360px wide';
  const what = p.id === 'getting-started' ? 'Add Block World to this project.' : `Add Block World's ${d.meta.title} to this project.`;
  return `${what} ${d.meta.tagline}

Read this reference first. It has the technique, the rules, the API and the full source: {base}${p.id === 'getting-started' ? 'BLOCK-WORLD.md' : `${p.id}/${mdName(p)}`}

1. Get the code. If the project uses React (Next.js, Vite…), run: npx shadcn@latest add {base}r/${p.item}.json
   Otherwise create these files from the reference, at these paths: ${files.join(', ')}.${three}
2. ${p.steps}
3. ${p.group === '2D'
    ? 'Make it ours. Set the --bw-* colour variables (or a preset\'s themeStyle) from our brand colours, and use our real words, labels and numbers. Don\'t ship the example copy or the made-up data.'
    : `Make it ours. Replace the example shapes, colours and copy with our own: our real logo (look in the repo, e.g. public/ or an SVG component), our brand colours for the palette and background, our real headline and words${p.id === 'terrain' ? ', and our real numbers' : ''}. Don't ship the sample sun-and-bars logo, the word "Hello" or the made-up data.`}
4. Follow the rules in the reference: ${check}.

Before writing code, tell me your plan: which page, which shapes, which colours.`;
}

export function registryItem(name) {
  const it = ITEMS[name];
  const example = it.files.find((f) => f.includes('/examples/'));
  const docs = example
    ? `Block World is installed, with a complete example in ${target(example)}. Import it on a page, then replace the shapes, colours and copy with your own.`
    : it.dependencies
      ? 'Block World is installed. The Getting started page shows the first component to write.'
      : undefined;
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name,
    type: 'registry:block',
    title: it.title,
    description: it.description,
    ...(it.dependencies ? { dependencies: it.dependencies, devDependencies: it.devDependencies } : {}),
    files: it.files.map((f) => ({
      path: `registry/block-world/${f}`,
      type: f.startsWith('lib/') ? 'registry:lib' : f.endsWith('.css') ? 'registry:file' : 'registry:component',
      target: shadcnTarget(f),
      content: src(f),
    })),
    ...(docs ? { docs } : {}),
  };
}

/* ------------------------------ page parts ------------------------------ */
const GROUPS = ['Start', '3D', '2D', 'Presets'];
function subnav(current, up) {
  return `<nav class="bw-subnav wrap" aria-label="Block World"><div class="bw-subnav-in glass-pill">
    <a href="${up}"${current === 'hub' ? ' aria-current="page"' : ''}>Overview</a>
    ${GROUPS.map((g) => `<span class="bw-subnav-g" aria-hidden="true">${g === 'Start' ? '' : g}</span>${PAGES.filter((p) => p.group === g).map((p) => `<a href="${up}${p.id}/"${current === p.id ? ' aria-current="page"' : ''}>${esc(p.title)}</a>`).join('')}`).join('')}
  </div></nav>`;
}
function installBox(item, up) {
  const r = `${up}r/${item}.json`;
  return `<div class="bw-install fade-up">
      <div class="install glass-pill"><span class="bw-install-k">React</span><code><b>$</b>npx shadcn@latest add <span data-abs="${r}">${esc(r)}</span></code><button class="btn ghost small icon" type="button" data-copy-abs="${r}" data-copy-text="npx shadcn@latest add {url}" aria-label="Copy the shadcn install command">${COPY}</button></div>
      <div class="install glass-pill"><span class="bw-install-k">Any site</span><code><b>$</b>curl -o block-world.js <span data-abs="${up}block-world.js">${up}block-world.js</span></code><button class="btn ghost small icon" type="button" data-copy-abs="${up}block-world.js" data-copy-text="curl -o block-world.js {url}" aria-label="Copy the curl install command">${COPY}</button></div>
    </div>`;
}
function actions(mdHref, mdLabel, extra = '') {
  return `<div class="actions fade-up">
        <button class="btn primary" type="button" data-copy-prompt>${COPY}<span class="t">Copy prompt</span></button>
        <a class="btn" href="${mdHref}" download>${DL}<span>Download .md</span></a>
        ${extra}
      </div>
      <p class="rawline fade-up">The .md has the technique, the rules, the API and the full source: <a href="${mdHref}">${esc(mdLabel)}</a></p>`;
}
const DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14"/></svg>';
const CODE_I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4"/></svg>';

function storyHtml(s) {
  return `<div class="bw-story" id="story" data-story="${s.id}">
    <div class="bw-stage" aria-hidden="true">
      <canvas></canvas>
      <div class="bw-fallback"><p>Your browser can’t show the 3D scene (it needs WebGL2). The words below tell the same story.</p></div>
      <div class="bw-pins">${s.pins.map((p) => `<span class="bw-pin" data-pin="${p.id}"><span>${esc(p.text)}</span></span>`).join('')}</div>
    </div>
    ${s.scenes.map((c) => `<section class="bw-scene" data-shape="${c.shape}" data-tone="${c.tone}">
      <div class="bw-words" data-words><span class="eyebrow">${esc(c.eyebrow)}</span><h2>${c.h}</h2><p>${c.p}</p>${c.hint ? `<p class="bw-hint">${c.hint}</p>` : ''}</div>
    </section>`).join('\n    ')}
  </div>`;
}

const range = (name, label, min, max, step, value, fmt = '') => `<label class="bw-field"><span>${label}</span><input type="range" name="${name}" id="f-${name}" min="${min}" max="${max}" step="${step}" value="${value}" /><output for="f-${name}">${value}${fmt}</output></label>`;
const select = (name, label, opts, value) => `<label class="bw-field"><span>${label}</span><select name="${name}">${opts.map(([v, t]) => `<option value="${v}"${v === value ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const themeSelect = (value = 'paper') => select('theme', 'Theme', [['paper', 'Paper'], ['night', 'Night'], ['editorial', 'Editorial'], ['terrain', 'Terrain']], value);
const colour = (name, label, value) => `<label class="bw-field bw-swatch"><span>${label}</span><input type="color" name="${name}" value="${value}" /></label>`;

function demoHtml(p) {
  const d = p.demo;
  if (!d) return '';
  if (d.type === 'story') return storyHtml(d);
  if (d.id === 'engine')
    return `<section class="wrap bw-sec" aria-labelledby="playTitle"><div class="sec-head"><span class="eyebrow">Playground</span><h2 class="h2" id="playTitle">Change it <em>live</em>.</h2><p>Pick a shape with the buttons, or hold down on the blocks and click. Every control below is an engine option.</p></div>
    <div class="bw-play" id="play-engine">
      <div class="bw-play-stage"><canvas aria-hidden="true"></canvas><p class="bw-play-note"></p></div>
      <div class="bw-play-bar"><div class="bw-shapes" role="group" aria-label="Shape">${['Grid', 'Sphere', 'Helix', 'Tower', 'Scatter'].map((s, i) => `<button class="btn small" type="button" data-shape-btn aria-pressed="${i === 0}">${s}</button>`).join('')}</div><span class="bw-out" data-out aria-live="off"></span></div>
      <form class="bw-play-form">
        ${range('count', 'Blocks', 500, 6000, 100, 2400)}
        ${range('stagger', 'Stagger', 0, 1, 0.05, 0.55)}
        ${range('speed', 'Speed', 1, 14, 0.5, 7)}
        ${range('arc', 'Arc', 0, 2.5, 0.1, 1)}
        <div class="bw-colours">${colour('c1', 'Main', '#3346d3')}${colour('c2', 'Second', '#8792f2')}${colour('c3', 'Rare', '#ff7a3d')}${colour('bg', 'Background', '#f4f2ee')}</div>
      </form>
      <div class="bw-codebox"><pre class="bw-code" data-code tabindex="0"></pre><button class="btn ghost small icon bw-copy" type="button" aria-label="Copy these options" data-copy-code>${COPY}</button></div>
    </div></section>`;
  if (d.id === 'shapes')
    return `<section class="wrap bw-sec" aria-labelledby="playTitle"><div class="sec-head"><span class="eyebrow">Playground</span><h2 class="h2" id="playTitle">Bring your <em>own</em>.</h2><p>Upload a logo, type a word, or switch to data and maps. Your file stays in your browser.</p></div>
    <div class="bw-play" id="play-shapes">
      <div class="bw-play-stage"><canvas aria-hidden="true"></canvas><p class="bw-play-note"></p></div>
      <div class="bw-play-bar"><span class="bw-out" data-out></span><span class="bw-status" data-status role="status"></span></div>
      <form class="bw-play-form">
        <fieldset class="bw-seg"><legend class="sr">Make blocks from</legend>${[['logo', 'Logo'], ['word', 'Word'], ['data', 'Data'], ['map', 'Map']].map(([v, t], i) => `<label><input type="radio" name="mode" value="${v}"${i ? '' : ' checked'} />${t}</label>`).join('')}</fieldset>
        <div class="bw-field bw-wide" data-when="logo"><span>Logo</span><div class="bw-row"><button class="btn small" type="button" data-sample="mark">Sample mark</button><button class="btn small" type="button" data-sample="ring">Sample ring</button><label class="btn small bw-file">Upload SVG or PNG<input type="file" name="file" accept="image/svg+xml,image/png,image/jpeg,image/webp" /></label></div></div>
        <label class="bw-field bw-wide" data-when="word" hidden><span>Word</span><input type="text" name="word" value="Blocks" maxlength="14" autocomplete="off" /></label>
        <div class="bw-field bw-wide" data-when="data" hidden><span>Kind</span><div class="bw-row"><select name="kind" aria-label="Kind of chart"><option value="terrain">Terrain</option><option value="ridge">Ridgelines</option><option value="bars">Bars</option><option value="waffle">Waffle</option></select><button class="btn small" type="button" data-reshuffle>New numbers</button></div></div>
        <div data-when="map" hidden>${select('projection', 'Projection', [['globe', 'Globe'], ['flat', 'Flat map, stacked']], 'globe')}</div>
        <div data-when="logo word data">${range('columns', 'Columns', 16, 96, 2, 40)}</div>
        <div data-when="logo word">${range('depth', 'Depth', 1, 4, 1, 3)}</div>
        <div data-when="logo">${select('colour', 'Colours', [['image', 'From the image'], ['palette', 'Theme palette']], 'image')}</div>
      </form>
    </div></section>`;
  const flat = {
    'pixel-card': `<div class="bw-flat bw-cards">
        <section class="bw-card"><span class="bw-card-layer" aria-hidden="true"></span><p class="bw-k">Balance</p><p class="bw-big">$12,400.00</p><p class="bw-s">Up 4.2% this month</p></section>
        <section class="bw-card is-light"><span class="bw-card-layer" aria-hidden="true"></span><p class="bw-k">Welcome back</p><p class="bw-big">3 new</p><p class="bw-s">messages since Monday</p></section>
        <section class="bw-card"><span class="bw-card-layer" aria-hidden="true"></span><div class="bw-bottom"><p class="bw-k">Featured</p><p class="bw-big">Summer plan</p><p class="bw-s">Fades from the top</p></div></section>
      </div>
      <form class="bw-play-form">${select('shape', 'Cell shape', [['square', 'Square'], ['dot', 'Dot'], ['diamond', 'Diamond'], ['bar', 'Bar'], ['plus', 'Plus']], 'square')}${select('from', 'Grows from', [['right', 'Right'], ['left', 'Left'], ['bottom', 'Bottom'], ['top', 'Top']], 'right')}${range('density', 'Density', 0.1, 1, 0.05, 0.5)}${range('reach', 'Reach', 30, 100, 2, 64, '')}<label class="bw-field"><span>Seed</span><input type="text" name="seed" value="balance" autocomplete="off" /></label>${themeSelect()}</form>`,
    'pixel-chart': `<div class="bw-flat"><div class="bw-chart-head"><div><p class="bw-k">Visits per week · made-up data</p><p class="bw-big" data-value aria-live="polite"></p></div><button class="btn small" type="button" data-reshuffle>New data</button></div><div class="bw-chart-host"></div></div>
      <form class="bw-play-form">${select('cell', 'Pixel size', [['auto', 'Auto'], ['6', '6px'], ['8', '8px'], ['12', '12px']], 'auto')}<label class="bw-field bw-check"><input type="checkbox" name="baseline" checked /><span>Starting value line</span></label>${themeSelect()}</form>`,
    waffle: `<div class="bw-flat"><div class="bw-waffle-host"></div></div>
      <form class="bw-play-form">${range('design', 'Design', 0, 100, 1, 42)}${range('build', 'Build', 0, 100, 1, 35)}${range('research', 'Research', 0, 100, 1, 23)}${themeSelect()}</form>`,
    'block-button': `<div class="bw-flat bw-buttons"><div class="bw-row"><button class="bw-btn" type="button">Get started</button><button class="bw-btn is-light" type="button">Maybe later</button><button class="bw-btn is-line" type="button">Read more</button></div><div class="bw-row"><button class="bw-btn is-small" type="button">Save</button><button class="bw-btn is-small is-line" type="button">Cancel</button><a class="bw-btn is-small is-light" href="#use">As a link</a></div><p class="bw-said" data-said aria-live="polite">Hover, press, or tab to a button.</p></div>
      <form class="bw-play-form">${select('sweep', 'Sweep colour', [['auto', 'From the theme'], ['#ff7a3d', 'Orange'], ['#6ff0cc', 'Mint'], ['#c2452d', 'Red']], 'auto')}${themeSelect()}</form>`,
  }[d.id];
  return `<section class="wrap bw-sec" aria-labelledby="demoTitle"><div class="sec-head"><span class="eyebrow">Live demo</span><h2 class="h2" id="demoTitle">Try <em>it</em>.</h2><p>Change the controls; the theme picker shows how a preset restyles it.</p></div>
    <div class="bw-play" id="demo-${d.id}">${flat}</div></section>`;
}

function sourceHtml(files) {
  if (!files.length) return '';
  return `<section class="wrap bw-sec" id="source" aria-labelledby="srcTitle"><div class="sec-head"><span class="eyebrow">Source</span><h2 class="h2" id="srcTitle">The <em>code</em>.</h2><p>Paste these into your project at the paths shown, or use the install command. The .md download has every file this piece needs.</p></div>
    <div class="bw-files">${files.map((f, i) => `<details class="bw-file-d fade-up"${i === 0 && files.length < 3 ? ' open' : ''}><summary><code>${esc(target(f))}</code><span>${src(f).split('\n').length} lines</span></summary><div class="bw-codebox"><pre class="bw-code" tabindex="0"><code>${hl(src(f))}</code></pre><button class="btn ghost small icon bw-copy" type="button" aria-label="Copy ${esc(target(f))}" data-copy-code>${COPY}</button></div></details>`).join('')}</div></section>`;
}

/* ------------------------------ build ------------------------------ */
export function buildBlockWorld({ entry, out, kit }) {
  const { write, hash, head, top, foot } = kit;
  const site = '';
  const assets = {};

  for (const f of readdirSync(join(SRC, 'lib')).filter((f) => f.endsWith('.ts'))) write(join(out, 'lib', f.replace(/\.ts$/, '.js')), toJs(src(`lib/${f}`)));
  if (!existsSync(VENDOR)) throw new Error('block-world: run `node better-agents/block-world/tools/vendor-three.mjs` first.');
  for (const p of walk(VENDOR)) {
    const to = join(out, 'vendor/three', relative(VENDOR, p));
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(p, to);
  }
  for (const f of readdirSync(SITE).filter((f) => /\.(js|css)$/.test(f))) {
    const s = read(join(SITE, f));
    write(join(out, 'assets', f), s);
    assets[f] = hash(s);
  }
  const companion = src('components/block-world.css');
  write(join(out, 'assets', 'block-world.css'), companion);
  assets['block-world.css'] = hash(companion);
  write(join(out, 'block-world.js'), bundle());

  const docs = Object.fromEntries(PAGES.map((p) => [p.id, doc(p.id)]));
  PAGES.forEach((p) => (p.title = docs[p.id].meta.title));

  // registry
  for (const name of Object.keys(ITEMS)) write(join(out, 'r', `${name}.json`), JSON.stringify(registryItem(name), null, 2) + '\n');
  write(join(out, 'r', 'registry.json'), JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'block-world', homepage: site, items: Object.keys(ITEMS).map((n) => { const { files, ...rest } = registryItem(n); return { ...rest, files: files.map(({ content, ...f }) => f) }; }) }, null, 2) + '\n');

  // briefs
  for (const p of PAGES) write(join(out, p.id, mdName(p)), unlink(pageMd(p, docs[p.id], site)));
  write(join(out, 'BLOCK-WORLD.md'), unlink(fullMd(docs, site)));

  const importMap = (base) => `<script type="importmap">${JSON.stringify({ imports: { three: `${base}vendor/three/three.module.js`, 'three/examples/jsm/': `${base}vendor/three/addons/` } })}</script>\n`;
  const page = ({ path, depth, title, desc, body, script, data, companionCss }) => {
    const up = '../'.repeat(depth);
    const base = '../'.repeat(depth - 1) || './';
    return `${head({ title, desc, base: up, path, assets: kit.assets, alt: `<link rel="stylesheet" href="${base}assets/blocks.css?v=${assets['blocks.css']}" />\n${companionCss ? `<link rel="stylesheet" href="${base}assets/block-world.css?v=${assets['block-world.css']}" />\n` : ''}${importMap(base)}` })}
<body class="bw-page">
${top(up, `${up}../`, 'entry')}
<main id="main">
${body}
</main>
${foot(`${up}../`)}
<script type="application/json" id="bw-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script type="module">
import * as shell from '${up}assets/shell.js?v=${kit.assets['shell.js']}';
import { wire } from '${base}assets/page.js?v=${assets['page.js']}';
shell.boot();
wire('${base}', shell);
${script || ''}
</script>
</body>
</html>
`;
  };

  // sub-pages
  PAGES.forEach((p, i) => {
    const d = docs[p.id];
    const prev = PAGES[i - 1];
    const next = PAGES[i + 1];
    const demo = p.demo;
    const script =
      demo?.type === 'story' ? `import { story } from '../assets/story.js?v=${assets['story.js']}';\nstory();`
      : demo?.type === 'play' ? `import { ${demo.id} } from '../assets/play.js?v=${assets['play.js']}';\n${demo.id}();`
      : demo?.type === 'flat' ? `import * as flat from '../assets/flat.js?v=${assets['flat.js']}';\n${{ 'pixel-card': 'flat.pixelCard()', 'pixel-chart': 'flat.pixelChartDemo()', waffle: 'flat.waffle()', 'block-button': 'flat.blockButton()' }[demo.id]};`
      : '';
    const sections = d.sections.map((s) => `<section class="wrap bw-sec bw-doc" id="${s.title === 'Use it' ? 'use' : s.title.toLowerCase().replace(/[^a-z]+/g, '-')}"><div class="sec-head"><h2 class="h2">${inline(s.title)}</h2></div><div class="bw-prose">${mdToHtml(s.body)}</div></section>`).join('\n');
    const codeAll = ITEMS[p.item].files.map((f) => `// ${target(f)}\n${src(f)}`).join('\n\n');
    const body = `
  ${subnav(p.id, '../')}
  <section class="wrap hero2 hero-c bw-hero">
    <div>
      <nav class="crumbs fade-up" aria-label="Breadcrumb"><a href="../../">Agents</a><span aria-hidden="true">/</span><a href="../">Block World</a><span aria-hidden="true">/</span><span aria-current="page">${esc(d.meta.title)}</span></nav>
      <h1 class="display">${esc(d.meta.title)}</h1>
      <p class="sub fade-up">${esc(d.meta.tagline)}</p>
      <div class="lede fade-up bw-intro">${mdToHtml(d.intro)}</div>
      ${actions(mdName(p), mdName(p), p.show.length ? `<button class="btn" type="button" data-copy-all>${CODE_I}<span class="t">Copy code</span></button>` : '')}
      ${installBox(p.item, '../')}
    </div>
  </section>
  ${demoHtml(p)}
  ${sections}
  ${sourceHtml(p.show)}
  <section class="wrap bw-sec"><details class="bw-rules fade-up"><summary>${p.rules === '3d' ? 'How it works, and the rules it follows' : 'The rules it follows'}</summary><div class="bw-prose">${mdToHtml(p.rules === '3d' ? `${shared('technique')}\n\n${shared('rules-3d')}` : shared('rules-2d'))}</div></details></section>
  <nav class="wrap bw-pager" aria-label="More pages">${prev ? `<a href="../${prev.id}/"><small>Previous</small><b>${esc(prev.title)}</b></a>` : '<a href="../"><small>Back to</small><b>Overview</b></a>'}${next ? `<a class="next" href="../${next.id}/"><small>Next</small><b>${esc(next.title)}</b></a>` : ''}</nav>`;
    write(join(out, p.id, 'index.html'), page({
      path: `block-world/${p.id}/`, depth: 2,
      title: `${d.meta.title} · Block World · Agents`,
      desc: `${d.meta.tagline} Part of Block World: scroll-driven WebGL scenes built from blocks.`,
      body, script, companionCss: p.group === '2D',
      data: { prompt: prompt(p, d), code: codeAll, md: mdName(p) },
    }));
  });

  // hub
  const gs = docs['getting-started'];
  const pieces = GROUPS.filter((g) => g !== 'Start').map((g) => `<div class="bw-group fade-up"><h3>${{ '3D': 'The 3D engine', '2D': '2D companions', Presets: 'Presets' }[g]}</h3><ul class="bw-pieces">${PAGES.filter((p) => p.group === g).map((p) => `<li><a href="${p.id}/"><b>${esc(p.title)}</b><span>${esc(docs[p.id].meta.tagline)}</span></a></li>`).join('')}</ul></div>`).join('');
  const hubBody = `
  ${subnav('hub', './')}
  <section class="wrap hero2 hero-c bw-hero">
    <div>
      <nav class="crumbs fade-up" aria-label="Breadcrumb"><a href="../">Agents</a><span aria-hidden="true">/</span><span aria-current="page">${esc(entry.name)}</span></nav>
      <h1 class="display">${esc(entry.name)}<span class="live-dot" aria-hidden="true"></span></h1>
      <p class="sub fade-up">${esc(entry.tagline)}</p>
      <p class="lede fade-up">${esc(entry.description)}</p>
      ${actions('BLOCK-WORLD.md', 'BLOCK-WORLD.md', `<a class="btn" href="getting-started/">Get started</a>`)}
      ${installBox('block-world', './')}
    </div>
  </section>
  ${storyHtml(HUB_STORY)}
  <section class="wrap bw-sec" aria-labelledby="piecesTitle"><div class="sec-head"><span class="eyebrow">Everything inside</span><h2 class="h2" id="piecesTitle">Pick a <em>piece</em>.</h2><p>Each page has a live demo, an install command, the code, a prompt for your coding agent and a Markdown brief.</p></div>
    <div class="bw-groups">${pieces}</div>
  </section>
  <section class="wrap bw-sec" aria-labelledby="useTitle"><div class="sec-head"><span class="eyebrow">Five minutes</span><h2 class="h2" id="useTitle">From nothing to <em>blocks</em>.</h2></div>
    ${kit.stepsHtml([
      ['Install', 'Run the React command above in your project, or download <code>block-world.js</code> for any other site.'],
      ['Make your world', 'One client component: your shapes in <code>&lt;BlockWorld&gt;</code>, your words in <code>&lt;BlockScene&gt;</code>. <a href="getting-started/">See the full guide</a>.'],
      ['Make it yours', 'Swap the sample logo, word and colours for your own, or hand the prompt to your coding agent.'],
    ])}
  </section>
  <section class="wrap bw-sec" aria-labelledby="faqTitle"><div class="sec-head"><span class="eyebrow">FAQ</span><h2 class="h2" id="faqTitle">Short <em>answers</em>.</h2></div>
    <div class="faq">${[
      ['Will my site look like this demo?', '<p>Only if you keep the samples. The shapes come from your logo, your words and your numbers, and the colours from your theme. The demos use a made-up mark and made-up data on purpose.</p>'],
      ['How heavy is it?', `<p>three.js plus about ${Math.round(bundle().length / 1024)} KB of Block World code, loaded in the browser after your page is interactive. Thousands of blocks are one draw call; on a laptop’s built-in graphics the demos above hold 60 fps while scrolling.</p>`],
      ['What if WebGL isn’t available?', '<p>The canvas never shows and a fallback takes its place (a still image works well). All words are HTML, so the page reads the same.</p>'],
      ['Does it respect reduced motion?', '<p>Yes. Shapes change instantly, the idle ripple and parallax stop, and press and ripple are off. Nothing on the page depends on them.</p>'],
      ['Why shadcn and not npm?', '<p>The code is copied into your project, so you own it and can change anything: the shapes, the shader, the timing. Making it yours is the point. Without React, one <code>curl</code> gets the whole library as a single module.</p>'],
    ].map(([q, a]) => `<details class="fade-up"><summary>${q}<i aria-hidden="true"></i></summary><div class="ans">${a}</div></details>`).join('\n      ')}</div>
  </section>`;
  write(join(out, 'index.html'), page({
    path: 'block-world/', depth: 1,
    title: `${entry.name} · ${entry.tagline.replace(/\.$/, '')} · Agents`,
    desc: `${entry.tagline} ${entry.description}`,
    body: hubBody,
    script: `import { story } from './assets/story.js?v=${assets['story.js']}';\nstory();`,
    data: { prompt: prompt(PAGES[0], { meta: { title: 'Block World', tagline: entry.tagline } }), md: 'BLOCK-WORLD.md' },
  }));

  return { outputFile: 'BLOCK-WORLD.md', version: VERSION, bundleHash: '', pages: PAGES.map((p) => ({ id: p.id, title: p.title, md: mdName(p) })) };
}
