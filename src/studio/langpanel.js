/* ================= STUDIO › WRITING HELP › MISSING TEXTS =================
   One list of every text visitors see that is missing something:
   - No Arabic yet: the English is there, the Arabic isn't;
   - No English yet: the Arabic is there, the English isn't;
   - Empty: neither language (only boxes a page normally fills; eyebrows, small labels and second buttons with
     "Include optional boxes"; facts only Dorma knows are never listed).
   Grouped by page, pop-up, flow and post, with a "Show" picker for one place. Each row: the words that are there and
   a box for each missing language (written right here, with the large editor for long text), "Write with AI" for
   that one box (missingai.js; Undo and Again on the row), "On the page" (the live preview with the parts outlined)
   and "Go there" (opens the exact box in its editor and flashes it, reveal.js).
   langcheck.js finds the rows. The site-wide steps sit above the list (sitearabicpanel.js). */
import { h } from './core';
import { Store } from './store';
import { card, touch, toast, goToSlot, Admin, openPanel, expandable, updateTop } from './admin';
import { SECTION_TYPES } from './data';
import { languageGaps, groupGaps, gapCounts, gapPlaces, fillGap, previewMarks, siteTexts } from './langcheck';
import { openFill } from './fillpanel';
import { RICH_KEYS } from './richtext';
import { siteArabicCard, siteArabicBusy } from './sitearabicpanel';
import { writeOneBox } from './missingai';
import { aiEnabled } from './ai';
import { servicesView } from './svctextspanel';
import { updateCount, updateView } from './freshnesspanel';
import './langcheck.css';

const LC = { view: 'texts', need: '', hidden: false, empty: true, optional: false, place: '', limit: 60, marks: '' };
const NEED_TEXT = { ar: 'No Arabic yet', en: 'No English yet', both: 'Empty' };
const PAGE = 60;
const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8z"/></svg>';

/** Opens the live preview on a page or modal and outlines its parts that miss a language. */
function showInPreview(rows, g, sec, row = null) {
  const key = g.modal ? 'modal:' + g.modal : 'page:' + g.page + ':' + (sec || '');
  Admin.sel.langcheck = key; LC.marks = key;
  if (Admin.openLive) Admin.openLive();
  if (sec && Admin.focusSec) Admin.focusSec(sec);
  const list = previewMarks(rows, { page: g.page, modal: g.modal });
  if (Admin.lpMarks) Admin.lpMarks(list, row ? list.find((m) => m.sec === row.sec && row.text.replace(/\s+/g, ' ').trim().startsWith(m.text)) || { sec: row.sec } : null);
}

/** "Go there": the editor of the place, opened at the exact box. */
export function goToBox(r, lang = '') {
  goToSlot(r.go, { obj: r.obj, key: r.key, owners: r.owners, parent: r.parent, pkey: r.pkey, lang: lang || (r.need === 'both' ? 'en' : r.need) });
}

/** Opens Site care → Site check → Missing texts on its Services view: the one place for service texts (21 Dec, Omar). */
export function openServiceTexts() { LC.view = 'services'; openPanel('langcheck'); }

/** Opens the same tab on the texts whose facts changed (freshness.js). */
export function openUpdates() { LC.view = 'update'; openPanel('langcheck'); }

/** A small card that sends the editor to Missing texts → Services (used where the old service-text tools were). */
export function serviceTextsLink(title, words) {
  return card(title, h('p', { class: 'hint', style: 'margin:0 0 8px', text: words }),
    h('button', { class: 'btn', type: 'button', text: 'Open Missing texts → Services', onclick: openServiceTexts }));
}

export function panelLangCheck(body) {
  /* two views: the site's texts, and each service's own texts (svctextspanel.js) */
  const tabs = h('div', { class: 'lib-kinds lc-views', role: 'tablist', 'aria-label': 'What to check' });
  const view = h('div');
  const show = (v) => {
    LC.view = v; if (Admin.lpMarks) Admin.lpMarks(null); const stale = updateCount(Store.draft);
    tabs.replaceChildren(...[['texts', 'Page texts'], ['services', 'Services'], ['update', 'Needs an update' + (stale ? ' (' + stale + ')' : '')]].map(([k, l]) => h('button', { type: 'button', role: 'tab', class: 'chip' + (LC.view === k ? ' on' : ''), 'aria-selected': LC.view === k ? 'true' : 'false', text: l, onclick: () => show(k) })));
    view.textContent = '';
    if (v === 'services') servicesView(view, () => show('services')); else if (v === 'update') updateView(view, () => show('update')); else textsView(view);
  };
  body.append(tabs, view);
  show(LC.view);
}

function textsView(body) {
  const D = Store.draft;
  body.append(h('p', { class: 'adm-intro', text: 'Every text visitors can see that is missing its English, its Arabic or both. Write the missing words right in the row, press Write with AI for one box, or Go there to open that exact box in its editor. Hidden parts, pages nothing opens and drafts are left out unless you include them.' }));
  const chips = h('div', { class: 'lib-kinds', role: 'group', 'aria-label': 'Show' }), sum = h('p', { class: 'mono' }), list = h('div', { class: 'lc-list' });
  const tog = (key, label, title) => h('label', { class: 'toggle', title }, h('input', { type: 'checkbox', checked: LC[key], onchange: (e) => { LC[key] = e.target.checked; LC.limit = PAGE; draw(); } }), label);
  const place = h('select', { class: 'lc-place', 'aria-label': 'Which place to show' });
  place.addEventListener('change', () => { LC.place = place.value; LC.limit = PAGE; draw(); });
  const whole = h('div', { class: 'lc-whole' });
  let rowsNow = [];
  const gaps = () => languageGaps(D, SECTION_TYPES, { hidden: LC.hidden, empty: LC.empty, optional: LC.optional });
  /* Arabic for the whole site: the list below waits while it runs, and is drawn again when it ends */
  const onWhole = (busy) => { list.inert = !!busy; list.classList.toggle('pw-wait', !!busy); if (!busy && list.isConnected) draw(); };
  function draw() {
    const res = gaps();
    list.textContent = ''; chips.textContent = ''; sum.textContent = ''; whole.textContent = '';
    if (!res.off) whole.append(stepsCard(res.rows), siteArabicCard({ hidden: () => LC.hidden, onChange: onWhole }));
    list.inert = siteArabicBusy(); list.classList.toggle('pw-wait', siteArabicBusy());
    if (res.off) {
      list.append(h('div', { class: 'miss-done' }, h('b', { text: 'Your site is in one language.' }), h('span', { text: ' Switch Site languages to "English and Arabic" under Pages and content › Site basics, and this list shows every text that still needs its other language.' }),
        h('button', { class: 'btn sm', type: 'button', text: 'Open Site basics', onclick: () => openPanel('site') })));
      return;
    }
    rowsNow = res.rows;
    const c = gapCounts(rowsNow);
    [['', 'Everything', c.all], ['ar', 'No Arabic yet', c.ar], ['en', 'No English yet', c.en], ['both', 'Empty', c.both]].forEach(([v, l, n]) => {
      if (v && !n && LC.need !== v) return;
      chips.append(h('button', { type: 'button', class: 'chip' + (LC.need === v ? ' on' : ''), 'aria-pressed': LC.need === v ? 'true' : 'false', text: l + ' (' + n + ')', onclick: () => { LC.need = v; LC.limit = PAGE; draw(); } }));
    });
    let rows = rowsNow.filter((r) => !LC.need || r.need === LC.need);
    const places = gapPlaces(rows);
    if (LC.place && !places.some((p) => p.name === LC.place)) LC.place = '';
    place.replaceChildren(h('option', { value: '', text: 'All places (' + places.length + ')' }), ...places.map((p) => h('option', { value: p.name, text: p.name + ' · ' + p.n, selected: p.name === LC.place })));
    if (LC.place) rows = rows.filter((r) => (r.where[0] || 'Site') === LC.place);
    sum.textContent = rows.length ? rows.length + ' to complete' : '';
    if (!rows.length) { list.append(h('div', { class: 'miss-done' }, h('b', { text: 'Nothing missing.' }), h('span', { text: LC.hidden ? ' Every text has both languages.' : ' Every text visitors can see has both languages. Tick "Include hidden parts and drafts" to check the rest.' }))); if (Admin.lpMarks) Admin.lpMarks(null); return; }
    const shown = rows.slice(0, LC.limit);
    groupGaps(shown).forEach((g) => {
      const canPreview = !!(g.page || g.modal);
      const all = rows.filter((r) => (r.where[0] || 'Site') === g.name).length;
      const head = h('span', { class: 'grow' }, g.name + ' · ' + all);
      list.append(card(head,
        h('span', { class: 'lc-acts' },
          canPreview ? h('button', { class: 'btn sm', type: 'button', text: 'Show in preview', title: 'Opens the live preview here, with every part still missing a language outlined', onclick: () => showInPreview(rowsNow, g, '') }) : null,
          h('button', { class: 'btn sm', type: 'button', text: 'Open', title: 'Opens this place in its editor', onclick: () => goToSlot(g.go) })),
        ...g.rows.map((r) => rowEl(r, g, canPreview))));
    });
    if (rows.length > shown.length) list.append(h('button', { class: 'btn lc-more', type: 'button', text: 'Show ' + Math.min(PAGE, rows.length - shown.length) + ' more (' + (rows.length - shown.length) + ' left)', onclick: () => { LC.limit += PAGE; draw(); } }));
    /* keep the outlines in the preview up to date with what is still missing */
    if (LC.marks && Admin.lpMarks) {
      const [kind, id] = LC.marks.split(':');
      Admin.lpMarks(previewMarks(rowsNow, kind === 'modal' ? { modal: id } : { page: id }));
    }
  }
  /* Fill everything missing: step 1 English (written new, or from the Arabic), step 2 Arabic, in one window
     (fillpanel.js, the whole site or the place picked in Show) */
  function stepsCard(all) {
    const inPlace = (r) => !LC.place || (r.where[0] || 'Site') === LC.place;
    const rows = all.filter(inPlace);
    const nEmpty = rows.filter((r) => r.need === 'both').length, nEn = rows.filter((r) => r.need === 'en').length, nAr = rows.filter((r) => r.need === 'ar').length;
    const where = LC.place || 'every page, pop-up, flow and post';
    const host = {
      name: LC.place || 'All places',
      boxes: (hidden) => siteTexts(D, SECTION_TYPES, { empty: true, optional: true, hidden: hidden || LC.hidden }).filter(inPlace)
        .map((r, i) => ({ id: 's' + i, obj: r.obj, key: r.key, kind: r.kind, label: r.field, where: r.where.join(' › '), top: r.where[0] || 'Site', en: r.en, ar: r.ar, hidden: r.hidden, sec: null, parent: r.parent })),
    };
    const line = (n, b, t) => h('li', {}, h('b', { text: b }), h('span', { text: t }));
    const go = h('button', { class: 'btn primary', type: 'button', html: SPARK + '<span>Start: English first, then Arabic</span>', disabled: !(nEmpty + nEn + nAr),
      onclick: () => { if (!aiEnabled()) { toast('Write with AI is switched off. Switch it on in Writing help → AI writer.'); return; } openFill('site', host, () => draw()); } });
    return card(h('span', { class: 'grow' }, 'Fill everything that is missing'),
      h('div', { class: 'lc-steps' },
        h('p', { class: 'hint', text: 'For ' + where + (LC.place ? '' : ' (pick one place with Show below)') + '. You choose the style and see the list first; nothing changes until you check the new words and put them in. One Undo puts it all back.' }),
        h('ol', { class: 'lc-steplist' },
          line(1, 'Step 1 · English: ', nEmpty + nEn ? (nEmpty ? nEmpty + ' empty ' + (nEmpty === 1 ? 'box' : 'boxes') + ' written new' : '') + (nEmpty && nEn ? ', ' : '') + (nEn ? nEn + ' put into English from the Arabic' : '') : 'nothing missing'),
          line(2, 'Step 2 · Arabic: ', nAr + nEmpty ? nAr + ' missing now, plus the English written in step 1' : 'nothing missing')),
        h('div', { class: 'ai-row' }, go),
        h('p', { class: 'hint', text: 'About 12 boxes per AI request for English and 20 for Arabic. If today\'s AI allowance runs out, press Start again tomorrow: it carries on with what is still missing.' })));
  }
  const later = (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(() => { updateTop(); if (LC.marks && Admin.lpMarks) { const [kind, id] = LC.marks.split(':'); Admin.lpMarks(previewMarks(gaps().rows, kind === 'modal' ? { modal: id } : { page: id })); } }, 600); }; })();

  function rowEl(r, g, canPreview) {
    const both = r.need === 'both';
    const badge = h('span', { class: 'miss-badge st-' + (r.need === 'ar' ? 'empty' : 'missing'), text: NEED_TEXT[r.need] });
    const long = r.kind === 'area' || r.kind === 'prose' || r.kind === 'strings' || r.text.length > 90;
    const row = h('div', { class: 'lc-row' + (r.hidden ? ' is-hidden' : '') + (both ? ' is-empty' : '') });
    const label = g.name + ' › ' + (r.where.slice(1).join(' › ') || r.field) + ' › ' + r.field;
    const boxes = {};
    const status = () => {
      const has = (l) => !!(boxes[l] && boxes[l].value.trim());
      const ok = both ? has('en') && has('ar') : has(r.need);
      const some = both && (has('en') || has('ar'));
      row.classList.toggle('is-done', ok);
      badge.className = 'miss-badge ' + (ok ? 'st-ok' : 'st-' + (r.need === 'ar' ? 'empty' : 'missing'));
      badge.textContent = ok ? 'Done' : some ? (has('en') ? 'No Arabic yet' : 'No English yet') : NEED_TEXT[r.need];
    };
    const makeBox = (lang) => {
      const box = long ? h('textarea', { rows: Math.min(8, Math.max(2, Math.ceil((r.text.length || 120) / 70))), spellcheck: 'true' }) : h('input', { type: 'text' });
      box.dir = lang === 'ar' ? 'rtl' : 'ltr'; box.lang = lang; box.placeholder = lang === 'ar' ? 'اكتب النص العربي هنا' : 'Write the English here';
      box.setAttribute('aria-label', (lang === 'ar' ? 'Arabic for ' : 'English for ') + r.field);
      box.addEventListener('input', () => { fillGap(r, box.value, lang); touch(); status(); later(); });
      boxes[lang] = box;
      return long ? expandable(box, label + (lang === 'ar' ? ' (Arabic)' : ' (English)'), { rich: r.kind === 'prose' || (r.kind === 'area' && RICH_KEYS.has(r.key)) }) : box;
    };
    const col = (small, el) => h('div', { class: 'lc-col' }, h('small', { class: 'mono', text: small }), el);
    /* the boxes to type in open under the row only when asked (Type it) or when Write with AI fills them */
    let pair = null;
    const typeBtn = h('button', { class: 'btn sm lc-type', type: 'button', text: 'Type it', 'aria-expanded': 'false' });
    const showPair = (open = true) => {
      if (open && !pair) { pair = makePair(); row.insertBefore(pair, aiLine); }
      if (pair) pair.hidden = !open;
      typeBtn.setAttribute('aria-expanded', String(open)); typeBtn.textContent = open ? 'Close' : 'Type it';
    };
    typeBtn.addEventListener('click', () => { showPair(!pair || pair.hidden); if (pair && !pair.hidden) (boxes.en || boxes.ar)?.focus(); });
    const makePair = () => both
      ? h('div', { class: 'lc-pair' }, col('English', makeBox('en')), col('العربية', makeBox('ar')))
      : h('div', { class: 'lc-pair' },
        col(r.need === 'ar' ? 'English' : 'العربية', h('div', { class: 'lc-have', dir: r.need === 'ar' ? 'ltr' : 'rtl', lang: r.need === 'ar' ? 'en' : 'ar', text: r.text })),
        col(r.need === 'ar' ? 'العربية' : 'English', makeBox(r.need)));
    const snippet = !both && r.text ? h('p', { class: 'lc-snip', dir: r.need === 'ar' ? 'ltr' : 'rtl', lang: r.need === 'ar' ? 'en' : 'ar', text: r.text.length > 160 ? r.text.slice(0, 157) + '…' : r.text }) : null;

    /* Write with AI for this one box: the words go in at once; Undo puts the box back, Again writes it again */
    const aiLine = h('div', { class: 'lc-ai', hidden: true });
    let before = null;
    const aiBtn = h('button', { class: 'btn sm lc-aibtn', type: 'button', html: SPARK + '<span>Write with AI</span>', title: both ? 'Writes the English, then the Arabic, for this box' : r.need === 'ar' ? 'Translates the English of this box' : 'Puts the English in from the Arabic', onclick: () => runAi('') });
    async function runAi(note) {
      if (!aiEnabled()) { toast('Write with AI is switched off. Switch it on in Writing help → AI writer.'); return; }
      aiBtn.disabled = true; aiLine.hidden = false; aiLine.replaceChildren(h('span', { class: 'ai-note', text: 'Writing…' }));
      if (before === null) before = JSON.parse(JSON.stringify(r.obj[r.key] ?? ''));
      showPair(true);
      const got = await writeOneBox(r, { note });
      aiBtn.disabled = false;
      if (!got.en && !got.ar) { aiLine.replaceChildren(h('span', { class: 'ai-warn', text: got.why || 'Nothing came back. Try again in a minute.' })); return; }
      if (got.en && boxes.en) { boxes.en.value = got.en; fillGap(r, got.en, 'en'); }
      if (got.ar && boxes.ar) { boxes.ar.value = got.ar; fillGap(r, got.ar, 'ar'); }
      touch(); status(); later();
      const noteIn = h('input', { type: 'text', class: 'lc-note', placeholder: 'What to change (optional): shorter, warmer, mention finishes…', 'aria-label': 'What to change next time' });
      aiLine.replaceChildren(
        h('span', { class: 'ai-note', text: (got.gap ? 'Written. Fill in the [To be supplied] part yourself. ' : 'Written by AI. Check it, then edit it if you like. ') + (got.why ? got.why : '') }),
        h('div', { class: 'lc-ai-acts' }, noteIn,
          h('button', { class: 'btn sm', type: 'button', text: 'Again', title: 'Writes this box again, with your note', onclick: () => runAi(noteIn.value.trim()) }),
          h('button', { class: 'btn sm', type: 'button', text: 'Undo', title: 'Puts the box back as it was', onclick: () => {
            r.obj[r.key] = JSON.parse(JSON.stringify(before)); before = null; touch();
            if (boxes.en) boxes.en.value = ''; if (boxes.ar) boxes.ar.value = '';
            status(); later(); aiLine.hidden = true; } })));
    }

    row.append(
      h('div', { class: 'miss-where' }, h('b', { text: [...r.where.slice(1), r.field].join(' › ') || r.field }),
        h('span', {}, badge, r.hidden ? h('span', { class: 'mono', text: ' · hidden from visitors' }) : null),
        h('span', { class: 'lc-acts' },
          aiBtn, typeBtn,
          canPreview && r.sec && r.text ? h('button', { class: 'btn sm', type: 'button', text: 'On the page', title: 'Show this part in the live preview', onclick: () => showInPreview(rowsNow, g, r.sec, r) }) : null,
          h('button', { class: 'btn sm', type: 'button', text: 'Go there', title: 'Opens this exact box in its editor', onclick: () => goToBox(r) }))),
      snippet || '', aiLine);
    return row;
  }
  body.append(whole,
    h('div', { class: 'lib-filters lc-filters' }, chips, place),
    h('div', { class: 'lc-switches' },
      tog('empty', 'Show empty boxes', 'Boxes with no words in either language'),
      tog('optional', 'Include optional boxes', 'Small lines above titles, labels, captions and second buttons that can stay empty on purpose'),
      tog('hidden', 'Include hidden parts and drafts', 'Hidden sections and cards, pages nothing opens, draft posts')),
    sum, list);
  draw();
}
