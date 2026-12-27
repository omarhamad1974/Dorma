/* ================= STUDIO › VOICE CONTROL =================
   Two free ways to use your voice in the studio, both through the browser's own speech recognition
   (Web Speech API: Chrome and Edge are best, Safari works, Firefox has none). Nothing is recorded or stored.

   1. Dictation: put the cursor in any text box and press the small mic in its corner (or Alt+M).
      What you say is typed where the cursor is. Arabic boxes listen in Arabic, English boxes in English.
      Say "comma", "full stop", "new line" (or "فاصلة", "نقطة", "سطر جديد") for punctuation.
   2. Commands: the Voice button (bottom left, or Alt+V). Simple ones ("undo", "open the About page",
      "publish") are understood here. Anything else is planned by Gemini through the ai-write function
      (one AI request per command) from the controls on the screen. Every change is shown first and only
      done after a tap or a spoken "yes". Publish always asks. Undo and Backups work as usual.

   Settings: Writing help → AI writer → Voice control (kept in the draft under ai.voice, voicemodel.js). */
import './voice.css';
import { h, esc } from './core';
import { Store, callFunction } from './store';
import { card, fieldsFor } from './admin';
import { aiEnabled } from './ai';
import { aiOrder } from './aitext';
import { searchIndex, searchFind } from './navmodel';
import { voiceSettings, speechLang, punctuate, joinDictation, quickCommand, isYes, isNo, placesFrom, checkPlan, needsConfirm, isMove,
  ARABIC_VOICES, ENGLISH_VOICES, CONFIRM_OPTIONS } from './voicemodel';
import { recording } from './recorder';
import { magicCommand, magicWords, MAGIC_HELP } from './magicword';

const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const voiceSupported = () => !!SR;
export const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7"/></svg>';
const INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>';
export const LANG_KEY = 'dorma.voiceLang';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TEXT_INPUT = 'input:not([type]),input[type=text],input[type=search],input[type=url],input[type=email],textarea';
export const ERR = {
  'not-allowed': 'The browser did not allow the microphone. Allow it in the address bar (the lock or mic icon), then try again.',
  'service-not-allowed': 'This browser does not allow speech recognition here. Try Chrome or Edge.',
  'audio-capture': 'No microphone was found. Check that one is connected.',
  'network': 'Speech recognition needs an internet connection (the browser sends the sound to its own speech service).',
  'language-not-supported': 'This browser cannot recognise that language. Try another Arabic or English voice under Writing help → AI writer → Voice control.',
};

/* ---------- one recogniser at a time ---------- */
let current = null;
export function listen({ lang, continuous = false, onInterim = () => {}, onFinal = () => {}, onEnd = () => {}, onError = () => {} }) {
  if (!SR) { onError('unsupported'); onEnd(); return null; }
  if (current) current.stop();
  const rec = new SR(); rec.lang = lang; rec.interimResults = true; rec.continuous = continuous; rec.maxAlternatives = 1;
  let stopped = false, failed = false;
  const me = { stop() { stopped = true; try { rec.stop(); } catch { /* already stopped */ } }, lang };
  rec.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i], t = r[0] ? r[0].transcript : '';
      if (r.isFinal) onFinal(t); else interim += t;
    }
    onInterim(interim);
  };
  rec.onerror = e => { if (e.error === 'no-speech' || e.error === 'aborted') return; failed = true; onError(e.error); };
  rec.onend = () => {
    /* Chrome ends a continuous session after a pause: carry on until stopped */
    if (continuous && !stopped && !failed) { try { rec.start(); return; } catch { /* fall through */ } }
    if (current === me) current = null; onInterim(''); onEnd();
  };
  try { rec.start(); } catch { onError('start'); onEnd(); return null; }
  current = me; return me;
}
/* the Record button (recorder.js) needs the microphone for itself */
if (typeof window !== 'undefined') window.addEventListener('dorma:mic', () => { if (current) current.stop(); });

/* ---------- typing into a box like a keyboard would (keeps the box's own undo and save) ---------- */
function typeInto(el, text) {
  if (!text) return;
  el.focus({ preventScroll: true });
  let ok = false;
  try { ok = document.execCommand('insertText', false, text); } catch { ok = false; }
  if (!ok) {
    const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? a;
    el.setRangeText(text, a, b, 'end'); el.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
const boxLang = (el, fallback) => {
  if (el.lang === 'ar' || el.dir === 'rtl' || el.closest('.bi-ar')) return 'ar';
  if (el.lang === 'en' || el.closest('.bi-en')) return 'en';
  return fallback;
};

/* ---------- what is on the screen, for Gemini ---------- */
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
function nameOf(el) {
  const sub = el.matches('.sub-item') && el.querySelector(':scope > .sub-head .t'); if (sub) return clean(sub.textContent);
  if (el.matches('li.ol-sec')) return clean((el.querySelector('.ol-t') || {}).textContent);
  if (el.matches('.ol-page')) return clean((el.querySelector('.ol-head .ol-t, .ol-ptitle, .ol-name') || {}).textContent);
  if (el.matches('section.card-a')) return clean((el.querySelector(':scope > h2') || {}).textContent);
  if (el.matches('details')) return clean((el.querySelector(':scope > summary') || {}).textContent);
  if (el.matches('.md-cols')) return clean((el.querySelector('.md-cur') || {}).textContent);
  return '';
}
function whereOf(el, stop) {
  const out = [];
  for (let a = el.parentElement; a && a !== stop; a = a.parentElement) { const n = nameOf(a); if (n && !out.includes(n)) out.unshift(n.slice(0, 60)); }
  return out.slice(-3).join(' › ');
}
function fieldLabel(el) {
  const f = el.closest('.field');
  const own = f && (f.querySelector(':scope > label:not(.toggle)') || f.querySelector(':scope > .lab-row > label'));
  let l = el.type === 'checkbox' ? clean((el.closest('label') || {}).textContent) : own ? clean(own.textContent) : '';
  const bi = el.closest('.field.bi'); if (bi) { const b = bi.querySelector(':scope > .bi-label'); if (b) l = clean(b.textContent) + ' · ' + (el.closest('.bi-ar') ? 'Arabic' : 'English'); }
  if (el.closest('.color-row') && f && own) l = clean(own.textContent);
  return l || el.getAttribute('aria-label') || el.title || el.placeholder || '';
}
const SKIP_BTN = '.ai-btn,.ta-max,.tp-btn,.handle,.vc-dict,.md-step,.it-btn,.wf-up,[aria-hidden=true]';
export function harvest(body) {
  const ctl = new Map(), els = new Map(), list = []; let n = 0;
  if (!body) return { ctl, els, list };
  const add = (el, c) => { if (list.length >= 220) return; const id = 'c' + (++n); c.id = id; c.where = whereOf(el, body); ctl.set(id, c); els.set(id, el); list.push(c); };
  body.querySelectorAll('input,textarea,select,button,.sub-item.closed > .sub-head').forEach(el => {
    if (el.closest('[hidden]') || el.disabled || el.closest('.vc-bar')) return;
    if (el.matches('.sub-head')) { add(el, { type: 'button', label: 'Open: ' + clean((el.querySelector('.t') || {}).textContent), open: true }); return; }
    if (el.tagName === 'SELECT') {
      const opts = [...el.options].map(o => clean(o.textContent)).filter(Boolean);
      if (!opts.length) return;
      add(el, { type: 'choice', label: fieldLabel(el), value: clean((el.options[el.selectedIndex] || {}).textContent), options: opts.slice(0, 40) }); return;
    }
    if (el.tagName === 'BUTTON') {
      if (el.matches(SKIP_BTN)) return;
      const sm = el.querySelector('small'), own = sm ? clean([...el.childNodes].filter(n => n !== sm).map(n => n.textContent).join(' ')) + ' · ' + clean(sm.textContent) : el.textContent;
      const label = clean(el.getAttribute('aria-label') || el.title || own); if (!label || label.length > 80) return;
      add(el, { type: 'button', label, open: el.matches('.ol-fold,.md-head') }); return;
    }
    if (el.type === 'checkbox') { add(el, { type: 'switch', label: fieldLabel(el), value: el.checked ? 'on' : 'off' }); return; }
    if (el.type === 'range') { add(el, { type: 'slider', label: fieldLabel(el), value: el.value, min: +el.min, max: +el.max }); return; }
    if (el.closest('.color-row')) { add(el, { type: 'colour', label: fieldLabel(el), value: el.value }); return; }
    if (el.matches(TEXT_INPUT) || el.type === 'number' || el.type === 'date') {
      if (el.matches('.md-find,.cf-find input,[type=search]')) return;
      add(el, { type: 'text', label: fieldLabel(el), value: el.value.slice(0, 300), lang: boxLang(el, undefined) });
    }
  });
  return { ctl, els, list };
}
export function doSet(el, c, v) {
  if (!el || !el.isConnected) return false;
  if (c.type === 'switch') { const on = v === 'on'; if (el.checked !== on) { el.checked = on; el.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
  if (c.type === 'choice') { const o = [...el.options].find(x => clean(x.textContent) === v); if (!o) return false; el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  el.value = v;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  if (c.type === 'colour' || el.type === 'date') el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

/* ================= mount ================= */
/**
 * api: { openPanel, magic(level,{again})→{ok,say} (pageedit.js), admin, wf()→Wayfinding, lp()→Live preview, undo, redo, publish()→Promise, preview, panels, groups, toast }
 */
export function mountVoice(root, api) {
  const S = () => voiceSettings(Store.draft);
  let lang = (() => { try { const l = localStorage.getItem(LANG_KEY); if (l === 'ar' || l === 'en') return l; } catch { /* storage blocked */ } return Store.draft && Store.draft.site.languages === 'ar' ? 'ar' : 'en'; })();
  const setLang = l => { lang = l; try { localStorage.setItem(LANG_KEY, l); } catch { /* storage blocked */ } drawBar(); };

  /* ---------- dictation mic on the focused box ---------- */
  let box = null, dict = null;
  const mic = h('button', { type: 'button', class: 'vc-dict', title: 'Dictate (Alt+M)', 'aria-label': 'Dictate into this box', html: MIC });
  const heard = h('div', { class: 'vc-heard', role: 'status', 'aria-live': 'polite' });
  mic.addEventListener('pointerdown', e => e.preventDefault()); mic.addEventListener('mousedown', e => e.preventDefault()); // keep the cursor in the box
  mic.addEventListener('click', e => { e.preventDefault(); toggleDictation(); });
  root.append(mic, heard);
  const place = () => {
    if (!box || !box.isConnected) { mic.classList.remove('on'); heard.classList.remove('on'); return; }
    const r = box.getBoundingClientRect(), rtl = getComputedStyle(box).direction === 'rtl', sz = 26;
    if (r.bottom < 0 || r.top > innerHeight || !r.width) { mic.classList.remove('on'); return; }
    const top = box.tagName === 'TEXTAREA' ? r.bottom - sz - 6 : r.top + (r.height - sz) / 2;
    mic.style.top = Math.round(top) + 'px'; mic.style.left = Math.round(rtl ? r.left + 6 : r.right - sz - 6) + 'px';
    heard.style.top = Math.round(r.bottom + 4) + 'px'; heard.style.left = Math.round(r.left) + 'px'; heard.style.maxWidth = Math.max(160, Math.round(r.width)) + 'px';
    heard.dir = rtl ? 'rtl' : 'ltr';
  };
  const onFocus = e => {
    const el = e.target;
    if (!SR || !S().enabled || !el.matches || !el.matches(TEXT_INPUT) || el.readOnly || el.disabled || el.closest('.vc-bar') || !root.contains(el)) return;
    if (dict && box !== el) stopDictation();
    box = el; box.classList.add('vc-room'); mic.classList.add('on'); place();
  };
  const onBlur = e => {
    if (e.target !== box) return;
    setTimeout(() => { if (document.activeElement === box) return; stopDictation(); if (box) box.classList.remove('vc-room'); box = null; mic.classList.remove('on'); }, 120);
  };
  function toggleDictation() { if (dict) stopDictation(); else startDictation(); }
  function startDictation() {
    if (!box) return;
    const el = box, l = boxLang(el, lang);
    mic.classList.add('live'); mic.setAttribute('aria-pressed', 'true'); heard.textContent = l === 'ar' ? 'أستمع…' : 'Listening…'; heard.classList.add('on'); place();
    dict = listen({ lang: speechLang(l, S()), continuous: true,
      onInterim: t => { heard.textContent = t || (l === 'ar' ? 'أستمع…' : 'Listening…'); },
      onFinal: t => { if (!el.isConnected) return; const words = punctuate(t, l); const before = el.value.slice(0, el.selectionStart ?? el.value.length); typeInto(el, joinDictation(before, words, l)); },
      onError: code => api.toast(ERR[code] || 'Speech recognition stopped (' + code + ').'),
      onEnd: () => { dict = null; mic.classList.remove('live'); mic.setAttribute('aria-pressed', 'false'); heard.classList.remove('on'); } });
  }
  function stopDictation() { if (dict) dict.stop(); dict = null; }

  /* ---------- the Voice button and its panel ---------- */
  const fab = h('button', { type: 'button', class: 'vc-fab', title: 'Voice commands (Alt+V)', 'aria-label': 'Voice commands', html: MIC + '<span>Voice</span>' });
  const bar = h('div', { class: 'vc-bar', role: 'dialog', 'aria-label': 'Voice control', hidden: true });
  root.append(fab, bar);
  fab.addEventListener('click', () => { if (bar.hidden) openBar(true); else closeBar(); });

  const st = { phase: 'idle', said: '', interim: '', say: '', steps: [], pending: null, done: [], round: 0, error: '', help: false, text: '' };
  let cmdRec = null;
  function openBar(start) { bar.hidden = false; fab.classList.add('on'); drawBar(); if (start && SR) startListening(); }
  function closeBar() { if (cmdRec) cmdRec.stop(); cmdRec = null; bar.hidden = true; fab.classList.remove('on'); Object.assign(st, { phase: 'idle', said: '', interim: '', say: '', steps: [], pending: null, error: '', help: false }); }

  function startListening(answer = false) {
    if (!SR) { st.error = 'This browser has no speech recognition. Type the command below, or use Chrome or Edge.'; drawBar(); return; }
    if (dict) stopDictation();
    st.phase = answer ? 'answer' : 'listening'; st.interim = ''; st.error = ''; if (!answer) st.say = ''; drawBar();
    let got = '';
    cmdRec = listen({ lang: speechLang(lang, S()),
      onInterim: t => { st.interim = t; drawHeard(); },
      onFinal: t => { got += t; },
      onError: code => { st.error = ERR[code] || 'Speech recognition stopped (' + code + ').'; },
      onEnd: () => { cmdRec = null; const t = clean(got); if (t) void handle(t); else { if (st.phase === 'listening' || st.phase === 'answer') st.phase = st.pending ? 'confirm' : 'idle'; drawBar(); } } });
  }
  const sayAloud = t => { if (!S().speak || !t || typeof speechSynthesis === 'undefined') return; try { const u = new SpeechSynthesisUtterance(t); u.lang = speechLang(lang, S()); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no voice */ } };

  async function handle(said) {
    st.said = said; st.interim = ''; st.error = ''; st.say = ''; st.help = false; st.more = false; st.done = []; st.round = 0;
    if (st.pending) {
      if (isYes(said)) { await runPlan(st.pending); return; }
      if (isNo(said)) { st.pending = null; st.steps = []; st.phase = 'idle'; st.say = lang === 'ar' ? 'تم الإلغاء. لم يتغير شيء.' : 'Cancelled. Nothing changed.'; drawBar(); return; }
      st.pending = null; st.steps = [];
    }
    /* the magic word ("Da Vinci", "Da Vinci page", "Da Vinci title"…): a new design for the part at once, Undo to take it back */
    const mg = magicCommand(said, magicWords(S()));
    if (mg) { const r = doMagic(mg); st.phase = 'done'; st.steps = []; st.say = r.say; st.changed = r.ok; drawBar(); sayAloud(r.say); return; }
    const q = quickCommand(said);
    if (q) {
      if (q.do === 'stop') { closeBar(); return; }
      if (q.do === 'help') { st.help = true; st.phase = 'idle'; drawBar(); return; }
      if (q.do === 'find') {
        const idx = searchIndex(Store.draft, api.panels, api.groups), hit = searchFind(idx, q.query, 1)[0];
        if (hit) { await runPlan([{ do: 'go', go: hit.go, what: 'Open ' + hit.label + (hit.where ? ' (' + hit.where + ')' : '') }]); return; }
      } else { const steps = checkPlan({ steps: [q] }).steps; await propose(steps, ''); return; }
    }
    if (!S().commands || !aiEnabled()) {
      st.phase = 'idle'; st.say = 'That needs AI commands, which are switched off under Writing help → AI writer. Say "help" to hear what works without them.'; drawBar(); return;
    }
    await askGemini(said);
  }
  function doMagic(mg) { if (mg.level === 'new') return api.maker ? api.maker({ kind: mg.kind, go: true }) : { ok: false, say: 'The Da Vinci maker is not ready yet.' }; return api.magic ? api.magic(mg.level, { again: mg.again }) : { ok: false, say: 'The magic word works with the live preview.' }; }

  /* ---------- the magic word, heard without pressing anything (while Edit on page is on) ----------
     Only when switched on (ai.voice.magicListen): the browser listens while the preview's Edit on page is on and the
     studio is on screen. Dictation and the Voice button take the microphone first; it carries on after them. */
  let ear = null, earOff = false;
  const picking = () => { const lp = api.lp && api.lp(); return !!(lp && lp.isPicking && lp.isPicking()); };
  const earWanted = () => !!SR && !earOff && S().enabled && S().magicListen && !dict && !cmdRec && !recording() && picking() && document.visibilityState === 'visible';
  function earSync() {
    const want = earWanted();
    fab.classList.toggle('ear', !!ear);
    if (want && !ear && !current) {
      const me = listen({ lang: speechLang(lang, S()), continuous: true,
        onFinal: t => { const mg = magicCommand(t, magicWords(S())); if (mg) doMagic(mg); },
        onError: code => { earOff = true; api.toast((ERR[code] || 'Speech recognition stopped (' + code + ').') + ' Listening for the magic word is paused until the studio reloads.'); },
        onEnd: () => { if (ear === me) ear = null; fab.classList.remove('ear'); } });
      ear = me; if (ear) fab.classList.add('ear');
    } else if (!want && ear) { const e = ear; ear = null; e.stop(); fab.classList.remove('ear'); }
  }
  const earTimer = setInterval(earSync, 1500);

  async function askGemini(said) {
    st.phase = 'thinking'; drawBar();
    const body = document.getElementById('admBody');
    const H = harvest(body);
    const P = placesFrom(searchIndex(Store.draft, api.panels, api.groups));
    const tabs = new Map(api.panels.map(p => [p[0], p[1]]));
    const D = Store.draft;
    const r = await callFunction('ai-write', { action: 'command', said, lang, tab: api.admin.panel, tabs: api.panels.map(p => ({ id: p[0], label: p[1] })),
      controls: H.list.map(({ id, type, label, where, value, options, lang: l, min, max }) => ({ id, type, label, where, value, options, lang: l, min, max })),
      places: P.list, done: st.done, brand: D.ai && D.ai.brand || '', model: D.ai && D.ai.model || 'flash', order: aiOrder(D.ai || {}) });
    if (!r || !r.ok) { st.phase = 'idle'; st.error = (r && r.message) || 'The AI could not be reached. Simple commands still work: say "help".'; drawBar(); return; }
    const plan = checkPlan(r, { ctl: H.ctl, places: P.map, tabs });
    plan.steps.forEach(s => { if (s.do === 'set' || s.do === 'click') { s.el = H.els.get(s.id); s.ctl = H.ctl.get(s.id); } });
    st.more = plan.more;
    if (!plan.steps.length) { st.phase = 'idle'; st.say = plan.say || (lang === 'ar' ? 'لم أجد ما يطابق ذلك على هذه الشاشة.' : 'I could not find anything on this screen that matches.'); sayAloud(st.say); drawBar(); return; }
    await propose(plan.steps, plan.say);
  }
  async function propose(steps, say) {
    st.say = say; st.steps = steps;
    if (!steps.length) { st.phase = 'idle'; drawBar(); return; }
    if (needsConfirm(steps, S().confirm)) {
      st.pending = steps; st.phase = 'confirm'; drawBar();
      sayAloud(say || (steps.some(s => s.do === 'publish') ? 'Publish to the live site?' : 'Shall I do this?'));
      if (SR) setTimeout(() => { if (st.phase === 'confirm' && !bar.hidden) startListening(true); }, S().speak ? 1600 : 250);
      return;
    }
    await runPlan(steps);
  }
  async function runPlan(steps) {
    if (cmdRec) cmdRec.stop();
    st.pending = null; st.phase = 'working'; drawBar();
    let changed = 0, missed = 0;
    for (const s of steps) {
      try {
        if (s.do === 'set') { if (doSet(s.el, s.ctl, s.value)) changed++; else missed++; await sleep(60); }
        else if (s.do === 'click') { if (s.el && s.el.isConnected) { s.el.click(); if (!isMove(s)) changed++; } else missed++; await sleep(250); }
        else if (s.do === 'go') { const wf = api.wf(); if (wf) wf.go(s.go); else api.openPanel(s.go.panel); await sleep(650); }
        else if (s.do === 'tab') { api.openPanel(s.id); await sleep(300); }
        else if (s.do === 'outline') { api.openPanel('outline'); await sleep(300); }
        else if (s.do === 'livePreview') { const lp = api.lp(); if (lp) lp.toggle(); }
        else if (s.do === 'undo') api.undo();
        else if (s.do === 'redo') api.redo();
        else if (s.do === 'publish') { await api.publish(); }
        else if (s.do === 'preview') { closeBar(); api.preview(); return; }
      } catch { missed++; }
      st.done.push(s.what);
    }
    /* Gemini asked to look again after opening something: one more plan with the new screen (at most 3 rounds) */
    if (st.more && st.round < 2 && st.said) { st.round++; st.more = false; await sleep(250); await askGemini(st.said); return; }
    st.phase = 'done'; st.steps = steps; st.changed = changed;
    st.say = missed ? (lang === 'ar' ? 'تم جزء منها. بعض الخطوات لم تعد على الشاشة.' : 'Done, except ' + missed + (missed === 1 ? ' step' : ' steps') + ' that were no longer on the screen.')
      : (lang === 'ar' ? 'تم.' : 'Done.');
    sayAloud(st.say); drawBar();
  }

  /* ---------- drawing the panel ---------- */
  let heardEl = null;
  const drawHeard = () => { if (heardEl) heardEl.textContent = st.interim || st.said || ''; };
  function drawBar() {
    if (bar.hidden) return;
    bar.textContent = ''; bar.dir = 'ltr';
    const L = l => h('button', { type: 'button', class: 'vc-lang' + (lang === l ? ' on' : ''), 'aria-pressed': String(lang === l), text: l === 'ar' ? 'ع' : 'EN', title: l === 'ar' ? 'Listen in Arabic' : 'Listen in English', onclick: () => setLang(l) });
    bar.append(h('div', { class: 'vc-head' },
      h('b', { text: 'Voice control' }), h('span', { class: 'vc-langs' }, L('en'), L('ar')),
      h('button', { type: 'button', class: 'vc-i' + (st.help ? ' on' : ''), title: 'What can I say?', 'aria-label': 'What can I say?', 'aria-expanded': String(st.help), html: INFO, onclick: () => { st.help = !st.help; drawBar(); } }),
      h('button', { type: 'button', class: 'vc-x', 'aria-label': 'Close', text: '×', onclick: closeBar })));
    if (st.help) bar.append(helpBox());
    const live = st.phase === 'listening' || st.phase === 'answer';
    const stateText = { listening: lang === 'ar' ? 'أستمع… تكلم الآن' : 'Listening… speak now', answer: lang === 'ar' ? 'قل «نعم» أو «لا»' : 'Say “yes” or “no”', thinking: 'Working out what to do…', working: 'Doing it…', confirm: 'Check this, then confirm', done: '', idle: '' }[st.phase] || '';
    const big = h('button', { type: 'button', class: 'vc-big' + (live ? ' live' : ''), 'aria-pressed': String(live), 'aria-label': live ? 'Stop listening' : 'Speak a command', html: MIC,
      onclick: () => { if (cmdRec) cmdRec.stop(); else startListening(st.phase === 'confirm'); } });
    heardEl = h('p', { class: 'vc-said', dir: 'auto', text: st.interim || st.said || '' });
    bar.append(h('div', { class: 'vc-main' }, big, h('div', { class: 'vc-main-t' }, stateText ? h('span', { class: 'vc-state', text: stateText }) : null, heardEl)));
    if (st.say) bar.append(h('p', { class: 'vc-say', dir: 'auto', text: st.say }));
    if (st.error) bar.append(h('p', { class: 'vc-err', role: 'alert', text: st.error }));
    if ((st.phase === 'confirm' || st.phase === 'done') && st.steps.length) {
      const ol = h('ol', { class: 'vc-steps' }); st.steps.forEach(s => ol.append(h('li', { class: s.do === 'publish' ? 'pub' : isMove(s) ? 'move' : '', text: s.what || s.do })));
      bar.append(ol);
    }
    if (st.phase === 'confirm') {
      const pub = st.steps.some(s => s.do === 'publish');
      bar.append(h('div', { class: 'vc-btns' },
        h('button', { type: 'button', class: 'btn sm primary' + (pub ? ' vc-pub' : ''), text: pub ? 'Yes, publish' : 'Yes, do it', onclick: () => void runPlan(st.pending || []) }),
        h('button', { type: 'button', class: 'btn sm', text: 'Cancel', onclick: () => { if (cmdRec) cmdRec.stop(); st.pending = null; st.steps = []; st.phase = 'idle'; st.say = 'Cancelled. Nothing changed.'; drawBar(); } })));
      if (pub) bar.append(h('p', { class: 'vc-note', text: 'Publish puts the draft on the live site. Earlier versions stay under Site care → Backups and versions.' }));
    }
    if (st.phase === 'done' && st.changed) bar.append(h('div', { class: 'vc-btns' }, h('button', { type: 'button', class: 'btn sm', text: 'Undo', title: 'Takes back the last change (say “undo” or press again for more)', onclick: () => api.undo() })));
    /* typing works too: handy without a microphone, or in a browser without speech recognition */
    const inp = h('input', { type: 'text', class: 'vc-type', dir: 'auto', placeholder: lang === 'ar' ? 'أو اكتب أمرًا…' : 'Or type a command…', 'aria-label': 'Type a command', value: st.text });
    inp.addEventListener('input', () => { st.text = inp.value; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) { const t = inp.value.trim(); st.text = ''; void handle(t); } });
    bar.append(inp);
  }
  function helpBox() {
    const rows = [
      ['Dictate', 'Click in any text box and press its mic (or Alt+M). Say “comma”, “full stop”, “new line”. Arabic boxes listen in Arabic: «فاصلة»، «نقطة»، «سطر جديد».'],
      ['Move around', '“Open the About page” · “Go to Colours” · “Open outline” · «افتح صفحة من نحن»'],
      ['Undo and more', '“Undo” · “Redo” · “Full page” · “Live preview” · “Publish” · «تراجع» · «انشر»'],
      ['Change things (AI)', '“Change the title to Print that sells” · “Turn off autoplay” · “Hide the third section” · “Translate the intro into Arabic” · «غيّر العنوان إلى…»'],
      ['Magic word', '“' + magicWords(S()).join('”, “') + '” gives the part you are on a new design at once (3 made, 1 picked, Undo takes it back). Add a level: ' + MAGIC_HELP.map(x => x[1].replace(/ \(.*\)$/, '').toLowerCase()).join(', ') + '. Change the word under Writing help → AI writer → Voice control.'],
      ['Safety', 'You see every change before it happens: say “yes” or “no”, or tap. Publish always asks. Undo and Site care → Backups and versions bring things back.'],
      ['Browsers', 'Chrome and Edge work best, Safari works, Firefox has no speech recognition (type the command instead). The browser’s own speech service turns your voice into text; nothing is stored.'],
    ];
    return h('div', { class: 'vc-help' }, ...rows.map(([t, d]) => h('p', {}, h('b', { text: t }), h('span', { dir: 'auto', text: d }))),
      h('p', { class: 'vc-note', text: 'Simple commands are free and unlimited. Changes planned by AI use one Write with AI request each (Writing help → AI writer shows today’s count).' }));
  }

  /* ---------- shortcuts and listeners ---------- */
  const onKey = e => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !S().enabled) return;
    if (e.code === 'KeyM' && box) { e.preventDefault(); toggleDictation(); }
    else if (e.code === 'KeyV') { e.preventDefault(); if (bar.hidden) openBar(true); else if (!cmdRec) startListening(st.phase === 'confirm'); }
    else return;
  };
  const onEsc = e => { if (e.key === 'Escape' && dict) { e.preventDefault(); stopDictation(); } };
  const onMove = () => place();
  document.addEventListener('focusin', onFocus); document.addEventListener('focusout', onBlur);
  document.addEventListener('keydown', onKey); document.addEventListener('keydown', onEsc);
  addEventListener('scroll', onMove, true); addEventListener('resize', onMove);
  const refresh = () => { const on = S().enabled; fab.hidden = !on; if (!on) { closeBar(); stopDictation(); mic.classList.remove('on'); } };
  refresh();
  const me = {
    refresh,
    open: () => openBar(true),
    stop() {
      stopDictation(); if (cmdRec) cmdRec.stop(); clearInterval(earTimer); if (ear) { ear.stop(); ear = null; }
      document.removeEventListener('focusin', onFocus); document.removeEventListener('focusout', onBlur);
      document.removeEventListener('keydown', onKey); document.removeEventListener('keydown', onEsc);
      removeEventListener('scroll', onMove, true); removeEventListener('resize', onMove);
      fab.remove(); bar.remove(); mic.remove(); heard.remove(); if (VOICE.me === me) VOICE.me = null;
    },
  };
  VOICE.me = me;
  return me;
}
const VOICE = { me: null };

/* ---------- Writing help → AI writer → Voice control ---------- */
export function voiceCard() {
  const v = voiceSettings(Store.draft);
  const support = h('p', { class: 'vc-support ' + (SR ? 'ok' : 'no'), html: SR
    ? '<i></i>This browser can hear you. The first time, it asks to use the microphone.'
    : '<i></i>This browser has no speech recognition. Use Chrome or Edge (Safari works too). Commands can still be typed in the Voice panel.' });
  const tryBtn = h('button', { type: 'button', class: 'btn sm', html: MIC + 'Try a command', onclick: () => VOICE.me && VOICE.me.open() });
  return card('Voice control',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Talk to the studio. A mic in the corner of every text box types what you say (English and Arabic), and the Voice button at the bottom left takes spoken commands: moving around, undo, publish, and changes planned by Write with AI. Every change is shown first and waits for your yes, and Publish always asks. It uses the browser’s free speech recognition; nothing is recorded or stored.' }),
    support,
    fieldsFor(v, [
      ['enabled', 'toggle', 'Voice control in the studio (mics on text boxes and the Voice button)'],
      ['commands', 'toggle', 'Commands that change things, planned by AI (one Write with AI request each; moving around, undo and publish are always free)'],
      ['confirm', 'select', 'Before a change', { options: CONFIRM_OPTIONS, preview: false }],
      ['speak', 'toggle', 'Read the answers aloud'],
      ['english', 'select', 'English voice', { options: ENGLISH_VOICES, preview: false }],
      ['magic', 'text', 'Magic word (one or more, with commas)', { placeholder: 'da vinci, دافنشي', hint: 'Say it while the live preview is open and the part you are on (the one you tapped in Edit on page, or the section in view) gets a new design at once: three are made, one is picked and swapped in, and Undo takes it back. Free, no AI. Add a level after the word: page, title, flow, carousel, pop-up, cards, buttons, block. Add a second spelling if the browser mishears it (for example “hoppa, hopper”). Stretching the word (“daviiinci”) is fine.' }],
      ['magicListen', 'toggle', 'Listen for the magic word while Edit on page is on (no need to press Voice)', { hint: 'The browser keeps the microphone on while Edit on page is on and the studio is on screen; the Voice button shows a dot. Off: press Voice (Alt+V) and say the word.' }],
      ['arabic', 'select', 'Arabic voice', { options: ARABIC_VOICES, preview: false, hint: 'Pick the accent you speak; all of them write Modern Standard Arabic.' }],
    ], () => VOICE.me && VOICE.me.refresh()),
    h('div', { class: 'ai-btns', style: 'justify-content:flex-start' }, tryBtn),
    h('p', { class: 'hint', html: 'Shortcuts: <b>Alt+M</b> dictates into the box you are in, <b>Alt+V</b> speaks a command, <b>Esc</b> stops dictation. ' + esc('Say "help" in the Voice panel for examples.') }));
}
