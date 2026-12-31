/* ================= STUDIO › PRINT PRICES › SAY THE JOB =================
   The Speak card at the top of Price a job. Press it once and say the job; it asks aloud for what is missing, one question
   at a time, then reads the job and its price back. Every answer can be tapped or typed too. What was said is read by
   printvoice.js (no AI); the browser's own speech service turns the voice into text and never sees the costs.
   What it needs from the panel: costs(), job() and use(job), which puts the job in the boxes. */
import './printvoice.css';
import { h } from './core';
import { Store } from './store';
import { listen, voiceSupported, ERR, LANG_KEY, MIC } from './voice';
import { voiceSettings, speechLang, isNo, ARABIC_VOICES } from './voicemodel';
import { newTalk, talkAbout, hear, nextQuestion, choose, priceTalk, sayJob, sayPrice } from './printvoice';

const get = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const QUIET = 'dorma.printVoiceQuiet', ACCENT = 'dorma.printVoiceArabic';
const T = { en: { idle: 'Say the job', listening: 'Listening…', stop: 'Stop', answer: 'Answer', change: 'Change or say a new job', heard: 'You said', again: 'I did not get that.', hold: 'Such as: 500 A5 flyers, both sides, gloss 150, matte lamination.', type: 'Or type it here', go: 'Go', tap: 'Press the microphone to answer.', fresh: 'New job' },
  ar: { idle: 'قول الشغلانة', listening: 'سامعك…', stop: 'إيقاف', answer: 'جاوب', change: 'غيّر حاجة أو قول شغلانة جديدة', heard: 'سمعت', again: 'مفهمتش، قول تاني.', hold: 'مثلا: خمسمية فلاير A5 وشين كوشيه لامع ١٥٠ سلوفان مط.', type: 'أو اكتبها هنا', go: 'تمام', tap: 'دوس على الميكروفون وجاوب.', fresh: 'شغلانة جديدة' } };
/** The Arabic accent to listen for: chosen here, else Egyptian when this device is on Cairo time, else the studio's own setting. */
const accent = () => { const own = get(ACCENT); if (own) return own; let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* not known */ } return zone === 'Africa/Cairo' ? 'ar-EG' : speechLang('ar', voiceSettings(Store.draft)); };

/** @param {{ costs: () => any, job: () => any, use: (job: any) => void }} o → { el, stop, edited, fresh } */
export function printVoice({ costs, job, use }) {
  let lang = get(LANG_KEY) === 'ar' ? 'ar' : 'en', quiet = get(QUIET) === '1', talk = newTalk(), q = null, last = '', note = '', price = null, rec = null, live = '', turn = 0, started = false;
  const el = h('section', { class: 'card-a pv', 'aria-label': 'Price a job by voice' });
  const code = () => (lang === 'ar' ? accent() : speechLang('en', voiceSettings(Store.draft)));

  /* ---------- speaking and listening take turns ---------- */
  const hush = () => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); };
  const stop = () => { turn++; hush(); const r = rec; rec = null; live = ''; if (r) r.stop(); if (el.isConnected) draw(); };
  function aloud(text, then) {
    const mine = ++turn, next = () => { if (mine !== turn) return; turn++; if (then && el.isConnected) setTimeout(then, 120); };
    if (quiet || typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') { if (then) next(); return; }
    try {
      const u = new SpeechSynthesisUtterance(text); u.lang = code(); const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-') === u.lang) || speechSynthesis.getVoices().find((x) => x.lang.slice(0, 2) === lang); if (v) u.voice = v;
      u.onend = next; u.onerror = next; speechSynthesis.cancel(); speechSynthesis.speak(u);
      setTimeout(() => { if (mine === turn && !speechSynthesis.speaking) next(); }, 1500); // no voice for this language: the question is on the screen
      setTimeout(next, 4000 + text.length * 130); // some phones never say that they finished
    } catch { next(); }
  }
  function ear() {
    if (!el.isConnected) return; hush(); turn++; note = ''; live = ''; let said = '', wrong = '', me = null;
    me = listen({ lang: code(), onInterim: (t) => { if (rec !== me) return; live = t; const p = el.querySelector('.pv-live'); if (p) p.textContent = said + ' ' + t; }, onFinal: (t) => { said += ' ' + t; },
      onError: (e) => { wrong = e; }, onEnd: () => { if (rec !== me && rec !== null) return; const mine = rec === me && !!me; rec = null; if (!el.isConnected || (!mine && !wrong)) return;
        if (wrong) note = started && /not-allowed|start/.test(wrong) ? T[lang].tap : ERR[wrong] || 'The microphone did not start. Try again.'; else if (said.trim()) { started = true; read(said.trim()); return; } else if (q) note = T[lang].tap;
        draw(); } });
    rec = me; draw();
  }
  const press = () => { if (rec) { stop(); return; } hush(); if (!started && !quiet && typeof speechSynthesis !== 'undefined') { try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch { /* no voice */ } } ear(); };

  /* ---------- one turn of the talk ---------- */
  function read(said, typed = false) {
    last = said; if (!q && !typed && isNo(said)) { price = null; draw(); return; }
    /* "make it a thousand" about the job already in the boxes */
    if (!talk.kind && !talk.raw && /^\s*(make|change|instead|without|remove|خلي|غير|غيّر|بدون|من غير|شيل)/i.test(said)) talk = talkAbout(costs(), job());
    const r = hear(costs(), talk, said, q ? q.slot : price ? 'price' : ''); after(r.again, typed);
  }
  function after(again, typed) {
    const C = costs(), had = el.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') || 'mic' : ''; q = nextQuestion(C, talk); if (talk.kind) { price = priceTalk(C, talk); use(talk.job); } else price = null;
    if (q) price = null; draw(had);
    const words = q ? (again ? T[lang].again + ' ' : '') + q.say[lang] : again ? T[lang].again : sayJob(C, talk, lang) + '. ' + sayPrice(price, lang);
    aloud(words, q && !typed && talk.misses < 2 && voiceSupported() ? ear : null); // after two misses it waits for a press
  }
  const fresh = () => { stop(); talk = newTalk(); q = null; price = null; last = ''; note = ''; draw(); };

  /* ---------- the card ---------- */
  function draw(had = '') {
    const w = T[lang], C = costs(), focus = el.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : had, typedNow = (el.querySelector('.pv-type input') || {}).value || ''; el.textContent = ''; el.dir = lang === 'ar' ? 'rtl' : 'ltr'; el.lang = lang;
    const mic = voiceSupported() ? h('button', { type: 'button', class: 'pv-mic' + (rec ? ' live' : ''), 'data-k': 'mic', 'aria-pressed': String(!!rec), onclick: press }, h('span', { class: 'pv-ic', html: MIC }), h('b', { text: rec ? w.stop : q ? w.answer : price ? w.change : w.idle })) : null;
    const langs = h('div', { class: 'pv-langs', role: 'group', 'aria-label': 'Language you speak' }, ...[['en', 'English'], ['ar', 'عربي']].map(([k, l]) => h('button', { type: 'button', class: 'btn sm' + (lang === k ? ' on' : ''), 'data-k': k, lang: k, 'aria-pressed': String(lang === k), text: l, onclick: () => { if (lang === k) return; stop(); lang = k; keep(LANG_KEY, k); note = ''; draw(); } })));
    el.append(h('div', { class: 'pv-top' }, mic, langs));
    if (rec) el.append(h('p', { class: 'pv-live', 'aria-hidden': 'true', text: live || w.listening }));
    else if (last) el.append(h('p', { class: 'hint pv-said' }, w.heard + ': ', h('q', { text: last })));
    else el.append(h('p', { class: 'hint', text: w.hold }));
    if (note) el.append(h('p', { class: 'ai-warn', role: 'status', text: note })); if (!voiceSupported()) el.append(h('p', { class: 'hint', dir: 'ltr', lang: 'en', text: 'This browser can\'t listen. Use Chrome or Safari to speak, or type the job.' }));
    const line = sayJob(C, talk, lang); if (line) el.append(h('p', { class: 'pv-job', text: line }));
    if (q) el.append(h('div', { class: 'pv-ask' }, h('p', { class: 'pv-q', role: 'status', text: (talk.misses ? w.again + ' ' : '') + q.say[lang] }), h('div', { class: 'pv-opts' }, ...q.options.map((o, i) => h('button', { type: 'button', class: 'btn sm', 'data-k': 'o' + i, text: o.label[lang], onclick: () => { const was = !!rec || started; stop(); choose(costs(), talk, q.slot, o.value); last = o.label[lang]; after(false, !was); } })))));
    else if (price) el.append(h('p', { class: 'pv-price', role: 'status', text: (talk.misses ? w.again + ' ' : '') + sayPrice(price, lang) }));
    const box = h('input', { type: 'text', 'data-k': 'type', 'aria-label': w.type, placeholder: w.type, autocomplete: 'off', value: typedNow });
    const send = () => { const v = box.value.trim(); if (!v) return; box.value = ''; stop(); read(v, true); };
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    el.append(h('div', { class: 'pv-type' }, box, h('button', { type: 'button', class: 'btn sm', 'data-k': 'go', text: w.go, onclick: send }), talk.kind || talk.raw ? h('button', { type: 'button', class: 'btn sm', 'data-k': 'new', text: w.fresh, onclick: fresh }) : null));
    const say = h('input', { type: 'checkbox', 'data-k': 'loud' }); say.checked = !quiet; say.addEventListener('change', () => { quiet = !say.checked; keep(QUIET, quiet ? '1' : ''); if (quiet) hush(); });
    const acc = h('select', { 'data-k': 'accent', 'aria-label': 'Arabic accent' }, ...ARABIC_VOICES.map(([k, l]) => h('option', { value: k, text: l }))); acc.value = accent(); acc.addEventListener('change', () => { keep(ACCENT, acc.value); });
    el.append(h('div', { class: 'pv-set', dir: 'ltr', lang: 'en' }, h('label', { class: 'toggle' }, say, 'Say questions and prices aloud'), lang === 'ar' ? h('label', { class: 'pv-acc' }, 'Accent it listens for ', acc) : null));
    if (focus) { const f = /** @type {HTMLElement|null} */ (el.querySelector('[data-k="' + focus + '"]') || el.querySelector('[data-k="mic"]')); if (f) f.focus({ preventScroll: true }); }
  }
  draw();
  /** A box under the card was changed by hand: the talk goes on from there. */
  const edited = () => { if (!talk.kind) return; const old = talk; talk = talkAbout(costs(), job()); if (old.kind === talk.kind) { talk.known = { ...old.known }; if (talk.job.paper === old.job.paper) talk.papers = old.papers; if (talk.job.coverPaper === old.job.coverPaper) talk.covers = old.covers; } q = nextQuestion(costs(), talk); price = q ? null : priceTalk(costs(), { ...talk, papers: [], covers: [] }); if (!rec) draw(); };
  return { el, stop, edited, fresh };
}
