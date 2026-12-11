/* ================= STUDIO › CLIENTS › WISH LISTS =================
   Wish lists visitors made in a Shop section: who sent it (a signed-in client, or a name with an email or phone),
   the products and quantities (copied from the published product when it was sent), their note, when, and a status
   (new, seen, quoted, closed). A signed-in client's list shows here while they are still choosing ("Still choosing").
   Print one, export one or all as CSV (Excel), turn a sender into a lead, link a list to a client.
   Changes save at once (no Publish: wish lists are never part of the public site settings). Model: shop.js. */
import './shoppanel.css';
import { h, plain, mediaNode } from './core';
import { Store, listWishlists, updateWishlist, deleteWishlist, Clients, loadClients, saveClient, Proposals, loadProposals, saveProposal, myUserId, teamPeople, Team } from './store';
import { IC, card, toast, openPanel, confirmInline, masterDetail, Admin } from './admin';
import { STATUS, statusName, wishCsv, priceText, fmtMoney, catalogueById, catalogueName, num } from './shop';
import { proposalDefaults, newCode, applyKit } from './proposals';
import { offerData } from './offerpanel';
import { newClient, clientName } from './clients';
import { can } from './roles';

const V = { show: 'open', rows: [], where: 'db', me: '', mine: false };
const editable = () => can(Store.perms, 'clients', 'edit');
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const when = (t) => { const d = Date.parse(t || ''); return isNaN(d) ? '' : new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const L = (v) => (v && typeof v === 'object' ? [v.en, v.ar].filter(Boolean).join(' / ') : String(v ?? ''));
const clientOf = (w) => (w.client_id ? (Clients.rows || []).find((c) => c.id === w.client_id) : null);
const who = (w) => { const c = clientOf(w); return c ? clientName(c) : w.name || w.email || w.phone || 'Someone'; };
const qtySum = (w) => (w.items || []).reduce((a, it) => a + (+it.qty || 0), 0);

export async function panelWishlists(body) {
  body.append(h('p', { class: 'adm-intro', text: 'Loading wish lists…' }));
  const [r, me] = await Promise.all([listWishlists(), myUserId(), loadClients(), loadProposals().catch(() => []), teamPeople().catch(() => [])]); if (!body.isConnected) return;
  V.rows = r.rows; V.where = r.where; V.me = me; body.textContent = '';
  /* from a catalogue presentation: "Selections received" opens the lists sent from it */
  const only = Admin.wishFilter && Admin.wishFilter.proposal ? Admin.wishFilter.proposal : '';
  if (only) { const pr = (Proposals.rows || []).find((x) => x.id === only);
    body.append(h('p', { class: 'role-note' }, 'Showing selections sent from the client link for ' + ((pr && plain(pr.data && pr.data.client && pr.data.client.name)) || 'a catalogue') + '. ',
      h('button', { type: 'button', class: 'linkish', text: 'Show all wish lists', onclick: () => { Admin.wishFilter = null; openPanel('wishlists'); } }))); }
  const base = (w) => (!only || w.proposal_id === only) && (!V.mine || w.assigned_to === V.me);
  body.append(h('p', { class: 'adm-intro' }, 'Products and quantities visitors chose in a Shop section, or clients picked from a catalogue link, and sent to you, newest first. ',
    'A signed-in client\'s list also shows while they are still choosing. Products are added under ', h('button', { type: 'button', class: 'linkish', text: 'Pages and content → Products', onclick: () => openPanel('shop') }), '.'));
  if (r.missing) body.append(h('p', { class: 'role-note', text: 'The wish list table isn\'t set up in the database yet. It arrives with the next database update from GitHub.' }));
  else if (V.where === 'local') body.append(h('p', { class: 'role-note', text: 'This studio saves in this browser only: these are the lists sent from this browser\'s preview.' }));
  const n = (f) => V.rows.filter((w) => base(w) && f(w)).length;
  const views = [['open', 'To answer', (w) => w.status === 'new' || w.status === 'seen'], ['new', 'New', (w) => w.status === 'new'], ['draft', 'Still choosing', (w) => w.status === 'draft'], ['done', 'Quoted or closed', (w) => w.status === 'quoted' || w.status === 'closed'], ['all', 'All', () => true]];
  const cur = views.find((v) => v[0] === V.show) || views[0];
  body.append(h('div', { class: 'pr-tools' },
    h('div', { class: 'pr-view', role: 'group', 'aria-label': 'Show' }, ...views.map(([k, l, f]) => h('button', { type: 'button', class: 'btn sm' + (V.show === k ? ' on' : ''), 'aria-pressed': String(V.show === k), text: l + ' (' + n(f) + ')', onclick: () => { V.show = k; openPanel('wishlists'); } }))),
    V.rows.some((w) => w.assigned_to) || V.mine ? h('label', { class: 'toggle' }, (() => { const i = h('input', { type: 'checkbox' }); i.checked = V.mine; i.addEventListener('change', () => { V.mine = i.checked; openPanel('wishlists'); }); return i; })(), 'For me') : null,
    V.rows.length ? h('button', { class: 'btn sm', type: 'button', text: 'Export these as CSV', onclick: () => download(V.rows.filter((w) => base(w) && cur[2](w)), 'wish-lists') }) : null));
  const items = () => V.rows.filter((w) => base(w) && cur[2](w));
  if (!items().length) { body.append(card(V.rows.length ? 'Nothing here' : 'No wish lists yet', h('p', { class: 'adm-intro', style: 'margin:0', text: 'When a visitor sends a wish list from a Shop section, it shows here and on the Clients tab badge.' }))); return; }
  masterDetail(body, { items, selKey: 'wishlists', label: (w) => who(w),
    kind: (w) => [statusName(w.status), w.proposal_id || w.catalogue ? 'catalogue' : '', (w.items || []).length + ' products', personName(w.assigned_to) ? 'for ' + personName(w.assigned_to) : '', when(w.sent_at || w.updated_at)].filter(Boolean).join(' · '),
    detail: (w, redrawList) => detail(w, redrawList) });
}

function detail(w, redrawList) {
  const D = Store.draft, c = clientOf(w), out = [];
  if (w.status === 'new' && editable()) { w.status = 'seen'; void updateWishlist(w.id, { status: 'seen' }, V.where); }
  const set = async (patch) => { Object.assign(w, patch); const ok = await updateWishlist(w.id, patch, V.where); if (!ok) toast('Couldn\'t save that change. Try again.'); redrawList(); };
  /* who and status */
  const st = h('select', { 'aria-label': 'Status', disabled: !editable() }, ...STATUS.filter(([k]) => k !== 'draft' || w.status === 'draft').map(([k, l]) => { const o = h('option', { value: k, text: l }); if (k === w.status) o.selected = true; return o; }));
  st.addEventListener('change', () => set({ status: st.value }));
  const contact = h('dl', { class: 'wl-facts' });
  const fact = (k, v, href) => { if (v) contact.append(h('div', {}, h('dt', { class: 'mono', text: k }), h('dd', {}, href ? h('a', { href, text: v }) : v))); };
  fact('From', c ? clientName(c) + ' (' + (c.kind === 'client' ? 'client' : 'lead') + (w.account_id ? ', signed in' : '') + ')' : w.name);
  fact('Email', w.email || (c && c.data.contact.email), 'mailto:' + (w.email || (c && c.data.contact.email) || ''));
  fact('Phone', w.phone || (c && c.data.contact.phone), 'tel:' + (w.phone || (c && c.data.contact.phone) || '').replace(/[^+0-9]/g, ''));
  fact('Company', w.company);
  fact(w.status === 'draft' ? 'Last change' : 'Sent', when(w.sent_at || w.updated_at));
  fact('Language', w.lang === 'ar' ? 'Arabic' : w.lang === 'en' ? 'English' : '');
  fact('From the page', w.page ? '#' + w.page : '');
  fact('Site', w.site || '');
  const pr = w.proposal_id ? (Proposals.rows || []).find((x) => x.id === w.proposal_id) : null, cat = w.catalogue ? catalogueById(D, w.catalogue) : null;
  if (w.proposal_id || w.catalogue) fact('Catalogue', (cat ? catalogueName(cat) : (pr && pr.data && pr.data.catalogue && pr.data.catalogue.snap ? plain(pr.data.catalogue.snap.title) || 'A catalogue' : 'A catalogue (since deleted)')) + (pr ? ' · client link ' + pr.slug : ''));
  if (w.assigned_to) fact('For', personName(w.assigned_to) || (pr && pr.data.catalogue.toName) || 'A team member');
  const linkTools = h('div', { class: 'pr-actions' });
  if (pr) linkTools.append(h('button', { class: 'btn sm', type: 'button', text: 'Open the client link', onclick: () => { Admin.sel.proposal = pr.id; openPanel('proposals'); } }));
  if (c) linkTools.append(h('button', { class: 'btn sm', type: 'button', text: 'Open ' + clientName(c), onclick: () => { Admin.sel.client = c.id; openPanel('clients'); } }));
  else if (editable() && w.status !== 'draft') {
    linkTools.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Make a lead from this', title: 'Adds them to Clients and leads with this name, email, phone and company, and links this list to them',
      onclick: async () => { const r = newClient(uuid(), 'lead'); r.name = (w.company || w.name || w.email || 'New lead').slice(0, 120); r.data.contact.person = w.company ? w.name : ''; r.data.contact.email = w.email; r.data.contact.phone = w.phone; r.data.source = 'Wish list from the website';
        Clients.rows.unshift(r); const ok = await saveClient(r); if (!ok) { toast('Couldn\'t add the lead. Try again.'); return; } await set({ client_id: r.id }); toast('Added ' + r.name + ' to Clients and leads.'); openPanel('wishlists'); } }));
    const sel = h('select', { 'aria-label': 'Link to a client or lead' }, h('option', { value: '', text: 'Or link to a client or lead…' }), ...(Clients.rows || []).map((x) => h('option', { value: x.id, text: clientName(x) })));
    sel.addEventListener('change', () => { if (sel.value) set({ client_id: sel.value }).then(() => openPanel('wishlists')); });
    linkTools.append(sel);
  }
  out.push(card(h('span', { class: 'grow' }, 'Wish list from ' + who(w)), h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', { text: 'Status' }), st)), contact, linkTools));
  /* products */
  const cur = (D.shop && D.shop.currency) || '';
  const rows = (w.items || []).map((it) => {
    const live = (D.products || []).find((p) => p.id === it.id);
    const pic = it.media && (D.media || []).some((m) => m.id === it.media) ? mediaNode(D, it.media, { w: 120, hh: 120, thumb: true }) : null;
    return h('tr', {}, h('td', { class: 'wl-pic' }, pic), h('td', {}, h('b', { text: L(it.title) || it.id }), it.sku ? h('small', { class: 'mono', text: ' ' + it.sku }) : null,
      live ? null : h('small', { class: 'hint', text: ' (no longer in the shop)' })),
    h('td', { class: 'num', text: (+it.qty || 0).toLocaleString('en-US') + (L(it.unit) ? ' ' + L(it.unit) : '') }), h('td', { class: 'num', text: it.moq > 1 ? (+it.moq).toLocaleString('en-US') : '' }),
    h('td', { text: priceText({ priceFrom: it.priceFrom, priceTo: it.priceTo, priceNote: L(it.priceNote) }, cur) }));
  });
  out.push(card('Products (' + (w.items || []).length + ', ' + qtySum(w).toLocaleString('en-US') + ' pieces in all)',
    h('div', { class: 'wl-scroll' }, h('table', { class: 'wl-table' }, h('thead', {}, h('tr', {}, h('th', {}), h('th', { text: 'Product' }), h('th', { class: 'num', text: 'Quantity' }), h('th', { class: 'num', text: 'MOQ' }), h('th', { text: 'Price shown then' }))), h('tbody', {}, ...rows))),
    w.note ? h('blockquote', { class: 'wl-note', text: w.note }) : null,
    h('div', { class: 'pr-actions' },
      h('button', { class: 'btn sm', type: 'button', text: 'Print', onclick: () => printList(w) }),
      h('button', { class: 'btn sm', type: 'button', text: 'Export CSV', onclick: () => download([w], 'wish-list-' + who(w)) }),
      w.status !== 'draft' && can(Store.perms, 'proposals', 'edit') || Store.mode !== 'db' ? h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Make a price offer from this', title: 'Starts a price offer in Presentations (switched off) with these products, pictures and quantities. Unit prices are filled in only where the product has one price; check every line.',
        onclick: () => makeOffer(w, set) }) : null)));
  /* notes and remove */
  const note = h('textarea', { rows: '3', maxlength: '5000', placeholder: 'Only the studio sees this (e.g. quote sent on…)', disabled: !editable() }); note.value = w.staff_note || '';
  let t = 0; note.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => set({ staff_note: note.value }), 700); });
  out.push(card('Studio note', note));
  if (editable()) out.push(card('Remove', h('div', { class: 'pr-actions' }, h('button', { class: 'btn sm danger', type: 'button', text: 'Delete this wish list',
    onclick: (e) => confirmInline(e.currentTarget, 'Delete it for good?', async () => { const ok = await deleteWishlist(w.id, V.where); if (!ok) { toast('Couldn\'t delete it.'); return; } V.rows = V.rows.filter((x) => x !== w); openPanel('wishlists'); }, 'Delete') }))));
  return out;
}

const personName = (id) => { const p = id && (Team.people || []).find((x) => x.user_id === id); return p ? p.name || p.email : ''; };

/** A price offer (Presentations, kind Offer, switched off) from a wish list: one line per product with its first picture
    and quantity. A unit price only where the product had one price (from = to, or only one of them); never made up. */
async function makeOffer(w, set) {
  const T0 = new Date().toISOString().slice(0, 10), c = clientOf(w);
  const data = offerData(applyKit(proposalDefaults(T0), Store.draft.proposalKit));
  data.client.name = { en: c ? c.name || '' : (w.company || w.name || ''), ar: c && c.data && c.data.name ? c.data.name.ar || '' : '' };
  const lg = c && c.data && c.data.logo; if (lg && (lg.id || lg.src)) { data.client.logo = lg.id; data.client.logoSrc = lg.src; data.client.logoBg = lg.bg; }
  data.price.lines = (w.items || []).map((it) => { const lo = num(it.priceFrom), hi = num(it.priceTo), one = lo != null && hi != null ? (lo === hi ? lo : null) : (lo != null ? lo : hi);
    const t = it.title && typeof it.title === 'object' ? { en: it.title.en || '', ar: it.title.ar || '' } : { en: String(it.title || ''), ar: '' };
    return { id: 'ln-' + Math.random().toString(36).slice(2, 8), media: it.media && (Store.draft.media || []).some((m) => m.id === it.media) ? [it.media] : [], desc: t, qty: +it.qty || 1, unit: one == null ? 0 : one }; });
  const rows = Proposals.rows || (Proposals.rows = []);
  const row = { id: uuid(), slug: newCode(plain(data.client.name) || 'offer', rows.map((x) => x.slug)), data, status: 'off', expires_on: null, searchable: false,
    client_id: c ? c.id : null, access: c ? 'account' : 'link', created_at: new Date().toISOString() };
  rows.unshift(row);
  if (!(await saveProposal(row))) { toast(Proposals.message || 'Couldn\'t make the offer.'); return; }
  if (w.status === 'new' || w.status === 'seen') await set({ status: 'quoted' });
  toast('Price offer made from the wish list. Check the prices, then switch it on.');
  Admin.sel.proposal = row.id; openPanel('proposals');
}

function download(rows, name) {
  const csv = '﻿' + wishCsv(rows, { name: who });
  const a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: String(name).toLowerCase().replace(/[^a-z0-9؀-ۿ]+/gi, '-').replace(/^-|-$/g, '') + '.csv' });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
/** A clean printable page (the browser's Print, or Save as PDF). */
function printList(w) {
  const D = Store.draft, cur = (D.shop && D.shop.currency) || '', esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const lines = (w.items || []).map((it, i) => `<tr><td>${i + 1}</td><td>${esc(L(it.title))}${it.sku ? ' <small>' + esc(it.sku) + '</small>' : ''}</td><td class=n>${(+it.qty || 0).toLocaleString('en-US')} ${esc(L(it.unit))}</td><td class=n>${it.moq > 1 ? fmtMoney(it.moq) : ''}</td><td>${esc(priceText({ priceFrom: it.priceFrom, priceTo: it.priceTo, priceNote: L(it.priceNote) }, cur))}</td></tr>`).join('');
  const html = `<!doctype html><meta charset=utf-8><title>Wish list · ${esc(who(w))}</title><style>body{font:14px/1.45 system-ui,sans-serif;margin:32px;color:#111}h1{font-size:20px;margin:0 0 4px}p{margin:2px 0;color:#444}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{text-align:start;padding:8px;border-bottom:1px solid #ddd;vertical-align:top}.n{text-align:end}small{color:#777}blockquote{margin:18px 0;padding:10px 14px;background:#f4f4f4;border-radius:6px}</style>
<h1>Wish list from ${esc(who(w))}</h1><p>${esc([w.company, w.email, w.phone].filter(Boolean).join(' · '))}</p><p>${esc(statusName(w.status))} · ${esc(when(w.sent_at || w.updated_at))}</p>
<table><thead><tr><th>#</th><th>Product</th><th class=n>Quantity</th><th class=n>MOQ</th><th>Price shown then</th></tr></thead><tbody>${lines}</tbody></table>${w.note ? '<blockquote>' + esc(w.note) + '</blockquote>' : ''}<script>print()<\/script>`;
  const win = open('', '_blank'); if (!win) { toast('Allow pop-ups for the studio to print.'); return; }
  win.document.write(html); win.document.close();
}

/** For a client's page (Clients and leads): their wish lists, newest first. */
export function clientWishCard(clientId) {
  const box = h('div', {}, h('p', { class: 'hint', text: 'Loading…' }));
  const out = card('Wish lists', box);
  listWishlists().then((r) => {
    box.textContent = ''; const mine = r.rows.filter((w) => w.client_id === clientId);
    if (!mine.length) { box.append(h('p', { class: 'hint', style: 'margin:0', text: 'No wish lists from them yet.' })); return; }
    box.append(h('ul', { class: 'shop-places' }, ...mine.map((w) => h('li', {}, h('button', { type: 'button', class: 'linkish', text: when(w.sent_at || w.updated_at) + ' · ' + (w.items || []).length + ' products', onclick: () => { V.show = 'all'; Admin.sel.wishlists = w.id; openPanel('wishlists'); } }), ' · ' + statusName(w.status)))));
  });
  return out;
}
