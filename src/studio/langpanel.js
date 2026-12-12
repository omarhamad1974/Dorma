/* ================= STUDIO › CONTENT › LANGUAGE CHECK =================
   Every text a visitor can see that has its English but no Arabic yet (or the other way round), grouped by page,
   modal, flow and post (langcheck.js finds them). Each row shows the words that are there and a box to write the
   missing language right here (with the large editor for long text). "Go there" opens the part's own editor;
   "Show in preview" opens the live preview on that page or modal with every part still missing a language outlined. */
import { h } from './core';
import { Store } from './store';
import { card, touch, toast, goToSlot, Admin, openPanel, expandable, updateTop } from './admin';
import { SECTION_TYPES } from './data';
import { languageGaps, groupGaps, gapCounts, fillGap, previewMarks } from './langcheck';
import { RICH_KEYS } from './richtext';
import { siteArabicCard, siteArabicBusy } from './sitearabicpanel';
import './langcheck.css';

const LC = { need: '', hidden: false, marks: '' };
const NEED_TEXT = { ar: 'No Arabic yet', en: 'No English yet' };

/** Opens the live preview on a page or modal and outlines its parts that miss a language. */
function showInPreview(rows, g, sec, row = null) {
  const key = g.modal ? 'modal:' + g.modal : 'page:' + g.page + ':' + (sec || '');
  Admin.sel.langcheck = key; LC.marks = key;
  if (Admin.openLive) Admin.openLive();
  if (sec && Admin.focusSec) Admin.focusSec(sec);
  const list = previewMarks(rows, { page: g.page, modal: g.modal });
  if (Admin.lpMarks) Admin.lpMarks(list, row ? list.find((m) => m.sec === row.sec && row.text.replace(/\s+/g, ' ').trim().startsWith(m.text)) || { sec: row.sec } : null);
}

export function panelLangCheck(body) {
  const D = Store.draft;
  body.append(h('p', { class: 'adm-intro', text: 'Every text visitors can see that has its English but not its Arabic yet, or its Arabic but not its English: page titles, sections and their items, slides, buttons, modals, flows, published blog posts and the site\'s own words. Hidden sections and parts, pages and modals that nothing opens, and drafts are left out unless you include them. Write the missing words right in the row, press Go there to edit the part in its place, or Show in preview to see each part outlined on the page.' }));
  const chips = h('div', { class: 'lib-kinds', role: 'group', 'aria-label': 'Show' }), sum = h('p', { class: 'mono' }), list = h('div', { class: 'lc-list' });
  const hid = h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked: LC.hidden, onchange: (e) => { LC.hidden = e.target.checked; draw(); } }), 'Include hidden parts and drafts');
  const whole = h('div', { class: 'lc-whole' });
  let rowsNow = [];
  /* Arabic for the whole site: the list below waits while it runs, and is drawn again when it ends */
  const onWhole = (busy) => { list.inert = !!busy; list.classList.toggle('pw-wait', !!busy); if (!busy && list.isConnected) draw(); };
  function draw() {
    const res = languageGaps(D, SECTION_TYPES, { hidden: LC.hidden });
    list.textContent = ''; chips.textContent = ''; sum.textContent = ''; whole.textContent = '';
    if (!res.off) whole.append(siteArabicCard({ hidden: () => LC.hidden, onChange: onWhole }));
    list.inert = siteArabicBusy(); list.classList.toggle('pw-wait', siteArabicBusy());
    if (res.off) {
      list.append(h('div', { class: 'miss-done' }, h('b', { text: 'Your site is in one language.' }), h('span', { text: ' Switch Site languages to "English and Arabic" under Design › Brand and languages, and this list shows every text that still needs its other language.' }),
        h('button', { class: 'btn sm', type: 'button', text: 'Open Brand and languages', onclick: () => openPanel('site') })));
      return;
    }
    rowsNow = res.rows;
    const c = gapCounts(rowsNow);
    [['', 'Everything', c.all], ['ar', 'No Arabic yet', c.ar], ['en', 'No English yet', c.en]].forEach(([v, l, n]) => {
      if (v && !n && LC.need !== v) return;
      chips.append(h('button', { type: 'button', class: 'chip' + (LC.need === v ? ' on' : ''), text: l + ' (' + n + ')', onclick: () => { LC.need = v; draw(); } }));
    });
    const rows = rowsNow.filter((r) => !LC.need || r.need === LC.need);
    sum.textContent = rows.length ? rows.length + ' to complete' : '';
    if (!rows.length) { list.append(h('div', { class: 'miss-done' }, h('b', { text: 'Nothing missing.' }), h('span', { text: LC.hidden ? ' Every text has both languages.' : ' Every text visitors can see has both languages. Tick the box above to check hidden parts and drafts too.' }))); if (Admin.lpMarks) Admin.lpMarks(null); return; }
    groupGaps(rows).forEach((g) => {
      const canPreview = !!(g.page || g.modal);
      const head = h('span', { class: 'grow' }, g.name + ' · ' + g.rows.length);
      list.append(card(head,
        h('span', { class: 'lc-acts' },
          canPreview ? h('button', { class: 'btn sm', type: 'button', text: 'Show in preview', title: 'Opens the live preview here, with every part still missing a language outlined', onclick: () => showInPreview(rowsNow, g, '') }) : null,
          h('button', { class: 'btn sm', type: 'button', text: 'Go there', onclick: () => goToSlot(g.go) })),
        ...g.rows.map((r) => rowEl(r, g, canPreview))));
    });
    /* keep the outlines in the preview up to date with what is still missing */
    if (LC.marks && Admin.lpMarks) {
      const [kind, id] = LC.marks.split(':');
      Admin.lpMarks(previewMarks(rowsNow, kind === 'modal' ? { modal: id } : { page: id }));
    }
  }
  function rowEl(r, g, canPreview) {
    const badge = h('span', { class: 'miss-badge st-' + (r.need === 'ar' ? 'empty' : 'missing'), text: NEED_TEXT[r.need] });
    const long = r.kind === 'area' || r.kind === 'prose' || r.kind === 'strings' || r.text.length > 90;
    const box = long ? h('textarea', { rows: Math.min(8, Math.max(2, Math.ceil(r.text.length / 70))), spellcheck: 'true' }) : h('input', { type: 'text' });
    box.dir = r.need === 'ar' ? 'rtl' : 'ltr'; box.lang = r.need; box.placeholder = r.need === 'ar' ? 'اكتب النص العربي هنا' : 'Write the English here';
    box.setAttribute('aria-label', (r.need === 'ar' ? 'Arabic for ' : 'English for ') + r.field);
    const row = h('div', { class: 'lc-row' + (r.hidden ? ' is-hidden' : '') });
    let timer = 0;
    box.addEventListener('input', () => {
      fillGap(r, box.value); touch(); clearTimeout(timer);
      const ok = !!box.value.trim(); row.classList.toggle('is-done', ok);
      badge.className = 'miss-badge ' + (ok ? 'st-ok' : 'st-' + (r.need === 'ar' ? 'empty' : 'missing')); badge.textContent = ok ? 'Done' : NEED_TEXT[r.need];
      timer = setTimeout(() => { updateTop(); if (LC.marks && Admin.lpMarks) { const [kind, id] = LC.marks.split(':'); Admin.lpMarks(previewMarks(languageGaps(D, SECTION_TYPES, { hidden: LC.hidden }).rows, kind === 'modal' ? { modal: id } : { page: id })); } }, 600);
    });
    const label = g.name + ' › ' + (r.where.slice(1).join(' › ') || r.field) + ' › ' + r.field + (r.need === 'ar' ? ' (Arabic)' : ' (English)');
    const editor = long ? expandable(box, label, { rich: r.kind === 'prose' || (r.kind === 'area' && RICH_KEYS.has(r.key)) }) : box;
    const have = h('div', { class: 'lc-have', dir: r.need === 'ar' ? 'ltr' : 'rtl', lang: r.need === 'ar' ? 'en' : 'ar', text: r.text });
    row.append(
      h('div', { class: 'miss-where' }, h('b', { text: [...r.where.slice(1), r.field].join(' › ') || r.field }),
        h('span', {}, badge, r.hidden ? h('span', { class: 'mono', text: ' · hidden from visitors' }) : null),
        h('span', { class: 'lc-acts' },
          canPreview && r.sec ? h('button', { class: 'btn sm', type: 'button', text: 'On the page', title: 'Show this part in the live preview', onclick: () => showInPreview(rowsNow, g, r.sec, r) }) : null,
          h('button', { class: 'btn sm', type: 'button', text: 'Go there', onclick: () => goToSlot(r.go) }))),
      h('div', { class: 'lc-pair' }, h('div', { class: 'lc-col' }, h('small', { class: 'mono', text: r.need === 'ar' ? 'English' : 'العربية' }), have), h('div', { class: 'lc-col' }, h('small', { class: 'mono', text: r.need === 'ar' ? 'العربية' : 'English' }), editor)));
    return row;
  }
  body.append(whole, h('div', { class: 'lib-filters' }, chips, hid), sum, list);
  draw();
}
