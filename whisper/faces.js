// Profile photos for the made-up people in the demo calls.
// Free stock portraits from Pexels (pexels.com/license), cropped to 256px. See people/CREDITS.md.
const FILE = {
  'Dana Moss': 'dana', 'Ravi Kumar': 'ravi', 'Priya Nair': 'priya', 'Tom Berg': 'tom',
  'Marta Silva': 'marta', 'Leo Brandt': 'leo', 'Sam Ortiz': 'sam',
};

export const faceURL = (name) => (FILE[name] ? new URL(`./people/${FILE[name]}.webp`, import.meta.url).href : null);

// For HTML strings: an inline style that paints the photo, or '' when there is none.
export const faceStyle = (name) => {
  const u = faceURL(name);
  return u ? ` style="background:#2a2735 url('${u}') center/cover"` : '';
};

// For live elements: paint the photo, or fall back to initials.
export function setFace(el, name, ini = '') {
  const u = faceURL(name);
  el.classList.toggle('has-face', !!u);
  el.style.background = u ? `#2a2735 url("${u}") center/cover` : '';
  el.textContent = u ? '' : ini;
  return !!u;
}

// Warm the cache so a photo never pops in mid-call.
export function preloadFaces(names = Object.keys(FILE)) {
  for (const n of names) { const u = faceURL(n); if (u) new Image().src = u; }
}
