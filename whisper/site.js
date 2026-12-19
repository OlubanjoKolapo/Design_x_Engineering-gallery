import { Agent, mark } from './agent.js';
import { Island, Director, CANCEL } from './island.js';
import { ICONS, icon } from './icons.js';
import { NORTHWIND } from './scripts.js';
import { ROOMS, recapHTML } from './rooms.js';
import { ph } from './glyphs.js';
import { setFace, preloadFaces } from './faces.js';
preloadFaces(['Dana Moss', 'Ravi Kumar', 'Priya Nair', 'Tom Berg']);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const NW = NORTHWIND;
const step = (list, pred) => list.find(pred);
const cardOf = (list, kind) => step(list, (s) => s.t === 'card' && s.spec.kind === kind).spec;
const looks = (list) => list.filter((s) => s.t === 'look');

document.querySelectorAll('[data-ph]').forEach((e) => { const [n, w] = e.dataset.ph.split(':'); e.outerHTML = ph(n, '', w); });
for (const id of ['logo', 'flogo']) $('#' + id).insertAdjacentHTML('afterbegin', mark(26));
$$('[data-icon]').forEach((e) => { e.outerHTML = icon(e.dataset.icon); });

// Reveal on scroll
const rio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.r').forEach((e) => rio.observe(e));

// Runs a script on a loop while its element is on screen.
function loop(D, el, steps, { first = 700 } = {}) {
  new IntersectionObserver(([e]) => { D.paused = !e.isIntersecting; }, { rootMargin: '60px' }).observe(el);
  (async () => {
    const c = D.ctx(true);
    try { await D.sleep(first, c); for (;;) await D.run(steps, c); } catch (e) { if (e !== CANCEL) throw e; }
  })();
}
const staticCard = (isl) => { isl.cardEl.querySelector('.wc-x')?.remove(); isl.onSource = () => isl.cardEl.classList.toggle('why'); };

// ---------- Hero: the island hangs in the page's notch, and its sound spreads as halftone ripples ----------
const hero = $('.hero'), cv = $('#ripple'), ctx = cv.getContext('2d'), bar = $('#bar'), notch = $('#hsIsl'), hstage = $('#hstage');
const small = matchMedia('(max-width: 860px)').matches;
let rw = 0, rh = 0, dpr = 1, heroOn = true, boost = 0, textBox = null;
function sizeRipple() {
  dpr = Math.min(2, devicePixelRatio || 1);
  rw = hero.clientWidth; rh = hero.clientHeight;
  cv.width = rw * dpr; cv.height = rh * dpr;
  const h = $('.hero .wrap').getBoundingClientRect(), o = hero.getBoundingClientRect();
  textBox = { x0: h.left - o.left + 40, x1: h.right - o.left - 40, y0: h.top - o.top, y1: h.bottom - o.top };
}
sizeRipple(); addEventListener('resize', sizeRipple);
new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; }).observe(hero);
let lastR = -1e9;
function ripple(now) {
  requestAnimationFrame(ripple);
  if (!heroOn || now - lastR < 33 || (reduce && lastR > 0)) return;
  lastR = now;
  boost *= .965;
  const ox = rw / 2, oy = small ? 84 : 20;          // the island
  const t = reduce ? 0 : now / 1000, stop = hstage.offsetTop + 60;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rw, rh);
  ctx.fillStyle = '#8a81f4';
  const G = 13, maxD = Math.max(rw * .7, 760);
  for (let y = G / 2; y < stop; y += G) {
    for (let x = G / 2; x < rw; x += G) {
      const dx = x - ox, dy = (y - oy) * 1.15, d = Math.sqrt(dx * dx + dy * dy);
      if (d > maxD || d < 110) continue;
      const wave = .5 + .5 * Math.sin(d / 36 - t * 1.6);
      // quieter behind the headline, so the words stay crisp
      const inText = textBox && x > textBox.x0 && x < textBox.x1 && y > textBox.y0 && y < textBox.y1 ? .22 : 1;
      const fade = Math.pow(1 - d / maxD, 1.5) * Math.min(1, (d - 110) / 140) * inText * Math.min(1, (stop - y) / 120);
      const r = wave * wave * wave * fade * (3 + boost * 1.6);
      if (r < .35) continue;
      ctx.globalAlpha = Math.min(.9, .22 + (.58 + boost * .3) * fade);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    }
  }
}
requestAnimationFrame(ripple);

// Menu bar: frosted once you scroll; the links come in once the island has slid away under it.
function onScroll() {
  const y = scrollY;
  bar.classList.toggle('scrolled', y > 8);
  bar.classList.toggle('past', y > 150);
  if (!reduce && !small) {
    const k = Math.min(1, y / 560);
    hstage.style.transform = `perspective(1800px) rotateX(${(1 - k) * 14}deg) scale(${.95 + .05 * k})`;
  }
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// ---------- Hero call: Dana talks, the island listens, reads, then whispers inside itself ----------
$('#hsWin').innerHTML = ROOMS.meet.chrome(NW);
$('#hsCtrl').innerHTML = ROOMS.meet.ctrl(NW);
$$('#hsCtrl .js-clock').forEach((e) => { e.textContent = '2:46 PM'; });
$$('#hsCall button').forEach((b) => { b.tabIndex = -1; });
const hIsl = new Island(notch);
const hCall = $('#hsCall'), hCap = $('#hsCap');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HD = new Director(hIsl, {
  now: () => '0:22', restPose: () => 'listen', restLabel: () => 'Listening', restBars: () => true,
  async step(s, c) {
    if (s.t === 'say') {
      const tile = $(`.tile[data-who="${s.who}"]`, hCall), p = NW.people[s.who];
      tile.classList.add('speaking');
      hIsl.agent.lookAt(s.who === 'D' ? -.6 : .6, 1);
      const cav = $('.cav', hCap);
      if (!setFace(cav, p.name, p.ini)) { cav.style.background = getComputedStyle($('.av', tile)).backgroundColor; cav.style.color = '#fff'; }
      $('b', hCap).textContent = p.name;
      const span = $('.ct', hCap); span.textContent = '';
      hCap.classList.add('on');
      const w = s.text.split(' ');
      for (let k = 1; k <= w.length; k++) { span.textContent = w.slice(0, k).join(' '); boost = Math.max(boost, .35); await HD.sleep(190, c); }
      await HD.sleep(500, c);
      tile.classList.remove('speaking');
      hIsl.agent.lookAt(null);
    }
    if (s.t === 'capoff') hCap.classList.remove('on');
    if (s.t === 'wtab') {
      // The whisper opens inside the island, in the same dark tiles as the tools it read.
      const sp = s.spec;
      hIsl.app(null); hIsl.bars(false); boost = 1;
      if (small) { hIsl.size('activity'); hIsl.agent.pose('point'); hIsl.say('Whisper for you', sp.title); return HD.sleep(s.ms, c); }
      hIsl.size('expanded'); hIsl.agent.pose('point');
      hIsl.say('Dana said', '“budget freeze in January”');
      const tab = hIsl.tabEl;
      tab.classList.remove('closing', 'found', 'open');
      tab.innerHTML = `<div class="mt-bar">${mark(15)}<span>Whisper for you</span><small>just now</small></div>
        <div class="mt-view"><div class="mt-body">
          <div class="mt-row k-w hl"><b>${esc(sp.title)}</b><p>${esc(sp.body)}</p></div>
          <div class="mt-row k-src">${sp.sources.map((x) => `<span>${icon(x.app)}${esc(x.label)}</span>`).join('')}</div>
        </div></div>`;
      void tab.offsetWidth; tab.classList.add('open');
      await HD.sleep(450, c); tab.classList.add('found');
      await HD.sleep(s.ms, c);
      hIsl.closeTab();
      return HD.sleep(300, c);
    }
  },
});
const dur = NW.during, bef = NW.before, aft = NW.after;
const HERO = [
  { t: 'island', size: 'compact', pose: 'listen', verb: '', obj: 'Listening', bars: true },
  { t: 'wait', ms: 900 },
  step(dur, (s) => s.t === 'say' && s.who === 'D'),
  step(dur, (s) => s.t === 'note' && s.verb === 'Heard'),
  ...(small ? [] : looks(dur).slice(0, 2)),
  { t: 'wtab', ms: 5200, spec: cardOf(dur, 'whisper') },
  { t: 'capoff' },
  { t: 'uncard' },
  { t: 'wait', ms: 1600 },
];
loop(HD, hero, HERO, { first: 1100 });

// ---------- Bento ----------
// A: opens your tools, one after another.
const aIsl = new Island($('#bxA'));
const AD = new Director(aIsl, { restPose: () => 'idle', restLabel: () => 'Ready', restBars: () => false });
loop(AD, $('#bxA').closest('.bx'), [
  { t: 'island', size: 'compact', pose: 'idle', verb: '', obj: 'Northwind call in 2 min' },
  { t: 'wait', ms: 900 },
  ...[looks(bef)[0], looks(bef)[2], looks(dur)[2]].map((s) => ({ ...s, quick: true })),
  { t: 'island', size: 'compact', pose: 'idle', verb: '', obj: 'Ready' },
  { t: 'wait', ms: 1200 },
]);

// B: reading, page by page.
const bIsl = new Island($('#bxB'));
bIsl.size('activity'); bIsl.agent.pose('book', { snap: true }); bIsl.app('googledocs');
bIsl.say('Reading', 'Pilot playbook', { shimmer: true });

// C: listening, then hearing the moment that matters.
const cIsl = new Island($('#bxC'));
const CD = new Director(cIsl, {
  async step(s, c) {
    const ps = $$('#tr p'), m = $('#tr mark');
    if (s.t === 'tr') { ps[s.n].classList.add('on'); return CD.sleep(s.ms, c); }
    if (s.t === 'hl') { m.classList.add('on'); return null; }
    if (s.t === 'reset') { ps.forEach((p) => p.classList.remove('on')); m.classList.remove('on'); return CD.sleep(500, c); }
  },
});
loop(CD, $('#bxC').closest('.bx'), [
  { t: 'island', size: 'compact', pose: 'listen', verb: '', obj: 'Listening', bars: true },
  { t: 'tr', n: 0, ms: 1600 },
  { t: 'tr', n: 1, ms: 900 },
  { t: 'hl' },
  { t: 'island', size: 'activity', pose: 'think', verb: 'Heard', obj: '“budget freeze in January”', bars: false, ms: 2800 },
  { t: 'island', size: 'compact', pose: 'listen', verb: '', obj: 'Listening', bars: true, ms: 1400 },
  { t: 'reset' },
]);

// D: the whisper card, pulled down again every few seconds.
const dIsl = new Island($('#bxD'));
const _card = dIsl.card.bind(dIsl);
dIsl.card = (spec, time) => { _card(spec, time); staticCard(dIsl); };
const DD = new Director(dIsl, { now: () => '18:33', restPose: () => 'idle', restLabel: () => 'Listening', restBars: () => true });
loop(DD, $('#bxD').closest('.bx'), [
  { t: 'card', ms: 6500, spec: cardOf(dur, 'whisper') },
  { t: 'uncard', ms: 900 },
], { first: 400 });

// Work cards: agents look at the pointer.
if (fine) for (const [isl, id] of [[aIsl, 'bxA'], [bIsl, 'bxB'], [cIsl, 'bxC'], [dIsl, 'bxD']]) {
  const card = $('#' + id).closest('.bx');
  card.addEventListener('pointermove', (e) => {
    if (isl.sizeName === 'expanded') return;
    const r = isl.box.getBoundingClientRect();
    isl.agent.lookAt((e.clientX - r.left - 40) / 260, (e.clientY - r.top - 20) / 160);
  });
  card.addEventListener('pointerleave', () => isl.agent.lookAt(null));
}

// ---------- Before / during / after: tabs beside a live preview ----------
const fScr = $('#flScr'), fIsl = new Island($('#flIsl')), fCap = $('#fcap');
$('#flSteps').innerHTML = recapHTML(NW.ended);
let fCh = 'before';
const FD = new Director(fIsl, {
  now: () => fCh === 'during' ? '0:44' : '',
  restPose: () => fCh === 'during' ? 'listen' : 'idle',
  restLabel: () => fCh === 'during' ? 'Listening' : fCh === 'before' ? 'Northwind call in 2 min' : 'Wrapping up',
  restBars: () => fCh === 'during',
  progress(f, c) { if (c.main) $(`.fl-i[data-ch="${fCh}"] .pg i`).style.setProperty('--p', f.toFixed(3)); },
  async step(s, c) {
    if (s.t === 'say') {
      const p = s.who === 'Y' ? { name: 'You' } : NW.people[s.who];
      $$('.ctx.during .t').forEach((t) => t.classList.toggle('speaking', t.dataset.who === s.who));
      $('b', fCap).textContent = p.name;
      const span = $('span', fCap); span.textContent = ''; fCap.classList.add('on');
      const w = s.text.split(' ');
      for (let k = 1; k <= w.length; k++) { span.textContent = w.slice(0, k).join(' '); await FD.sleep(180, c); }
      await FD.sleep(500, c);
      $$('.ctx.during .t').forEach((t) => t.classList.remove('speaking'));
    }
    if (s.t === 'endlist') { for (const li of $$('#flSteps li')) { li.classList.add('on'); await FD.sleep(380, c); } }
  },
});
const FLOW = {
  before: [
    { t: 'island', size: 'compact', pose: 'idle', verb: '', obj: 'Northwind call in 2 min' },
    { t: 'wait', ms: 900 },
    ...looks(bef).slice(0, 2).map((s) => ({ ...s, quick: true })),
    { t: 'card', ms: 5200, spec: cardOf(bef, 'brief') },
    { t: 'uncard', ms: 600 },
  ],
  during: [
    { t: 'island', size: 'compact', pose: 'listen', verb: '', obj: 'Listening', bars: true },
    { t: 'wait', ms: 700 },
    step(dur, (s) => s.t === 'say' && s.who === 'D'),
    step(dur, (s) => s.t === 'note' && s.verb === 'Heard'),
    looks(dur)[0],
    { t: 'card', ms: 4200, spec: cardOf(dur, 'whisper') },
    step(dur, (s) => s.t === 'say' && s.who === 'Y' && s.text.startsWith('What if')),
    step(dur, (s) => s.t === 'react'),
    { t: 'uncard', ms: 600 },
  ],
  after: [
    { t: 'island', size: 'activity', pose: 'idle', verb: 'Call ended', obj: '24 min · 2 next steps' },
    { t: 'endlist' },
    { ...looks(aft)[0], type: 'Hi Dana, hi Ravi,\nThanks for today. The plan:\n· 14-day pilot, live before Jan 15' },
    { t: 'card', ms: 4600, spec: cardOf(aft, 'done') },
    { t: 'uncard', ms: 600 },
  ],
};
const ORDER = ['before', 'during', 'after'];
let fRun = 0;
async function playFlow(ch) {
  const my = ++fRun;
  FD.cancel();
  fCh = ch; fScr.dataset.ch = ch;
  $$('.fl-i').forEach((b) => { b.setAttribute('aria-selected', b.dataset.ch === ch); $('.pg i', b).style.setProperty('--p', 0); });
  fIsl.hideCard(); fIsl.closeTab(); fCap.classList.remove('on');
  $$('#flSteps li').forEach((li) => li.classList.remove('on'));
  const c = FD.ctx(true);
  try {
    await FD.sleep(350, c);
    await FD.run(FLOW[ch], c);
    await FD.sleep(500, c);
    if (my === fRun) playFlow(ORDER[(ORDER.indexOf(ch) + 1) % 3]);
  } catch (e) { if (e !== CANCEL) throw e; }
}
$$('.fl-i').forEach((b) => b.addEventListener('click', () => playFlow(b.dataset.ch)));
$('.fl-list').addEventListener('keydown', (e) => {
  if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  e.preventDefault();
  const n = ORDER[(ORDER.indexOf(fCh) + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 2)) % 3];
  playFlow(n); $(`.fl-i[data-ch="${n}"]`).focus();
});
fIsl.onSource = () => fIsl.cardEl.classList.toggle('why');
fIsl.onCardButton = (spec) => { if (spec.btn === 'Join call') playFlow('during'); };
let fStarted = false;
new IntersectionObserver(([e]) => {
  FD.paused = !e.isIntersecting;
  if (e.isIntersecting && !fStarted) { fStarted = true; playFlow('before'); }
}, { threshold: .25 }).observe(fScr);

// ---------- Integrations orbit ----------
const TOOLS = [
  [0, 'slack', 'Deal channels and threads about the account'],
  [0, 'salesforce', 'Opportunities, contacts, stages and close dates'],
  [0, 'hubspot', 'Deals, contacts, stages and close dates'],
  [0, 'gmail', 'Threads with the buyer, and your recap drafts'],
  [0, 'zoom', 'Listens to the call, for your ears only'],
  [0, 'linkedin', 'Public profiles of the people on the call'],
  [0, 'googlecalendar', 'Who is on the call, and when your team is free'],
  [1, 'googlemeet', 'Listens to the call, for your ears only'],
  [1, 'microsoftteams', 'Listens to the call, for your ears only'],
  [1, 'notion', 'Playbooks, notes and pricing rules'],
  [1, 'googledocs', 'Playbooks, call notes and proposals'],
  [1, 'zendesk', 'Support history for the account'],
  [1, 'intercom', 'Conversations the buyer had with support'],
  [1, 'mixpanel', 'How much the account uses your product'],
  [1, 'docusign', 'Where the contract is, and who still has to sign'],
  [1, 'calendly', 'Meetings booked with the account'],
  [1, 'loom', 'Videos the buyer has watched'],
  [1, 'linear', 'Feature requests the buyer is waiting on'],
  [1, 'stripe', 'Billing and plan history'],
];
const orbit = $('#orbit');
const oAgent = new Agent($('#orbAgent'), { theme: 'light' });
const oCap = $('#orbCap');
const counts = [0, 0];
const orbs = TOOLS.map(([ring, key, what]) => {
  const b = document.createElement('button');
  b.className = 'orb';
  b.innerHTML = icon(key) + `<span class="nm">${ICONS[key].t}</span>`;
  b.setAttribute('aria-label', `${ICONS[key].t}: ${what}`);
  orbit.appendChild(b);
  return { b, ring, key, what, i: counts[ring]++, x: 0, y: 0 };
});
orbs.forEach((o) => { o.a0 = (o.i / counts[o.ring]) * Math.PI * 2 + (o.ring ? .3 : 0); });
let rot = [0, 0], spin = 1, spinT = 1, hoverOrb = null, holdTimer = 0, orbVisible = false, lastO = performance.now(), placed = false;
const r1 = $('#ring1'), r2 = $('#ring2');
function layoutOrbit(now) {
  const dt = Math.min(.05, (now - lastO) / 1000); lastO = now;
  if (orbVisible || !placed) {
    placed = true;
    const w = orbit.clientWidth, h = orbit.clientHeight, cx = w / 2, cy = h / 2;
    const small = w < 700;
    const rx = small ? [w * .27, w * .45] : [Math.min(300, w * .3), Math.min(540, w * .47)];
    const ry = small ? [rx[0] * 1.05, rx[1] * 1.02] : [rx[0] * .36, rx[1] * .4];
    [r1, r2].forEach((e, k) => { e.setAttribute('cx', cx); e.setAttribute('cy', cy); e.setAttribute('rx', rx[k]); e.setAttribute('ry', ry[k]); });
    spin += (spinT - spin) * Math.min(1, dt * 4);
    if (!reduce && orbVisible) { rot[0] += dt * .16 * spin; rot[1] -= dt * .09 * spin; }
    for (const o of orbs) {
      const th = o.a0 + rot[o.ring];
      const d = Math.sin(th);
      o.x = cx + rx[o.ring] * Math.cos(th); o.y = cy + ry[o.ring] * d;
      const s = .8 + .26 * (d + 1) / 2;
      o.b.style.transform = `translate(${o.x}px, ${o.y}px) scale(${o === hoverOrb ? s * 1.12 : s})`;
      o.b.style.zIndex = o === hoverOrb ? 20 : d > -.05 ? 8 : 3;
      o.b.style.opacity = (.62 + .38 * (d + 1) / 2).toFixed(3);
    }
    if (hoverOrb) oAgent.lookAt((hoverOrb.x - cx) / rx[1] * 1.6, (hoverOrb.y - cy) / ry[1] * 1.2);
  }
  requestAnimationFrame(layoutOrbit);
}
requestAnimationFrame(layoutOrbit);
addEventListener('resize', () => { placed = false; });
new IntersectionObserver(([e]) => { orbVisible = e.isIntersecting; if (orbVisible) { oAgent.pose('wave'); setTimeout(() => { if (!holdTimer) oAgent.pose('idle'); }, 1800); } }, { rootMargin: '100px' }).observe(orbit);
let touchT = 0;
orbit.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { spinT = 0; clearTimeout(touchT); touchT = setTimeout(() => { if (!hoverOrb) spinT = 1; }, 3500); } });
orbs.forEach((o) => {
  const enter = () => { hoverOrb = o; spinT = 0; };
  const leave = () => { if (hoverOrb === o) hoverOrb = null; spinT = 1; oAgent.lookAt(null); };
  o.b.addEventListener('pointerenter', enter); o.b.addEventListener('pointerleave', leave);
  o.b.addEventListener('focus', enter); o.b.addEventListener('blur', leave);
  o.b.addEventListener('click', () => {
    oAgent.pose('hold', { card: o.key });
    oCap.innerHTML = `${icon(o.key)}<span><b>${ICONS[o.key].t}</b> · ${o.what}</span>`;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => { oAgent.pose('idle'); holdTimer = 0; }, 2600);
  });
});

// ---------- Privacy: what you see ----------
const sIsl = new Island($('#shIsl'));
sIsl.size('activity'); sIsl.agent.pose('point', { snap: true }); sIsl.say('Whisper for you', 'Bring in Priya, Thursday at 10.');
sIsl.card(step(dur, (s) => s.t === 'card' && s.spec.title.startsWith('Bring')).spec, '0:51');
staticCard(sIsl);
$('.wc-foot', sIsl.cardEl)?.remove();

// ---------- End card: Whisp peeks over the edge ----------
const peeker = new Agent($('#peeker'), { theme: 'light' });
peeker.peek(false, 'peekWave');
new IntersectionObserver(([e]) => { peeker.peek(e.isIntersecting, 'peekWave'); }, { threshold: .4 }).observe($('.end-card'));
const endCta = $('#endCta');
endCta.addEventListener('pointerenter', () => peeker.peek(true, 'peekDown'));
endCta.addEventListener('pointerleave', () => peeker.peek(true, 'peekWave'));
endCta.addEventListener('focus', () => peeker.peek(true, 'peekDown'));
endCta.addEventListener('blur', () => peeker.peek(true, 'peekWave'));

// ---------- Guide: a small Whisp that pops its head over what you hover ----------
if (fine) {
  const g = $('#guide'), bub = $('.bub', g);
  const ga = new Agent(g, { theme: 'light' });
  ga.peek(false);
  const SIZE = 76, LINE = (17 + 60) / 120 * SIZE;
  let target = null, hideT = 0, greetT = 0;
  const place = () => {
    if (target) {
      const r = target.getBoundingClientRect();
      g.style.transform = `translate(${r.left + r.width * .74 - SIZE / 2}px, ${r.top - LINE}px)`;
    }
    requestAnimationFrame(place);
  };
  requestAnimationFrame(place);
  const show = (el) => {
    clearTimeout(hideT);
    if (target !== el) { target = el; ga.peek(false); ga.s.sink = 66; }
    bub.textContent = el.dataset.guide;
    g.classList.add('on', 'talk');
    ga.peek(true, 'peekDown');
  };
  const hide = () => {
    ga.peek(false); g.classList.remove('talk');
    hideT = setTimeout(() => { g.classList.remove('on'); target = null; }, 420);
  };
  $$('[data-guide]').forEach((el) => {
    el.addEventListener('pointerenter', () => { clearTimeout(greetT); show(el); });
    el.addEventListener('pointerleave', hide);
  });
  greetT = setTimeout(() => { show($('#heroCta')); greetT = setTimeout(hide, 4200); }, 1900);
}
