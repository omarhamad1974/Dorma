/* ================= LIBRARY → A VIDEO → SUBTITLES FROM SPEECH =================
   Makes written lines from what is said in an uploaded video, free, in this browser (transcribe.js), in English
   and Arabic; every line can be edited, timed, added or removed; .srt/.vtt files go out and come in.
   The lines show over the video on the site (subsite.js) and in Social videos (makerart.js). Rules: subtitles.js. */
import { h, mediaUrl } from './core';
import { Store } from './store';
import { card, toast, touch } from './admin';
import { askConfirm } from './confirmdlg';
import { attachSubs } from './subsite';
import { SUB_LANGS, SUB_MODELS, SUB_SIZES, SUB_LOOKS, SUB_PLACES, normSubs, cleanCues, missingIn, shortTime, readTime, toSrt, toVtt, parseSubs, importInto } from './subtitles';
import './subspanel.css';

const PAGE = 40;
/** What is running now, per video id: { stop, share, line } (kept while the card redraws). */
const JOBS = new Map();
const PREFS = { lang: 'ar', quality: 'better', both: true };
const STAGE = { sound: 'Reading the sound…', load: 'Getting the speech model (first time only)', listen: 'Listening and writing', loadTr: 'Getting the translation model (first time only)', translate: 'Writing the other language' };

const opts = (list, cur) => list.map(([v, l]) => h('option', { value: v, text: l, selected: v === cur }));
function save(fileName, text) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })), download: fileName });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const baseName = m => String((m.path || m.label || 'video').toString()).split('/').pop().replace(/\.[a-z0-9]+$/i, '').replace(/[^\w؀-ۿ-]+/g, '-') || 'video';

/** The card in a Library video's details. Only for uploaded videos (YouTube and Vimeo have their own captions). */
export function subtitlesCard(m) {
  const D = Store.draft, url = mediaUrl(m), langs = (D.site && D.site.languages) === 'ar' ? ['ar'] : (D.site && D.site.languages) === 'both' ? ['en', 'ar'] : ['en'];
  const body = h('div', { class: 'subs-card' }), add = (...xs) => body.append(...xs.filter(Boolean));
  let S = normSubs(m.subs) || normSubs({ lang: PREFS.lang === 'en' ? 'en' : 'ar', cues: [] });
  let showLang = langs.includes(S.lang) ? S.lang : langs[0], shown = PAGE, undo = null, off = () => {};
  const keep = () => { const kept = cleanCues(S.cues); if (kept.length) m.subs = { ...S, cues: kept }; else delete m.subs; touch(); };
  const vid = h('video', { src: url, controls: true, playsinline: true, preload: 'metadata', muted: true, crossorigin: 'anonymous' });
  const stage = h('div', { class: 'subs-prev' }, vid);
  const reattach = () => { off(); off = attachSubs(vid, S, showLang, { force: true }); };

  const draw = () => {
    body.textContent = '';
    reattach();
    const job = JOBS.get(m.id);
    /* --- make them --- */
    const langSel = h('select', { 'aria-label': 'Spoken language' }, ...opts(SUB_LANGS, PREFS.lang));
    const qSel = h('select', { 'aria-label': 'Accuracy' }, ...opts(Object.entries(SUB_MODELS).map(([k, x]) => [k, x.label + ' · about ' + x.mb + ' MB once']), PREFS.quality));
    const both = h('input', { type: 'checkbox', checked: PREFS.both });
    langSel.onchange = () => { PREFS.lang = langSel.value; }; qSel.onchange = () => { PREFS.quality = qSel.value; }; both.onchange = () => { PREFS.both = both.checked; };
    const go = h('button', { class: 'btn sm primary', type: 'button', text: S.cues.length ? 'Make them again' : 'Make subtitles', disabled: !!job });
    go.onclick = () => { if (S.cues.length) askConfirm({ msg: 'Replace the ' + S.cues.length + ' lines you have with new ones? You can undo it.', yes: () => make(), yesLabel: 'Replace', noLabel: 'Keep mine' }); else make(); };
    const bar = h('div', { class: 'subs-bar' }, h('i', { style: 'width:' + Math.round((job ? job.share : 0) * 100) + '%' }));
    const status = h('p', { class: 'hint subs-status', role: 'status', text: job ? job.line : '' });
    const stop = job ? h('button', { class: 'btn sm', type: 'button', text: 'Stop', onclick: () => { job.signal.aborted = true; status.textContent = 'Stopping after this piece…'; } }) : null;
    add(
      h('p', { class: 'adm-intro', style: 'margin:0', text: 'Writes what is said in this video, with times, in English and Arabic. It is free: it runs in this browser on your computer, nothing is sent to an AI service and no tokens are used. The first time, the browser downloads the speech model once (keep this tab open); after that it is quick to start. Long videos take a while: about as long as the video, or more on older computers.' }),
      h('div', { class: 'fields' },
        h('div', { class: 'field' }, h('label', { text: 'Language spoken in the video' }), langSel),
        h('div', { class: 'field' }, h('label', { text: 'Accuracy' }), qSel),
        h('div', { class: 'field wide' }, h('label', { class: 'toggle' }, both, 'Also write the other language (free translation in the browser; check it before you publish)'))),
      h('div', { class: 'subs-row' }, go, stop, undo ? h('button', { class: 'btn sm', type: 'button', text: 'Undo', onclick: () => { S = undo; undo = null; keep(); draw(); toast('Back to the lines you had.'); } }) : null),
      job ? h('div', {}, bar, status) : null);
    if (job) { job.bar = bar; job.status = status; }

    /* --- preview + lines --- */
    add(stage);
    if (langs.length > 1) add(h('div', { class: 'chips' }, ...langs.map(l => h('button', { type: 'button', class: 'chip' + (showLang === l ? ' on' : ''), text: l === 'ar' ? 'Preview in العربية' : 'Preview in English', onclick: () => { showLang = l; draw(); } }))));
    if (!S.cues.length) { add(h('p', { class: 'hint', text: 'No lines yet. Make them from the speech, add one by hand at the playing time, or upload a subtitle file (.srt or .vtt).' })); }
    const other = S.lang === 'ar' ? 'en' : 'ar', miss = missingIn(S.cues, other);
    if (S.cues.length && miss && !job) add(h('div', { class: 'subs-row' }, h('button', { class: 'btn sm', type: 'button', text: 'Write the missing ' + (other === 'ar' ? 'Arabic' : 'English') + ' (' + miss + (miss === 1 ? ' line)' : ' lines)'), onclick: () => translateNow() })));
    const list = h('div', { class: 'subs-lines' });
    S.cues.slice(0, shown).forEach((c, i) => list.append(lineRow(c, i)));
    add(list);
    if (S.cues.length > shown) add(h('button', { class: 'btn sm', type: 'button', text: 'Show ' + Math.min(PAGE, S.cues.length - shown) + ' more lines', onclick: () => { shown += PAGE; draw(); } }));
    add(h('div', { class: 'subs-row' }, h('button', { class: 'btn sm', type: 'button', text: '＋ Add a line at the playing time', onclick: () => {
      const t = Math.round((vid.currentTime || 0) * 10) / 10; S.cues.push({ s: t, e: t + 2.5, en: '', ar: '' }); S.cues.sort((a, b) => a.s - b.s);
      shown = Math.max(shown, S.cues.length); draw(); } })));

    /* --- look on the site --- */
    if (S.cues.length) {
      const sel = (key, label, list2) => { const s = h('select', {}, ...opts(list2, S[key])); s.onchange = () => { S[key] = s.value; keep(); reattach(); }; return h('div', { class: 'field' }, h('label', { text: label }), s); };
      const show = h('input', { type: 'checkbox', checked: S.show }); show.onchange = () => { S.show = show.checked; keep(); };
      add(h('h3', { class: 'subs-h', text: 'How they look' }), h('div', { class: 'fields' },
        h('div', { class: 'field wide' }, h('label', { class: 'toggle' }, show, 'Show them over this video on the site (in the visitor\'s language)')),
        sel('size', 'Size', SUB_SIZES), sel('look', 'Look', SUB_LOOKS), sel('at', 'Where', SUB_PLACES)),
        h('p', { class: 'hint', style: 'margin:0', text: 'Social videos show them too when this video is a slide (Social → Video maker → 2. Look).' }));
    }

    /* --- files --- */
    const upLang = h('select', { 'aria-label': 'Language of the file' }, ...opts([['en', 'English'], ['ar', 'Arabic']], S.lang));
    const file = h('input', { type: 'file', accept: '.srt,.vtt,text/vtt', hidden: true });
    file.onchange = async () => { const f = file.files && file.files[0]; file.value = ''; if (!f) return; const p = parseSubs(await f.text());
      if (!p.length) { toast('No timed lines found in that file.'); return; }
      undo = JSON.parse(JSON.stringify(S)); if (!S.cues.length) S.lang = upLang.value; S.cues = importInto(S.cues, p, upLang.value); keep(); draw(); toast(p.length + ' lines read.'); };
    add(h('h3', { class: 'subs-h', text: 'Subtitle files' }), h('div', { class: 'subs-row' },
      S.cues.length ? h('button', { class: 'btn sm', type: 'button', text: 'Download English .srt', onclick: () => save(baseName(m) + '.en.srt', toSrt(S.cues, 'en', S.lang)) }) : null,
      S.cues.length ? h('button', { class: 'btn sm', type: 'button', text: 'Download Arabic .srt', onclick: () => save(baseName(m) + '.ar.srt', toSrt(S.cues, 'ar', S.lang)) }) : null,
      S.cues.length ? h('button', { class: 'btn sm', type: 'button', text: '.vtt (' + (showLang === 'ar' ? 'Arabic' : 'English') + ')', title: 'WebVTT, for YouTube or other players', onclick: () => save(baseName(m) + '.' + showLang + '.vtt', toVtt(S.cues, showLang, S.lang)) }) : null),
      h('div', { class: 'subs-row' }, upLang, file, h('button', { class: 'btn sm', type: 'button', text: 'Upload a .srt or .vtt file', onclick: () => file.click() })),
      S.cues.length ? h('div', { class: 'subs-row' }, h('button', { class: 'btn danger sm', type: 'button', text: 'Delete all subtitles', onclick: () => askConfirm({ msg: 'Delete all ' + S.cues.length + ' subtitle lines of this video?', yes: () => { undo = JSON.parse(JSON.stringify(S)); S.cues = []; keep(); draw(); }, yesLabel: 'Delete' }) })) : null);
  };

  /* one line: times, English, Arabic, play from here, remove */
  function lineRow(c, i) {
    const t = (key) => { const inp = h('input', { type: 'text', class: 'mono subs-t', value: shortTime(c[key]), 'aria-label': key === 's' ? 'Starts at' : 'Ends at' });
      inp.onchange = () => { const v = readTime(inp.value); if (Number.isFinite(v)) { c[key] = v; if (c.e <= c.s) c.e = c.s + .5; keep(); } inp.value = shortTime(c[key]); off.redraw && off.redraw(); }; return inp; };
    const box = (lang) => { const ta = h('textarea', { rows: 2, dir: lang === 'ar' ? 'rtl' : 'ltr', lang, placeholder: lang === 'ar' ? 'بالعربية' : 'In English', 'aria-label': lang === 'ar' ? 'Arabic' : 'English' });
      ta.value = c[lang] || ''; ta.oninput = () => { c[lang] = ta.value; off.redraw && off.redraw(); }; ta.onchange = () => keep(); return ta; };
    return h('div', { class: 'subs-line' },
      h('div', { class: 'subs-times' }, h('span', { class: 'mono subs-n', text: String(i + 1) }), t('s'), h('span', { text: '–' }), t('e'),
        h('button', { class: 'btn sm', type: 'button', text: '▶', title: 'Play from here', onclick: () => { try { vid.currentTime = c.s; vid.play(); } catch { /* not ready */ } } }),
        h('button', { class: 'btn sm', type: 'button', text: '✕', title: 'Remove this line', onclick: () => askConfirm({ msg: 'Remove line ' + (i + 1) + '?', yes: () => { S.cues.splice(S.cues.indexOf(c), 1); keep(); draw(); } }) })),
      box('en'), box('ar'));
  }

  async function run(fn) {
    const job = { signal: { aborted: false }, share: 0, line: STAGE.sound, bar: null, status: null };
    JOBS.set(m.id, job); draw();
    const onStep = ({ stage: st, share }) => { job.share = share || 0; job.line = (STAGE[st] || '') + (share != null && st !== 'sound' ? ' · ' + Math.round(share * 100) + '%' : '');
      if (job.bar) job.bar.firstChild.style.width = Math.round(job.share * 100) + '%'; if (job.status) job.status.textContent = job.line; };
    try { await fn(onStep, job.signal); }
    catch (e) { console.error('subtitles', e); toast(String(e && e.message || e).slice(0, 160) || 'It did not work.'); }
    finally { JOBS.delete(m.id); if (body.isConnected) draw(); }
  }
  async function make() {
    if (!url) { toast('This video has no file to listen to.'); return; }
    await run(async (onStep, signal) => {
      const T = await import('./transcribe');
      const r = await T.transcribe(url, { lang: PREFS.lang, quality: PREFS.quality, onStep, signal });
      if (!r.cues.length) { toast(r.stopped ? 'Stopped before any words were written.' : 'No speech was heard in this video.'); return; }
      undo = JSON.parse(JSON.stringify(S)); S = { ...S, lang: r.lang, cues: r.cues, made: new Date().toISOString() }; keep(); if (langs.includes(S.lang)) showLang = S.lang;
      if (PREFS.both && !signal.aborted) await T.translateCues(S.cues, S.lang, { onStep, signal });
      keep(); toast(S.cues.length + ' lines written' + (r.stopped ? ' (stopped early)' : '') + '. Read them through and fix any words.');
    });
  }
  async function translateNow() {
    await run(async (onStep, signal) => { const T = await import('./transcribe'); const n = await T.translateCues(S.cues, S.lang, { onStep, signal }); keep(); toast(n + ' lines translated. Check them before you publish.'); });
  }

  draw();
  return card('Subtitles from speech', body);
}
