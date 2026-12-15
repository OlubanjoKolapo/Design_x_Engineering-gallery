// Ask Maps. A small set of local rules stands in for Gemini; the voice input is the browser's own speech recognition.
import { PLACES, HOME, LOOPS } from './places.js';

const norm = (s) => ' ' + s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';

/** @returns {{ type: 'track'|'plan'|'loop'|'week'|'place'|'unknown', place?: any, loop?: any }} */
export function understand(text) {
  const t = norm(text);
  const place = [...PLACES, HOME].find((p) => p.aka.some((a) => t.includes(' ' + a)) || t.includes(norm(p.name)));
  const running = /\b(run|running|jog|jogging|ran)\b/.test(t), go = /\b(track|start|begin|record|lets go|i m running|im running|i am running|going for)\b/.test(t);
  if (/\b(how (far|much|many)|this week|last week|my runs|total)\b/.test(t) && /\b(i|my|week)\b/.test(t) && !place) return { type: 'week' };
  if (place && (running || go)) return { type: go ? 'track' : 'plan', place };
  if (place) return { type: 'place', place };
  if (running || /\b(loop|route|5k|easy|flat|hill|hills|hilly)\b/.test(t)) {
    const id = /\b(hill|hills|hilly|climb|hard)\b/.test(t) ? 'kiyovu' : /\b(lake|golf|scenic|nice)\b/.test(t) ? 'lake' : /\b(long|stadium|arena)\b/.test(t) ? 'stadium' : 'easy';
    return { type: 'loop', loop: LOOPS.find((l) => l.id === id) };
  }
  return { type: 'unknown' };
}

const API = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = !!API;
/** Starts listening. Returns a stop function. */
export function listen({ onText, onEnd, onError }) {
  const r = new API(); let final = '', failed = false;
  r.lang = 'en-US'; r.interimResults = true; r.continuous = false;
  r.onresult = (e) => { final = [...e.results].map((x) => x[0].transcript).join(' '); onText(final); };
  r.onerror = (e) => { if (e.error === 'aborted') return; failed = true; onError(e.error); };
  r.onend = () => { if (!failed) onEnd(final); };
  r.start();
  return () => r.stop();
}
