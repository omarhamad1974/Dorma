/* ================= STUDIO › PAGES AND CONTENT › CLIENT NEEDS =================
   What clients want to do ("Opening a store"), each pointing at services on the tree. One card per need: words, services
   in order, picture. Under the list: where the finder shows, and where "Request a quote" goes. Model: needs.js. */
import './finder.css';
import { h, plain, uid, iconSvg, mediaNode } from './core';
import { Store } from './store';
import { IC, Admin, card, toast, touch, openPanel, fieldsFor, subCard } from './admin';
import { armedSortable } from './dragarm';
import { shownCategories, isServiceCat, catDepth, catChain } from './libcats';
import { coverOf } from './servicesfill';
import { ON_CARD, addNeedExamples, needIssues, needPicture, normalizeNeeds, quotePage } from './needs';
import { TEMPLATES } from './blocks';

const redraw = () => openPanel('needs');
const editable = () => !Admin.readOnly;
const clone = (o) => JSON.parse(JSON.stringify(o));
const fromTemplate = (id) => { const t = TEMPLATES.find((x) => x.id === id); return { id: uid('s'), type: t.type, ...clone(t.make()) }; };

export function panelNeeds(body) {
  const D = Store.draft; normalizeNeeds(D);
  const list = D.needs;
  body.append(h('p', { class: 'adm-intro' }, 'What your clients want to do, in their own words. Each need points to the services that help, so you never write a service twice. Services stay in ',
    h('button', { type: 'button', class: 'linkish', text: 'Services and categories', onclick: () => openPanel('categories') }), '. A need changed here changes everywhere it shows.'));

  /* ---------- the list ---------- */
  const box = h('div', { class: 'sub-list' });
  const cover = (c) => coverOf(D, c);
  list.forEach((n, i) => {
    const thumb = () => { const m = needPicture(D, n, cover), ic = n.icon ? iconSvg(D, n.icon) : ''; return h('span', { class: 'sub-thumb' + (m ? '' : ' st-empty'), html: m ? '' : ic || '' }, m ? mediaNode(D, m, { res: 200 }) : null); };
    const el = subCard(n, { title: () => plain(n.title) || 'New need', kind: '', thumb, open: Admin.sel.needs === n.id,
      body: () => detail(D, n, cover),
      onToggleHidden: () => { n.hidden = !n.hidden; touch(); },
      onDuplicate: () => { const c = { ...clone(n), id: uid('need') }; list.splice(i + 1, 0, c); Admin.sel.needs = c.id; touch(); redraw(); },
      onRemove: () => { list.splice(i, 1); touch(); redraw(); } });
    const issues = needIssues(D, n, cover); if (issues.length) el.querySelector('.sub-head .t').after(h('span', { class: 'k', title: issues.join('\n'), text: 'To check' }));
    box.append(el);
  });
  if (list.length > 1) armedSortable(box, { handle: '.handle', draggable: '.sub-item', animation: 180, ghostClass: 'sortable-ghost', onEnd: (e) => { if (e.oldIndex === e.newIndex) return; const [m] = list.splice(e.oldIndex, 1); list.splice(e.newIndex, 0, m); touch(); redraw(); } });
  if (!list.length) box.append(h('p', { class: 'hint', text: 'No needs yet. Start with the ready examples and change them, or add your own.' }));
  const add = h('div', { class: 'sub-add' },
    h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Add a need', onclick: () => { const n = { id: uid('need'), title: '', text: '', desc: '', services: [], media: '', icon: '', page: '', hidden: false }; list.push(n); Admin.sel.needs = n.id; touch(); redraw(); } }),
    list.length < 4 ? h('button', { class: 'btn sm', type: 'button', text: 'Add ready examples', title: 'Ten common needs in English and Arabic, matched to your services', onclick: () => { const k = addNeedExamples(D); touch(); redraw(); toast(k + ' needs added. Check their words and services.'); } }) : null);
  body.append(card('Client needs', h('p', { class: 'hint', style: 'margin:0 0 10px', text: 'Shown in this order. Drag to reorder.' }), box, editable() ? add : null));

  body.append(placesCard(D), quoteCard(D));
}

function detail(D, n, cover) {
  const wrap = h('div'), warn = h('div'), svc = h('div', { class: 'nd-svcs' });
  const check = () => { const l = needIssues(D, n, cover); warn.textContent = ''; if (l.length) warn.append(h('div', { class: 'nd-warn' }, h('ul', {}, ...l.map((t) => h('li', { text: t }))))); };
  const changed = () => { check(); touch(); };
  const byId = new Map((D.categories || []).map((c) => [c && c.id, c]));
  const name = (id) => { const c = byId.get(id); return c ? plain(c.label) || id : 'Removed service'; };
  const group = (id) => catChain(D, id).slice(1).map((c) => plain(c.label)).join(' · ');
  const draw = () => {
    svc.textContent = '';
    n.services.forEach((id, i) => svc.append(h('div', { class: 'nd-row', 'data-id': id }, h('span', { class: 'handle', html: IC.grip, 'aria-hidden': 'true' }),
      h('span', { class: 'grow' }, name(id), h('small', { text: (i < ON_CARD ? 'On the card' : 'In the pop-up only') + (group(id) ? ' · ' + group(id) : '') })),
      h('button', { class: 'x', type: 'button', 'aria-label': 'Take out ' + name(id), title: 'Take out', html: IC.x, onclick: () => { n.services = n.services.filter((x) => x !== id); draw(); changed(); } }))));
    if (n.services.length > 1) armedSortable(svc, { handle: '.handle', draggable: '.nd-row', animation: 160, onEnd: () => { n.services = [...svc.querySelectorAll('.nd-row')].map((x) => x.dataset.id); draw(); changed(); } });
    const pick = h('select', { 'aria-label': 'Add a service' }, h('option', { value: '', text: '＋ Add a service…' }),
      ...shownCategories(D, '', { all: true }).filter((c) => c && c.id && isServiceCat(D, c.id) && !n.services.includes(c.id) && catDepth(D, c.id) > 0)
        .map((c) => h('option', { value: c.id, text: '› '.repeat(catDepth(D, c.id) - 1) + (plain(c.label) || c.id) + (c.off ? ' (hidden for now)' : '') })));
    pick.addEventListener('change', () => { if (!pick.value) return; n.services = [...n.services, pick.value]; draw(); changed(); });
    svc.append(pick);
  };
  draw(); check();
  wrap.append(warn,
    fieldsFor(n, [['title', 'text', 'What the client wants to do', { wide: true, hint: 'For example: Opening or renovating a store' }], ['text', 'area', 'One short line', { wide: true }]], changed),
    h('div', { class: 'fields' }, h('div', { class: 'field wide' }, h('span', { class: 'lbl', text: 'Services that help' }), svc, h('p', { class: 'hint nd-say', text: 'Drag to reorder. The first three show on the card; all of them show in the pop-up and go into the quote request.' }))),
    fieldsFor(n, [['media', 'media', 'Picture (empty = from the first service that has one)', { wide: true, allowNone: true }], ['icon', 'icon', 'Icon (when there is no picture; empty = the first service\'s icon)', { adv: true }],
      ['desc', 'area', 'Longer text in its pop-up (empty = the short line)', { wide: true, adv: true }], ['page', 'page', 'Open this page instead of the automatic pop-up', { adv: true }]], changed));
  return wrap;
}

/* ---------- where it shows ---------- */
function placesCard(D) {
  const places = (D.pages || []).filter((p) => p && (p.sections || []).some((s) => s && s.type === 'finder'));
  const box = h('div');
  box.append(places.length ? h('ul', { class: 'shop-places' }, ...places.map((p) => h('li', {}, h('button', { type: 'button', class: 'linkish', text: 'Page: ' + (plain(p.title) || p.id), onclick: () => { Admin.sel.pages = p.id; openPanel('pages'); } }), p.sections.filter((s) => s.type === 'finder').every((s) => s.hidden) ? ' (hidden)' : '')))
    : h('p', { class: 'hint', text: 'Not on any page yet.' }));
  const home = (D.pages || []).find((p) => p && p.id === ((D.site || {}).homePage || 'home'));
  if (home && !places.includes(home) && editable()) box.append(h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Put the finder on Home, under the carousel', onclick: () => {
    const at = home.sections.findIndex((s) => s && s.type === 'heroCarousel'); home.sections.splice(at + 1, 0, fromTemplate('finder')); touch(); redraw(); toast('Added to Home. See it in the Live preview, then Publish.'); } }));
  box.append(h('p', { class: 'hint', text: 'On any page: press ＋ and choose Solution finder (By need · By service).' }));
  return card('Where the finder shows', box);
}

/* ---------- Request a quote ---------- */
function quoteCard(D) {
  D.site.quoteAsk = { page: '', label: '', off: false, inServices: true, ...(D.site.quoteAsk || {}) };
  const q = D.site.quoteAsk, to = quotePage(D), pg = (D.pages || []).find((p) => p && p.id === to), box = h('div');
  box.append(h('p', { class: 'hint', style: 'margin:0 0 10px', text: pg ? 'Opens the page “' + (plain(pg.title) || pg.id) + '” with the services already picked. The visitor can add or take out services there.' : 'No page has the Project brief form showing yet, so the button stays off the site.' }));
  if (!pg && editable()) box.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Make a Request a quote page', onclick: () => {
    let id = 'quote', k = 2; while (D.pages.some((p) => p && p.id === id)) id = 'quote-' + k++;
    D.pages.push({ id, title: { en: 'Request a quote', ar: 'اطلب عرض سعر' }, nav: false, layout: 'cinematic', sections: [fromTemplate('brief-campaign')] });
    q.page = id; touch(); redraw(); toast('Page made. It is not in the menu; switch that on in Pages if you want it there.'); } }));
  box.append(fieldsFor(q, [['label', 'text', 'Words on the button (empty = “Request a quote”)', { wide: true }], ['page', 'page', 'Page with the Project brief form (empty = the first page that has one)'],
    ['inServices', 'toggle', 'Show it in every service\'s automatic pop-up'], ['off', 'toggle', 'Switch the button off everywhere']], () => touch()));
  return card('Request a quote', box);
}
