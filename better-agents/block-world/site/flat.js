// Demos for the 2D companions: Pixel Card, Pixel Chart, Waffle and Block Button.
import { pixelField, pixelMask } from '../lib/pixel-field.js';
import { pixelChart } from '../lib/pixel-chart.js';
import { waffle as waffleHtml } from '../lib/waffle.js';
import { themes, themeStyle } from '../lib/themes.js';
import { series } from './samples.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/** Every 2D demo has a theme picker: it sets the --bw-* variables on the panel. */
function themed(root, onChange = () => {}) {
  const panel = $('.bw-flat', root);
  const apply = () => {
    const t = themes[$('[name="theme"]', root).value];
    Object.entries(themeStyle(t)).forEach(([k, v]) => panel.style.setProperty(k, v));
    panel.dataset.dark = String(['night', 'terrain'].includes($('[name="theme"]', root).value));
    onChange(t);
  };
  $('[name="theme"]', root).addEventListener('input', apply);
  apply();
}
const outputs = (form) => $$('output[for]', form).forEach((o) => (o.value = form.elements[o.htmlFor.value].value));

export function pixelCard(root = $('#demo-pixel-card')) {
  if (!root) return;
  const form = $('form', root);
  const cards = $$('.bw-card', root);
  const draw = () => {
    outputs(form);
    const v = (n) => form.elements[n].value;
    cards.forEach((card, i) => {
      const from = i === 2 ? 'top' : v('from');
      const layer = $('.bw-card-layer', card);
      layer.innerHTML = pixelField({ seed: `${v('seed')}-${i}`, from, shape: v('shape'), density: +v('density'), hot: 'var(--bw-hot)' });
      const mask = pixelMask(from, +v('reach'));
      layer.style.maskImage = layer.style.webkitMaskImage = mask;
    });
  };
  form.addEventListener('input', draw);
  form.addEventListener('submit', (e) => e.preventDefault());
  themed(root);
  draw();
}

export function pixelChartDemo(root = $('#demo-pixel-chart')) {
  if (!root) return;
  const form = $('form', root);
  const el = $('.bw-chart-host', root);
  const value = $('[data-value]', root);
  let seed = 9;
  let data = series(48, seed).map((v) => Math.round(v * 120));
  const say = (i) => (value.textContent = `${(data[i ?? data.length - 1] / 1000).toFixed(1)}k${i == null ? ' this week' : ` in week ${i + 1}`}`);
  let chart = null;
  const make = () => {
    chart?.destroy();
    chart = pixelChart(el, data, {
      label: `Visits per week over 48 weeks (made-up data), from ${(Math.min(...data) / 1000).toFixed(1)}k to ${(Math.max(...data) / 1000).toFixed(1)}k`,
      height: 240,
      cell: form.elements.cell.value === 'auto' ? undefined : +form.elements.cell.value,
      baseline: form.elements.baseline.checked ? data[0] : null,
      format: (v) => `${(v / 1000).toFixed(1)}k`,
      onScrub: say,
    });
  };
  $('[data-reshuffle]', root).addEventListener('click', () => {
    data = series(48, ++seed).map((v) => Math.round(v * 120));
    chart.update(data);
    say(null);
  });
  form.addEventListener('input', (e) => e.target.name !== 'theme' && make());
  form.addEventListener('submit', (e) => e.preventDefault());
  themed(root, () => chart?.restyle());
  make();
  say(null);
}

export function waffle(root = $('#demo-waffle')) {
  if (!root) return;
  const form = $('form', root);
  const host = $('.bw-waffle-host', root);
  const draw = (animate) => {
    outputs(form);
    const parts = ['design', 'build', 'research'].map((k) => ({ label: k[0].toUpperCase() + k.slice(1), value: +form.elements[k].value }));
    host.innerHTML = waffleHtml(parts, { title: 'Where the budget goes' });
    if (!animate) $$('.bw-waffle-grid i', host).forEach((i) => (i.style.animation = 'none'));
  };
  form.addEventListener('input', (e) => draw(e.target.name === 'theme'));
  form.addEventListener('submit', (e) => e.preventDefault());
  themed(root);
  draw(true);
}

export function blockButton(root = $('#demo-block-button')) {
  if (!root) return;
  const form = $('form', root);
  const sweep = () => $$('.bw-btn', root).forEach((b) => (form.elements.sweep.value === 'auto' ? b.style.removeProperty('--bw-sweep') : b.style.setProperty('--bw-sweep', form.elements.sweep.value)));
  form.addEventListener('input', sweep);
  form.addEventListener('submit', (e) => e.preventDefault());
  $$('.bw-btn', root).forEach((b) => b.addEventListener('click', () => {
    const msg = $('[data-said]', root);
    msg.textContent = `Pressed “${b.textContent.trim()}”`;
  }));
  themed(root);
}
