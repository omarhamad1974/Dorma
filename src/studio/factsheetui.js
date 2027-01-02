// @ts-nocheck
/* The Company fact sheet card (Site basics): the form, the same sheet as an .md file (look first, then Undo), and the size line.
   Rules in factsheet.js. */
import { h, plain } from './core';
import { Store } from './store';
import { card, fieldsFor, openPanel, toast, touch } from './admin';
import { download } from './svcrefsui';
import { fileHere } from './anyfilepanel';
import { FACTS, factBlanks, linkedFigures, syncFacts } from './companyfacts';
import { sheetBlanks, sheetChanges, sheetMarkdown, sheetMissing, sheetSize, parseSheet, applySheet } from './factsheet';

let lastUndo = null; // the last sheet brought in, until the next one or a reload

/** One line about the sheet: what it still needs, and how much goes to the AI. */
export function sheetLine(D) {
  const miss = sheetMissing(D), z = sheetSize(D);
  return miss.length ? 'Still empty: ' + miss.join(', ') + '.' : `Ready. About ${z.tokens} tokens go with each AI request.`;
}

export function factSheetCard(D, redraw) {
  if (!D.site.facts || typeof D.site.facts !== 'object') D.site.facts = factBlanks();
  if (!D.company || typeof D.company !== 'object') D.company = sheetBlanks();
  const now = h('p', { class: 'hint', style: 'margin:0', role: 'status' }), figures = h('p', { class: 'hint', style: 'margin:0' }), pv = h('div', { class: 'sr-preview' });
  const say = () => {
    now.textContent = sheetLine(D);
    const n = linkedFigures(D).length;
    figures.textContent = n ? n + (n === 1 ? ' number on the site reads' : ' numbers on the site read') + ' from here.' : 'No number on the site reads from here yet. In a Numbers section, open a figure and set Take the number from.';
  };
  const words = fieldsFor(D.company, [
    ['short', 'text', 'Short name, as used inside a sentence', { noAi: true, placeholder: 'Empty = the brand name' }],
    ['what', 'area', 'What the company is, in one sentence', { rows: 2, wide: true, noAi: true, placeholder: 'a family bakery that also supplies hotels' }],
    ['audience', 'text', 'Who it serves', { noAi: true, placeholder: 'hotel and restaurant buyers' }],
    ['place', 'text', 'Where it works', { noAi: true, placeholder: 'cities or countries' }],
    ['tone', 'text', 'Tone of voice', { noAi: true, placeholder: 'friendly, short, practical' }],
    ['cta', 'text', 'What readers should do next', { noAi: true, placeholder: 'ask for a quote on WhatsApp' }],
    ['facts', 'strings', 'Facts the AI may state, one per line (only what you can prove)', { wide: true, noAi: true }],
    ['never', 'area', 'Never say or promise', { rows: 2, wide: true, noAi: true, placeholder: 'no prices, no delivery dates, no client names' }],
  ], say);
  const numbers = fieldsFor(D.site.facts, FACTS.map(([k, l, ex]) => [k, 'text', l, { noAi: true, placeholder: ex ? 'For example ' + ex : '' }]), () => { syncFacts(Store.draft); say(); });
  const pick = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true, 'aria-label': 'Fact sheet file' });
  pick.addEventListener('change', async () => { const f = pick.files && pick.files[0]; if (f) preview(await f.text(), f.name); pick.value = ''; });
  const btn = (text, onclick, cls = 'btn sm') => h('button', { type: 'button', class: cls, text, onclick });
  const file = () => 'fact-sheet-' + ((plain(D.site.brand) || 'company').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'company') + '.md';

  function preview(md, from) {
    pv.textContent = '';
    const got = parseSheet(md), list = sheetChanges(D, got);
    if (got.unknown.length) pv.append(h('p', { class: 'ai-warn', text: 'These headings are not part of the sheet, so they are left out: ' + got.unknown.join(', ') + '.' }));
    if (!list.length) { pv.append(h('p', { class: 'ai-warn', text: 'Nothing new in ' + from + '. Keep the headings of the template and write under them.' })); return; }
    pv.append(h('p', {}, h('b', { text: from + ' changes ' + list.length + (list.length === 1 ? ' part:' : ' parts:') })),
      h('ul', { class: 'sr-names' }, ...list.map((c) => h('li', {}, h('b', { text: c.label + ': ' }), h('bdi', { text: c.to }), c.from ? h('small', { class: 'hint', text: ' (now: ' + c.from + ')' }) : null))),
      h('div', { class: 'ai-row' },
        btn('Use these', () => { const undo = applySheet(D, list); syncFacts(D); lastUndo = { of: D, undo }; touch(); toast('The fact sheet is filled in.'); redraw(); }, 'btn primary'),
        btn('Cancel', () => { pv.textContent = ''; }, 'btn')));
  }
  if (lastUndo && lastUndo.of === D) pv.append(h('div', { class: 'ai-row' }, h('small', { class: 'hint', text: 'Filled in from a file.' }), btn('Undo', () => { lastUndo.undo(); lastUndo = null; syncFacts(D); touch(); redraw(); })));
  say();
  const box = card('Company fact sheet',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Who this company is, written once. Every AI text on this site is then written as this company, and states only what is here or on the site. Empty parts are left out. This is saved with the public settings, so leave out costs, passwords and private client details.' }),
    words,
    h('h3', { style: 'margin:0;font-size:1rem', text: 'Numbers' }),
    h('p', { class: 'hint', style: 'margin:0', text: 'Type each number once, with a + if you like (150+). Numbers sections can read them, so one change here changes them all. Publish to apply.' }),
    numbers, figures, now,
    h('div', { class: 'ai-row' }, btn('Bring in a file', () => pick.click()), btn('Download this sheet', () => download(sheetMarkdown(D), file())), btn('Download a blank sheet', () => download(sheetMarkdown(D, { blank: true }), 'fact-sheet-blank.md')), pick), pv);
  fileHere('sheet', box, preview); return box;
}

/** In Writing help → AI writer: where the sheet is, and whether it is enough on its own. */
export function sheetNote(D) {
  if (!D.company || typeof D.company !== 'object') D.company = sheetBlanks();
  return h('div', { style: 'display:grid;gap:12px' }, h('p', { class: 'hint', style: 'margin:0' }, h('b', { text: 'Company fact sheet: ' }), sheetLine(D) + ' ', h('button', { type: 'button', class: 'linkish', text: 'Open it in Site basics', onclick: () => openPanel('site') }), '.'),
    fieldsFor(D.company, [['sheetOnly', 'toggle', 'The fact sheet is enough: don\'t send the longer notes below (fewer tokens per request; counts once the sheet is filled)', { wide: true }]]));
}
