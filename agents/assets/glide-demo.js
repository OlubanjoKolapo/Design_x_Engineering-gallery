// @ts-check
// Glide page: the sidebar preview runs the same glide.js that ships in GLIDE.md.
import { glide } from '../glide/glide.js';

const list = /** @type {HTMLElement} */ (document.querySelector('#glideDemo'));
glide(list);
list.addEventListener('click', (e) => {
  const row = /** @type {HTMLElement} */ (e.target).closest('[data-glide-item]');
  if (!row) return;
  list.querySelector('[aria-current]')?.removeAttribute('aria-current');
  row.setAttribute('aria-current', 'true');
});
