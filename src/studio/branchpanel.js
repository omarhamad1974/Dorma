/* ================= STUDIO › SITE BASICS › BRANCHES =================
   One card per branch: name, what it is, address, numbers, hours, photo and map, with the map drawn right there so the
   pin can be checked. Under the list: where the branches show on the site. Model: branches.js. */
import './branches.css';
import { h, plain, uid, mediaItem, mediaNode } from './core';
import { Store } from './store';
import { IC, Admin, card, toast, touch, openPanel, fieldsFor, subCard } from './admin';
import { armedSortable } from './dragarm';
import { BRANCH_BLANK, normalizeBranches, branchIssues, mapNote, mapSrc, directionsHref } from './branches';
import { isSpot } from './spotlight';
import { TEMPLATES } from './blocks';

const redraw = () => openPanel('branches');
const editable = () => !Admin.readOnly;
const clone = (o) => JSON.parse(JSON.stringify(o));
const P = (v) => plain(v == null ? '' : v).trim();

export function panelBranches(body) {
  const D = Store.draft; normalizeBranches(D);
  const list = D.branches;
  body.append(h('p', { class: 'adm-intro', text: 'Every place your company works from, each with its own address, numbers, hours and map. Type a branch once here: every Branches section on the site shows it, and changing it here changes it everywhere.' }));
  const box = h('div', { class: 'sub-list' });
  list.forEach((b, i) => {
    const thumb = () => { const m = b.media && mediaItem(D, b.media); return h('span', { class: 'sub-thumb' + (m ? '' : ' st-empty') }, m ? mediaNode(D, b.media, { res: 200 }) : null); };
    const el = subCard(b, { title: () => P(b.title) || 'New branch', kind: P(b.what), thumb, open: Admin.sel.branches === b.id, body: () => detail(b),
      onToggleHidden: () => { b.hidden = !b.hidden; touch(); },
      onDuplicate: () => { const c = { ...clone(b), id: uid('br') }; list.splice(i + 1, 0, c); Admin.sel.branches = c.id; touch(); redraw(); },
      onRemove: () => { list.splice(i, 1); touch(); redraw(); } });
    const issues = branchIssues(b); if (issues.length) el.querySelector('.sub-head .t').after(h('span', { class: 'k', title: issues.join('\n'), text: 'To check' }));
    box.append(el);
  });
  if (list.length > 1) armedSortable(box, { handle: '.handle', draggable: '.sub-item', animation: 180, ghostClass: 'sortable-ghost', onEnd: (e) => { if (e.oldIndex === e.newIndex) return; const [m] = list.splice(e.oldIndex, 1); list.splice(e.newIndex, 0, m); touch(); redraw(); } });
  if (!list.length) box.append(h('p', { class: 'hint', text: 'No branches yet.' }));
  const add = h('div', { class: 'sub-add' }, h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Add a branch', onclick: () => { const b = { id: uid('br'), ...clone(BRANCH_BLANK) }; list.push(b); Admin.sel.branches = b.id; touch(); redraw(); } }));
  body.append(card('Your branches', h('p', { class: 'hint', style: 'margin:0 0 10px', text: 'Shown in this order. Drag to reorder. A hidden branch is not shown to visitors or to Google.' }), box, editable() ? add : null));
  body.append(placesCard(D));
}

function detail(b) {
  const note = h('p', { class: 'br-note', role: 'status' }), look = h('div', { class: 'br-look' });
  let was = null, timer = 0;
  const drawMap = () => { const src = mapSrc(b, 'en'); if (src === was) return; was = src; look.textContent = '';
    if (!src) return;
    look.append(h('div', { class: 'br-map', 'data-h': 'm' }, h('iframe', { src, title: 'Map preview', loading: 'lazy', referrerpolicy: 'no-referrer-when-downgrade' })),
      h('p', { class: 'hint' }, 'This is the map visitors see. ', h('a', { class: 'linkish', href: directionsHref(b), target: '_blank', rel: 'noopener', text: 'Try the Directions link' }))); };
  const say = () => { const [ok, words] = mapNote(b); note.textContent = words; note.classList.toggle('bad', !ok); };
  const changed = () => { say(); clearTimeout(timer); timer = setTimeout(drawMap, 900); touch(); }; // not on every letter typed
  say(); drawMap();
  return h('div', {},
    fieldsFor(b, [['title', 'text', 'Branch name (e.g. Main office)', { noAi: true }], ['what', 'text', 'What it is (e.g. Agency, Print house; optional)', { noAi: true }],
      ['address', 'area', 'Address', { wide: true, noAi: true, rich: false }],
      ['phone', 'text', 'Phone', { noAi: true, lang: 'en', placeholder: '+971 4 123 4567' }], ['phone2', 'text', 'Second phone (optional)', { noAi: true, lang: 'en' }],
      ['whatsapp', 'text', 'WhatsApp number (empty = no WhatsApp button)', { noAi: true, lang: 'en', placeholder: '+971 50 123 4567' }], ['email', 'text', 'Email (optional)', { noAi: true, lang: 'en', placeholder: 'name@company.com' }],
      ['hours', 'area', 'Working hours, one line each (optional)', { wide: true, noAi: true, rich: false }],
      ['media', 'media', 'Photo of the branch (optional)'],
      ['map', 'text', 'Exact spot on Google Maps (optional)', { wide: true, noAi: true, lang: 'en', placeholder: 'Coordinates, a Google Maps address, or the “Embed a map” code',
        hint: 'On a computer: open the place in Google Maps → Share → Embed a map → Copy HTML, and paste it here. On a phone: hold your finger on the spot, copy the two numbers that appear, and paste them here.' }],
      ['zoom', 'number', 'How close the map is (3 = country, 20 = building)', { min: 3, max: 20, step: 1, adv: true, hint: 'Not used with the “Embed a map” code, which keeps its own.' }]], changed),
    note, look);
}

/** Where the branches show, and one press to put them on a page. */
function placesCard(D) {
  const on = (D.pages || []).filter((p) => p && (p.sections || []).some((s) => s && s.type === 'branches'));
  const open = (id) => { Admin.sel.pages = id; openPanel('pages'); };
  const pages = (D.pages || []).filter((p) => p && !isSpot(p) && !on.includes(p));
  const sel = h('select', { 'aria-label': 'Page' }, ...pages.map((p) => h('option', { value: p.id, text: P(p.title) || p.id })));
  const contact = pages.find((p) => /contact/i.test(p.id + ' ' + P(p.title))); if (contact) sel.value = contact.id;
  const put = () => { const p = pages.find((x) => x.id === sel.value); if (!p) return; const t = TEMPLATES.find((x) => x.id === 'branches-cards');
    p.sections = p.sections || []; p.sections.push({ id: uid('s'), type: t.type, ...clone(t.make()) }); touch(); toast('Branches added at the end of ' + (P(p.title) || p.id) + '. Publish to make it live.'); redraw(); };
  return card('Where they show', on.length
    ? h('p', { class: 'hint', style: 'margin:0 0 10px' }, 'On: ', ...on.flatMap((p, i) => [i ? ', ' : '', h('button', { type: 'button', class: 'linkish', text: P(p.title) || p.id, onclick: () => open(p.id) })]))
    : h('p', { class: 'hint', style: 'margin:0 0 10px', text: 'Not on any page yet, so visitors can’t see them.' }),
  editable() && pages.length ? h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center' }, sel, h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add the branches to this page', onclick: put })) : null,
  h('p', { class: 'hint', text: 'You can also add “Branches” from the ＋ on any page, and choose there which branches show, cards or one large map, and which buttons.' }));
}
