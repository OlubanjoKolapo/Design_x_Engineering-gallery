// Block World pages: Copy prompt, Copy code and per-file copy buttons. The shell (boot, toast, copy) is passed in,
// so the page and this module share one instance of it.
export function wire(base, shell) {
  // Later pages sit past the edge of the sub-nav on small screens: bring the current one into view.
  const nav = document.querySelector('.bw-subnav-in');
  const here = nav?.querySelector('[aria-current="page"]');
  if (nav && here && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = here.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2;
  const el = document.getElementById('bw-data');
  if (!el) return;
  const data = JSON.parse(el.textContent || '{}');
  const root = shell.abs(base); // this site's Block World folder, as an absolute URL
  const fill = (s) => s.replaceAll('{base}', root);
  document.querySelectorAll('[data-copy-prompt]').forEach((b) => shell.bindCopy(b, () => fill(data.prompt || ''), 'Copied prompt'));
  document.querySelectorAll('[data-copy-all]').forEach((b) => shell.bindCopy(b, () => data.code || '', 'Copied code'));
  document.querySelectorAll('[data-copy-code]').forEach((b) => shell.bindCopy(b, () => b.parentElement.querySelector('pre').textContent, 'Copied'));
}
