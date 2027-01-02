/* ================= STUDIO › WRITING HELP › MISSING TEXTS › SERVICES =================
   Each service's own texts in one place, in English and Arabic:
     Name (c.label), Short name (c.short, optional), Short description (c.text), Detailed description (c.desc).
   1. How they are written: a line naming the word ranges, with a link to Writing help → AI writer → Lengths and style
      (lengthspanel.js), where the English and Arabic ranges (cfg.ai.lengths), the style, the note for every service and
      general knowledge (cfg.ai.svcWrite) are set for every service writer.
   2. Write everything missing: the Write every service run (svcrefsui.js) for the gaps only, with its check list and
      Undo. Words already written are kept; only the empty language is filled.
   3. One card per service: write or correct each text right here; "Write with AI" fills one text (the Arabic is
      translated when the English is there, otherwise both are written from the service's reference); "Again" writes
      that one text again with an optional note ("shorter", "warmer"…); Undo puts it back. "Go there" opens the
      service in Services and categories.
   The state of each text comes from servicecheck.js (the same check as "Check every service's texts"). */
import { knows } from './aiknow';
import { h, clone } from './core';
import { Store, callFunction } from './store';
import { card, toast, touch, openPanel, Admin, expandable } from './admin';
import { checkAi, aiEnabled, tuneBlock } from './ai';
import { STATUS_TEXT } from './aitext';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { serviceCheck, pairOf } from './servicecheck';
import { serviceRequest, writePlan, refStatus, KEY } from './svcrefs';
import { writeServices, svcPrefs, writeCard, refBadge, refEditor, refLine } from './svcrefsui';
import { serviceCheckCard } from './servicecheckpanel';
import { translateOne } from './missingai';
import { wordCount, partWords, PARTS } from './svctexts';
import { lengthsLink } from './lengthspanel';
import { rangeText, lengthLine, textLengths } from './ailengths';

const UI = { filter: 'gaps', q: '', open: new Set() };
const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8z"/></svg>';
const arabicSite = () => { const l = Store.draft && Store.draft.site && Store.draft.site.languages; return l === 'both' || l === 'ar'; };

/** The settings every service writer uses (cfg.ai.svcWrite): style, general knowledge, note. The lengths are in cfg.ai.lengths (ailengths.js). */
export function svcStyle(D) {
  const P = svcPrefs();
  return { tune: clone(P.style || (D.ai && D.ai.style) || {}), general: knows(D.ai, 'service'), note: P.note || '' };
}

export function servicesView(body, redrawAll) {
  const D = Store.draft, two = arabicSite();
  body.append(settingsCard(), allCard(D, redrawAll));
  const rows = serviceCheck(D);
  if (!rows.length) { body.append(h('div', { class: 'miss-done' }, h('b', { text: 'There are no services yet.' }), h('span', { text: ' Make your services tree under Pages and content → Services and categories.' }), h('button', { class: 'btn sm', type: 'button', text: 'Open Services and categories', onclick: () => openPanel('categories') }))); return; }
  const byId = new Map((D.categories || []).filter((c) => c && c.id).map((c) => [c.id, c]));
  const list = h('div', { class: 'st-list' });
  const refOf = (id) => refStatus(D).find((x) => x.id === id);
  const noRef = new Set(refStatus(D).filter((x) => x.state === 'none' && !x.hidden).map((x) => x.id));
  const gapsOf = (r) => r.missingEn.length + r.missingAr.length;
  const search = h('input', { type: 'search', class: 'st-search', placeholder: 'Find a service', value: UI.q, 'aria-label': 'Find a service' });
  search.addEventListener('input', () => { UI.q = search.value; draw(); });
  const chips = h('div', { class: 'lib-kinds', role: 'group', 'aria-label': 'Show' });
  function draw() {
    const q = UI.q.trim().toLowerCase();
    const shown = rows.filter((r) => !r.off && (UI.filter === 'all' || (UI.filter === 'noref' ? noRef.has(r.id) : gapsOf(r))) && (!q || (r.en + ' ' + r.ar).toLowerCase().includes(q)));
    chips.replaceChildren(...[['gaps', 'Something missing', rows.filter((r) => !r.off && gapsOf(r)).length], ['noref', 'Missing reference', rows.filter((r) => !r.off && noRef.has(r.id)).length], ['all', 'Every service', rows.filter((r) => !r.off).length]].map(([v, l, n]) =>
      h('button', { type: 'button', class: 'chip' + (UI.filter === v ? ' on' : ''), 'aria-pressed': UI.filter === v ? 'true' : 'false', text: l + ' (' + n + ')', onclick: () => { UI.filter = v; draw(); } })));
    list.replaceChildren(...(shown.length ? shown.map((r) => serviceCard(D, byId.get(r.id), r, two, refOf)) : [h('div', { class: 'miss-done' }, h('b', { text: UI.q.trim() ? 'No service matches.' : UI.filter === 'gaps' ? 'Every service has its texts.' : UI.filter === 'noref' ? 'Every service has a reference.' : 'No service matches.' }))]));
  }
  body.append(h('div', { class: 'lib-filters lc-filters' }, chips, search), list);
  draw();
  /* the old "Check every service's texts" table and "Write every service" now live here only (21 Dec, Omar) */
  const fold = (title, inner) => { const d = h('details', { class: 'st-more' }, h('summary', { text: title })); if (inner) d.append(inner); return d; };
  const table = serviceCheckCard(D, null, redrawAll);
  if (table) body.append(fold('Table of every service: where each text shows, download as CSV, Fill the gaps', table));
  body.append(fold('Write several services again (pick services, rewrite their texts)', writeCard(redrawAll)));
}

/* ---------- 1. how they are written: in Writing help → AI writer → Lengths and style ---------- */
function settingsCard() {
  return lengthsLink(['brief', 'desc']);
}

/* ---------- 2. write everything missing ---------- */
function allCard(D, redrawAll) {
  const P = svcPrefs();
  const out = h('div', { class: 'sr-run' });
  const parts = ['brief', 'desc', 'nameAr', ...(P.parts.includes('short') ? ['short'] : [])];
  const plan = () => writePlan(D, { parts, only: 'empty', which: 'all', arabic: arabicSite() });
  const n = plan().length;
  const go = h('button', { class: 'btn primary', type: 'button', html: SPARK + '<span>Write everything missing</span>', disabled: !n || null, onclick: () => {
    const S = svcStyle(D);
    const prev = P.only; P.only = 'empty';
    writeServices(plan(), out, { note: S.note, tune: S.tune, general: S.general }, () => { P.only = prev; redrawAll(); });
  } });
  return card(h('span', { class: 'grow' }, 'Services: write everything missing'),
    h('p', { class: 'hint', text: n ? n + (n === 1 ? ' service has' : ' services have') + ' a short or detailed description (or an Arabic name) missing. One AI request per service, about 8 seconds apart. You check them all before they go in, and words already written stay as they are.' : 'Every service has its short and detailed description' + (arabicSite() ? ' in English and Arabic.' : '.') }),
    h('div', { class: 'ai-row' }, go), out);
}

/* ---------- 3. one card per service ---------- */
function serviceCard(D, c, r, two, refOf) {
  const gaps = r.missingEn.length + r.missingAr.length;
  const det = h('details', { class: 'st-svc' + (gaps ? ' has-gaps' : '') });
  det.open = UI.open.has(c.id);
  let built = false;
  const refMark = h('span', { class: 'st-ref' }), markRef = () => { const x = refOf(c.id); refMark.replaceChildren(...(x && x.state === 'none' ? [refBadge(x)] : [])); };
  markRef();
  const parts = () => [refPart(D, c, refOf, markRef), ...PARTS.map((p) => partRow(D, c, p, two))];
  det.addEventListener('toggle', () => { if (det.open) UI.open.add(c.id); else UI.open.delete(c.id); if (det.open && !built) { built = true; det.append(...parts()); } });
  det.append(h('summary', {}, h('span', { class: 'st-name' }, h('b', { text: '\u00a0'.repeat(r.depth * 2) + r.en }), r.ar ? ' · ' : null, r.ar ? h('span', { dir: 'rtl', lang: 'ar', text: r.ar }) : null),
    c.wrote ? h('span', { class: 'miss-badge lv-warn', text: 'Needs an update', title: 'A fact of this service changed after its texts were written' }) : null,
    gaps ? h('span', { class: 'miss-badge st-missing', text: gaps + (gaps === 1 ? ' text missing' : ' texts missing') }) : h('span', { class: 'miss-badge st-ok', text: 'Complete' }), refMark,
    h('button', { class: 'btn sm', type: 'button', text: 'Go there', title: 'Opens this service in Services and categories', onclick: (e) => { e.preventDefault(); goToService(c, 'text'); } })));
  if (det.open) { built = true; det.append(...parts()); }
  return det;
}

/** The service's writing reference (svcrefs.js), written right here; open when it is the thing being looked for. */
function refPart(D, c, refOf, onChange) {
  const line = h('small', { class: 'hint' }), mark = h('span', {});
  const paint = () => { const x = refOf(c.id); mark.replaceChildren(refBadge(x)); line.textContent = refLine(D, x); };
  const det = h('details', { class: 'st-part st-refpart' }, h('summary', {}, h('b', { text: 'Reference for the AI' }), mark, line));
  let made = false;
  const fill = () => { if (!made) { made = true; det.append(refEditor(c, () => { paint(); onChange(); })); } };
  det.addEventListener('toggle', () => { if (det.open) fill(); });
  paint(); if (UI.filter === 'noref') { det.open = true; fill(); }
  return det;
}

function goToService(c, key) {
  openPanel('categories');
  setTimeout(() => { if (Admin.revealService) Admin.revealService(c.id); }, 150);
}

function partRow(D, c, part, two) {
  const key = part.key;
  const row = h('div', { class: 'st-part' });
  const get = () => pairOf(c[key] ?? (key === 'label' ? c.id : ''));
  const set = (l, v) => { const cur = get(); const nv = { ...cur, [l]: v }; c[key] = key === 'label' || two || nv.ar ? nv : nv.en; touch(); };
  const range = (l) => partWords(part.key, D.ai, l);
  const lens = textLengths(D.ai), lpart = key === 'text' ? 'brief' : key === 'desc' ? 'desc' : '';
  const boxes = {};
  const counter = (l) => h('small', { class: 'st-count' });
  const box = (l) => {
    const long = part.long;
    const el = long ? h('textarea', { rows: key === 'desc' ? 6 : 3, dir: l === 'ar' ? 'rtl' : 'ltr', lang: l }) : h('input', { type: 'text', dir: l === 'ar' ? 'rtl' : 'ltr', lang: l });
    el.value = get()[l]; el.placeholder = l === 'ar' ? 'اكتب النص العربي هنا' : 'Write the English here';
    el.setAttribute('aria-label', part.label + (l === 'ar' ? ' in Arabic' : ' in English'));
    const cnt = counter(l);
    const rg = range(l);
    const upd = () => { const n = wordCount(el.value); cnt.textContent = rg && el.value.trim() ? n + ' words (aim ' + rangeText(rg) + ')' : ''; cnt.classList.toggle('off', !!(rg && n && (n < rg[0] * 0.8 || n > rg[1] * 1.2))); };
    el.addEventListener('input', () => { set(l, el.value); upd(); state(); });
    boxes[l] = { el, upd }; upd();
    return h('div', { class: 'lc-col' }, h('small', { class: 'mono', text: l === 'ar' ? 'العربية' : 'English' }), long ? expandable(el, c.id + ' › ' + part.label, {}) : el, cnt);
  };
  const badge = h('span', { class: 'miss-badge' });
  const state = () => {
    const v = get(), en = !!v.en.trim(), ar = !!v.ar.trim(), done = en && (!two || ar);
    badge.className = 'miss-badge ' + (done ? 'st-ok' : en || ar ? 'st-empty' : 'st-missing');
    badge.textContent = done ? 'Done' : !en && !ar ? (part.optional ? 'Empty (optional)' : 'Empty') : !en ? 'No English yet' : 'No Arabic yet';
    aiBtn.querySelector('span').textContent = done ? 'Again' : 'Write with AI';
  };
  const aiLine = h('div', { class: 'lc-ai', hidden: true });
  let before = null, mark = null; // the text, and its "Needs an update" mark, as they were
  const aiBtn = h('button', { class: 'btn sm lc-aibtn', type: 'button', html: SPARK + '<span>Write with AI</span>', onclick: () => runAi('') });
  async function runAi(note) {
    if (!aiEnabled()) { toast('Write with AI is switched off. Switch it on in Writing help → AI writer.'); return; }
    const cur = get(), again = !!(cur.en.trim() && (!two || cur.ar.trim())) || !!note;
    if (before === null) { before = clone(c[key] ?? null); mark = c.wrote ? clone(c.wrote) : null; }
    aiBtn.disabled = true; aiLine.hidden = false; aiLine.replaceChildren(h('span', { class: 'ai-note', text: 'Writing…' }));
    const got = await writePart(D, c, part, { again, note, two });
    aiBtn.disabled = false;
    if (got.why && !got.en && !got.ar) { aiLine.replaceChildren(h('span', { class: 'ai-warn', text: got.why })); return; }
    ['en', 'ar'].forEach((l) => { if (got[l] && boxes[l]) { boxes[l].el.value = got[l]; set(l, got[l]); boxes[l].upd(); } });
    state();
    const noteIn = h('input', { type: 'text', class: 'lc-note', placeholder: 'What to change (optional): shorter, warmer, mention finishes…', 'aria-label': 'What to change next time' });
    aiLine.replaceChildren(h('span', { class: 'ai-note', text: (got.gap ? 'Written. Fill in the [To be supplied] part yourself.' : 'Written by AI. Check it, then edit it if you like.') + (got.why ? ' ' + got.why : '') }),
      h('div', { class: 'lc-ai-acts' }, noteIn,
        h('button', { class: 'btn sm', type: 'button', text: 'Again', title: 'Writes this text again, with your note', onclick: () => runAi(noteIn.value.trim() || 'Write it differently.') }),
        h('button', { class: 'btn sm', type: 'button', text: 'Undo', title: 'Puts this text back as it was', onclick: () => {
          if (before == null) delete c[key]; else c[key] = clone(before); before = null; if (mark) c.wrote = mark; touch();
          const v = get(); ['en', 'ar'].forEach((l) => { if (boxes[l]) { boxes[l].el.value = v[l]; boxes[l].upd(); } }); state(); aiLine.hidden = true; } })));
  }
  const cols = h('div', { class: 'lc-pair' + (two && key !== 'label' ? '' : key === 'label' ? '' : ' one') }, box('en'), two ? box('ar') : null);
  row.append(h('div', { class: 'miss-where' }, h('b', { text: part.label + (lpart ? ' · ' + (two ? lengthLine(lens, lpart) : rangeText(lens[lpart].en) + ' words') : '') }), badge,
    h('span', { class: 'lc-acts' }, aiBtn)), part.hint ? h('small', { class: 'hint', text: part.hint }) : null, cols, aiLine);
  state();
  return row;
}

/**
 * Writes one text of a service. The name: only its Arabic (nameAr). Other texts: the Arabic is translated when the
 * English is there and this isn't "Again"; otherwise both languages are written from the service's reference.
 * On a first write the language already written is kept. Returns { en, ar, gap, why }.
 */
async function writePart(D, c, part, { again = false, note = '', two = true } = {}) {
  const out = { en: '', ar: '', gap: false, why: '' };
  const cur = pairOf(c[part.key] ?? (part.key === 'label' ? c.id : ''));
  if (part.key === 'label' && !again && cur.ar.trim()) return { ...out, why: 'It has its name in both languages.' };
  if (!again && cur.en.trim() && two && !cur.ar.trim() && part.key !== 'label') {
    const r = await translateOne(cur.en, { kind: part.long ? 'area' : 'text', label: part.label, where: 'Service: ' + cur.en, words: { ar: partWords(part.key, D.ai, 'ar') } });
    return { ...out, ar: r.ar, why: r.why };
  }
  const st = await checkAi();
  if (st.state !== 'ready') return { ...out, why: st.message || STATUS_TEXT[st.state] || STATUS_TEXT.error };
  const S = svcStyle(D), want = part.write;
  const body = serviceRequest(D, c.id, [want], { note: [S.note, note].filter(Boolean).join('\n'), tune: S.tune, general: S.general, ai: D.ai || {},
    glossary: glossaryForRequest(D.glossary, cur.en + '\n' + cur.ar) });
  if (!body) return { ...out, why: 'This service is no longer in the tree.' };
  const r = await callFunction('ai-write', body);
  if (!r.ok) return { ...out, why: r.message || 'The AI service didn\'t answer.' };
  const f = (r.fields || {})[want];
  if (!f) return { ...out, why: 'Nothing came back. Try again in a minute.' };
  if (want === 'nameAr') return { ...out, ar: String(f) };
  const keep = !again;
  out.en = keep && cur.en.trim() ? '' : String(f.en || '');
  out.ar = two ? (keep && cur.ar.trim() ? '' : String(f.ar || '')) : '';
  out.gap = /\[To be supplied/.test(out.en);
  return out;
}
