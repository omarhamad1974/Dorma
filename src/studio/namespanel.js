/* ================= STUDIO › NAMES TO FIX =================
   Site care → Site check: older pages, sections, pop-ups, flows, carousels and saved sections whose name says nothing, each with
   a suggestion to accept or change (names.js unnamedParts), and page addresses the studio made by itself. */
import { h } from './core';
import { Store } from './store';
import { Admin, card, openPanel, toast, touch } from './admin';
import { SECTION_TYPES } from './data';
import { nameIssue, renamePart, unnamedParts } from './names';
import './askname.css';

const WORD = { page: 'Page', section: 'Section', 'pop-up': 'Pop-up', flow: 'Flow', 'saved section': 'Saved section', carousel: 'Carousel', address: 'Web address' };
export const namesToFix = () => unnamedParts(Store.draft, SECTION_TYPES);
/** The card, or null when every name is fine. */
export function namesCard(redraw) {
  const rows = namesToFix(); if (!rows.length) return null;
  const save = (r, value, box, why) => { const bad = r.kind === 'address' ? '' : nameIssue(value);
    if (bad || !renamePart(Store.draft, r, value)) { why.textContent = bad || 'That address is taken, or has more than small letters, numbers and hyphens.'; why.hidden = false; box.classList.add('bad'); return; }
    touch(); toast(r.kind === 'address' ? 'Address changed. Every link on the site follows it.' : 'Named “' + value + '”.'); redraw(); };
  const row = (r) => { const box = h('input', { type: 'text', dir: r.kind === 'address' ? 'ltr' : 'auto', value: r.suggest, placeholder: 'Type a name', 'aria-label': 'Name for this ' + r.kind }), why = h('p', { class: 'an-why', hidden: true });
    return h('div', { class: 'nm-row' }, h('span', { class: 'nm-what' }, h('b', { text: WORD[r.kind] + (r.now ? ' “' + r.now + '”' : r.type ? ' (' + r.type + ', no name)' : ' (no name)') }), r.where ? h('small', { text: ' · ' + r.where }) : null, r.kind === 'address' ? h('small', { text: ' · links people saved to the old address will open the home page' }) : null),
      box, h('button', { type: 'button', class: 'btn sm primary', text: 'Save', onclick: () => save(r, box.value.trim(), box, why) }),
      h('button', { type: 'button', class: 'btn sm', text: 'Open', onclick: () => { Admin.sel[r.go.panel] = r.go.sel; Admin.openSec = r.go.section || ''; openPanel(r.go.panel); } }), why); };
  const ready = rows.filter((r) => r.kind !== 'address' && r.suggest && !nameIssue(r.suggest)), more = rows.slice(12);
  return card(h('span', { class: 'grow' }, 'Names to fix · ' + rows.length),
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'These have no real name yet, so they are easy to lose. A suggestion is filled in: save it or type your own.' }),
    ready.length > 1 ? h('button', { type: 'button', class: 'btn sm', style: 'align-self:flex-start', text: 'Use all ' + ready.length + ' suggestions', onclick: () => { const n = ready.filter((r) => renamePart(Store.draft, r, r.suggest)).length; touch(); toast(n + ' named. Undo takes it back.'); redraw(); } }) : null,
    h('div', { class: 'nm-list' }, ...rows.slice(0, 12).map(row)), more.length ? h('details', {}, h('summary', { text: 'Show ' + more.length + ' more' }), h('div', { class: 'nm-list' }, ...more.map(row))) : null);
}
