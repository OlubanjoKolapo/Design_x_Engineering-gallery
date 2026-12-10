// @ts-check
// Entry detail page: configurator state (in the URL), composer, copy/download/zip/share, raw sheet, modules list.
import { $, $$, boot, bindCopy, download, toast, reduce, slider, abs } from './shell.js';
import { compose, normalize, chosen, toParams, fromParams, matchPreset, applyPreset, lineCount, availableOn } from './compose.js';

/**
 * @typedef {import('./compose.js').Manifest} Manifest
 * @typedef {import('./compose.js').Selection} Selection
 * @typedef {{ id: string, name: string, outputFile: string, manifest?: Manifest, modules?: Record<string, string>,
 *   manifestRaw?: string, readme?: string, tokens?: Record<string, any>, params?: Record<string, string>,
 *   single?: { file: string, text: string }, demo?: boolean }} Data
 */

/* ---------------- tiny markdown highlighter (for the raw sheet and module previews) ---------------- */
const esc = (/** @type {string} */ s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** @param {string} md */
export function highlight(md) {
  let fence = false;
  return md.replace(/\n$/, '').split('\n').map((raw) => {
    let l = esc(raw);
    if (/^\s*```/.test(raw)) { fence = !fence; return `<span class="l"><span class="fence">${l}</span></span>`; }
    if (fence) return `<span class="l"><span class="fence">${l}</span></span>`;
    if (/^#{1,6} /.test(raw)) return `<span class="l"><span class="h${raw.startsWith('# ') ? ' h1' : ''}">${l}</span></span>`;
    if (/^\s*&lt;!--.*--&gt;\s*$/.test(l)) return `<span class="l"><span class="cm">${l}</span></span>`;
    if (/^---\s*$/.test(raw)) return `<span class="l"><span class="hr">${l}</span></span>`;
    l = l.replace(/`([^`]+)`/g, '<span class="cd">`$1`</span>')
      .replace(/\*\*([^*]+)\*\*/g, '<span class="em">**$1**</span>')
      .replace(/^(\s*)(- \[ \]|-|\d+\.)(\s)/, '$1<span class="li">$2</span>$3')
      .replace(/^(&gt;)/, '<span class="q">$1</span>')
      .replace(/^(\|.*\|)$/, (m) => m.replace(/\|/g, '<span class="tb">|</span>'));
    return `<span class="l">${l || ' '}</span>`;
  }).join('');
}

/* ---------------- raw sheet (native <dialog>: focus trap + Escape for free) ---------------- */
function sheet() {
  const dlg = /** @type {HTMLDialogElement} */ ($('#sheet'));
  const title = $('#sheetTitle'), lines = $('#sheetLines'), code = $('#sheetCode'), body = $('.sheet-body', dlg);
  let text = '', name = '';
  bindCopy($('#sheetCopy'), () => text, 'Copied');
  $('#sheetDl').addEventListener('click', () => download(text, name.split('/').pop() || 'file.md', 'text/markdown;charset=utf-8'));
  const close = () => {
    if (!dlg.open) return;
    if (reduce.matches) { dlg.close(); return; }
    const done = () => { clearTimeout(t); if (dlg.open) dlg.close(); };
    const t = setTimeout(done, 320); // never let a stalled animation keep the sheet open
    dlg.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 260, easing: 'cubic-bezier(.4,0,1,1)' }).finished.then(done, done);
  };
  $('#sheetClose').addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  /** @param {string} n @param {string} t */
  return function open(n, t) {
    text = t; name = n;
    title.textContent = n;
    lines.textContent = `${lineCount(t)} lines`;
    code.innerHTML = highlight(t);
    dlg.showModal();
    body.scrollTop = 0;
    if (!reduce.matches) dlg.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1)' });
  };
}

/** @param {Data} data */
export async function start(data) {
  boot();
  const openSheet = sheet();
  const file = data.outputFile;

  /* ---------- single-file entries: copy + download only ---------- */
  if (!data.manifest || !data.modules) {
    const s = /** @type {{file:string,text:string}} */ (data.single);
    for (const b of $$('[data-act="copy"]')) bindCopy(b, () => s.text, 'Copied ' + file);
    for (const b of $$('[data-act="download"]')) b.addEventListener('click', (e) => { e.preventDefault(); download(s.text, file, 'text/markdown;charset=utf-8'); });
    for (const b of $$('[data-act="raw"]')) b.addEventListener('click', () => openSheet(file, s.text));
    return;
  }

  const manifest = data.manifest, modules = data.modules, keys = data.params || {};
  const read = (/** @type {string} */ f) => modules[f];
  const form = /** @type {HTMLFormElement} */ ($('#cfg'));
  const ctxEl = /** @type {HTMLTextAreaElement} */ ($('#ctx'));
  const url = new URLSearchParams(location.search);
  /** @type {Selection} */
  let sel = [...url.keys()].some((k) => Object.values(keys).includes(k) || manifest.groups.some((g) => g.id === k)) ? fromParams(manifest, url, keys) : normalize(manifest);
  const output = () => compose(manifest, read, sel, ctxEl.value);

  /* ---------- demos (Life) ---------- */
  /** @type {any[]} */ let apps = [];
  /** @type {any} */ let compare = null;
  if (data.demo && data.tokens) {
    const { MiniApp, attachPreviews } = await import('./life-demo.js');
    const tokens = data.tokens;
    const heroStage = $('#heroStage'), cmpStage = $('#cmpStage'), cfgStage = $('#cfgStage');
    if (heroStage) apps.push(new MiniApp(heroStage, { tokens, selection: sel, label: 'Live demo: a small events app running with your current Life configuration. Use Pause to stop it.' }));
    if (cmpStage) { compare = new MiniApp(cmpStage, { tokens, selection: sel, mode: 'static', label: 'The same app, static or alive.' }); apps.push(compare); }
    if (cfgStage) apps.push(new MiniApp(cfgStage, { tokens, selection: sel, label: 'Live preview of your selection.' }));
    attachPreviews(form, () => tokens[/** @type {string} */ (sel.feel)]);
  }

  /* ---------- reflect state into the form ---------- */
  const presetGroup = /** @type {HTMLElement | null} */ ($('#presets'));
  function paint() {
    for (const g of manifest.groups) {
      for (const o of g.options) {
        const input = /** @type {HTMLInputElement | null} */ (form.querySelector(`input[name="${g.id}"][value="${o.id}"]`));
        if (!input) continue;
        const v = sel[g.id];
        input.checked = Array.isArray(v) ? v.includes(o.id) : v === o.id;
        const ok = availableOn(o, /** @type {string} */ (sel.platform));
        input.disabled = !ok;
        input.closest('label')?.classList.toggle('is-off', !ok);
      }
    }
    const p = matchPreset(manifest, sel);
    for (const r of /** @type {HTMLInputElement[]} */ ($$('input[name="preset"]'))) r.checked = !!p && r.value === p.id;
    const pl = $('#presetState');
    if (pl) pl.textContent = p ? '' : 'Custom';
  }

  const short = { flat: 'Flat', glass: 'Glass', 'liquid-glass': 'Liquid glass', neumorphism: 'Neumorphic', claymorphism: 'Clay' };
  function summary(/** @type {string} */ text) {
    const one = (/** @type {string} */ gid) => chosen(manifest, sel, gid)[0];
    const n = (/** @type {string} */ gid) => chosen(manifest, sel, gid).length;
    const glow = one('glow');
    const parts = [
      one('platform')?.label, one('feel')?.label,
      /** @type {any} */ (short)[/** @type {string} */ (sel.surface)] || one('surface')?.label,
      glow ? (glow.id === 'off' ? 'No glow' : `${glow.label} glow`) : '',
      one('interaction')?.label,
      `${n('extras')} extra${n('extras') === 1 ? '' : 's'}`, `${n('packs')} pack${n('packs') === 1 ? '' : 's'}`,
      `${lineCount(text)} lines`,
    ].filter(Boolean);
    $('#sum').textContent = parts.join(' · ');
  }

  let urlT = 0;
  function update(/** @type {boolean} */ fromUser) {
    paint();
    const text = output();
    summary(text);
    apps.forEach((a) => a.set(sel));
    if (fromUser) {
      clearTimeout(urlT);
      urlT = window.setTimeout(() => history.replaceState(null, '', `${location.pathname}?${toParams(manifest, sel, keys)}${location.hash}`), 120);
    }
  }

  form.addEventListener('change', (e) => {
    const t = /** @type {HTMLInputElement} */ (e.target);
    if (t.name === 'preset') {
      const p = manifest.presets.find((x) => x.id === t.value);
      if (p) sel = applyPreset(manifest, sel, p);
    } else if (t.name === 'ctx') return;
    else {
      const g = manifest.groups.find((x) => x.id === t.name);
      if (!g) return;
      if (g.type === 'multi') {
        const cur = new Set(/** @type {string[]} */ (sel[g.id]));
        if (t.checked) cur.add(t.value); else cur.delete(t.value);
        sel = normalize(manifest, { ...sel, [g.id]: [...cur] });
      } else sel = normalize(manifest, { ...sel, [g.id]: t.value });
    }
    update(true);
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  let ctxT = 0;
  ctxEl.addEventListener('input', () => { clearTimeout(ctxT); ctxT = window.setTimeout(() => summary(output()), 150); });
  update(false);

  /* ---------- actions ---------- */
  for (const b of $$('[data-act="copy"]')) bindCopy(b, output, `Copied ${file}`);
  for (const b of $$('[data-act="download"]')) b.addEventListener('click', (e) => { e.preventDefault(); download(output(), file, 'text/markdown;charset=utf-8'); toast(`Downloaded ${file}`); });
  for (const b of $$('[data-act="raw"]')) b.addEventListener('click', () => openSheet(`${file} · your configuration`, output()));
  for (const b of $$('[data-act="share"]')) bindCopy(b, () => abs(`?${toParams(manifest, sel, keys)}`).replace(/#.*$/, ''), 'Share link copied');
  for (const b of $$('[data-act="zip"]')) b.addEventListener('click', async () => {
    const { zip } = await import('./zip.js');
    const files = [
      { name: `${data.id}/manifest.json`, data: /** @type {string} */ (data.manifestRaw) },
      { name: `${data.id}/README.md`, data: /** @type {string} */ (data.readme) },
      ...Object.values(manifest.compose.always).map((f) => ({ name: `${data.id}/${f}`, data: read(f) })),
      ...manifest.groups.flatMap((g) => chosen(manifest, sel, g.id).map((o) => ({ name: `${data.id}/${o.file}`, data: read(o.file) }))),
    ];
    download(/** @type {BlobPart} */ (zip(files)), `${data.id}-modules.zip`, 'application/zip');
    toast(`Downloaded ${data.id}-modules.zip · ${files.length} files`);
  });

  /* ---------- modules list ---------- */
  for (const b of $$('[data-mod-copy]')) bindCopy(b, () => read(/** @type {string} */ (b.dataset.modCopy)), 'Copied module');
  for (const b of $$('[data-mod-raw]')) b.addEventListener('click', () => openSheet(/** @type {string} */ (b.dataset.modRaw), read(/** @type {string} */ (b.dataset.modRaw))));
  for (const d of /** @type {HTMLDetailsElement[]} */ ($$('details[data-mod-prev]'))) d.addEventListener('toggle', () => {
    const pre = /** @type {HTMLElement} */ (d.querySelector('pre'));
    if (d.open && !pre.childElementCount) pre.innerHTML = highlight(read(/** @type {string} */ (d.dataset.modPrev)));
  });

  /* ---------- before / after ---------- */
  const seg = /** @type {HTMLElement | null} */ ($('#cmpSeg'));
  if (seg && compare) {
    const place = slider(seg, $('.seg-bg', seg));
    place(); addEventListener('resize', place); document.fonts && document.fonts.ready.then(place);
    seg.addEventListener('change', (e) => { place(); compare.setMode(/** @type {HTMLInputElement} */ (e.target).value); });
  }

  /* ---------- mobile: collapsible preview ---------- */
  const side = $('.cfg-side'), tog = /** @type {HTMLButtonElement | null} */ ($('#previewToggle'));
  if (side && tog) tog.addEventListener('click', () => {
    const c = side.classList.toggle('collapsed');
    tog.setAttribute('aria-expanded', String(!c));
    /** @type {HTMLElement} */ (tog.querySelector('span')).textContent = c ? 'Show' : 'Hide';
  });

  // a share link with ?… lands on the configurator
  if (location.search && !location.hash) requestAnimationFrame(() => $('#build')?.scrollIntoView({ behavior: 'auto', block: 'start' }));
}
