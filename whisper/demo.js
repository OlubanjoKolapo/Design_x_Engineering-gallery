import { Island, Director, CANCEL } from './island.js';
import { mark } from './agent.js';
import { icon } from './icons.js';
import { CALLS } from './scripts.js';
import { ph } from './glyphs.js';
import { ROOMS, recapHTML } from './rooms.js';
import { setFace, preloadFaces } from './faces.js';
preloadFaces();

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const ORDER = ['before', 'during', 'after'];

$('#brand').insertAdjacentHTML('afterbegin', mark(22));
document.querySelectorAll('[data-ph]').forEach((e) => { const [n, w] = e.dataset.ph.split(':'); e.outerHTML = ph(n, '', w); });
$('#askH').insertAdjacentHTML('afterbegin', mark(20));
$('#wendH').insertAdjacentHTML('afterbegin', mark(20));
$('#pickMark').outerHTML = mark(54);
$$('[data-logo]').forEach((e) => { e.outerHTML = icon(e.dataset.logo); });
$$('#apps button').forEach((b) => { b.innerHTML = icon(ROOMS[b.dataset.app].logo); });

const wrap = $('#isl');
const mobile = matchMedia('(max-width: 860px)');
const setFloat = () => wrap.classList.toggle('isl-float', mobile.matches);
const island = new Island(wrap);
setFloat(); mobile.addEventListener('change', setFloat);

const qs = new URLSearchParams(location.search);
let call = CALLS[qs.get('call')] || CALLS.northwind;
let room = ROOMS[qs.get('app')] ? qs.get('app') : (localStorage.getItem('whisper-app') || 'meet');
if (!ROOMS[room]) room = 'meet';
let phase = 'before', asking = null, finished = false;
let callSec = 0, countSec = 120;

// ---------- Clock and timers ----------
const setText = (sel, t) => $$(sel).forEach((e) => { if (e.textContent !== t) e.textContent = t; });
const pad = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const clock = () => { const d = new Date(), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); $('#clock').textContent = d.toLocaleString('en-GB', { weekday: 'short' }) + ' ' + t; setText('.js-clock', t); };
clock(); setInterval(clock, 15000);
let lastT = performance.now();
function tick(now) {
  const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  if (!D.paused && !finished) {
    if (phase === 'before') { countSec = Math.max(15, countSec - dt * D.speed * 3); setText('.js-count', fmt(countSec)); }
    if (phase === 'during') { callSec += dt * D.speed; setText('.js-timer', pad(callSec)); }
  }
  status();
  requestAnimationFrame(tick);
}

// ---------- Log ----------
const logEl = $('#log');
const stamp = () => phase === 'during' ? fmt(callSec) : phase === 'before' ? 'before' : 'after';
// Whisper's own events get a glyph for what it did; tool events keep the tool's logo.
const LOG_ICON = { Noted: 'note-pencil', Heard: 'ear', 'You asked': 'question', Whispered: 'chat-teardrop-dots', 'Briefed you': 'clipboard-text', 'Wrapped up': 'checks' };
function log(e) {
  logEl.querySelector('.empty')?.remove();
  const li = document.createElement('li');
  if (e.whisper) li.className = 'whisper';
  if (e.pending) li.classList.add('pending');
  li.innerHTML = `<span class="ic">${e.app ? icon(e.app) : ph(LOG_ICON[e.verb] || 'waveform', '', 'duotone')}</span><div class="lt"><div class="lt-h"><b></b><time>${stamp()}</time></div><span class="lt-o"></span></div>`;
  li.dataset.kind = e.whisper ? 'whisper' : e.app ? 'look' : 'note';
  li.querySelector('b').textContent = e.verb;
  li.querySelector('.lt-o').textContent = e.obj;
  logEl.appendChild(li);
  counts();
  logEl.scrollTop = logEl.scrollHeight;
  return li;
}
function logDone(li, found) {
  if (!li) return;
  li.classList.remove('pending');
  const b = li.querySelector('b');
  b.textContent = b.textContent.replace(/^(Opening|Looking up|Checking|Searching|Drafting|Updating)\b/, (m) => ({ Opening: 'Opened', 'Looking up': 'Looked up', Checking: 'Checked', Searching: 'Searched', Drafting: 'Drafted', Updating: 'Updated' }[m]));
  li.querySelector('.lt-o').textContent += ' · ' + found;
}
// Header: live status and running counts.
function counts() {
  for (const [id, k, one, many] of [['nWhisper', 'whisper', 'whisper', 'whispers'], ['nLook', 'look', 'lookup', 'lookups'], ['nNote', 'note', 'note', 'notes']]) {
    const n = logEl.querySelectorAll(`li[data-kind="${k}"]`).length, b = $('#' + id);
    b.textContent = n; b.nextSibling.textContent = n === 1 ? one : many;
  }
}
let lastStat = '';
function status() {
  const t = finished ? 'Done' : phase === 'during' ? 'Live · ' + fmt(callSec) : phase === 'before' ? 'Before the call' : 'After the call';
  if (t === lastStat) return;
  lastStat = t;
  const el = $('#lstat'); el.querySelector('span').textContent = t; el.classList.toggle('live', phase === 'during' && !finished);
  $('#askNote').textContent = phase === 'before' ? 'Questions open once the call starts.' : 'The call has ended. Replay it to ask.';
}
const divider = (txt) => { const li = document.createElement('li'); li.className = 'div'; li.textContent = txt; logEl.appendChild(li); };

// ---------- Speakers and captions ----------
const cap = $('#caption');
const LOOK = { D: [-.8, .55], R: [.8, .55], Y: [.5, .9] };
async function say(s, c) {
  const who = s.who === 'Y' ? { name: 'You' } : call.people[s.who];
  $$('.tile').forEach((t) => t.classList.toggle('speaking', t.dataset.who === s.who));
  if (island.sizeName === 'compact') island.agent.lookAt(...LOOK[s.who]);
  cap.querySelector('b').textContent = who.name;
  const av = $(`.tile[data-who="${s.who}"] .av`), cav = cap.querySelector('.cav'), cs = getComputedStyle(av);
  if (!setFace(cav, who.name, s.who === 'Y' ? 'Y' : who.ini)) { cav.style.background = cs.backgroundColor; cav.style.color = cs.color; }
  const span = cap.querySelector('.ct');
  span.textContent = '';
  cap.classList.add('on');
  const words = s.text.split(' ');
  for (let k = 0; k < words.length; k++) { span.textContent = words.slice(0, k + 1).join(' '); await D.sleep(210, c); }
  await D.sleep(650, c);
  $$('.tile').forEach((t) => t.classList.remove('speaking'));
  island.agent.lookAt(null);
}

// ---------- Director ----------
const D = new Director(island, {
  log, logDone,
  now: () => phase === 'during' ? fmt(callSec) : '',
  restPose: () => phase === 'during' ? 'listen' : 'idle',
  restLabel: () => phase === 'during' ? 'Listening' : phase === 'before' ? 'Preparing your brief' : 'Wrapping up',
  restBars: () => phase === 'during',
  progress(f, c) { if (c.main && !c.side) setProgress(f); },
  async step(s, c) {
    if (s.t === 'say') return say(s, c);
    if (s.t === 'endlist') {
      const ol = $('#endSteps');
      for (const li of ol.children) { li.classList.add('on'); await D.sleep(450, c); }
      return D.sleep(400, c);
    }
  },
});

// Ask Whisper: questions wait for a quiet moment between steps.
const origRun = D.run.bind(D);
D.run = async (steps, c) => {
  for (let k = 0; k < steps.length; k++) {
    if (c.dead()) throw CANCEL;
    if (c.main && asking && !asking.running) {
      asking.running = true;
      island.hideCard();
      await origRun(asking.steps, { ...c, side: true });
      asking.chip.classList.remove('wait'); asking = null;
      island.size('compact'); island.agent.pose('listen'); island.say('', 'Listening'); island.bars(phase === 'during');
    }
    if (c.main && !c.side) setProgress(k / steps.length);
    await D.exec(steps[k], c);
  }
  if (c.main && !c.side) setProgress(1);
};

// ---------- Chapters ----------
function setProgress(f) {
  const b = $(`#chapters [data-ch="${phase}"]`);
  b.style.setProperty('--p', f.toFixed(3));
}
function setPhase(p) {
  phase = p;
  document.body.classList.remove('p-before', 'p-during', 'p-after');
  document.body.classList.add('p-' + p);
  $$('#chapters button').forEach((b) => {
    const i = ORDER.indexOf(b.dataset.ch), cur = ORDER.indexOf(p);
    b.setAttribute('aria-pressed', i === cur);
    b.classList.toggle('done', i < cur);
    if (i >= cur) b.style.setProperty('--p', 0);
  });
  cap.classList.remove('on');
  $$('.tile').forEach((t) => t.classList.remove('speaking'));
  if (p === 'during') { callSec = 0; setText('.js-timer', '00:00'); }
  if (p === 'before') { countSec = 120; setText('.js-timer', '00:00'); }
  $$('#endSteps li').forEach((li) => li.classList.remove('on'));
}

// The call window wears the chosen app's look. Switching keeps the demo playing.
function renderRoom() {
  const R = ROOMS[room];
  $('#call').dataset.app = room;
  $('#call').setAttribute('aria-label', `Video call in ${R.name} (simulated)`);
  $('#win').innerHTML = R.chrome(call);
  $('#ctrl').innerHTML = R.ctrl(call);
  $('#lobby').innerHTML = R.lobby(call);
  $('#endTop').innerHTML = R.ended(call);
  $$('#apps button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.app === room));
  if (phase === 'before') setText('.js-count', fmt(countSec));
  if (phase === 'during') setText('.js-timer', pad(callSec));
  clock();
}
function setRoom(r) {
  room = r; localStorage.setItem('whisper-app', r);
  renderRoom();
  const u = new URL(location.href); u.searchParams.set('app', r); history.replaceState(null, '', u);
}

function renderCall() {
  $('#endTitle').textContent = call.duration;
  for (const k of ['D', 'R']) {
    const t = $(`.tile[data-who="${k}"]`), p = call.people[k];
    setFace(t.querySelector('.av'), p.name, p.ini);
    t.classList.toggle('has-face', t.querySelector('.av').classList.contains('has-face'));
    t.querySelector('.vname').textContent = p.name;
    t.querySelector('.n').textContent = p.name;
    t.querySelector('small').textContent = p.role;
  }
  renderRoom();
  $('#endSteps').innerHTML = recapHTML(call.ended);
  const ask = $('#ask');
  ask.querySelectorAll('.chip').forEach((c) => c.remove());
  call.ask.forEach((a, n) => {
    const b = document.createElement('button');
    b.className = 'chip'; b.innerHTML = ph('question', '', 'duotone'); b.append(a.q);
    b.addEventListener('click', () => {
      if (asking || phase !== 'during') return;
      asking = { steps: a.steps, chip: b }; b.classList.add('wait');
      log({ verb: 'You asked', obj: a.q });
      island.size('activity'); island.agent.pose('think'); island.say('You asked', a.q, { shimmer: true }); island.app(null);
    });
    ask.appendChild(b);
  });
  $$('#calls button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.call === call.id));
}

async function play(from) {
  D.cancel(); asking = null; finished = false;
  $$('#ask .chip').forEach((c) => c.classList.remove('wait'));
  island.hideCard(); island.closeTab();
  setPaused(false);
  logEl.innerHTML = ''; counts();
  const c = D.ctx(true);
  try {
    for (let k = ORDER.indexOf(from); k < ORDER.length; k++) {
      const ch = ORDER[k];
      setPhase(ch);
      divider({ before: 'Before the call', during: 'On the call', after: 'After the call' }[ch]);
      await D.run(call[ch], c);
    }
    finished = true;
    island.size('compact'); island.agent.pose('idle'); island.say('', 'Demo finished'); island.bars(false);
    setPlayIcon('replay');
  } catch (e) { if (e !== CANCEL) throw e; }
}

// ---------- Controls ----------
function setPlayIcon(kind) {
  const ic = $('#playIcon'), btn = $('#play');
  // A finished demo shows play again, labelled Replay: Restart already sits beside it.
  ic.innerHTML = ph(kind === 'pause' ? 'pause' : 'play', '', 'fill');
  btn.setAttribute('aria-label', kind === 'pause' ? 'Pause' : kind === 'play' ? 'Play' : 'Replay');
}
function setPaused(p) {
  D.paused = p;
  setPlayIcon(p ? 'play' : 'pause');
  document.body.classList.toggle('paused', p);
}
$('#play').addEventListener('click', () => { if (finished) return play('before'); setPaused(!D.paused); });
$('#restart').addEventListener('click', () => play('before'));
$$('#chapters button').forEach((b) => b.addEventListener('click', () => play(b.dataset.ch)));
$$('#calls button').forEach((b) => b.addEventListener('click', () => {
  call = CALLS[b.dataset.call]; renderCall(); play('before');
  const u = new URL(location.href); u.searchParams.set('call', call.id); history.replaceState(null, '', u);
}));
$$('#apps button').forEach((b) => b.addEventListener('click', () => setRoom(b.dataset.app)));
$('#speed').addEventListener('click', (e) => { D.speed = D.speed === 1 ? 2 : 1; e.currentTarget.textContent = D.speed + '×'; });
$('#call').addEventListener('click', (e) => {
  if (e.target.closest('.js-join')) play('during');
  else if (e.target.closest('.js-leave') && phase === 'during') play('after');
});
addEventListener('keydown', (e) => {
  if (!$('#pick').hidden) return;
  if (e.target.closest('button, a, input')) return;
  if (e.code === 'Space') { e.preventDefault(); $('#play').click(); }
  if (e.key === 'ArrowRight') { const n = ORDER[ORDER.indexOf(phase) + 1]; if (n) play(n); }
  if (e.key === 'ArrowLeft') { const n = ORDER[ORDER.indexOf(phase) - 1]; if (n) play(n); }
});

// Card actions: open a source again, or the button on the brief and wrap-up cards.
island.onSource = async (src) => {
  if (!src.tab) { island.cardEl.classList.add('why'); return; }
  if (D.hold) return;
  D.hold++;
  const c = D.ctx(false);
  const prev = island.sizeName;
  try {
    island.size('expanded'); island.agent.pose('laptop'); island.openTab(src.app, src.tab); island.say('Showing you', src.label);
    await D.sleep(700, c); island.found(); island.say('Here', src.found || src.quote);
    await D.sleep(2300, c);
    island.closeTab(); island.size(prev); island.agent.pose('point');
  } catch (e) { if (e !== CANCEL) throw e; }
  D.hold = Math.max(0, D.hold - 1);
};
island.onCardButton = (spec) => {
  if (spec.btn === 'Join call') return play('during');
  island.cardEl.querySelector('.wc-go').textContent = 'Opened in Gmail (simulated)';
};

renderCall();
requestAnimationFrame(tick);

// First visit: ask which call app to show. A link with ?app= skips the question.
const pick = $('#pick');
if (qs.get('app') && ROOMS[qs.get('app')]) setTimeout(() => play('before'), 500);
else {
  pick.hidden = false;
  D.paused = true;
  setTimeout(() => pick.querySelector(`[data-app="${room}"]`)?.focus(), 50);
  pick.querySelectorAll('[data-app]').forEach((b) => b.addEventListener('click', () => {
    setRoom(b.dataset.app);
    pick.hidden = true;
    setTimeout(() => play('before'), 350);
  }));
}
