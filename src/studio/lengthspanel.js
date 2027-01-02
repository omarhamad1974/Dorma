/* ================= STUDIO › WRITING HELP › AI WRITER › LENGTHS AND STYLE =================
   One place for the lengths every AI writer follows (ailengths.js, cfg.ai.lengths), English and Arabic separately:
   a service's short and detailed description, a carousel slide's title and short paragraph, an article's three lengths. Under them, how service
   texts are written (style, a note for every service, general knowledge: cfg.ai.svcWrite), which used to sit only in
   Missing texts → Services. lengthsLink() is the short line other tabs show, with a button that opens this card. */
import { openAround } from './reveal';
import { h, clone } from './core';
import { Store } from './store';
import { card, touch, openPanel } from './admin';
import { tuneBlock } from './ai';
import { svcPrefs } from './svcrefsui';
import { LENGTH_PARTS, WORDS_MIN, wordsMax, textLengths, setLength, lengthLine } from './ailengths';

export const LENGTHS_ID = 'ai-lengths';
const arabicSite = () => { const l = Store.draft && Store.draft.site && Store.draft.site.languages; return l === 'both' || l === 'ar'; };

/** Opens Writing help → AI writer at the Lengths and style card. */
export function openLengths() {
  openPanel('ai');
  setTimeout(() => { const el = document.getElementById(LENGTHS_ID); if (el) { openAround(el); el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 120);
}

/** A short line naming the lengths in use, with a button to change them (Missing texts → Services, Write every service). */
export function lengthsLink(parts = ['brief', 'desc']) {
  const L = textLengths(Store.draft.ai);
  const names = { brief: 'Short description', desc: 'Detailed description', slideTitle: 'Slide title', slideText: 'Slide paragraph', artShort: 'Short', artMedium: 'Medium', artLong: 'Long' };
  return h('div', { class: 'len-link' },
    h('span', {}, h('b', { text: 'Lengths and style: ' }), parts.map((p) => names[p] + ' ' + lengthLine(L, p)).join(' · ') + '.'),
    h('button', { class: 'btn sm', type: 'button', text: 'Change in AI writer', title: 'Writing help → AI writer → Lengths and style', onclick: openLengths }));
}

/** The card in Writing help → AI writer. */
export function lengthsCard() {
  const D = Store.draft, ai = D.ai || (D.ai = {});
  const two = arabicSite();
  const num = (part, lang, i, label) => {
    const inp = h('input', { type: 'number', min: WORDS_MIN, max: wordsMax(part), step: 1, value: textLengths(ai)[part][lang][i], 'aria-label': label });
    inp.addEventListener('change', () => {
      const cur = textLengths(ai)[part][lang], v = +inp.value || cur[i];
      const next = i ? [Math.min(cur[0], v), v] : [v, Math.max(v, cur[1])];
      const got = setLength(ai, part, lang, next)[part][lang];
      inp.value = got[i];
      const other = inp.closest('.len-pair').querySelectorAll('input'); other[0].value = got[0]; other[1].value = got[1];
      touch();
    });
    return inp;
  };
  const pair = (part, lang, name) => h('span', { class: 'len-pair', dir: 'ltr' }, num(part, lang, 0, name + ', fewest words'), h('span', { text: 'to' }), num(part, lang, 1, name + ', most words'));
  const sameAr = (part) => h('button', { class: 'btn sm', type: 'button', text: 'Same as English', title: 'Copies the English range to the Arabic', onclick: (e) => {
    const en = textLengths(ai)[part].en; setLength(ai, part, 'ar', en); touch();
    const row = e.currentTarget.closest('.len-row'); const ins = row.querySelectorAll('.len-ar input'); ins[0].value = en[0]; ins[1].value = en[1]; } });
  const rows = h('div', { class: 'len-rows' },
    h('div', { class: 'len-row len-head' }, h('span', {}), h('small', { text: 'English (words)' }), two ? h('small', { text: 'Arabic (words)' }) : null),
    ...LENGTH_PARTS.map((p) => h('div', { class: 'len-row' },
      h('span', { class: 'len-name' }, h('b', { text: p.label }), h('small', { class: 'hint', text: p.hint })),
      h('span', { class: 'len-en' }, pair(p.id, 'en', p.label + ' in English')),
      two && !p.enOnly ? h('span', { class: 'len-ar' }, pair(p.id, 'ar', p.label + ' in Arabic'), sameAr(p.id)) : null)));

  /* how service texts are written: style, note, general knowledge (cfg.ai.svcWrite) */
  const P = svcPrefs();
  const st = { tune: clone(P.style || ai.style || {}), presetId: '', refs: new Set(), extra: '', open: false };
  const save = () => { P.style = clone(st.tune); touch(); };
  const holder = h('div');
  const drawTune = () => holder.replaceChildren(tuneBlock(st, two ? ['en', 'ar'] : ['en'], () => { save(); drawTune(); }, { refs: false }));
  holder.addEventListener('change', save); holder.addEventListener('input', save);
  drawTune();
  const general = h('input', { type: 'checkbox', checked: (P.general == null ? !!ai.general : !!P.general) || null });
  general.addEventListener('change', () => { P.general = general.checked; touch(); });
  const note = h('textarea', { rows: 2, placeholder: 'Optional, for every service: e.g. mention that design and production are under one roof.', 'aria-label': 'Note for every service' });
  note.value = P.note || ''; note.addEventListener('input', () => { P.note = note.value; touch(); });

  const box = card('Lengths and style',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'How many words the AI writes for these texts, wherever it writes them: the AI button beside a box, Fill missing content, Missing texts, Write every service and the Arabic translations. English and Arabic can differ, as Arabic often says the same in fewer words.' }),
    rows,
    h('h3', { class: 'len-sub', text: 'How service texts are written' }),
    h('p', { class: 'hint', text: 'Used every time a service text is written with AI: Missing texts → Services, Write every service and Check every service\'s texts → Fill the gaps.' }),
    holder,
    h('label', { class: 'ai-f wide' }, h('span', { text: 'A note for every service (optional)' }), note),
    h('label', { class: 'toggle' }, general, h('span', { text: 'Use general industry knowledge for services (facts about the company still only from your site and notes)' })));
  box.id = LENGTHS_ID;
  return box;
}
