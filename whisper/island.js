// The Dynamic Island, the tiny app windows it opens, the whisper card,
// and a Director that plays a script of steps with pause, speed and skip.
import { Agent, POSES, mark } from './agent.js';
import { ICONS, icon } from './icons.js';
import { ph } from './glyphs.js';
import { faceStyle } from './faces.js';

POSES.reach = { b: [0, 4, 3], look: [.3, 1], L: [-25, 26, 14, 'open'], R: [18, 92, 0, 'grip'], sq: [1.04, .95] };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Mini app windows ----------
const ROW = {
  head: ([ini, name, sub]) => `<div class="mt-head"><span class="mt-logo">${esc(ini)}</span><div><b>${esc(name)}</b><span>${esc(sub)}</span></div></div>`,
  banner: (name) => `<div class="mt-banner"></div><div class="mt-pfp"${faceStyle(name)}>${faceStyle(name) ? '' : esc(name.split(' ').map((w) => w[0]).join(''))}</div>`,
  head2: ([name, sub]) => `<div class="mt-head"><div><b>${esc(name)}</b><span>${esc(sub)}</span></div></div>`,
  fields: (f) => `<div class="mt-fields">${f.map(([k, v]) => `<div class="mt-f"><span>${esc(k)}</span><b>${v}</b></div>`).join('')}</div>`,
  msg: ([ini, who, time, text]) => `<div class="mt-msg"><span class="mt-av"${faceStyle(who)}>${faceStyle(who) ? '' : esc(ini)}</span><div><b>${esc(who)}</b><time>${esc(time)}</time><p>${esc(text)}</p></div></div>`,
  text: (t) => `<div>${esc(t)}</div>`,
  h: (t) => `<div class="mt-doc"><h5>${esc(t)}</h5></div>`,
  h6: (t) => `<div class="mt-doc"><h6>${esc(t)}</h6></div>`,
  stat: ([label, value, spark]) => `<div class="mt-stat"><span>${esc(label)}</span><b>${esc(value)}</b></div><div class="mt-spark">${spark.map((v) => `<i style="height:${v / Math.max(...spark) * 100}%"></i>`).join('')}</div>`,
  ticket: ([id, title, status]) => `<div class="mt-fields" style="grid-template-columns:44px 1fr auto"><span style="color:var(--ink3)">${esc(id)}</span><b>${esc(title)}</b><span style="font-weight:600">${esc(status)}</span></div>`,
  slot: ([time, what]) => `<div class="mt-fields" style="grid-template-columns:44px 1fr"><span style="color:var(--ink3)">${esc(time)}</span><b>${esc(what)}</b></div>`,
  mailTo: (t) => `<div class="mt-f"><span>To</span><b>${esc(t)}</b></div>`,
  mailSubj: (t) => `<div class="mt-f"><span>Subject</span><b>${esc(t)}</b></div>`,
  type: () => `<div class="mt-type"></div>`,
};
const APP_HOST = { slack: 'Slack', hubspot: 'HubSpot', salesforce: 'Salesforce', linkedin: 'LinkedIn', googledocs: 'Google Docs', notion: 'Notion', gmail: 'Gmail', googlecalendar: 'Google Calendar', mixpanel: 'Mixpanel', zendesk: 'Zendesk', zoom: 'Zoom' };

export function tabHTML(app, tab) {
  const rows = tab.rows.map((r) => {
    const k = Object.keys(r).find((x) => x !== 'hl');
    return `<div class="mt-row k-${k}${r.hl ? ' hl' : ''}${k === 'banner' ? ' mt-ban' : ''}">${ROW[k](r[k])}</div>`;
  }).join('');
  return `<div class="mt-bar">${icon(app)}<span>${esc(tab.title)}</span><small>${esc(tab.where || APP_HOST[app] || '')}</small></div><div class="mt-view"><div class="mt-body${tab.rows.some((r) => r.mailTo) ? ' mt-mail' : ''}">${rows}</div></div>`;
}

// ---------- Island ----------
export class Island {
  constructor(wrap, { float = false } = {}) {
    this.wrap = wrap;
    wrap.classList.add('isl-wrap');
    if (float) wrap.classList.add('isl-float');
    wrap.innerHTML = `
      <div class="isl-box" data-size="compact">
        <div class="island" role="status" aria-live="polite" aria-label="Whisper">
          <div class="isl-text"><span class="isl-verb"></span><span class="isl-obj"></span></div>
          <div class="isl-end"><span class="isl-app"></span><span class="bars"><i></i><i></i><i></i><i></i><i></i></span></div>
          <div class="isl-tab" aria-hidden="true"></div>
        </div>
        <div class="isl-agent"></div>
      </div>
      <div class="wcard" role="dialog" aria-label="Whisper suggestion"></div>`;
    this.box = wrap.querySelector('.isl-box');
    this.island = wrap.querySelector('.island');
    this.verbEl = wrap.querySelector('.isl-verb');
    this.objEl = wrap.querySelector('.isl-obj');
    this.appEl = wrap.querySelector('.isl-app');
    this.barsEl = wrap.querySelector('.bars');
    this.tabEl = wrap.querySelector('.isl-tab');
    this.cardEl = wrap.querySelector('.wcard');
    this.agent = new Agent(wrap.querySelector('.isl-agent'), { theme: 'dark' });
    this.onSource = null; this.onCardButton = null; this.onClose = null;
    this.cardEl.addEventListener('click', (e) => {
      const src = e.target.closest('[data-src]');
      if (src && this.onSource) return this.onSource(this.cardSpec.sources[+src.dataset.src]);
      if (e.target.closest('.wc-why-btn')) { this.cardEl.classList.toggle('why'); e.target.closest('.wc-why-btn').textContent = this.cardEl.classList.contains('why') ? 'Hide sources' : 'Why this?'; return; }
      if (e.target.closest('.wc-x')) return this.onClose ? this.onClose() : this.hideCard();
      if (e.target.closest('.wc-go') && this.onCardButton) return this.onCardButton(this.cardSpec);
    });
  }

  size(s) { this.box.dataset.size = s; this.sizeName = s; }

  say(verb, obj, { shimmer = false } = {}) {
    this.verbEl.textContent = verb || '';
    this.objEl.textContent = obj || '';
    this.objEl.classList.toggle('shimmer', !!shimmer);
  }

  app(key) {
    if (!key) { this.appEl.classList.remove('on'); return; }
    this.appEl.innerHTML = icon(key);
    this.appEl.classList.add('on');
  }

  bars(on) { this.barsEl.classList.toggle('live', !!on); }

  openTab(app, tab) {
    this.tabEl.classList.remove('closing', 'found', 'open');
    this.tabEl.innerHTML = tabHTML(app, tab);
    void this.tabEl.offsetWidth;
    this.tabEl.classList.add('open');
  }
  found() {
    this.tabEl.classList.add('found');
    // The island is short: slide the page up so the highlighted line is in view.
    // Scroll by whole rows, so the top line is never cut in half under the header.
    const view = this.tabEl.querySelector('.mt-view'), body = this.tabEl.querySelector('.mt-body');
    const hl = this.tabEl.querySelector('.mt-row.hl');
    if (!hl || !view || !body) return;
    const rows = [...body.querySelectorAll('.mt-row')];
    const top = (r) => r.offsetTop - body.offsetTop;
    const over = top(hl) + hl.offsetHeight + 10 - view.clientHeight;
    if (over <= 0) return;
    // Snap to the next whole row if that leaves only a small gap below; otherwise keep the
    // highlighted line at the bottom and let the soft top fade carry the partial row.
    const first = rows.find((r) => top(r) >= over) || hl;
    const snap = top(first);
    body.style.transform = `translateY(${-(snap - over <= 30 ? snap : over)}px)`;
    view.classList.add('scrolled');
  }
  closeTab() {
    if (!this.tabEl.classList.contains('open')) return;
    this.tabEl.classList.add('closing');
    this.tabEl.classList.remove('open');
  }
  typeTarget() { return this.tabEl.querySelector('.mt-type'); }

  card(spec, time = 'just now') {
    this.cardSpec = spec;
    const src = (spec.sources || []).map((s, i) => `<button class="chip" data-src="${i}" title="Open ${esc(s.label)}">${icon(s.app)}${esc(s.label)}</button>`).join('');
    const why = (spec.sources || []).filter((s) => s.quote).map((s) => `<blockquote><b>${icon(s.app)}${esc(s.label)}</b>${esc(s.quote)}</blockquote>`).join('');
    const bullets = spec.bullets ? `<ul>${spec.bullets.map(([a, t]) => `<li>${icon(a)}<span>${esc(t)}</span></li>`).join('')}</ul>` : '';
    const label = { brief: 'Before you join', done: 'After the call' }[spec.kind] || 'Whisper';
    const foot = spec.kind === 'whisper'
      ? `<div class="wc-foot"><button class="wc-btn wc-why-btn">Why this?</button><span>Say it your way</span></div>`
      : spec.btn ? `<div class="wc-foot"><button class="wc-btn dark wc-go">${esc(spec.btn)}</button><span>${esc(spec.note || '')}</span></div>` : '';
    this.cardEl.className = 'wcard';
    this.cardEl.innerHTML = `
      <div class="wc-top">${mark(18)}<span>${label}</span><time>${esc(time)}</time><button class="wc-x" aria-label="Dismiss">${ph('x', '', 'bold')}</button></div>
      <h4>${esc(spec.title)}</h4>${spec.body ? `<p>${esc(spec.body)}</p>` : ''}${bullets}
      ${src ? `<div class="wc-src">${src}</div>` : ''}
      ${why ? `<div class="wc-why"><div>${why}</div></div>` : ''}${foot}`;
    void this.cardEl.offsetWidth;
    this.cardEl.classList.add('on');
  }
  hideCard() {
    if (!this.cardEl.classList.contains('on')) return;
    this.cardEl.classList.add('off');
    this.cardEl.classList.remove('on');
  }
}

// ---------- Director: plays steps ----------
export const CANCEL = Symbol('cancel');

export class Director {
  constructor(island, hooks = {}) {
    this.i = island; this.hooks = hooks;
    this.speed = 1; this.paused = false; this.hold = 0;
    this.mainTok = 0; this.sideTok = 0;
  }
  ctx(main = true) {
    const tok = main ? ++this.mainTok : ++this.sideTok;
    return { main, dead: () => (main ? this.mainTok : this.sideTok) !== tok };
  }
  cancel() { this.mainTok++; this.sideTok++; this.hold = 0; }
  sleep(ms, c) {
    return new Promise((res, rej) => {
      let left = ms, last = performance.now();
      const tick = (now) => {
        if (c.dead()) return rej(CANCEL);
        const dt = Math.min(100, now - last); last = now;
        if (!this.paused && !(c.main && this.hold)) left -= dt * this.speed;
        if (left <= 0) res(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  async run(steps, c) {
    for (let k = 0; k < steps.length; k++) {
      if (c.dead()) throw CANCEL;
      this.hooks.progress?.(k / steps.length, c);
      await this.exec(steps[k], c);
    }
    this.hooks.progress?.(1, c);
  }
  async exec(s, c) {
    const i = this.i, a = i.agent, H = this.hooks;
    switch (s.t) {
      case 'wait': return this.sleep(s.ms, c);
      case 'island':
        if (s.size) i.size(s.size);
        if (s.pose) a.pose(s.pose, { card: s.card });
        if ('obj' in s) i.say(s.verb, s.obj, { shimmer: s.shimmer });
        i.app(s.app || null); i.bars(s.bars);
        return s.ms ? this.sleep(s.ms, c) : null;
      case 'note': {
        i.size('activity'); a.pose(s.pose || 'write'); i.say(s.verb, s.obj, { shimmer: s.shimmer }); i.app(s.app || null); i.bars(false);
        H.log?.({ app: s.app, verb: s.log ? s.log[0] : s.verb, obj: s.log ? s.log[1] : s.obj, done: true }, c);
        await this.sleep(s.ms || 1600, c);
        if (!s.keep) { i.size('compact'); a.pose(H.restPose?.() || 'listen'); i.say('', H.restLabel?.() || 'Listening'); i.app(null); i.bars(H.restBars?.()); }
        return;
      }
      case 'look': {
        const L = H.log?.({ app: s.app, verb: s.open, obj: s.tab.where || s.tab.title, pending: true }, c);
        i.size('activity'); a.pose(s.pose || 'laptop', { card: s.app }); i.app(s.app); i.bars(false);
        i.say(s.open, s.tab.title, { shimmer: true });
        await this.sleep(s.quick ? 450 : 750, c);
        i.size('expanded'); i.openTab(s.app, s.tab);
        i.say(s.readVerb || 'Reading', s.tab.title, { shimmer: true });
        if (s.type) {
          await this.sleep(500, c);
          const t = i.typeTarget();
          for (let n = 1; n <= s.type.length; n++) { if (t) t.textContent = s.type.slice(0, n); await this.sleep(s.type[n - 1] === '\n' ? 120 : 26, c); }
          await this.sleep(500, c);
        } else await this.sleep(s.ms || (s.quick ? 1100 : 1700), c);
        i.found(); i.say('Found', s.found);
        H.logDone?.(L, s.found);
        await this.sleep(s.quick ? 1000 : 1400, c);
        i.closeTab(); i.size('activity'); a.pose('hold', { card: s.app });
        i.say('Read', s.tab.title);
        return this.sleep(650, c);
      }
      case 'card': {
        i.size('activity'); a.pose('reach'); i.app(null); i.bars(false);
        i.say(s.spec.kind === 'whisper' ? 'Whisper for you' : s.spec.kind === 'brief' ? 'Your brief' : 'Done', s.spec.title);
        await this.sleep(380, c);
        i.card(s.spec, H.now?.() || 'just now');
        H.log?.({ whisper: true, verb: s.spec.kind === 'whisper' ? 'Whispered' : s.spec.kind === 'brief' ? 'Briefed you' : 'Wrapped up', obj: s.spec.title, done: true }, c);
        await this.sleep(320, c);
        a.pose('point');
        return this.sleep(s.ms || 3000, c);
      }
      case 'uncard':
        i.hideCard(); i.size('compact'); a.pose(H.restPose?.() || 'listen'); i.say('', H.restLabel?.() || 'Listening'); i.app(null); i.bars(H.restBars?.());
        return this.sleep(s.ms || 500, c);
      case 'react':
        i.size('activity'); a.pose(s.pose || 'cheer'); i.say(s.verb, s.obj); i.app(null); i.bars(false);
        return this.sleep(s.ms || 1500, c);
      default:
        return H.step?.(s, c, this);
    }
  }
}
