/* The Record button: speak into the studio, listen, then keep it or record again. Free, in the browser (MediaRecorder).
   Nothing is sent or saved before "Use this one", and the microphone is off as soon as recording stops.
   Used by the Voiceover card (voicepanel.js) and the sounds of Dish of the Day (dishboard.js). Rules: recordmodel.js. */
import './recorder.css';
import { h } from './core';
import { recordType, micIssue, micLevel, clock } from './recordmodel';

export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
let active = null; // one recording at a time, in the whole studio
/** Is the microphone in use for a recording? Voice control waits for it (voice.js). */
export const recording = () => !!active;

/** Opens the microphone. Resolves to { stop, cancel } once it records (null = cancelled while asking); onEnd(blob|null) comes once, null = cancelled. Throws what the browser says. */
async function openMic({ maxSecs, onTick, onEnd }) {
  if (active) active.cancel();
  let stream = null, rec = null, ac = null, timer = 0, dropped = false, over = false;
  const me = { stop() { if (rec && rec.state !== 'inactive') rec.stop(); }, cancel() { dropped = true; if (rec && rec.state !== 'inactive') rec.stop(); else finish(null); } };
  const away = () => { if (document.hidden) me.stop(); }; // phones cut the microphone when the page is left: keep what was said
  function finish(blob) {
    if (over) return; over = true; clearInterval(timer); document.removeEventListener('visibilitychange', away);
    if (stream) stream.getTracks().forEach((t) => t.stop()); if (ac) void ac.close().catch(() => { /* closed already */ });
    if (active === me) active = null; onEnd(dropped ? null : blob);
  }
  active = me; window.dispatchEvent(new Event('dorma:mic')); // dictation lets go of the microphone
  try {
    /* no echo cancelling: on Android it turns the microphone into a phone call's */
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    if (dropped) { stream.getTracks().forEach((t) => t.stop()); return null; }
    const type = recordType((t) => MediaRecorder.isTypeSupported(t)), parts = [];
    rec = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 128000 } : undefined);
    rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = () => finish(new Blob(parts, { type: rec.mimeType || type }));
    rec.onerror = () => me.stop();
    let level = () => 0;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); const an = ac.createAnalyser(), buf = new Float32Array(1024); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); level = () => { an.getFloatTimeDomainData(buf); return micLevel(buf); }; } catch { /* no level bar */ }
    rec.start(); const t0 = performance.now();
    document.addEventListener('visibilitychange', away);
    timer = setInterval(() => { const s = (performance.now() - t0) / 1000; if (s >= maxSecs) me.stop(); else onTick(s, level()); }, 80);
    return me;
  } catch (e) { over = true; if (stream) stream.getTracks().forEach((t) => t.stop()); if (active === me) active = null; throw e; }
}

/** The words of the button in English. Dish of the Day passes its own, in both languages. */
export const RECORD_WORDS = {
  record: 'Record', wait: 'Opening the microphone…', speak: 'Speak now', stop: 'Stop', cancel: 'Cancel', making: 'One moment…', use: 'Use this one', again: 'Record again', saving: 'Saving…', listen: 'Your recording',
  blocked: 'The microphone is not allowed for this site. Tap the icon beside the address, open Permissions, allow the Microphone, then press Record again.',
  none: 'No microphone was found on this device.', busy: 'Another app is using the microphone. Close it and press Record again.', failed: 'The recording didn\'t work. Try again.', empty: 'Nothing was heard. Check the microphone and speak closer to it.'
};
/**
 * The Record button and its small box.
 * make(blob): the recording made ready, { blob (what is played back and kept), secs, … }, or null when nothing was heard.
 * use(take): keeps it; anything but false = done. before(): stop other sound first.
 * @param {{ words?:Record<string,string>, name?:string, cls?:string, main?:string, maxSecs:number, before?:()=>void, make:(b:Blob)=>Promise<any>, use:(take:any)=>Promise<any> }} o
 * @returns {{ button:HTMLElement, box:HTMLElement }}
 */
export function recordButton({ words = RECORD_WORDS, name = '', cls = 'btn sm', main = 'primary', maxSecs, before = () => {}, make, use }) {
  const box = h('div', { class: 'rec-box', hidden: true }), dot = '<span class="rec-dot" aria-hidden="true"></span>';
  let mic = null, url = '', run = 0;
  const b = (text, onclick, big = false) => h('button', { type: 'button', class: cls + (big ? ' ' + main : ''), text, onclick });
  const button = h('button', { type: 'button', class: cls + ' rec-btn', html: dot, 'aria-label': name ? words.record + ': ' + name : null, onclick: () => void start() }); button.append(words.record);
  const show = (...kids) => { if (url) { URL.revokeObjectURL(url); url = ''; } box.hidden = !kids.length; button.hidden = !!kids.length; box.replaceChildren(...kids); };
  const say = (text) => h('span', { class: 'rec-say', role: 'status', text });
  const fail = (text) => { show(say(text)); button.hidden = false; };
  async function start() {
    if (mic) return;
    const me = ++run; before(); show(say(words.wait));
    const bar = h('i'), time = h('span', { class: 'rec-time', text: clock(0) });
    try {
      const m = await openMic({ maxSecs,
        onTick: (s, l) => { if (!box.isConnected) { if (mic) mic.cancel(); return; } time.textContent = clock(s); bar.style.transform = 'scaleX(' + l.toFixed(2) + ')'; },
        onEnd: (blob) => { mic = null; if (me !== run) return; if (blob) void review(blob); else show(); } });
      if (!m || me !== run) return;
      mic = m; if (!box.isConnected) { m.cancel(); return; }
      const stop = b(words.stop, () => m.stop(), true);
      show(h('span', { class: 'rec-dot live', 'aria-hidden': 'true' }), say(words.speak), time, h('span', { class: 'rec-level', 'aria-hidden': 'true' }, bar), stop, b(words.cancel, () => m.cancel())); stop.focus({ preventScroll: true });
    } catch (e) { mic = null; fail(words[micIssue(e)]); }
  }
  async function review(blob) {
    show(say(words.making)); let take = null;
    try { take = await make(blob); } catch { fail(words.failed); return; }
    if (!take) { fail(words.empty); return; }
    if (!box.isConnected) return;
    const src = URL.createObjectURL(take.blob), sound = h('audio', { controls: true, src, 'aria-label': words.listen }), note = say('');
    const btns = [b(words.use, async () => {
      sound.pause(); btns.forEach((x) => { x.disabled = true; }); note.textContent = words.saving;
      let ok = false; try { ok = (await use(take)) !== false; } catch { /* said below */ }
      if (ok) show(); else { btns.forEach((x) => { x.disabled = false; }); note.textContent = words.failed; }
    }, true), b(words.again, () => { sound.pause(); void start(); }), b(words.cancel, () => { sound.pause(); show(); })];
    show(sound, ...btns, note); url = src;
  }
  return { button, box };
}
