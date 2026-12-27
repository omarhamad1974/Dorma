/* ================= STUDIO › WRITING HELP › REPLACE EVERYWHERE =================
   Type the words to change and the new words (English or Arabic, a word or a whole sentence), see every place
   on the site that has them with the text before and after, untick any to keep, and replace the rest in one go.
   One Undo puts it all back. The change can also be saved to Approved wording, so the AI writes the new words
   from now on. The finding and replacing live in replacemodel.js. Changes go to the draft; Publish puts them live. */
import { h } from './core';
import { Store } from './store';
import { card, touch, toast, goToSlot, openPanel, updateTop } from './admin';
import { findEverywhere, groupRows, applyReplace, undoReplace, saveToGlossary, snippet, afterText } from './replacemodel';
import './replace.css';

const RP = { from: '', to: '', glossary: true, last: null };

const ar = (s) => /[؀-ۿ]/.test(s || '');
const dirOf = (s) => (ar(s) ? 'rtl' : 'ltr');

export function panelReplace(body) {
  const D = Store.draft;
  body.append(h('p', { class: 'adm-intro', text: 'Change a word or a sentence everywhere on the site at once: pages, hero slides, saved sections, pop-ups, flows, news, ads carousels, products, categories, the footer and the phone bottom menu. Type the old words and the new ones, press Find, untick any place you want to keep, then press Replace. In Arabic it also finds the word with و، ف، ب، ل، ك or ال in front (for example والانتاج, بالانتاج, للانتاج) and with أ / إ / ا, ة / ه and ى / ي written either way. Web addresses and links are never changed. Undo puts everything back. The changes go to the draft: press Publish to put them live.' }));

  const from = h('input', { type: 'text', value: RP.from, placeholder: 'Old words, e.g. الانتاج', 'aria-label': 'Words to find', dir: 'auto' });
  const to = h('input', { type: 'text', value: RP.to, placeholder: 'New words, e.g. التصنيع', 'aria-label': 'Replace with', dir: 'auto' });
  const gl = h('input', { type: 'checkbox', checked: RP.glossary, onchange: (e) => { RP.glossary = e.target.checked; } });
  const sum = h('p', { class: 'mono rp-sum', 'aria-live': 'polite' }), list = h('div', { class: 'rp-list' }), undoBox = h('div', { class: 'rp-undo' });
  const goBtn = h('button', { class: 'btn primary', type: 'button', text: 'Replace' });
  const bar = h('div', { class: 'rp-bar' });
  let rows = [], off = new Set();

  const findNow = () => {
    RP.from = from.value; RP.to = to.value;
    off = new Set();
    rows = RP.from.trim() ? findEverywhere(D, RP.from) : [];
    draw();
  };
  from.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); findNow(); } });
  to.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); findNow(); } });
  to.addEventListener('input', () => { RP.to = to.value; if (rows.length) draw(); });

  function chosen() { return rows.filter((r) => !off.has(r.id)); }
  function counts() { const c = chosen(); return { places: c.length, times: c.reduce((n, r) => n + r.n, 0) }; }
  function syncBar() {
    const c = counts();
    goBtn.textContent = c.places ? 'Replace in ' + c.places + (c.places === 1 ? ' place' : ' places') : 'Replace';
    goBtn.disabled = !c.places || !RP.from.trim() || !RP.to.trim();
    bar.hidden = !rows.length;
  }

  function draw() {
    list.textContent = ''; sum.textContent = '';
    if (!RP.from.trim()) { syncBar(); return; }
    if (!rows.length) {
      list.append(h('div', { class: 'miss-done' }, h('b', { text: 'Not found.' }), h('span', { text: ' “' + RP.from.trim() + '” is not in any text on the site.' })));
      syncBar(); return;
    }
    const times = rows.reduce((n, r) => n + r.n, 0);
    sum.textContent = 'Found ' + times + (times === 1 ? ' time' : ' times') + ' in ' + rows.length + (rows.length === 1 ? ' place' : ' places') + (RP.to.trim() ? '' : ' · type the new words above to see the result');
    groupRows(rows).forEach((g) => {
      const all = h('input', { type: 'checkbox', 'aria-label': 'Replace everything in ' + g.name });
      const setAll = () => { const n = g.rows.filter((r) => !off.has(r.id)).length; all.checked = n === g.rows.length; all.indeterminate = n > 0 && n < g.rows.length; };
      all.addEventListener('change', () => { g.rows.forEach((r) => { if (all.checked) off.delete(r.id); else off.add(r.id); }); draw(); });
      setAll();
      list.append(card(h('label', { class: 'grow rp-head' }, all, h('span', { text: g.name + ' · ' + g.rows.length })),
        h('button', { class: 'btn sm', type: 'button', text: 'Go there', onclick: () => goToSlot(g.go) }),
        ...g.rows.map((r) => rowEl(r, setAll))));
    });
    syncBar();
  }

  function rowEl(r, setAll) {
    const tick = h('input', { type: 'checkbox', checked: !off.has(r.id), 'aria-label': 'Replace here' });
    const row = h('div', { class: 'rp-row' + (off.has(r.id) ? ' is-off' : '') });
    tick.addEventListener('change', () => { if (tick.checked) off.delete(r.id); else off.add(r.id); row.classList.toggle('is-off', !tick.checked); setAll(); syncBar(); });
    const before = h('div', { class: 'rp-text rp-before', dir: dirOf(r.text) }, ...snippet(r.text, RP.from).map((p) => (p.hit ? h('mark', { text: p.t }) : document.createTextNode(p.t))));
    const after = RP.to.trim() ? afterText(r, RP.from, RP.to.trim()) : '';
    const afterEl = after ? h('div', { class: 'rp-text rp-after', dir: dirOf(after) }, ...snippet(after, RP.to.trim()).map((p) => (p.hit ? h('mark', { text: p.t }) : document.createTextNode(p.t)))) : null;
    row.append(
      h('label', { class: 'rp-tick' }, tick),
      h('div', { class: 'rp-body' },
        h('div', { class: 'rp-where' }, h('b', { text: r.where.slice(1).join(' › ') || r.where[0] }), h('span', { class: 'mono', text: (r.lang === 'ar' ? 'Arabic' : 'English') + (r.n > 1 ? ' · ' + r.n + ' times' : '') }),
          h('button', { class: 'btn sm', type: 'button', text: 'Go there', onclick: () => goToSlot(r.go) })),
        before, afterEl));
    return row;
  }

  goBtn.addEventListener('click', () => {
    const f = RP.from.trim(), t = RP.to.trim();
    const pick = chosen(); if (!f || !t || !pick.length) return;
    const rec = applyReplace(pick, f, t);
    let glo = null;
    if (RP.glossary && t) glo = saveToGlossary(D, f, t, { note: 'Replaced everywhere on ' + new Date().toISOString().slice(0, 10) });
    RP.last = { rec, glo, from: f, to: t };
    touch(); updateTop();
    toast('Replaced ' + rec.count + (rec.count === 1 ? ' time' : ' times') + ' in ' + rec.done.length + (rec.done.length === 1 ? ' place' : ' places') + '.');
    rows = findEverywhere(D, f); off = new Set();
    draw(); showUndo();
  });

  function showUndo() {
    undoBox.textContent = '';
    const L = RP.last; if (!L) return;
    const n = L.rec.done.length;
    undoBox.append(h('div', { class: 'miss-done rp-done' },
      h('b', {}, 'Replaced ', h('bdi', { text: L.from }), ' with ', h('bdi', { text: L.to })),
      h('span', { text: ' in ' + n + (n === 1 ? ' place' : ' places') + '.' + (L.glo ? ' Saved to Approved wording, so the AI uses the new words from now on' + (L.glo.exact ? ' (' + L.glo.exact + ' approved ' + (L.glo.exact === 1 ? 'name' : 'names') + ' updated too)' : '') + '.' : '') + ' Press Publish to put it live.' }),
      h('span', { class: 'lc-acts' },
        h('button', { class: 'btn sm', type: 'button', text: 'Undo', onclick: () => {
          const back = undoReplace(L.rec);
          if (L.glo) { if (L.glo.before) D.glossary = L.glo.before; else delete D.glossary; }
          RP.last = null; touch(); updateTop(); toast('Put back ' + back + (back === 1 ? ' place.' : ' places.'));
          rows = RP.from.trim() ? findEverywhere(D, RP.from) : []; off = new Set(); draw(); showUndo();
        } }),
        L.glo ? h('button', { class: 'btn sm', type: 'button', text: 'Open Approved wording', onclick: () => openPanel('glossary') }) : null)));
  }

  /* words the glossary already says to avoid, with their replacement, that are still on the site */
  const fromGlossary = h('div', { class: 'rp-sugg' });
  const terms = ((D.glossary && D.glossary.terms) || []).filter((t) => t && t.kind === 'avoid' && t.on !== false);
  const sugg = [];
  terms.forEach((t) => {
    [[t.ar, t.insteadAr], [t.en, t.insteadEn]].forEach(([a, b]) => {
      if (!a || !b) return;
      const n = findEverywhere(D, a).length;
      if (n) sugg.push([a, b, n]);
    });
  });
  if (sugg.length) {
    fromGlossary.append(h('small', { class: 'mono', text: 'Words your Approved wording says to avoid, still on the site:' }),
      h('div', { class: 'lib-kinds' }, ...sugg.slice(0, 12).map(([a, b, n]) => h('button', { type: 'button', class: 'chip', dir: 'auto', text: a + ' → ' + b + ' (' + n + ')', onclick: () => { from.value = a; to.value = b; findNow(); } }))));
  }

  body.append(
    h('div', { class: 'rp-form' },
      h('label', { class: 'rp-field' }, h('span', { text: 'Find' }), from),
      h('label', { class: 'rp-field' }, h('span', { text: 'Replace with' }), to),
      h('button', { class: 'btn', type: 'button', text: 'Find', onclick: findNow })),
    h('label', { class: 'toggle' }, gl, 'Also save to Approved wording, so the AI writes the new words from now on'),
    fromGlossary, undoBox, sum, bar, list);
  bar.append(goBtn, h('button', { class: 'btn sm', type: 'button', text: 'Tick all', onclick: () => { off = new Set(); draw(); } }), h('button', { class: 'btn sm', type: 'button', text: 'Untick all', onclick: () => { off = new Set(rows.map((r) => r.id)); draw(); } }));
  if (RP.from.trim()) findNow(); else syncBar();
  showUndo();
}
