// Better Agents build. Zero dependencies. Run from the repo root:  node better-agents/tools/build.mjs
// Reads better-agents/registry.mjs and writes the whole section to <section_slug>/ (generated: don't edit by hand),
// plus the Better Agents block in /llms.txt.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { settings, entries, kinds } from '../registry.mjs';
import { compose, normalize, lineCount } from '../site/compose.js';
import { zip } from '../site/zip.js';
import { springCurve } from '../site/spring.js';
import { buildBlockWorld } from '../block-world/tools/build.mjs';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(SRC, '..');
const SLUG = settings.section_slug.replace(/^\/+|\/+$/g, '');
const OUT = join(ROOT, SLUG);
const SITE = join(SRC, 'site');

const lf = (s) => s.replace(/\r\n/g, '\n');
const read = (p) => readFileSync(p, 'utf8');
const write = (p, data) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);
const visible = entries.filter((e) => e.status === 'live' || settings.show_coming_soon);
const live = entries.filter((e) => e.status === 'live');

/* ---------------- parse motion tokens from the feel modules (numbers stay in the markdown) ---------------- */
export function parseTokens(md) {
  const spring = {};
  for (const m of md.matchAll(/\|\s*`spring\.(\w+)`\s*\|[^|\n]*\|\s*stiffness ([\d.]+), damping ([\d.]+), mass ([\d.]+)\s*\|/g)) spring[m[1]] = { k: +m[2], c: +m[3], m: +m[4] };
  const row = (name) => (md.match(new RegExp('\\|\\s*`' + name.replace(/\./g, '\\.') + '`\\s*\\|[^|\\n]*\\|\\s*([^|\\n]+?)\\s*\\|')) || [])[1] || '';
  const nums = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const [fast, base, slow] = nums(row('duration.fast / base / slow'));
  const [button, card, icon] = nums(row('scale.press'));
  const err = row('error');
  const amps = nums((err.match(/amplitude ([^)]*)/) || [])[1] || '');
  const count = /^no\b/i.test(err) ? 0 : (nums(err)[0] || 0);
  for (const k of ['press', 'snappy', 'gentle', 'emphasis']) if (!spring[k]) throw new Error(`feel module is missing spring.${k}`);
  return {
    ...spring, dur: { fast, base, slow }, scale: { button, card, icon },
    enter: nums(row('distance.enter'))[0], stagger: nums(row('stagger'))[0],
    error: { n: count, a0: amps[0] || 0, a1: amps[1] ?? (amps[0] ? amps[0] * .5 : 0) },
  };
}

/* ---------------- shared page chrome ---------------- */
const FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3CradialGradient id='g' cx='50%25' cy='30%25' r='70%25'%3E%3Cstop offset='0' stop-color='%23ff5b72'/%3E%3Cstop offset='.45' stop-color='%23ff8b3a'/%3E%3Cstop offset='.7' stop-color='%23ffd21c'/%3E%3Cstop offset='1' stop-color='%23b58cf0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Ccircle cx='32' cy='32' r='28' fill='url(%23g)'/%3E%3C/svg%3E";
const ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const I = {
  copy: '<span class="ic-swap" aria-hidden="true"><svg class="ic-base" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg><svg class="ic-done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5 10 17l8.5-9.5"/></svg></span>',
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14"/></svg>',
  zip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M10.5 6h1M10.5 9h1M10.5 12h1M10 15h2v2.5h-2z"/></svg>',
  raw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4"/></svg>',
  link: '<span class="ic-swap" aria-hidden="true"><svg class="ic-base" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg><svg class="ic-done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5 10 17l8.5-9.5"/></svg></span>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14m0 0-6-6m6 6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>',
};

/** @param {{ title: string, desc: string, base: string, path: string, assets: Record<string,string>, extraCss?: string[], og?: string, alt?: string }} o */
function head(o) {
  const url = settings.site_url ? new URL(`${SLUG}/${o.path}`, settings.site_url).href : '';
  return `<!DOCTYPE html>
<!-- Generated by better-agents/tools/build.mjs from better-agents/. Edit the source, then rebuild. -->
<html lang="en" class="no-js">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}" />
<meta name="theme-color" content="#1a1a1b" />
${url ? `<link rel="canonical" href="${url}" />\n<meta property="og:url" content="${url}" />\n` : ''}<meta property="og:type" content="website" />
<meta property="og:site_name" content="Design × Engineering" />
<meta property="og:title" content="${esc(o.title)}" />
<meta property="og:description" content="${esc(o.desc)}" />
${o.og ? `<meta property="og:image" content="${url ? new URL(o.og, url).href : o.og}" />\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />\n<meta name="twitter:card" content="summary_large_image" />\n` : ''}<link rel="icon" href="${FAVICON}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Source+Sans+3:wght@300..800&display=swap" />
<link rel="stylesheet" href="${o.base}assets/agents.css?v=${o.assets['agents.css']}" />
${(o.extraCss || []).map((c) => `<link rel="stylesheet" href="${o.base}assets/${c}?v=${o.assets[c]}" />\n`).join('')}${o.alt || ''}</head>`;
}

/** @param {string} base @param {string} root @param {'index'|'entry'} page */
function top(base, root, page) {
  return `<a class="skip" href="#main">Skip to content</a>
<canvas id="fluid" aria-hidden="true"></canvas>
<div class="grain" aria-hidden="true"></div>
<header class="top wrap">
  <a class="logo glass-pill" href="${root}" aria-label="Design Engineering Experiments, home"><span class="orb" aria-hidden="true"></span><span>DesignxEng</span></a>
  <nav class="nav glass-pill" aria-label="Main">
    <a href="${root}">Gallery</a>
    <a href="${base}"${page === 'index' ? ' aria-current="page"' : ''}>${esc(settings.nav_label)}</a>
  </nav>
</header>`;
}

function foot(root) {
  return `<footer class="foot wrap">
  <p class="foot-big fade-up">More briefs <em>brewing</em>.</p>
  <div class="foot-row">
    <span>© <span data-year>2026</span> · Hand-built with HTML, CSS &amp; JavaScript</span>
    <span>For agents: <a href="${root}llms.txt">llms.txt</a></span>
  </div>
</footer>
<a class="author" id="author" href="${esc(settings.author_href)}" target="_blank" rel="noopener">
  <span class="author-fill" aria-hidden="true"></span>
  <span class="author-in"><span class="author-orb" aria-hidden="true"></span><span class="author-txt">See the author</span><span class="author-arrow" aria-hidden="true">${ARROW}</span></span>
</a>`;
}

const ORB_TILE = `<button class="orb-tile fade-up" type="button" aria-label="Shift the orb's colour"><span class="big-orb" aria-hidden="true"></span><span class="spec" aria-hidden="true"></span></button>`;
const titleHtml = (name) => { const w = name.split(' '); return w.length > 1 ? `${esc(w.slice(0, -1).join(' '))} <em>${esc(w.at(-1))}</em>` : esc(name); };
const install = (rel, file) => `<div class="install glass-pill fade-up"><code><b>$</b>curl -o ${esc(file)} <span data-abs="${rel}">${esc(rel)}</span></code><button class="btn ghost small icon" type="button" data-copy-abs="${rel}" data-copy-text="curl -o ${esc(file)} {url}" aria-label="Copy install command">${I.copy}</button></div>`;
const stepsHtml = (steps) => `<ol class="steps">${steps.map(([h, p], i) => `<li class="fade-up"><span class="sn" aria-hidden="true">0${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>`;

/* ---------------- index page ---------------- */
function preview(e) {
  if (e.preview.type === 'live') return `<div class="lscene" data-preview="live" aria-hidden="true"><div class="lphone"><span class="lh"></span><span class="lc a"></span><span class="lc b"></span><span class="ltab"><span class="lind"></span><span class="lplus"></span></span></div></div>`;
  if (e.preview.type === 'video') return `<video src="${esc(e.preview.src)}" poster="${esc(e.preview.poster)}" muted loop playsinline preload="none" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>`;
  if (e.preview.type === 'poster') return `<img src="${esc(e.preview.src)}" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" />`;
  if (e.preview.art === 'glide') return `<div class="art glide-art" data-preview="live" aria-hidden="true"><div class="ga-list"><i class="ga-sel"></i><i class="ga-hov"></i><span></span><span></span><span></span><span></span></div></div>`;
  if (e.preview.art === 'editorial') return `<div class="art editorial" aria-hidden="true"><span>World<br />Class<i>Studio grade</i></span></div>`;
  return `<div class="art ${esc(e.preview.art)}" aria-hidden="true"></div>`;
}
function card(e, i) {
  const k = kinds[e.kind];
  const inner = `<div class="aprev">${preview(e)}</div>
      <div class="ameta"><span class="aicon" aria-hidden="true">${e.icon}</span><div><h2>${esc(e.name)}</h2><p>${esc(e.tagline)}</p></div></div>
      <div class="atags"><span class="tag">${k.label}</span>${e.status === 'soon' ? '<span class="tag soon">Soon</span>' : e.isNew ? '<span class="tag new">New</span>' : ''}</div>`;
  const body = e.status === 'live'
    ? `<a class="acard" href="${esc(e.href)}" aria-label="${esc(`${e.name}: ${e.tagline}`)}">${inner}</a>`
    : `<div class="acard is-soon" aria-label="${esc(`${e.name}, coming soon: ${e.tagline}`)}" role="group">${inner}</div>`;
  return `<li data-kind="${e.kind}" style="--accent:${e.accent}" class="fade-up" data-i="${i}">${body}</li>`;
}
function indexPage(assets) {
  const count = (k) => visible.filter((e) => k === 'all' || e.kind === k).length;
  const pills = [['all', 'All'], ...Object.entries(kinds).map(([k, v]) => [k, v.plural])];
  const first = live[0];
  const desc = `${settings.section_subtitle}: markdown briefs you hand to Claude Code, Cursor or Codex so they build better interfaces.`;
  return `${head({ title: `${settings.section_name} · ${settings.section_subtitle}`, desc, base: '', path: '', assets, og: assets.og_index ? 'og.jpg' : '' })}
<body>
${top('', '../', 'index')}
<main id="main">
  <section class="wrap hero-c">
    ${ORB_TILE}
    <h1 class="display">${titleHtml(settings.section_name)}</h1>
    <p class="sub fade-up">${esc(settings.section_subtitle)}</p>
    <p class="lede fade-up">Markdown briefs for Claude Code, Cursor or Codex. Pick your options, copy one file, and your agent does the rest in your codebase.</p>
    <div class="actions fade-up"><a class="btn primary" href="#entriesTitle">Browse briefs</a>${first ? `<a class="btn" href="${esc(first.href)}">Open ${esc(first.name)}</a>` : ''}</div>
    ${first ? install(`${first.id}/${first.outputFile}`, first.outputFile) : ''}
  </section>

  <section class="wrap" aria-labelledby="entriesTitle">
    <h2 class="sr" id="entriesTitle">Entries</h2>
    <div class="filters">
      <fieldset class="pills glass-pill" id="kinds"><legend class="sr">Filter by kind</legend><span class="pill-bg" aria-hidden="true"></span>
        ${pills.map(([k, l], i) => `<label class="pill"><input type="radio" name="kind" value="${k}"${i === 0 ? ' checked' : ''} />${esc(l)} <span class="n">${count(k)}</span></label>`).join('\n        ')}
      </fieldset>
      <span class="filters-note">${live.length} live · ${visible.length - live.length} coming soon</span>
    </div>
    <ul class="grid" id="grid">
      ${visible.map(card).join('\n      ')}
    </ul>
  </section>

  <section class="wrap sec" aria-labelledby="howTitle">
    <div class="sec-head"><span class="eyebrow">How it works</span><h2 class="h2" id="howTitle">Three steps, <em>one file</em>.</h2></div>
    ${stepsHtml([
      ['Pick your options', 'Choose a preset or tune every group. Your choices live in the URL, so you can share them.'],
      ['Copy or download the markdown', 'One composed file, or just the modules you picked as a zip.'],
      ['Paste it into your agent', 'Run it in plan mode, read the audit, and approve the plan before any code is written.'],
    ])}
  </section>
</main>
${foot('../')}
<script type="module" src="assets/index.js?v=${assets['index.js']}"></script>
</body>
</html>
`;
}

/* ---------------- Life option previews (built from the same module data the composer uses) ---------------- */
function optPreview(gid, o, tokens) {
  const bar = '<i></i><i></i><i></i>';
  if (gid === 'surface') {
    if (o.id === 'flat') return `<span class="oprev s-flat" aria-hidden="true"><span class="mat flat">${bar}</span></span>`;
    if (o.id === 'glass') return `<span class="oprev" aria-hidden="true"><span class="scene"></span><span class="mat glass">${bar}</span></span>`;
    if (o.id === 'liquid-glass') return `<span class="oprev" aria-hidden="true"><span class="scene"></span><span class="mat liquid">${bar}</span></span>`;
    if (o.id === 'neumorphism') return `<span class="oprev s-neumorphism" aria-hidden="true"><span class="neu">Raised</span><span class="neu in">Pressed</span></span>`;
    if (o.id === 'claymorphism') return `<span class="oprev s-claymorphism" aria-hidden="true"><span class="clay">Tickets</span></span>`;
  }
  if (gid === 'glow') return `<span class="oprev g g-${o.id}" aria-hidden="true"><span class="gbtn"><span class="glw"></span><span class="beam"></span>Create</span></span>`;
  if (gid === 'feel') {
    const s = tokens[o.id].snappy, c = springCurve(s.k, s.c, s.m);
    return `<span class="oprev f" style="--fe:${c.easing};--fd:${c.ms}ms" aria-hidden="true"><span class="track"><span class="knob"></span></span></span>`;
  }
  if (gid === 'interaction') return `<span class="oprev ix" aria-hidden="true"><span class="mini"></span></span><span class="fx-spot" aria-hidden="true"></span><span class="fx-edge" aria-hidden="true"></span><span class="fx-glare" aria-hidden="true"></span>`;
  return '';
}

const WHY = { native: 'Native only: browsers have no reliable haptics API.', web: 'Web only.' };

function configurator(m, tokens, isLife) {
  const n2 = (i) => String(i + 1).padStart(2, '0');
  const presets = `<fieldset class="grp" id="presets"><legend><span>00</span>Start from a preset <small id="presetState" aria-live="polite"></small></legend>
        <div class="opts presets">${m.presets.map((p) => `<label class="opt plain"><input type="radio" name="preset" value="${p.id}" /><span class="ol">${esc(p.label)}${p.recommended ? ' <span class="rec">Recommended</span>' : ''}</span><span class="ob">${esc(p.blurb)}</span></label>`).join('')}</div>
      </fieldset>`;
  const groups = m.groups.map((g, gi) => {
    if (g.type === 'multi') {
      return `<fieldset class="grp"><legend><span>${n2(gi)}</span>${esc(g.label)} <small>Pick any</small></legend>
        <div class="chips">${g.options.map((o) => `<label class="chip"><input type="checkbox" name="${g.id}" value="${o.id}" /><span class="box" aria-hidden="true">${I.check}</span><span><b>${esc(o.label)}</b><small>${esc(o.blurb)}</small>${o.platforms ? `<span class="why">${esc(WHY[o.platforms[0]] || `Only for ${o.platforms.join(', ')}.`)}</span>` : ''}</span></label>`).join('')}</div>
      </fieldset>`;
    }
    const rich = isLife && ['feel', 'surface', 'glow', 'interaction'].includes(g.id);
    const cls = g.options.length === 2 ? 'opts two' : 'opts';
    return `<fieldset class="grp"><legend><span>${n2(gi)}</span>${esc(g.label)}</legend>
        <div class="${cls}">${g.options.map((o) => {
          const sp = g.id === 'feel' && tokens[o.id] ? tokens[o.id].snappy : null;
          return `<label class="opt${rich ? '' : ' plain'}"${g.id === 'interaction' ? ` data-ix="${o.id}"` : ''}${g.id === 'surface' ? ` data-surface="${o.id}"` : ''}>${rich ? optPreview(g.id, o, tokens) : ''}<input type="radio" name="${g.id}" value="${o.id}" /><span class="ol">${esc(o.label)}</span><span class="ob">${esc(o.blurb)}</span>${sp ? `<span class="feel-meta">stiffness ${sp.k} · damping ${sp.c} · mass ${sp.m}</span>` : ''}</label>`;
        }).join('')}</div>
      </fieldset>`;
  }).join('\n      ');
  return `${presets}\n      ${groups}`;
}

function modulesList(m, id) {
  const row = (label, blurb, file) => `<li class="mod"><div class="mod-row"><div><div class="mod-head"><b>${esc(label)}</b><code>${esc(file.replace(/^modules\//, ''))}</code></div><p>${esc(blurb)}</p></div>
          <div class="mod-acts"><button class="btn ghost small" type="button" data-mod-copy="${file}" aria-label="Copy ${esc(file)}">${I.copy}<span class="t">Copy</span></button><a class="btn ghost small" href="${file}" download aria-label="Download ${esc(file)}">${I.dl}<span>Download</span></a><button class="btn ghost small" type="button" data-mod-raw="${file}" aria-label="View ${esc(file)} raw">${I.raw}<span>View raw</span></button></div></div>
          <details data-mod-prev="${file}"><summary>Preview markdown</summary><pre class="code"></pre></details></li>`;
  const core = Object.entries(m.compose.always).map(([k, f]) => row(k === 'core/intro' ? 'Intro' : k === 'core/finish' ? 'Finish' : k, k === 'core/intro' ? 'Role, principles and the Phase 0 audit. Always first.' : 'Life Lab, accessibility, working agreement and definition of done. Always last.', f));
  return [`<div class="mod-grp"><h3>Core <small>always included</small></h3><ul class="mod-list">${core.join('')}</ul></div>`,
    ...m.groups.map((g) => `<div class="mod-grp"><h3>${esc(g.label)} <small>${g.type === 'multi' ? 'pick any' : 'pick one'} · ${g.options.length}</small></h3><ul class="mod-list">${g.options.map((o) => row(o.label, o.blurb, o.file)).join('')}</ul></div>`)].join('\n      ');
}

const FAQ = [
  ['What is this, a package or a prompt?', '<p>A prompt. Life is a markdown brief, not an npm package. Your agent reads it, audits your app, then writes the motion layer in your codebase with your components and tokens. There’s nothing to install from me.</p>'],
  ['Which agents does it work with?', '<p>Anything that can read a file and edit a repo: Claude Code, Cursor, Codex and the like. It’s written for plan mode, so the agent audits first and waits for your go-ahead before writing code.</p>'],
  ['React Native or web?', '<p>Both. Pick the platform at the top of the configurator. React Native gets Reanimated, Gesture Handler and haptics. The web gets Motion, CSS and the View Transitions API.</p>'],
  ['Does it change my design?', '<p>No. Layout, colours, type and copy stay exactly as designed. Life adds behaviour and surface materials on top, and everything sits behind one <code>LIFE_ENABLED</code> kill switch.</p>'],
  ['What about accessibility and Reduce Motion?', '<p>It’s built in. Under Reduce Motion, movement becomes quick fades and loops stop. Hover effects only happen on real pointers, focus stays visible, and text keeps 4.5:1 contrast, on glass and neumorphism too.</p>'],
  ['Can I use only one module?', '<p>Yes. Every module stands on its own. Hand an agent a single file, like <code>surface/glass.md</code>, when Life is already set up. Or download only the modules you picked as a zip.</p>'],
];

/* ---------------- entry page ---------------- */
function entryPage(e, ctx, assets) {
  const { manifest: m, tokens, outputFile, version } = ctx;
  const isLife = e.preview.type === 'live' && !!tokens;
  const desc = m ? m.description : e.description;
  const k = kinds[e.kind];
  const btnCopy = `<button class="btn primary" type="button" data-act="copy">${I.copy}<span class="t">Copy prompt</span></button>`;
  const btnDl = `<a class="btn glass" href="${esc(outputFile)}" download data-act="download">${I.dl}<span>Download ${esc(outputFile)}</span></a>`;
  const rawLinks = [`<a href="${esc(outputFile)}">${esc(outputFile)}</a>`, m ? '<a href="manifest.json">manifest.json</a>' : '', m ? `<a href="${e.id}.zip">${e.id}.zip</a>` : '', '<a href="../../llms.txt">llms.txt</a>'].filter(Boolean).join(' · ');
  const heroDemo = isLife
    ? `<div class="hero-stage stage" id="heroStage"></div>`
    : `<div class="hero-stage"><div class="aprev" style="height:100%;aspect-ratio:auto">${preview(e)}</div></div>`;
  return `${head({ title: `${e.name} · ${e.tagline.replace(/\.$/, '')} · ${settings.section_name}`, desc: `${e.tagline} ${desc}`, base: '../', path: `${e.id}/`, assets, extraCss: isLife ? ['life-demo.css'] : [], og: assets[`og_${e.id}`] ? 'og.jpg' : '', alt: `<link rel="alternate" type="text/markdown" href="${esc(outputFile)}" title="${esc(outputFile)}" />\n` })}
<body>
${top('../', '../../', 'entry')}
<main id="main">
  <section class="wrap hero2 hero-c">
    <div>
      <nav class="crumbs fade-up" aria-label="Breadcrumb"><a href="../">${esc(settings.section_name)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(e.name)}</span></nav>
      <h1 class="display">${esc(e.name)}<span class="live-dot" aria-hidden="true"></span></h1>
      <p class="sub fade-up">${esc(e.tagline)}</p>
      <p class="lede fade-up">${esc(desc)}</p>
      <div class="meta-tags fade-up"><span class="tag mono">v${esc(version)}</span><span class="tag">${k.label}</span>${e.isNew ? '<span class="tag new">New</span>' : ''}</div>
      <div class="actions fade-up">${btnCopy}${btnDl}${m ? `<a class="btn" href="#build">Customise ${I.down}</a>` : ''}</div>
      ${install(outputFile, outputFile)}
      <p class="rawline fade-up">Raw: ${rawLinks}</p>
    </div>
    ${heroDemo}
  </section>
${isLife ? `
  <section class="wrap sec" aria-labelledby="baTitle">
    <div class="sec-head"><span class="eyebrow">Before / After</span><h2 class="h2" id="baTitle">Same app. <em>One brief</em> later.</h2><p>Nothing about the design changes. Flip it to Alive to see what your agent adds.</p></div>
    <div class="ba">
      <div class="ba-panel fade-up">
        <div class="ba-top"><fieldset class="seg glass-pill" id="cmpSeg"><legend class="sr">Show the app</legend><span class="seg-bg" aria-hidden="true"></span><label><input type="radio" name="cmp" value="static" checked />Static</label><label><input type="radio" name="cmp" value="alive" />Alive</label></fieldset></div>
        <div class="stage" id="cmpStage"></div>
      </div>
      <ol class="caps">
        ${['The tab indicator glides instead of jumping.', 'Content arrives behind a shimmer, not a spinner.', 'Cards rise in one after another instead of popping in.', 'Buttons sink when pressed, and the main action glows.', 'The header turns to frosted glass as content scrolls under it.', 'A failed checkout gets a gentle shake, not just a red label.'].map((c, i) => `<li class="fade-up"><span>0${i + 1}</span>${c}</li>`).join('\n        ')}
      </ol>
    </div>
  </section>` : ''}
${m ? `
  <section class="wrap sec" id="build" aria-labelledby="buildTitle">
    <div class="sec-head"><span class="eyebrow">Configurator</span><h2 class="h2" id="buildTitle">Build your <em>${esc(e.name)}</em></h2><p>Start from a preset, then make it yours. The preview, the file and the share link update as you go.</p></div>
    <div class="cfg">
      <form class="cfg-form" id="cfg" novalidate>
      ${configurator(m, tokens || {}, isLife)}
        <div class="ctx"><label for="ctx">About your app <small>optional</small></label><textarea id="ctx" name="ctx" rows="4" placeholder="City Moshi is a social event-ticketing app: Instagram plus ticketing for organisers and attendees…"></textarea><p>Fills the brief’s product context. It stays in your browser and is never put in the share link.</p></div>
      </form>
      ${isLife ? `<aside class="cfg-side" aria-label="Live preview"><div class="panel"><div class="panel-head"><span class="live">Live preview</span><button class="btn ghost small panel-toggle" type="button" id="previewToggle" aria-expanded="true" aria-controls="cfgStage"><span>Hide</span></button></div><div class="stage" id="cfgStage"></div></div></aside>` : ''}
    </div>
    <div class="outbar" role="region" aria-label="Your ${esc(outputFile)}">
      <p class="sum"><b>Your ${esc(outputFile)}</b><span id="sum" aria-live="polite">…</span></p>
      <div class="acts">
        <button class="btn primary small" type="button" data-act="copy">${I.copy}<span class="t">Copy prompt</span></button>
        <a class="btn glass small" href="${esc(outputFile)}" download data-act="download">${I.dl}<span>${esc(outputFile)}</span></a>
        <button class="btn glass small" type="button" data-act="zip">${I.zip}<span>.zip<span class="t-long"> modules</span></span></button>
        <button class="btn glass small" type="button" data-act="raw">${I.raw}<span>View raw</span></button>
        <button class="btn glass small" type="button" data-act="share">${I.link}<span class="t">Share link</span></button>
      </div>
    </div>
  </section>

  <section class="wrap sec" id="modules" aria-labelledby="modTitle">
    <div class="sec-head"><span class="eyebrow">Modules · ${ctx.moduleCount}</span><h2 class="h2" id="modTitle">Every <em>piece</em>, raw.</h2></div>
    <p class="note fade-up">Every module works on its own: hand a single file to an agent working on an existing ${esc(e.name)} setup.</p>
    <div class="mods">
      ${modulesList(m, e.id)}
    </div>
  </section>` : ''}

  <section class="wrap sec" aria-labelledby="useTitle">
    <div class="sec-head"><span class="eyebrow">How to use</span><h2 class="h2" id="useTitle">From file to <em>feel</em>.</h2></div>
    ${stepsHtml([
      [`Copy or download your ${esc(outputFile)}`, 'Use the buttons above, or grab the raw file with the install line.'],
      ['Put it in your repo root', `Then tell your agent: <q>Read ${esc(outputFile)} and run Phase 0. Don’t write code until I approve.</q>`],
      ['Tune it in Life Lab', 'The dev-only playground your agent builds, with an A/B switch between static and alive.'],
    ])}
  </section>

  <section class="wrap sec" aria-labelledby="faqTitle">
    <div class="sec-head"><span class="eyebrow">FAQ</span><h2 class="h2" id="faqTitle">Short <em>answers</em>.</h2></div>
    <div class="faq">
      ${FAQ.map(([q, a]) => `<details class="fade-up"><summary>${q}<i aria-hidden="true"></i></summary><div class="ans">${a}</div></details>`).join('\n      ')}
    </div>
  </section>
</main>
${foot('../../')}
<dialog class="sheet" id="sheet" aria-labelledby="sheetTitle">
  <div class="sheet-head"><h2 id="sheetTitle">${esc(outputFile)}</h2><span class="lines" id="sheetLines"></span>
    <button class="btn glass small" type="button" id="sheetCopy">${I.copy}<span class="t">Copy</span></button>
    <button class="btn glass small" type="button" id="sheetDl">${I.dl}<span>Download</span></button>
    <button class="btn primary small icon" type="button" id="sheetClose" aria-label="Close">${I.close}</button></div>
  <div class="sheet-body"><pre class="code" id="sheetCode" tabindex="0"></pre></div>
</dialog>
<link rel="modulepreload" href="../assets/entry.js?v=${assets['entry.js']}" />
<script type="module">
import { start } from '../assets/entry.js?v=${assets['entry.js']}';
import data from './bundle.js?v=${ctx.bundleHash}';
start(data);
</script>
</body>
</html>
`;
}

/* ---------------- simple entry page: preview, prompt, download ---------------- */
const GLIDE_CHATS = [
  ['Today', [
    ['Weekend in Lisbon', 'Can you help me plan a weekend in Lisbon?', 'I’d split it by neighbourhood: Saturday in Alfama and Baixa for the old town, the viewpoints and a fado dinner. Then Sunday out in Belém for the monastery, the riverside and the custard tarts.'],
    ['Why springs feel smooth', 'Why do spring animations feel smoother than easing curves?', 'Because they respect velocity. If you interrupt a spring halfway, it bends towards the new target instead of starting again from zero speed.'],
  ]],
  ['Yesterday', [
    ['Case study outline', 'Give me a structure for a design case study.', 'Try five beats: the problem in one sentence, what you learned from people, the key decision, the final design, and the result you can measure. Keep each beat to one screen.'],
    ['Pitch deck feedback', 'My pitch deck feels long. Where should I cut?', 'Cut anything the investor would ask about anyway. Keep problem, insight, product, traction and the ask.'],
  ]],
  ['Previous 7 days', [
    ['Groceries for the week', 'Make me a simple grocery list for five dinners.', 'Here’s a base: rice, pasta, tortillas, eggs, chicken thighs, chickpeas, spinach, peppers, onions, garlic, lemons, feta and yoghurt.'],
    ['Morning routine ideas', 'Ideas for a calmer morning routine?', 'Keep your phone in another room until after breakfast, open the curtains first thing, and pick the day’s one important task the night before.'],
    ['Gradient colour palettes', 'Suggest a warm gradient palette.', 'Coral into orange into gold reads warm and energetic. Add a little lilac for contrast so it doesn’t feel like a sunset poster.'],
  ]],
];
const simpleDemos = {
  glide: () => `<div class="gl-app">
        <div class="gl-side">
          <p class="gl-brand"><span class="orb" aria-hidden="true"></span>Halo</p>
          <nav class="gl-panel glide" id="glideDemo" aria-label="Sample chats">
            ${GLIDE_CHATS.map(([g, rows], gi) => `<div class="gl-group" role="group" aria-labelledby="gl-${gi}"><p class="gl-h" id="gl-${gi}">${esc(g)}</p>${rows.map(([r], i) => `<button type="button" class="gl-row" data-glide-item${gi + i === 0 ? ' aria-current="true"' : ''}>${esc(r)}</button>`).join('')}</div>`).join('\n            ')}
          </nav>
        </div>
        <div class="gl-main" id="glChats">
          ${GLIDE_CHATS.flatMap(([, rows]) => rows).map(([t, q, a], i) => `<article${i ? ' hidden' : ''}><h2>${esc(t)}</h2><p class="gl-q">${esc(q)}</p><p class="gl-a">${esc(a)}</p></article>`).join('\n          ')}
        </div>
      </div>
      <p class="gl-hint"><span class="gl-mouse">Move down the list, then click a chat.</span><span class="gl-touch">Tap a chat. The hover part needs a mouse or trackpad.</span></p>`,
};
const AL = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
// More uses of the same part: [title, one line, demo]. Wired up by the entry's demo script.
const simpleUses = {
  glide: () => [
    ['Tabs', 'The pill changes width as it moves.', `<div class="gu-tabs">
          <div class="glide gu-tablist" id="guTabs" role="tablist" aria-label="Trip details">${['Plan', 'Places to eat', 'Budget'].map((t, i) => `<button type="button" role="tab" id="gu-t${i}" aria-controls="gu-p${i}" data-glide-item aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${t}</button>`).join('')}</div>
${[[['Friday', 'Alfama'], ['Saturday', 'Belém'], ['Sunday', 'Cascais']], [['Breakfast', 'Custard tarts'], ['Lunch', 'Grilled sardines'], ['Dinner', 'Clams and rice']], [['Trams', '€20'], ['Food', '€140'], ['Museums', '€35']]].map((rows, i) => `<dl class="gu-panel" id="gu-p${i}" role="tabpanel" aria-labelledby="gu-t${i}"${i ? ' hidden' : ''}>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`).join('')}
        </div>`],
    ['Floating buttons', 'Pick one to align the note.', `<div class="gu-float">
          <div class="gu-note" id="guNote"><b>Packing list</b><p>Light jacket, good shoes and the film camera. A small umbrella, just in case. Leave some room on the way back for tiles, tinned fish and a bottle of something green.</p></div>
          <div class="glide gu-bar" id="guBar" role="group" aria-label="Text alignment">${[['left', 'Align left', 'M4 6h16M4 12h10M4 18h13'], ['center', 'Centre', 'M4 6h16M7 12h10M5.5 18h13'], ['right', 'Align right', 'M4 6h16M10 12h10M7 18h13'], ['justify', 'Justify', 'M4 6h16M4 12h16M4 18h16']].map(([v, l, d], i) => `<button type="button" data-glide-item data-align="${v}" aria-pressed="${i === 0}" aria-label="${l}" title="${l}"${i ? ' tabindex="-1"' : ''}>${AL(d)}</button>`).join('')}</div>
        </div>`],
    ['Sections', 'Click a link or scroll the text.', `<div class="gu-sections">
          <nav class="glide gu-links" id="guLinks" aria-label="Sample sections">${['Arrive', 'Stay', 'Eat', 'Go home'].map((t, i) => `<button type="button" data-glide-item${i === 0 ? ' aria-current="true"' : ''}>${t}</button>`).join('')}</nav>
          <div class="gu-scroll" id="guScroll" tabindex="0" role="region" aria-label="Sample guide">${[['Arrive', 'Take the red metro line from the airport. It’s about 25 minutes to the centre.'], ['Stay', 'Look around Graça. It’s quiet at night and has the best views of the river.'], ['Eat', 'Grilled sardines for lunch, and a custard tart whenever you pass a bakery.'], ['Go home', 'Leave an extra hour on Sunday. The trams are slow and the hills are steep.']].map(([h, p]) => `<section><b>${h}</b><p>${p}</p></section>`).join('')}</div>
        </div>`],
    ['Date picker', 'It moves diagonally too.', `<div class="gu-cal">
          <p class="gu-date" id="guDate" aria-live="polite">Friday 18 December</p>
          <div class="gu-week" aria-hidden="true">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span>${d}</span>`).join('')}</div>
          <div class="glide gu-days" id="guDays" role="group" aria-label="December 2026">${Array.from({ length: 31 }, (_, i) => `<button type="button" data-glide-item aria-pressed="${i === 17}" aria-label="${i + 1} December"${i === 17 ? '' : ' tabindex="-1"'}${i === 0 ? ' style="grid-column-start:2"' : ''}>${i + 1}</button>`).join('')}</div>
        </div>`],
  ],
};
function simplePage(e, ctx, assets) {
  const { outputFile, prompt } = ctx;
  const uses = simpleUses[e.id]?.() || [];
  return `${head({ title: `${e.name} · ${e.tagline.replace(/\.$/, '')} · ${settings.section_name}`, desc: `${e.tagline} ${e.description}`, base: '../', path: `${e.id}/`, assets, og: assets[`og_${e.id}`] ? 'og.jpg' : '', alt: `${e.simple.parts.filter((f) => f.endsWith('.css')).map((f) => `<link rel="stylesheet" href="${f}" />\n`).join('')}<link rel="alternate" type="text/markdown" href="${esc(outputFile)}" title="${esc(outputFile)}" />\n` })}
<body>
${top('../', '../../', 'entry')}
<main id="main" class="simple">
  <section class="wrap hero2 hero-c">
    <div>
      <nav class="crumbs fade-up" aria-label="Breadcrumb"><a href="../">${esc(settings.section_name)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(e.name)}</span></nav>
      <h1 class="display">${esc(e.name)}<span class="live-dot" aria-hidden="true"></span></h1>
      <p class="sub fade-up">${esc(e.tagline)}</p>
      <p class="lede fade-up">${esc(e.description)}</p>
    </div>
    <div class="simple-stage">
      ${simpleDemos[e.id]()}
    </div>
  </section>

${uses.length ? `  <section class="wrap simple-more" aria-labelledby="usesTitle">
    <h2 id="usesTitle">More ways to use it</h2>
    <div class="uses">
      ${uses.map(([t, d, html]) => `<div class="use">
        <div class="use-well">${html}</div>
        <div class="use-cap"><h3>${t}</h3><p>${d}</p></div>
      </div>`).join('\n      ')}
    </div>
  </section>

` : ''}  <section class="wrap simple-use" aria-labelledby="promptTitle">
    <div class="prompt-card">
      <div class="prompt-head"><h2 id="promptTitle">Prompt</h2><button class="btn primary small" type="button" data-act="copy">${I.copy}<span class="t">Copy prompt</span></button></div>
      <pre class="prompt-text" tabindex="0" aria-labelledby="promptTitle">${esc(prompt.trim())}</pre>
    </div>
    <div class="dl-card">
      <div><h2>${esc(outputFile)}</h2><p>The full code, with a section for each use above. Put it in your project, then paste the prompt into your coding agent.</p></div>
      <a class="btn" href="${esc(outputFile)}" download data-act="download">${I.dl}<span>Download ${esc(outputFile)}</span></a>
    </div>
  </section>
</main>
${foot('../../')}
<script type="module">
import { startSimple } from '../assets/simple.js?v=${assets['simple.js']}';
import '../assets/${e.simple.demo}?v=${assets[e.simple.demo]}';
import data from './bundle.js?v=${ctx.bundleHash}';
startSimple(data);
</script>
</body>
</html>
`;
}

/* ---------------- llms.txt (append or replace our block) ---------------- */
function llms(ctxs) {
  const lines = ['<!-- better-agents:start (generated by better-agents/tools/build.mjs) -->', `## ${settings.section_name}`, '', `${settings.section_subtitle}: markdown briefs you hand to a coding agent so it builds better interfaces.`, '', `- [${settings.section_name}](${SLUG}/): every entry`];
  for (const e of entries) {
    if (e.status !== 'live') { lines.push(`- ${e.name} (coming soon): ${e.tagline}`); continue; }
    const c = ctxs[e.id];
    lines.push(`- [${e.name}](${SLUG}/${e.id}/): ${e.tagline}`);
    lines.push(`  - [${c.outputFile}](${SLUG}/${e.id}/${c.outputFile}): ${c.manifest ? 'the default composed brief (recommended preset, default platform)' : 'the brief'}`);
    if (c.manifest) {
      lines.push(`  - [manifest.json](${SLUG}/${e.id}/manifest.json): groups, options, presets and compose rules; fetch it and the modules to compose your own`);
      lines.push(`  - [${e.id}.zip](${SLUG}/${e.id}/${e.id}.zip): every module, the manifest and the README`);
      lines.push(`  - [README.md](${SLUG}/${e.id}/README.md): how modules compose`);
      for (const f of c.files) lines.push(`  - [${f}](${SLUG}/${e.id}/${f})`);
    }
  }
  lines.push('<!-- better-agents:end -->');
  const block = lines.join('\n');
  const p = join(ROOT, 'llms.txt');
  let cur = existsSync(p) ? lf(read(p)) : '# Design × Engineering\n\n> A gallery of hand-built design-engineering experiments: micro-interactions, motion and playful UI, plus briefs that teach coding agents to build better interfaces.\n';
  const re = /<!-- better-agents:start[\s\S]*?<!-- better-agents:end -->/;
  cur = re.test(cur) ? cur.replace(re, block) : cur.replace(/\n*$/, '\n\n') + block;
  write(p, cur.replace(/\n*$/, '\n'));
}

/* ---------------- main ---------------- */
export function build() {
  // Retries cover Windows briefly locking freshly written files (antivirus, a running dev server).
  rmSync(OUT, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  mkdirSync(OUT, { recursive: true });

  // assets: copied verbatim; agents.css gets the gallery's spring curves baked in
  const assets = {};
  const B = springCurve(300, 20), S = springCurve(170, 25);
  for (const f of readdirSync(SITE)) {
    if (!/\.(js|css)$/.test(f)) continue;
    let s = lf(read(join(SITE, f)));
    if (f === 'agents.css') s = s.replace('/*SPRINGS*/', `@supports (transition-timing-function: linear(0, 1)) {\n  :root { --spring: ${B.easing}; --spring-dur: ${B.ms}ms; --smooth: ${S.easing}; --smooth-dur: ${S.ms}ms; }\n}`);
    write(join(OUT, 'assets', f), s);
    assets[f] = hash(s);
  }
  const og = (name) => join(SITE, 'og', name);
  if (existsSync(og('index.jpg'))) { copyFileSync(og('index.jpg'), join(OUT, 'og.jpg')); assets.og_index = 1; }

  const ctxs = {};
  for (const e of live) {
    const dir = join(SRC, e.id), out = join(OUT, e.id);
    const ctx = { files: [] };
    if (e.builder === 'block-world') {
      // A whole sub-site with its own pages, demos and registry: built by its own module.
      Object.assign(ctx, buildBlockWorld({ entry: e, out, kit: { write, hash, head, top, foot, esc, I, ARROW, install, stepsHtml, assets } }));
      e.outputFile = ctx.outputFile;
      ctxs[e.id] = ctx;
      continue;
    }
    if (e.manifestPath) {
      const manifestRaw = lf(read(join(dir, e.manifestPath)));
      const m = JSON.parse(manifestRaw);
      const files = [...new Set([...Object.values(m.compose.always), ...m.groups.flatMap((g) => g.options.map((o) => o.file))])];
      const modules = Object.fromEntries(files.map((f) => [f, lf(read(join(dir, f)))]));
      const readme = existsSync(join(dir, 'README.md')) ? lf(read(join(dir, 'README.md'))) : '';
      const text = compose(m, (f) => modules[f], {}, '');
      // the default file must be the recommended preset on the default platform
      const rec = m.presets.find((p) => p.recommended);
      if (rec && compose(m, (f) => modules[f], normalize(m, { ...rec.selection, platform: m.groups.find((g) => g.id === 'platform')?.default }), '') !== text) throw new Error(`${e.id}: manifest defaults don't match the recommended preset`);
      const feel = m.groups.find((g) => g.id === 'feel');
      const tokens = e.preview.type === 'live' && feel ? Object.fromEntries(feel.options.map((o) => [o.id, parseTokens(modules[o.file])])) : null;
      write(join(out, m.outputFile), text);
      write(join(out, 'manifest.json'), manifestRaw);
      if (readme) write(join(out, 'README.md'), readme);
      for (const f of files) write(join(out, f), modules[f]);
      const z = zip([{ name: `${e.id}/manifest.json`, data: manifestRaw }, ...(readme ? [{ name: `${e.id}/README.md`, data: readme }] : []), ...files.map((f) => ({ name: `${e.id}/${f}`, data: modules[f] }))]);
      write(join(out, `${e.id}.zip`), z);
      const bundle = `// Generated by better-agents/tools/build.mjs. Module text, imported at build time.\nexport default ${JSON.stringify({ id: e.id, name: e.name, outputFile: m.outputFile, manifest: m, manifestRaw, readme, modules, tokens, params: e.params || {}, demo: !!tokens })};\n`;
      write(join(out, 'bundle.js'), bundle);
      Object.assign(ctx, { manifest: m, tokens, outputFile: m.outputFile, version: m.version, files, moduleCount: files.length, bundleHash: hash(bundle), lines: lineCount(text) });
    } else {
      const f = e.file || `${e.id.toUpperCase()}.md`;
      let text = lf(read(join(dir, f)));
      let prompt = '';
      if (e.simple) {
        // the brief embeds the very files the preview runs, so the two can't drift apart
        for (const part of e.simple.parts) {
          const code = lf(read(join(dir, part)));
          if (!text.includes(`{{${part}}}`)) throw new Error(`${e.id}: ${f} has no {{${part}}} slot`);
          text = text.replace(`{{${part}}}`, () => code.trimEnd());
          write(join(out, part), code);
        }
        prompt = lf(read(join(dir, e.simple.prompt)));
      }
      write(join(out, f), text);
      const bundle = `export default ${JSON.stringify({ id: e.id, name: e.name, outputFile: f, single: { file: f, text }, ...(prompt ? { prompt } : {}) })};\n`;
      write(join(out, 'bundle.js'), bundle);
      Object.assign(ctx, { manifest: null, tokens: null, outputFile: f, version: '1.0.0', bundleHash: hash(bundle), prompt });
    }
    e.outputFile = ctx.outputFile;
    if (existsSync(og(`${e.id}.jpg`))) { copyFileSync(og(`${e.id}.jpg`), join(out, 'og.jpg')); assets[`og_${e.id}`] = 1; }
    write(join(out, 'index.html'), e.simple ? simplePage(e, ctx, assets) : entryPage(e, ctx, assets));
    ctxs[e.id] = ctx;
  }
  write(join(OUT, 'index.html'), indexPage(assets));
  llms(ctxs);
  return ctxs;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const ctxs = build();
  for (const [id, c] of Object.entries(ctxs)) console.log(`✓ ${SLUG}/${id}/  ${c.outputFile}${c.lines ? ` (${c.lines} lines, ${c.files.length} modules)` : ''}`);
  console.log(`✓ ${SLUG}/index.html  ✓ llms.txt${settings.site_url ? '' : '\n! settings.site_url is empty: canonical and og:url tags are omitted until the site has a domain.'}`);
}
