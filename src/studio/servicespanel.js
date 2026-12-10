/* ================= STUDIO › CONTENT › SERVICES: one icon and one colour per service =================
   Each service is a page marked as a service (page.service = { on, icon, color }). Its icon and colour show wherever
   the service does: items and cards that open it, Services sections, flow buttons, its pop-up title and (if chosen)
   the top of its page. The rules are in servicelook.js (they run when the site is drawn, so nothing else is copied). */
import { h, plain, iconSvg } from './core';
import { Store } from './store';
import { card, toast, touch, openPanel, fieldsFor, IC, Admin } from './admin';
import { askConfirm } from './confirmdlg';
import './servicespanel.css';
import { servicePages, suggestServices, commonIcon, serviceUseCount, modalServicePage, serviceLookSettings } from './servicelook';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const title = (p) => { const t = p && p.title; return isObj(t) ? [t.en || '', t.ar || ''] : [String(t || p.id), '']; };

function markService(D, p) {
  if (!isObj(p.service)) p.service = { on: true, icon: commonIcon(D, p.id) || '', color: '' };
  else p.service.on = true;
}

export function panelServices(body) {
  const D = Store.draft, redraw = () => openPanel('services');
  if (!isObj(D.site.serviceLook)) D.site.serviceLook = serviceLookSettings(D);
  body.append(h('p', { class: 'adm-intro', text: 'Give each service one icon and one colour. They show everywhere the service appears: items and cards that open it, Services sections, flow buttons, its pop-up title and, if you like, the top of its page. Change the icon here once and every place follows.' }));

  /* ---------- the list ---------- */
  const list = h('div', { class: 'svc-list' }), mine = servicePages(D);
  if (!mine.length) list.append(h('p', { class: 'hint', text: 'No services yet. Use "Find my services" to add the pages your Services sections and service pop-ups open, or add one page at a time below.' }));
  mine.forEach((p) => {
    const [en, ar] = title(p), uses = serviceUseCount(D, p.id), pop = (D.modals || []).find((m) => m && modalServicePage(D, m) === p.id);
    const sw = h('span', { class: 'svc-sw', 'aria-hidden': 'true' });
    const paint = () => { sw.innerHTML = p.service.icon ? iconSvg(D, p.service.icon) : ''; sw.style.color = p.service.color || ''; };
    const popSel = h('select', { 'aria-label': 'Its pop-up', onchange: () => {
      (D.modals || []).forEach((m) => { if (m && m.servicePage === p.id) delete m.servicePage; });
      const m = (D.modals || []).find((x) => x && x.id === popSel.value); if (m) m.servicePage = p.id;
      touch(); redraw(); } }, h('option', { value: '', text: 'No pop-up' }));
    (D.modals || []).forEach((m) => { if (!m || !m.id) return; const o = h('option', { value: m.id, text: (plain(m.title) || m.id) + ' (' + m.id + ')' }); if (pop && pop.id === m.id) o.selected = true; popSel.append(o); });
    const row = h('details', { class: 'svc-row' },
      h('summary', { class: 'svc-head' }, sw,
        h('span', { class: 'grow' }, h('b', { text: en }), ar ? h('span', { class: 'svc-ar', dir: 'rtl', lang: 'ar', text: ar }) : null,
          h('small', { class: 'hint', text: uses ? ' Shows in ' + uses + (uses === 1 ? ' place' : ' places') : ' Nothing opens this service yet' })),
        h('button', { class: 'btn sm', type: 'button', text: 'Open page', onclick: (e) => { e.preventDefault(); Admin.sel.pages = p.id; openPanel('pages'); } }),
        h('button', { class: 'btn sm danger', type: 'button', text: 'Remove', title: 'Stop treating this page as a service (the page stays)',
          onclick: (e) => { e.preventDefault(); askConfirm({ msg: 'Remove "' + en + '" from your services? The page stays; things that open it go back to their own icons.', yesLabel: 'Remove',
            yes: () => { delete p.service; touch(); redraw(); toast('Removed from services.'); } }); } })),
      fieldsFor(p.service, [['icon', 'icon', 'Icon', { wide: true }], ['color', 'color', 'Colour', { optional: true, placeholder: 'Site icon colour', globalLabel: 'Use site icon colour' }]], () => { paint(); touch(); }),
      h('div', { class: 'field wide svc-pop' }, h('label', { text: 'Its pop-up (found by name; pick another if needed)' }), popSel));
    if (!p.service.icon) row.open = true; // a new service without an icon opens ready to pick one
    paint(); list.append(row);
  });

  /* ---------- adding ---------- */
  const tools = h('div', { class: 'row-tools' });
  const found = suggestServices(D);
  if (found.length) tools.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Find my services (' + found.length + ')',
    title: 'Adds the pages your Services sections link to and the pages with a matching pop-up, starting each with the icon already used most for it.',
    onclick: () => { found.forEach((id) => { const p = D.pages.find((x) => x && x.id === id); if (p) markService(D, p); }); touch(); redraw(); toast('Added ' + found.length + ' services. Check each icon and colour.'); } }));
  const marked = new Set(mine.map((p) => p.id));
  const pick = h('select', { 'aria-label': 'Add a page as a service' }, h('option', { value: '', text: 'Add a page as a service…' }));
  (D.pages || []).forEach((p) => { if (p && p.id && !marked.has(p.id)) pick.append(h('option', { value: p.id, text: title(p)[0] || p.id })); });
  pick.onchange = () => { const p = D.pages.find((x) => x && x.id === pick.value); if (!p) return; markService(D, p); touch(); redraw(); };
  tools.append(h('div', { class: 'field svc-add' }, pick));
  body.append(card(h('span', { class: 'grow' }, 'Your services'), h('p', { class: 'hint', text: 'Open a service to change its icon, colour or pop-up.' }), tools, list));

  /* ---------- where they show ---------- */
  body.append(card('Where service icons show', fieldsFor(D.site.serviceLook, [
    ['on', 'toggle', 'Use service icons and colours'],
    ['items', 'toggle', 'Items and cards that open a service (linked items, cards, rows, Services sections, moving strips, tile grids)'],
    ['flows', 'toggle', 'Flow buttons that open a service'],
    ['modals', 'toggle', 'The title of a service\'s pop-up'],
    ['pageTop', 'toggle', 'The title at the top of each service page'],
    ['wins', 'select', 'When an item already has its own icon', { options: [['service', 'Show the service icon (recommended)'], ['own', 'Keep the item\'s own icon']], adv: true,
      hint: 'Any single item can still keep its own icon: open it and switch on "Keep this icon here".' }]
  ], () => touch())));
}
