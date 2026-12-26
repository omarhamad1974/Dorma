/* ================= STUDIO › PAGES AND CONTENT › CATALOGUES =================
   A catalogue is a named choice of products in your order, made for a purpose or for one client: existing products,
   new products made here, or services (a product made from a service page, keeping a link to it). Each product keeps
   its one price range, photos and videos (Products). A catalogue can:
   - go on any page: a Shop section set to "One of my catalogues" (added here or with ＋ on a page);
   - go to a client: a presentation of kind "catalogue" (Clients and messages → Presentations) where the client filters, ticks
     products with quantities and sends the selection; it arrives in Clients and messages → Wish lists, marked for a team member.
   Catalogues are saved with the site settings (Publish puts page sections live); presentations save at once.
   Model: shop.js (catalogues part). Presentation side: catalogueoffer.js. Site: shopsite.js. */
import { logoHeld, logoState, STATE_WORDS } from './logopreview';
import './shoppanel.css';
import { h, plain, mediaNode } from './core';
import { Store, loadProposals, Clients, loadClients, scheduleProposalSave } from './store';
import { IC, card, toast, touch, openPanel, fieldsFor, masterDetail, Admin } from './admin';
import { askConfirm } from './confirmdlg';
import { can } from './roles';
import { CATALOGUE_BLANK, SELECTION_WORDS, LAYOUTS, FILTER_PLACES, PRODUCT_BLANK, catalogueName, catalogueSection, cataloguePlaces, productFromPage, productOfPage, priceText, typeName, snapshotStale, catalogueById } from './shop';
import { productDetail, productTypeOptions } from './shoppanel';
import { inCategory } from './libcats';
import { makeCataloguePresentation, presentationsOf, takeCopy } from './catalogueoffer';
import { proposalState } from './proposals';
import { clientName } from './clients';

const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const clone = (o) => JSON.parse(JSON.stringify(o));
const canEdit = () => !Admin.readOnly;
const canSend = () => Store.mode !== 'db' || Store.isOwner || can(Store.perms, 'proposals', 'edit');
const today = () => new Date().toISOString().slice(0, 10);
const V = { open: '', adding: '' }; // product open for editing, picker open ('pick' | 'service' | '')

export async function panelCatalogues(body) {
  const D = Store.draft; D.catalogues = D.catalogues || []; D.products = D.products || []; D.shop = D.shop || {};
  if (canSend()) { body.append(h('p', { class: 'adm-intro', text: 'Loading…' })); await Promise.all([loadProposals().catch(() => []), loadClients().catch(() => [])]); if (!body.isConnected) return; body.textContent = ''; }
  body.append(h('p', { class: 'adm-intro' },
    'A catalogue is a choice of products in your order: products you already have, new ones you make here, or services. Each product keeps its own photos, videos and one price range (',
    h('button', { type: 'button', class: 'linkish', text: 'Products', onclick: () => openPanel('shop') }), '). Put a catalogue on any page, or send it to a client: they filter, tick what they want with quantities and send it back. ',
    'Their selection arrives in ', h('button', { type: 'button', class: 'linkish', text: 'Clients and messages → Wish lists', onclick: () => openPanel('wishlists') }), '.'));
  body.append(h('p', { class: 'hint', text: 'Catalogue names and titles are saved with the site settings. Keep private notes about a client in their presentation, not here.' }));
  const add = () => { const c = CATALOGUE_BLANK(); c.name = 'Catalogue ' + (D.catalogues.length + 1); D.catalogues.push(c); V.open = ''; V.adding = ''; return c; };
  if (canEdit()) body.append(h('div', { class: 'pr-tools' }, h('button', { class: 'btn primary sm', type: 'button', html: IC.plus + 'New catalogue',
    onclick: () => { const c = add(); Admin.sel.catalogues = c.id; touch(); openPanel('catalogues'); } })));
  if (!D.catalogues.length) { body.append(card('No catalogues yet', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Press New catalogue, give it a name, then add products and services.' }))); body.append(wordsCard(D)); return; }
  const sentCount = (c) => presentationsOf(c.id).length;
  masterDetail(body, { items: () => D.catalogues, selKey: 'catalogues', label: catalogueName, addLabel: 'New catalogue',
    kind: (c) => [c.items.length + (c.items.length === 1 ? ' product' : ' products'), cataloguePlaces(D, c.id).length ? 'on ' + cataloguePlaces(D, c.id).length + ' page sections' : '', sentCount(c) ? 'sent ' + sentCount(c) + '×' : ''].filter(Boolean).join(' · '),
    onAdd: canEdit() ? add : null,
    detail: (c, redrawList) => detail(D, c, redrawList) });
  body.append(wordsCard(D));
}

function detail(D, c, redrawList) {
  const ch = () => { touch(); redrawList(); };
  const out = [];
  if (canEdit()) out.push(h('div', { class: 'pr-tools' },
    h('button', { class: 'btn sm', type: 'button', text: 'Duplicate', onclick: () => { const x = { ...clone(c), id: rid('cat'), name: catalogueName(c) + ' (copy)' }; D.catalogues.splice(D.catalogues.indexOf(c) + 1, 0, x); Admin.sel.catalogues = x.id; touch(); openPanel('catalogues'); } }),
    h('button', { class: 'btn sm', type: 'button', text: 'Delete', onclick: () => askConfirm({ msg: 'Delete the catalogue "' + catalogueName(c) + '"? Its products stay in Products. Page sections that show it become empty, and client links keep the copy they have.', yesLabel: 'Delete', noLabel: 'Keep',
      yes: () => { D.catalogues.splice(D.catalogues.indexOf(c), 1); touch(); openPanel('catalogues'); } }) })));
  out.push(card('Catalogue', fieldsFor(c, [['name', 'text', 'Name (only in the studio)', { lang: 'en', noAi: true }], ['title', 'text', 'Heading the visitor sees (optional)', { wide: true }], ['intro', 'area', 'Short paragraph under the heading (optional)', { wide: true, rows: 2 }]], ch)));
  out.push(productsCard(D, c, ch));
  out.push(card('Look', fieldsFor(c.look, [['layout', 'select', 'Layout', { options: LAYOUTS }], ['filters', 'select', 'Filters', { options: FILTER_PLACES }], ['search', 'toggle', 'Search box'],
    ['cols', 'select', 'Columns (grid)', { options: [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] }], ['ratio', 'select', 'Picture shape', { options: [['1/1', 'Square'], ['4/3', '4:3'], ['3/4', 'Portrait 3:4'], ['16/9', 'Wide 16:9']] }]], () => { c.look.cols = +c.look.cols || 3; ch(); }),
    h('p', { class: 'hint', text: 'Used by client links and by page sections added from here (a page section can change its own look later).' })));
  out.push(pagesCard(D, c));
  out.push(sendCard(D, c));
  return out;
}

/* ---------- the products in a catalogue ---------- */
function productsCard(D, c, ch) {
  const box = h('div', { class: 'cat-box' });
  const cur = D.shop.currency || '', count = h('span', { text: String(c.items.length) });
  const draw = () => {
    box.textContent = '';
    const byId = new Map(D.products.map((p) => [p.id, p]));
    c.items = c.items.filter((id) => byId.has(id)); // deleted products leave the catalogue
    const list = h('ol', { class: 'cat-items' });
    c.items.forEach((id, i) => {
      const p = byId.get(id), pic = (p.media || [])[0];
      const flags = [p.hidden ? 'hidden: not shown' : '', p.sample ? 'sample: not shown' : '', p.page ? 'service' : '', p.catOnly ? 'only in catalogues' : '', logoHeld(D, p) ? STATE_WORDS[logoState(D, p)] + ': not shown' : ''].filter(Boolean).join(' · ');
      const row = h('li', { class: 'cat-item' + (p.hidden || p.sample || logoHeld(D, p) ? ' off' : '') },
        h('span', { class: 'cat-pic' }, pic ? (mediaNode(D, pic, { w: 120, hh: 120, thumb: true }) || '') : ''),
        h('span', { class: 'cat-txt' }, h('b', { text: plain(p.title) || 'Untitled product' }), h('small', { text: [plain(typeName(D, p.type)), priceText(p, cur), (p.media || []).length + ' photos/videos', flags].filter(Boolean).join(' · ') })));
      if (canEdit()) row.append(h('span', { class: 'row-tools' },
        h('button', { type: 'button', class: 'btn sm', text: '↑', title: 'Earlier', disabled: i === 0, onclick: () => { [c.items[i - 1], c.items[i]] = [c.items[i], c.items[i - 1]]; ch(); draw(); } }),
        h('button', { type: 'button', class: 'btn sm', text: '↓', title: 'Later', disabled: i === c.items.length - 1, onclick: () => { [c.items[i + 1], c.items[i]] = [c.items[i], c.items[i + 1]]; ch(); draw(); } }),
        h('button', { type: 'button', class: 'btn sm' + (V.open === id ? ' on' : ''), text: V.open === id ? 'Close' : 'Edit', 'aria-expanded': String(V.open === id), onclick: () => { V.open = V.open === id ? '' : id; draw(); } }),
        h('button', { type: 'button', class: 'btn sm', text: 'Remove', title: 'Takes it out of this catalogue (it stays in Products)', onclick: () => { c.items.splice(i, 1); if (V.open === id) V.open = ''; ch(); draw(); } })));
      list.append(row);
      if (V.open === id) list.append(h('li', { class: 'cat-edit' }, ...productDetail(D, p, () => { ch(); }, () => productTypeOptions(D), { back: 'catalogues' })));
    });
    count.textContent = String(c.items.length);
    if (c.items.length) box.append(list);
    else box.append(h('p', { class: 'hint', text: 'No products yet. Add products you have, a new product, or a service.' }));
    if (!canEdit()) return;
    box.append(h('div', { class: 'pr-actions' },
      h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Add products', 'aria-expanded': String(V.adding === 'pick'), onclick: () => { V.adding = V.adding === 'pick' ? '' : 'pick'; draw(); } }),
      h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'New product', title: 'Makes a product that shows only in catalogues, and opens it here', onclick: () => {
        const p = { ...PRODUCT_BLANK(), catOnly: true }; D.products.push(p); c.items.push(p.id); V.open = p.id; V.adding = ''; ch(); draw(); toast('New product added. Fill in its name, photos and price.'); } }),
      h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Add a service', 'aria-expanded': String(V.adding === 'service'), onclick: () => { V.adding = V.adding === 'service' ? '' : 'service'; draw(); } })));
    if (V.adding === 'pick') box.append(pickProducts(D, c, () => { V.adding = ''; ch(); draw(); }, () => { V.adding = ''; draw(); }));
    if (V.adding === 'service') box.append(pickService(D, c, (p) => { V.adding = ''; V.open = p.id; ch(); draw(); }, () => { V.adding = ''; draw(); }));
  };
  draw();
  return card(h('span', {}, 'Products and services (', count, ')'), box);
}

/** Tick several products to add (search and category filter); products already in the catalogue are left out. */
function pickProducts(D, c, onDone, onClose) {
  const F = { q: '', type: '' }, ticked = new Set();
  const wrap = h('div', { class: 'cat-pick' }), list = h('div', { class: 'cat-checks' });
  const q = h('input', { type: 'search', placeholder: 'Search products', 'aria-label': 'Search products' });
  const types = h('select', { 'aria-label': 'Category' }, ...productTypeOptions(D).map(([v, l]) => h('option', { value: v, text: v ? l : 'Every category' })));
  const addBtn = h('button', { class: 'btn sm primary', type: 'button', text: 'Add 0 products', disabled: true });
  const draw = () => {
    list.textContent = '';
    const s = F.q.trim().toLowerCase();
    const rows = D.products.filter((p) => !c.items.includes(p.id) && (!F.type || inCategory(D, p.type, F.type)) && (!s || [p.title, p.text, p.sku].map((x) => plain(x).toLowerCase()).some((t) => t.includes(s))));
    if (!rows.length) list.append(h('p', { class: 'hint', text: D.products.length ? 'No other products match.' : 'No products yet. Use New product, or add them in Products.' }));
    rows.forEach((p) => { const i = h('input', { type: 'checkbox' }); i.checked = ticked.has(p.id);
      i.addEventListener('change', () => { if (i.checked) ticked.add(p.id); else ticked.delete(p.id); addBtn.disabled = !ticked.size; addBtn.textContent = 'Add ' + ticked.size + (ticked.size === 1 ? ' product' : ' products'); });
      list.append(h('label', { class: 'toggle cat-check' }, i, (plain(p.title) || 'Untitled product') + (p.sample ? ' (sample)' : '') + (p.hidden ? ' (hidden)' : ''))); });
  };
  q.addEventListener('input', () => { F.q = q.value; draw(); }); types.addEventListener('change', () => { F.type = types.value; draw(); });
  addBtn.addEventListener('click', () => { D.products.forEach((p) => { if (ticked.has(p.id) && !c.items.includes(p.id)) c.items.push(p.id); }); toast('Added ' + ticked.size + (ticked.size === 1 ? ' product.' : ' products.')); onDone(); });
  draw();
  wrap.append(h('div', { class: 'pr-tools' }, q, types), list, h('div', { class: 'pr-actions' }, addBtn, h('button', { class: 'btn sm', type: 'button', text: 'Cancel', onclick: onClose })));
  return wrap;
}

/** A service joins as a product made from its page (name, short line, its pictures, a link to the page); a page
    already made into a product joins as that product. */
function pickService(D, c, onDone, onClose) {
  const pages = (D.pages || []).filter((p) => p && p.id && !String(p.id).startsWith('for/'));
  const svc = [...pages.filter((p) => !p.nav), ...pages.filter((p) => p.nav)];
  const sel = h('select', { 'aria-label': 'Service page' }, h('option', { value: '', text: 'Choose a service page' }),
    ...svc.map((p) => h('option', { value: p.id, text: (plain(p.title) || p.id) + (p.nav ? ' (menu page)' : '') + (productOfPage(D, p.id) ? ' · already a product' : '') })));
  const go = h('button', { class: 'btn sm primary', type: 'button', text: 'Add this service', disabled: true });
  sel.addEventListener('change', () => { go.disabled = !sel.value; });
  go.addEventListener('click', () => {
    const page = pages.find((p) => p.id === sel.value); if (!page) return;
    let p = productOfPage(D, page.id), made = false;
    if (!p) { p = productFromPage(page); D.products.push(p); made = true; }
    if (!c.items.includes(p.id)) c.items.push(p.id);
    toast(made ? 'Made a product from "' + (plain(page.title) || page.id) + '" with ' + p.media.length + ' of its pictures. Add a price range and more photos or videos.' : 'Added "' + (plain(p.title) || page.id) + '".');
    onDone(p);
  });
  return h('div', { class: 'cat-pick' }, h('p', { class: 'hint', text: 'The product gets the page\'s name, short text and pictures, and a "See the service" button to the page. It shows only in catalogues until you untick that in the product.' }),
    h('div', { class: 'pr-tools' }, sel, go, h('button', { class: 'btn sm', type: 'button', text: 'Cancel', onclick: onClose })));
}

/* ---------- on pages ---------- */
function pagesCard(D, c) {
  const places = cataloguePlaces(D, c.id);
  const box = h('div');
  box.append(places.length ? h('ul', { class: 'shop-places' }, ...places.map((x) => h('li', {}, h('button', { type: 'button', class: 'linkish', text: (x.kind === 'page' ? 'Page: ' : x.kind === 'modal' ? 'Pop-up: ' : 'Saved section: ') + x.where,
    onclick: () => { if (x.kind === 'page') { Admin.sel.pages = x.id; openPanel('pages'); } else if (x.kind === 'modal') { Admin.sel.modals = x.id; openPanel('modals'); } else { Admin.sel.blockLib = x.id; openPanel('blockLib'); } } }), x.hidden ? ' (hidden)' : '')))
    : h('p', { class: 'hint', text: 'Not on any page yet.' }));
  if (canEdit()) {
    const pages = (D.pages || []).filter((p) => p && p.id && !String(p.id).startsWith('for/'));
    const sel = h('select', { 'aria-label': 'Page' }, h('option', { value: '', text: 'Choose a page' }), ...pages.map((p) => h('option', { value: p.id, text: plain(p.title) || p.id })));
    const go = h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Add to the end of this page', disabled: true });
    sel.addEventListener('change', () => { go.disabled = !sel.value; });
    go.addEventListener('click', () => { const p = pages.find((x) => x.id === sel.value); if (!p) return;
      p.sections = p.sections || []; p.sections.push(catalogueSection(c)); touch(); toast('Added to "' + (plain(p.title) || p.id) + '". Move it on the page if needed, then Publish.'); openPanel('catalogues'); });
    box.append(h('div', { class: 'pr-tools' }, sel, go), h('p', { class: 'hint', text: 'Or on any page press ＋, choose a Shop template and set Products to "One of my catalogues".' }));
  }
  return card('On pages', box);
}

/* ---------- to clients ---------- */
function sendCard(D, c) {
  const box = h('div');
  if (!canSend()) { box.append(h('p', { class: 'hint', text: 'Sending a catalogue to a client needs access to Presentations.' })); return card('Send to a client', box); }
  const T0 = today(), sent = presentationsOf(c.id);
  if (sent.length) {
    const stale = sent.filter((r) => snapshotStale(D, c, r.data.catalogue.snap));
    box.append(h('ul', { class: 'shop-places' }, ...sent.map((r) => h('li', {},
      h('button', { type: 'button', class: 'linkish', text: plain(r.data.client && r.data.client.name) || 'Anyone with the link', onclick: () => { Admin.sel.proposal = r.id; openPanel('proposals'); } }),
      ' · ' + ({ live: 'Live', off: 'Off', expired: 'Expired', archived: 'Archived' }[proposalState(r, T0)] || '') + (stale.includes(r) ? ' · older copy' : '')))));
    if (stale.length && canEdit()) box.append(h('div', { class: 'pr-actions' }, h('button', { class: 'btn sm', type: 'button', text: 'Update ' + stale.length + (stale.length === 1 ? ' client link' : ' client links') + ' to this catalogue',
      onclick: () => { stale.forEach((r) => { takeCopy(r.data, c); scheduleProposalSave(r); }); toast('Updated. Those clients now see the catalogue as it is.'); openPanel('catalogues'); } })));
  }
  const pick = h('select', { 'aria-label': 'Client or lead' }, h('option', { value: '', text: 'Anyone with the link (no client)' }),
    ...(Clients.rows || []).map((x) => h('option', { value: x.id, text: clientName(x) + (x.kind === 'lead' ? ' (lead)' : '') })));
  const name = h('input', { type: 'text', placeholder: 'Or type a name', 'aria-label': 'Client name' });
  const go = h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Make a client link', disabled: !c.items.length });
  go.addEventListener('click', async () => {
    go.disabled = true;
    const client = (Clients.rows || []).find((x) => x.id === pick.value) || null;
    const r = await makeCataloguePresentation(catalogueById(D, c.id), { client, name: name.value.trim() });
    go.disabled = false; if (!r) return;
    toast('Client link made, switched off. Check it in Presentations, choose who gets the selection, then Make it live.');
    Admin.sel.proposal = r.id; openPanel('proposals');
  });
  box.append(h('div', { class: 'pr-tools' }, pick, name, go),
    h('p', { class: 'hint', text: 'Makes a presentation of kind Catalogue in Clients and messages → Presentations with its own link (or the client\'s sign-in). It keeps a copy of the catalogue, so it works before Publish.' }));
  return card('Send to a client', box);
}

/* ---------- words around a client's selection ---------- */
function wordsCard(D) {
  D.shop.selection = { ...SELECTION_WORDS(), ...(D.shop.selection || {}) };
  return card('Words for clients',
    h('p', { class: 'hint', text: 'In a client link, the wish list becomes the client\'s selection. These words are used in every client link (pages keep the wish list words from Products).' }),
    fieldsFor(D.shop.selection, [['title', 'text', 'Name of the selection (button and panel)'], ['intro', 'area', 'Line at the top of the selection', { wide: true, rows: 2 }],
      ['addLabel', 'text', 'Product button'], ['openLabel', 'text', 'Link in a product pop-up'], ['sendLabel', 'text', 'Send button'],
      ['emptyText', 'area', 'When nothing is chosen yet', { wide: true, rows: 2 }], ['thanks', 'area', 'Thank-you message after sending', { wide: true, rows: 2 }]], () => touch()));
}
