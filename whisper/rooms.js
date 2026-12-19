// Call rooms in the style of Google Meet, Microsoft Teams and Zoom.
// Whisper does not make its own call app: it sits on top of the one you use,
// so the demo dresses the call window as that app. Simulated, not affiliated.
import { icon } from './icons.js';
import { ph } from './glyphs.js';
import { faceStyle } from './faces.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Toolbar icons: Phosphor (MIT), regular weight, with filled marks where the real apps use them.
const P = {
  mic: 'microphone', cam: 'video-camera', cc: 'closed-captioning', emoji: 'smiley', present: 'monitor-arrow-up',
  hand: 'hand', dotsV: 'dots-three-vertical', dotsH: 'dots-three', hang: ['phone-disconnect', 'fill'], info: 'info',
  people: 'users', chat: 'chat-centered-text', shapes: 'shapes', lock: 'lock-simple', grid: 'squares-four',
  share: 'export', rec: 'record', apps: 'puzzle-piece', shield: ['shield-check', 'fill'], caret: 'caret-up',
  heart: 'heart', notes: 'notepad', spark: 'sparkle', back: 'arrow-left', bg: 'user-focus', gear: 'gear-six',
};
// The recap Whisper writes when the call ends: one labelled line per outcome.
export const recapHTML = (items) => items.map((s) => `<li><span class="rk">${esc(s.k)}</span><span class="rt">${esc(s.t)}</span>${s.m ? `<span class="rm">${esc(s.m)}</span>` : ''}</li>`).join('');
export const ui = (k, cls = '') => { const [n, w = 'regular'] = [].concat(P[k]); return ph(n, 'ui ' + cls, w); };

const btn = (k, label, cls = '') => `<button class="rb ${cls}" tabindex="-1" aria-hidden="true" title="${label}">${ui(k)}</button>`;
const lbtn = (k, label, cls = '') => `<button class="rl ${cls}" tabindex="-1" aria-hidden="true">${ui(k)}<span>${label}</span></button>`;
const names = (call) => Object.values(call.people).map((p) => p.name);

export const ROOMS = {
  meet: {
    name: 'Google Meet', logo: 'googlemeet', code: 'kfp-wrzq-tnd',
    chrome: (call) => `<span class="dots"><i></i><i></i><i></i></span>
      <span class="tabchip">${icon('googlemeet')}<span>Meet – ${esc(call.name)}</span></span>
      <span class="url">${ui('lock')}meet.google.com/kfp-wrzq-tnd</span>`,
    ctrl: () => `<div class="c-l"><span class="js-clock">2:30 PM</span><i class="bar"></i><span>kfp-wrzq-tnd</span></div>
      <div class="c-m">${btn('mic', 'Turn off microphone')}${btn('cam', 'Turn off camera')}${btn('cc', 'Captions', 'on')}${btn('emoji', 'Send a reaction')}${btn('present', 'Present now')}${btn('hand', 'Raise hand')}${btn('dotsV', 'More options')}
        <button class="rb end js-leave" title="Leave call" aria-label="Leave call">${ui('hang')}</button></div>
      <div class="c-r">${btn('info', 'Meeting details')}<span class="cnt">${btn('people', 'People')}<b>3</b></span>${btn('chat', 'Chat with everyone')}${btn('shapes', 'Activities')}${btn('lock', 'Host controls')}</div>`,
    lobby: (call) => `<div class="pre">
        <div class="prev"><span class="av self-av">You</span><div class="prev-ctl">${btn('mic', 'Microphone')}${btn('cam', 'Camera')}</div><span class="prev-nm">You</span></div>
        <div class="pre-r">
          <h2>Ready to join?</h2>
          <div class="pre-who">${Object.values(call.people).map((p) => (faceStyle(p.name) ? `<span class="av sm has-face"${faceStyle(p.name)}></span>` : `<span class="av sm">${esc(p.ini)}</span>`)).join('')}</div>
          <p>${esc(names(call).join(' and '))} are in this call</p>
          <p class="pre-count">Starts in <b class="js-count">2:00</b></p>
          <button class="pjoin js-join">Join now</button>
          <button class="pother" tabindex="-1" aria-hidden="true">Other ways to join</button>
        </div></div>`,
    ended: () => `<h2>You left the meeting</h2>
      <div class="end-btns"><button class="eb ghost js-join" tabindex="-1">Rejoin</button><button class="eb solid" tabindex="-1" aria-hidden="true">Return to home screen</button></div>`,
  },
  teams: {
    name: 'Microsoft Teams', logo: 'microsoftteams',
    chrome: (call) => `<span class="t-logo">${icon('microsoftteams')}</span>
      <span class="t-title"><b>${esc(call.name)} · ${esc(call.meeting)}</b><span class="js-timer">00:00</span></span>
      <div class="t-tools">${lbtn('chat', 'Chat')}${lbtn('people', 'People')}${lbtn('hand', 'Raise')}${lbtn('heart', 'React')}${lbtn('grid', 'View')}${lbtn('notes', 'Notes')}${lbtn('dotsH', 'More')}
        <i class="t-sep"></i>${lbtn('cam', 'Camera')}${lbtn('mic', 'Mic')}${lbtn('share', 'Share')}
        <button class="t-leave js-leave" aria-label="Leave call">${ui('hang')}<span>Leave</span></button></div>`,
    ctrl: () => '',
    lobby: (call) => `<div class="pre">
        <div class="pre-h"><b>${esc(call.name)} · ${esc(call.meeting)}</b><span>Starts in <b class="js-count">2:00</b> · ${esc(names(call).join(', '))} are here</span></div>
        <div class="pre-box">
          <div class="prev"><span class="av self-av">You</span></div>
          <div class="pre-tg"><span>${ui('cam')}<i class="tg on"></i></span><span>${ui('bg')}Effects</span><span>${ui('mic')}<i class="tg on"></i></span><span>${ui('gear')}</span></div>
        </div>
        <div class="pre-act"><button class="pcancel" tabindex="-1" aria-hidden="true">Cancel</button><button class="pjoin js-join">Join now</button></div>
      </div>`,
    ended: (call) => `<h2>You left the meeting</h2><p class="end-sub">${esc(call.duration)} · ${esc(call.name)} · ${esc(call.meeting)}</p>
      <div class="end-btns"><button class="eb solid js-join" tabindex="-1">Rejoin</button><button class="eb ghost" tabindex="-1" aria-hidden="true">Dismiss</button></div>`,
  },
  zoom: {
    name: 'Zoom', logo: 'zoom',
    chrome: () => `<span class="dots"><i></i><i></i><i></i></span>
      <span class="z-sh">${ui('shield')}</span><span class="z-title">Zoom Meeting</span>
      <span class="z-time js-timer">00:00</span>
      <button class="z-view" tabindex="-1" aria-hidden="true">${ui('grid')}View</button>`,
    ctrl: () => `<div class="c-l">${lbtn('mic', 'Mute', 'cv')}${lbtn('cam', 'Stop Video', 'cv')}</div>
      <div class="c-m">${lbtn('people', 'Participants', 'badge')}${lbtn('chat', 'Chat')}${lbtn('heart', 'React')}${lbtn('share', 'Share', 'green')}${lbtn('spark', 'AI Companion')}${lbtn('rec', 'Record')}${lbtn('apps', 'Apps')}${lbtn('dotsH', 'More')}</div>
      <div class="c-r"><button class="z-end js-leave" aria-label="Leave call">Leave</button></div>`,
    lobby: (call) => `<div class="pre">
        <div class="z-card">
          <div class="z-card-h">${icon('zoom')}<b>${esc(call.name)} · ${esc(call.meeting)}</b></div>
          <div class="prev"><span class="av self-av">You</span></div>
          <p>Starts in <b class="js-count">2:00</b> · ${esc(names(call).join(' and '))} are waiting</p>
          <div class="pre-act"><label class="z-chk"><i></i>Always show video preview</label><button class="pjoin js-join">Join</button></div>
        </div></div>`,
    ended: () => `<h2>You left the meeting</h2>
      <div class="end-btns"><button class="eb solid js-join" tabindex="-1">Rejoin</button></div>`,
  },
};
