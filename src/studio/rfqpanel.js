/* ================= STUDIO › CLIENTS › PRICE REQUESTS =================
   A simple request for prices (RFQ) to one team member:
   the client (picked from Clients and leads, or typed and saved as a new client), their logo, a date, a brief,
   a table of items with quantities, pictures and reference files. It goes to one person on the team, who opens
   the link, signs in with their team account, and fills in a price and a production time for each item.
   Rows save as soon as they change (no Publish: requests are never part of the public site settings).
   The database decides who sees what (0015_rfq.sql); this panel only shows it. Settings: "Request settings". */
import './rfq.css';
import { h, plain, mediaItem, mediaUrl } from './core';
import { Store, Rfqs, loadRfqs, scheduleRfqSave, saveRfq, deleteRfq, markRfqSeen, rfqPeople, rfqUpload, rfqRemoveFile, rfqFileLinks,
  Clients, loadClients, saveClient, Proposals, loadProposals, saveProposal, teamCall, scheduleSave } from './store';
import { IC, card, toast, openPanel, F, confirmInline, masterDetail, Admin, libBrowser, updateTop } from './admin';
import { normalizeRfq, newRfq, copyRfq, newItem, rfqKit, rfqNumber, statusName, rfqState, rfqLink, rfqMessage, filePath, isImage, fileSize,
  lineTotal, answerTotal, money, RFQ_STATUSES } from './rfq';
import { normalizeClient, newClient, clientName } from './clients';
import { can, makePassword, passwordOk, emailOk } from './roles';
import { optimizeImage, MAX_UPLOAD_BYTES } from './optimize';
import { proposalDefaults, applyKit, newCode } from './proposals';
import { offerData } from './offerpanel';

const VIEW = { show: 'all' };
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now().toString(36) + Math.random().toString(16).slice(2));
const siteUrl = () => location.origin + location.pathname;
const today = () => new Date().toISOString().slice(0, 10);
const editable = () => can(Store.perms, 'rfq', 'edit');
const copy = async (text, what) => { try { await navigator.clipboard.writeText(text); toast(what); } catch { toast('Copy did not work here. Select the text and copy it.'); } };
const when = t => { const d = Date.parse(t || ''); return isNaN(d) ? '' : new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const absUrl = u => { try { return new URL(u, location.href).href; } catch { return u; } };

/** The request settings in the site settings (key rfqKit), filled in with defaults. */
export function kit() { return rfqKit(Store.draft.rfqKit); } // read only: opening the studio never changes the draft
const personName = id => { const p = (Rfqs.people || []).find(x => x.user_id === id); return p ? (p.name || p.email) : ''; };
const numberOf = r => rfqNumber(r.no, kit().prefix) || 'New request';
const clientOf = r => r.data.client.name || r.data.client.name_ar || 'No client yet';

function saveNote() {
  const el = h('p', { class: 'soc-save mono', role: 'status' });
  const draw = () => { const st = Rfqs.status, where = Rfqs.where === 'db' ? 'Saved in the studio database (never on the public site)' : Rfqs.missing ? 'The price requests table isn\'t set up yet: saved in this browser only' : 'Saved in this browser only (offline copy)';
    el.textContent = (st === 'saving' || st === 'pending' ? 'Saving… · ' : st === 'error' ? (Rfqs.message || 'Couldn\'t save') + ' · ' : '') + where; el.classList.toggle('err', st === 'error'); };
  draw(); Rfqs.listeners = [draw]; return el;
}

/* ================= THE LIST ================= */
export async function panelRfq(body) {
  body.append(h('p', { class: 'adm-intro', text: 'Loading price requests…' }));
  const canClients = can(Store.perms, 'clients', 'view');
  await Promise.all([loadRfqs(), canClients ? loadClients() : null, editable() ? rfqPeople() : null]); if (!body.isConnected) return;
  Rfqs.rows = Rfqs.rows.map(normalizeRfq);
  if (Clients.rows) Clients.rows = Clients.rows.map(normalizeClient);
  body.textContent = ''; drawPanel(body);
}

function drawPanel(body) {
  const rows = Rfqs.rows;
  body.append(h('p', { class: 'adm-intro' },
    'Ask someone on the team for prices: the client, a brief and the items with quantities, pictures and files. ',
    'They open the link, sign in with their own team account and fill in the price and production time. They see only the requests sent to them, nothing else.'));
  body.append(saveNote());
  const add = () => { const r = newRfq(uuid(), kit(), today()); r.data.uploads = kit().uploads; rows.unshift(r); Admin.sel.rfq = r.id; VIEW.show = 'all'; void saveRfq(r).then(() => openPanel('rfq')); };
  const n = k => rows.filter(r => k === 'all' || r.status === k).length;
  body.append(h('div', { class: 'pr-tools' },
    editable() ? h('button', { class: 'btn primary sm', type: 'button', html: IC.plus + 'New price request', onclick: add }) : null,
    h('div', { class: 'pr-view', role: 'group', 'aria-label': 'Show' },
      ...[['all', 'All'], ['draft', 'Drafts'], ['sent', 'Waiting'], ['answered', 'Prices received'], ['closed', 'Closed']].map(([k, l]) =>
        h('button', { type: 'button', class: 'btn sm' + (VIEW.show === k ? ' on' : ''), 'aria-pressed': String(VIEW.show === k), text: l + ' (' + n(k) + ')', onclick: () => { VIEW.show = k; openPanel('rfq'); } })))));
  const items = () => Rfqs.rows.filter(r => VIEW.show === 'all' || r.status === VIEW.show);
  if (!items().length) {
    body.append(card(rows.length ? 'Nothing here' : 'No price requests yet', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Start one with New price request. Pick the client, write the brief, list the items, then send it to someone on the team.' })));
    return;
  }
  masterDetail(body, { items, selKey: 'rfq', label: r => numberOf(r) + ' · ' + clientOf(r),
    kind: r => rfqState(r) + (r.assignee ? ' · ' + (personName(r.assignee) || 'a team member') : ''), detail: (r, redrawList) => detail(r, redrawList) });
}

/* ================= ONE REQUEST ================= */
function detail(r, redrawList) {
  const changed = () => { scheduleRfqSave(r); redrawList(); };
  const ro = !editable();
  const cards = [clientCard(r, changed, ro), briefCard(r, changed), itemsCard(r, changed, ro), filesCard(r, changed, ro), sendCard(r, changed, redrawList, ro)];
  if (r.status === 'answered' || r.status === 'closed' || r.answer.saved_at) cards.push(answerCard(r, redrawList));
  if (editable()) cards.push(card('More',
    h('div', { class: 'pr-actions' },
      h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Copy as a new request', title: 'Same client, brief, items and files; a new draft without prices', onclick: async () => { const c = copyRfq(r, uuid(), today()); Rfqs.rows.unshift(c); Admin.sel.rfq = c.id; if (await saveRfq(c)) { toast('Copied. This is the new draft.'); openPanel('rfq'); } } }),
      h('button', { class: 'btn sm danger', type: 'button', text: 'Delete this request', onclick: e => confirmInline(e.currentTarget.parentNode, 'Delete ' + numberOf(r) + ', its files and the answer?', async () => { if (await deleteRfq(r)) { toast('Deleted'); openPanel('rfq'); } else toast('Couldn\'t delete it. Try again.'); }, 'Delete') }))));
  return cards;
}

/* ---------- the client: from Clients and leads, or typed (and saved as a new client) ---------- */
function clientCard(r, changed, ro) {
  const c = r.data.client, box = h('div', {});
  const rows = (Clients.rows || []).slice().sort((a, b) => clientName(a).localeCompare(clientName(b)));
  const takeFrom = row => {
    r.client_id = row ? row.id : null;
    if (row) { const d = row.data; c.name = row.name || ''; c.name_ar = d.name.ar || ''; c.logo = d.logo.id || ''; c.logoSrc = d.logo.src ? absUrl(d.logo.src) : ''; c.logoBg = d.logo.bg; }
    changed(); draw();
  };
  const draw = () => {
    box.textContent = '';
    const fields = h('div', { class: 'fields' });
    if (Clients.rows) {
      const sel = h('select', { disabled: ro || null, 'aria-label': 'Client' },
        h('option', { value: '', text: rows.length ? '— Not in the list: type the name below —' : '— No clients saved yet: type the name below —' }),
        ...rows.map(x => h('option', { value: x.id, text: clientName(x) + (x.kind === 'lead' ? ' (lead)' : ''), selected: x.id === r.client_id || null })));
      sel.addEventListener('change', () => takeFrom(rows.find(x => x.id === sel.value) || null));
      fields.append(h('label', { class: 'field wide' }, h('span', { text: 'Client (from Clients and leads)' }), sel));
    }
    const nameEn = F(c, 'name', 'text', 'Client name', { lang: 'en', noAi: true }, () => { changed(); }), nameAr = F(c, 'name_ar', 'text', 'اسم العميل بالعربية', { lang: 'ar', noAi: true }, changed);
    nameAr.querySelectorAll('input').forEach(i => { i.dir = 'rtl'; i.lang = 'ar'; });
    const logoObj = { id: c.logo };
    fields.append(nameEn, nameAr,
      F(logoObj, 'id', 'media', 'Client logo (if you have it)', { wide: true, cat: 'brand' }, () => { const m = logoObj.id ? mediaItem(Store.draft, logoObj.id) : null; c.logo = logoObj.id || ''; c.logoSrc = m && mediaUrl(m) ? absUrl(mediaUrl(m)) : ''; changed(); }),
      F(c, 'logoBg', 'select', 'Logo background', { options: [['white', 'White tile (for colour or dark logos)'], ['none', 'None (for white or light logos)']] }, changed));
    box.append(fields);
    if (!r.client_id && c.name.trim() && can(Store.perms, 'clients', 'edit') && !ro) box.append(h('div', { class: 'pr-actions' },
      h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Save “' + c.name.trim() + '” as a new client', onclick: async () => {
        const row = newClient(uuid(), 'client'); row.name = c.name.trim(); row.data.name.ar = c.name_ar; row.data.logo = { id: c.logo, src: c.logoSrc, bg: c.logoBg };
        (Clients.rows || (Clients.rows = [])).unshift(row);
        if (await saveClient(row)) { r.client_id = row.id; changed(); toast('Saved in Clients and leads.'); draw(); } else toast(Clients.message || 'Couldn\'t save the client.');
      } })));
    else if (r.client_id) box.append(h('p', { class: 'hint' }, 'Linked to ', h('button', { class: 'arrow-link', type: 'button', text: c.name || 'the client', onclick: () => { Admin.sel.client = r.client_id; openPanel('clients'); } }), '. The name and logo were copied here; change them here if needed.'));
  };
  draw();
  return card('Client', box);
}

/* ---------- date, brief ---------- */
function briefCard(r, changed) {
  const d = r.data;
  return card('Date and brief', h('div', { class: 'fields' },
    F(d, 'date', 'date', 'Date', {}, changed),
    F(d, 'due', 'date', 'Prices needed by (optional)', {}, changed),
    F(d, 'title', 'text', 'Short title (optional, e.g. “Exhibition stand”)', { lang: 'en', noAi: true, wide: true }, changed),
    F(d, 'brief', 'area', 'Brief: what the client needs', { lang: 'en', noAi: true, wide: true, rows: 6, rich: false }, changed),
    F(d, 'currency', 'text', 'Currency for prices', { lang: 'en', noAi: true }, changed),
    F(d, 'note', 'area', 'Note to the team member (optional)', { lang: 'en', noAi: true, wide: true, rows: 2, rich: false }, changed)),
    h('p', { class: 'hint', text: 'Write in English or Arabic: the team member sees it as you typed it.' }));
}

/* ---------- files: thumbnails for pictures, a row for other files ---------- */
const LINKS = new Map(); // path → { url, at }
async function linksFor(files) {
  const need = files.filter(f => f.path && !(LINKS.has(f.path) && Date.now() - LINKS.get(f.path).at < 50 * 60e3)).map(f => f.path);
  if (need.length) { const got = await rfqFileLinks(need); Object.entries(got).forEach(([p, u]) => LINKS.set(p, { url: u, at: Date.now() })); }
}
export const fileUrl = f => f.url || (LINKS.get(f.path) || {}).url || '';
function fileChips(files, onRemove) {
  const box = h('div', { class: 'rq-files' });
  const draw = () => {
    box.textContent = '';
    files.forEach((f, i) => {
      const u = fileUrl(f), x = onRemove ? h('button', { class: 'pr-x-btn', type: 'button', 'aria-label': 'Remove ' + f.name, title: 'Remove', html: IC.x, onclick: () => onRemove(i) }) : null;
      if (isImage(f)) box.append(h('div', { class: 'pr-thumb rq-thumb' }, u ? h('a', { href: u, target: '_blank', rel: 'noopener', title: f.name }, h('img', { src: u, alt: f.name, loading: 'lazy' })) : h('span', { class: 'rq-wait', text: f.path ? 'Loading…' : 'Missing' }), x));
      else box.append(h('div', { class: 'rq-file' }, h('span', { class: 'rq-ext', text: ((f.name || '').split('.').pop() || 'file').slice(0, 4).toUpperCase() }),
        u ? h('a', { href: u, target: '_blank', rel: 'noopener', text: f.name }) : h('span', { text: f.name }), h('small', { class: 'mono', text: fileSize(f.size) }), x));
    });
  };
  draw();
  if (files.some(f => f.path && !LINKS.has(f.path))) void linksFor(files).then(() => { if (box.isConnected) draw(); });
  return box;
}
/** Upload buttons (any file, pictures made lighter first) and "From the Library". */
function addFiles(r, list, done, { libLabel = 'Pictures from the Library' } = {}) {
  const drawer = h('div', { class: 'mp-drawer', hidden: true });
  const input = h('input', { type: 'file', multiple: true, hidden: true });
  input.addEventListener('change', async () => {
    const fs = [...input.files]; input.value = ''; if (!fs.length) return;
    if (Rfqs.where !== 'db') { toast('Uploading files needs the online studio. Pictures from the Library work here.'); return; }
    for (const f0 of fs) {
      try {
        let f = f0; if (/^image\//.test(f.type)) { toast('Making ' + f.name + ' lighter'); f = (await optimizeImage(f, Store.draft.uploads, {})).file; }
        if (f.size > MAX_UPLOAD_BYTES) { toast(f0.name + ' is over the 25 MB limit.'); continue; }
        const up = await rfqUpload(filePath(r.id, 'brief', f.name), f); up.name = f0.name.replace(/\.[^.]+$/, '') + (f.name.match(/\.[^.]+$/) || [''])[0];
        list.push(up); toast('Added ' + f0.name);
      } catch (e) { toast('Couldn\'t add ' + f0.name + ': ' + ((e && e.message) || 'try again')); }
    }
    done();
  });
  return h('div', {},
    h('div', { class: 'pr-actions' },
      h('button', { class: 'btn sm', type: 'button', html: IC.up + 'Upload pictures or files', title: 'Pictures, PDFs, Office files, ZIP, AI, PSD: up to 25 MB each. Kept private: only the studio and the team member can open them.', onclick: () => input.click() }),
      h('button', { class: 'btn sm', type: 'button', html: IC.plus + libLabel, onclick: () => {
        drawer.hidden = false; drawer.textContent = '';
        drawer.append(libBrowser({ multi: true, addLabel: 'Add', onAdd: ids => { ids.forEach(id => { const m = mediaItem(Store.draft, id), u = m && mediaUrl(m);
          if (u && !list.some(x => x.lib === id)) list.push({ url: absUrl(u), lib: id, name: plain(m.label) || id, type: 'image/library', size: m.bytes || 0 }); }); done(); },
          onClose: () => { drawer.hidden = true; drawer.textContent = ''; } })); } })),
    drawer, input);
}
const removeFile = (list, i, done) => { const [f] = list.splice(i, 1); if (f && f.path) void rfqRemoveFile(f.path); done(); };

/* ---------- the items ---------- */
function itemsCard(r, changed, ro) {
  const d = r.data, list = h('ol', { class: 'rq-items' });
  const draw = () => {
    list.textContent = '';
    d.items.forEach((it, i) => {
      const move = k => { const j = i + k; if (j < 0 || j >= d.items.length) return; [d.items[i], d.items[j]] = [d.items[j], d.items[i]]; changed(); draw(); };
      const redraw = () => { changed(); draw(); };
      list.append(h('li', { class: 'pr-item rq-item' },
        h('div', { class: 'pr-item-head' }, h('b', { text: 'Item ' + (i + 1) }),
          ro ? null : h('span', { class: 'pr-item-btns' },
            h('button', { class: 'btn sm icon', type: 'button', 'aria-label': 'Move up', title: 'Move up', disabled: i === 0, text: '↑', onclick: () => move(-1) }),
            h('button', { class: 'btn sm icon', type: 'button', 'aria-label': 'Move down', title: 'Move down', disabled: i === d.items.length - 1, text: '↓', onclick: () => move(1) }),
            h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Duplicate', onclick: () => { d.items.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(it)), id: newItem().id, files: it.files.filter(f => !f.path) }); redraw(); } }),
            h('button', { class: 'btn sm danger', type: 'button', text: 'Remove', onclick: e => confirmInline(e.currentTarget.parentNode, 'Remove item ' + (i + 1) + '?', () => { it.files.forEach(f => f.path && void rfqRemoveFile(f.path)); d.items.splice(i, 1); if (!d.items.length) d.items.push(newItem()); redraw(); }, 'Remove') }))),
        h('div', { class: 'fields' },
          F(it, 'desc', 'area', 'Item: what it is, size, material, finish', { lang: 'en', noAi: true, wide: true, rows: 2, rich: false }, changed),
          F(it, 'qty', 'number', 'Quantity (empty if not needed)', { min: 0, step: 'any', optional: true }, v => { it.qty = v === '' ? '' : Math.max(0, +v || 0); changed(); }),
          F(it, 'unit', 'text', 'Unit (pcs, m², sets…)', { lang: 'en', noAi: true }, changed)),
        fileChips(it.files, ro ? null : k => removeFile(it.files, k, redraw)),
        ro ? null : addFiles(r, it.files, redraw)));
    });
  };
  draw();
  return card(h('span', { class: 'grow' }, 'Items'), h('p', { class: 'adm-intro', style: 'margin:0', text: 'One row per thing to price. The team member fills in the price and production time for each row.' }), list,
    ro ? null : h('div', { class: 'pr-actions' }, h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Add an item', onclick: () => { d.items.push(newItem()); changed(); draw(); } })));
}

/* ---------- reference files for the whole request ---------- */
function filesCard(r, changed, ro) {
  const box = h('div', {});
  const draw = () => { box.textContent = ''; box.append(fileChips(r.data.files, ro ? null : k => removeFile(r.data.files, k, redraw))); if (!r.data.files.length) box.append(h('p', { class: 'tm-note', text: 'No reference files yet.' })); if (!ro) box.append(addFiles(r, r.data.files, redraw)); };
  const redraw = () => { changed(); draw(); };
  draw();
  return card('Photos and reference files', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Pictures, drawings, PDFs or anything else that helps price the whole request. They stay private: only the studio and this team member can open them.' }), box);
}

/* ---------- who it goes to, and sending ---------- */
function sendCard(r, changed, redrawList, ro) {
  const box = h('div', {});
  const draw = () => {
    box.textContent = '';
    const people = Rfqs.people || [];
    const sel = h('select', { disabled: ro || null, 'aria-label': 'Team member' }, h('option', { value: '', text: '— Choose who prices it —' }),
      ...people.map(p => h('option', { value: p.user_id, text: (p.name || p.email) + ' · ' + p.role_name, selected: p.user_id === r.assignee || null })));
    if (r.assignee && !people.some(p => p.user_id === r.assignee)) sel.append(h('option', { value: r.assignee, selected: true, text: 'Someone no longer on the team' }));
    sel.addEventListener('change', () => { r.assignee = sel.value || null; changed(); draw(); });
    const st = h('select', { disabled: ro || null, 'aria-label': 'Status' }, ...RFQ_STATUSES.map(([k, l]) => h('option', { value: k, text: l, selected: k === r.status || null })));
    st.addEventListener('change', () => { r.status = st.value; changed(); draw(); });
    box.append(h('div', { class: 'fields' }, h('label', { class: 'field' }, h('span', { text: 'Team member who prices it' }), sel), h('label', { class: 'field' }, h('span', { text: 'Status' }), st)));
    if (Store.isOwner && !ro) box.append(newReceiverForm(async id => { await rfqPeople(true); r.assignee = id; changed(); draw(); }));
    const ready = r.assignee && r.data.items.some(it => it.desc.trim());
    if (r.status === 'draft') {
      box.append(h('div', { class: 'pr-actions' }, h('button', { class: 'btn primary sm', type: 'button', disabled: ro || !ready || null, html: IC.up + (r.assignee ? 'Send to ' + (personName(r.assignee) || 'them') : 'Send'),
        title: ready ? 'Opens it to them and gives you the link and a message to send' : 'Choose a team member and describe at least one item first',
        onclick: async () => { r.status = 'sent'; if (await saveRfq(r)) { toast('Sent. Now send them the link.'); redrawList(); draw(); } else { r.status = 'draft'; toast(Rfqs.message || 'Couldn\'t send it.'); } } })),
        h('p', { class: 'hint', text: 'A draft is invisible to the team member. Sending opens it to them; you then share the link by WhatsApp, email or copy.' }));
      return;
    }
    const p = people.find(x => x.user_id === r.assignee) || { name: '', email: '' };
    const link = rfqLink(siteUrl(), r.id);
    const K = kit(), lang = { v: K.lang };
    const msg = h('textarea', { class: 'cl-msgbox', rows: 8, readonly: true, 'aria-label': 'Message to send' });
    const fill = () => { msg.value = rfqMessage({ link, name: p.name || '', client: r.data.client.name || r.data.client.name_ar, number: numberOf(r), due: r.data.due, lang: lang.v, template: K.message }); };
    fill();
    const langSel = h('select', { 'aria-label': 'Message language' }, ...[['both', 'English and Arabic'], ['en', 'English'], ['ar', 'Arabic']].map(([k, l]) => h('option', { value: k, text: l, selected: k === lang.v || null })));
    langSel.addEventListener('change', () => { lang.v = langSel.value; fill(); });
    box.append(h('div', { class: 'cl-sent' },
      h('b', { text: r.status === 'closed' ? 'Closed: the team member can still read it, but can\'t change their prices.' : 'Open to ' + (p.name || p.email || 'the team member') + (r.sent_at ? ' since ' + when(r.sent_at) : '') + (r.opened_at ? ' · opened ' + when(r.opened_at) : ' · not opened yet') }),
      h('div', { class: 'rq-link' }, h('code', { text: link }), h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Copy link', onclick: () => copy(link, 'Link copied.') })),
      h('label', { class: 'field' }, h('span', { text: 'Message' }), langSel), msg,
      h('div', { class: 'pr-actions' },
        h('button', { class: 'btn sm primary', type: 'button', html: IC.copy + 'Copy message', onclick: () => copy(msg.value, 'Message copied. Paste it in WhatsApp or email.') }),
        h('a', { class: 'btn sm', href: 'https://wa.me/?text=' + encodeURIComponent(msg.value), target: '_blank', rel: 'noopener', text: 'WhatsApp', onclick: e => { e.currentTarget.href = 'https://wa.me/?text=' + encodeURIComponent(msg.value); } }),
        p.email ? h('a', { class: 'btn sm', href: 'mailto:' + p.email + '?subject=' + encodeURIComponent('Price request ' + numberOf(r)) + '&body=' + encodeURIComponent(msg.value), text: 'Email ' + p.email }) : null,
        h('a', { class: 'btn sm', href: link, target: '_blank', rel: 'noopener', text: 'See their page' }))));
  };
  draw();
  return card('Send to a team member', box);
}

/* The owner can add a "Pricing only" person here: they sign in only to answer price requests, never to the studio. */
function newReceiverForm(onAdded) {
  const wrap = h('details', { class: 'rq-new' }, h('summary', { text: 'Someone new? Add a team member who only prices requests' }));
  const name = h('input', { type: 'text', placeholder: 'Name (e.g. Print shop, Ahmed)', maxlength: 80 });
  const email = h('input', { type: 'email', placeholder: 'Their email', autocomplete: 'off' });
  const pass = h('input', { type: 'text', value: makePassword(), autocomplete: 'off', 'aria-label': 'Password' });
  const out = h('div', {});
  const go = h('button', { class: 'btn sm primary', type: 'button', text: 'Add with “Pricing only”', onclick: async () => {
    if (!emailOk(email.value)) { toast('Type their email.'); email.focus(); return; }
    if (!passwordOk(pass.value)) { toast('The password needs 10 to 72 characters.'); return; }
    go.disabled = true;
    const r = await teamCall('add', { email: email.value.trim(), name: name.value.trim(), role: 'pricing', password: pass.value });
    go.disabled = false;
    if (!r.ok) { toast(r.message || 'Couldn\'t add them.'); return; }
    const text = 'Hello' + (name.value.trim() ? ' ' + name.value.trim() : '') + ',\n\nDorma will send you price requests on its website.\n\nSign in: ' + siteUrl() + '#rfq\nEmail: ' + email.value.trim() + '\nPassword: ' + pass.value + '\n\nYou will see only the requests sent to you. Please keep this password private.\n';
    out.textContent = ''; out.append(h('div', { class: 'cl-sent' }, h('b', { text: 'Added. Send them their sign-in (shown once):' }), h('textarea', { class: 'cl-msgbox', rows: 7, readonly: true, text: text }),
      h('div', { class: 'pr-actions' }, h('button', { class: 'btn sm primary', type: 'button', html: IC.copy + 'Copy', onclick: () => copy(text, 'Copied.') }))));
    await onAdded(r.user_id);
  } });
  wrap.append(h('div', { class: 'fields' }, h('label', { class: 'field' }, h('span', { text: 'Name' }), name), h('label', { class: 'field' }, h('span', { text: 'Email' }), email),
    h('label', { class: 'field' }, h('span', { text: 'Password' }), pass)), h('div', { class: 'pr-actions' }, go),
    h('p', { class: 'hint', text: '“Pricing only” people can\'t open the studio, the site draft or any other request. Manage them in Team → People.' }), out);
  return wrap;
}

/* ---------- the answer ---------- */
function answerCard(r, redrawList) {
  const a = r.answer, d = r.data, cur = d.currency;
  if (r.status === 'answered' && r.answer_seen === false) { void markRfqSeen(r).then(() => redrawList()); }
  const t = answerTotal(d, a);
  const table = h('table', { class: 'rq-table' },
    h('thead', {}, h('tr', {}, ...['#', 'Item', 'Qty', 'Unit price', 'Total', 'Production time', 'Note'].map(x => h('th', { text: x })))),
    h('tbody', {}, ...d.items.map((it, i) => { const l = a.lines[it.id] || {}; const lt = lineTotal(it.qty === '' ? 1 : it.qty, l.price);
      return h('tr', {}, h('td', { text: String(i + 1) }), h('td', { class: 'rq-desc', text: it.desc }), h('td', { text: it.qty === '' ? '—' : String(it.qty) + (it.unit ? ' ' + it.unit : '') }),
        h('td', { text: l.price == null ? '—' : money(l.price, cur) }), h('td', { text: lt == null ? '—' : money(lt, cur) }), h('td', { text: l.days || '' }), h('td', { text: l.note || '' })); })),
    h('tfoot', {}, h('tr', {}, h('td', { colspan: 4, text: 'Total (' + t.priced + ' of ' + t.items + ' items priced)' }), h('td', { text: money(t.total, cur) }), h('td', { colspan: 2 }))));
  const offerBox = h('div', {});
  if (can(Store.perms, 'proposals', 'edit') && t.priced) {
    const m = { margin: 0 };
    offerBox.append(h('div', { class: 'fields' }, F(m, 'margin', 'number', 'Your margin on top (%)', { min: 0, step: 'any' }, v => { m.margin = Math.max(0, +v || 0); })),
      h('div', { class: 'pr-actions' }, h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Make a price offer for the client from these prices', onclick: () => makeOffer(r, m.margin) })),
      h('p', { class: 'hint', text: 'Starts a new price offer in Presentations (switched off) with these items, quantities and prices plus your margin. The team member\'s prices are never shown to the client.' }));
  }
  return card(h('span', { class: 'grow' }, r.status === 'answered' || r.status === 'closed' ? 'Prices from ' + (personName(r.assignee) || 'the team member') : 'Prices so far (not sent yet)'),
    r.answered_at ? h('p', { class: 'hint', text: 'Sent ' + when(r.answered_at) + '.' }) : a.saved_at ? h('p', { class: 'hint', text: 'Saved ' + when(a.saved_at) + ', still being filled in.' }) : null,
    h('div', { class: 'rq-table-wrap' }, table),
    a.days ? h('p', {}, h('b', { text: 'Production time: ' }), a.days) : null,
    a.note ? h('p', { class: 'rq-note' }, h('b', { text: 'Note: ' }), a.note) : null,
    a.files.length ? h('div', {}, h('p', { class: 'mono', text: 'Their pictures and files' }), fileChips(a.files, null)) : null,
    editable() ? h('div', { class: 'pr-actions' },
      r.status !== 'closed' ? h('button', { class: 'btn sm', type: 'button', text: 'Close (prices are final)', onclick: async () => { r.status = 'closed'; await saveRfq(r); redrawList(); openPanel('rfq'); } }) : null,
      r.status !== 'sent' ? h('button', { class: 'btn sm', type: 'button', text: 'Ask them to change it', title: 'Opens it again for them', onclick: async () => { r.status = 'sent'; await saveRfq(r); redrawList(); openPanel('rfq'); } }) : null) : null,
    offerBox);
}

async function makeOffer(r, margin) {
  await loadProposals();
  const T0 = today(), d = r.data, a = r.answer;
  const data = applyKit(proposalDefaults(T0), Store.draft.proposalKit);
  offerData(data);
  data.client.name = { en: d.client.name || '', ar: d.client.name_ar || '' };
  data.client.logo = d.client.logo; data.client.logoSrc = d.client.logoSrc; data.client.logoBg = d.client.logoBg;
  const f = 1 + (+margin || 0) / 100;
  data.price.lines = d.items.filter(it => it.desc.trim()).map(it => { const l = a.lines[it.id] || {};
    return { id: 'ln-' + Math.random().toString(36).slice(2, 8), media: it.files.filter(x => x.lib).map(x => x.lib), desc: { en: it.desc, ar: '' },
      qty: it.qty === '' ? 1 : +it.qty, unit: l.price == null ? 0 : Math.round(l.price * f * 100) / 100 }; });
  if (d.currency) data.price.currency = { en: d.currency, ar: data.price.currency && data.price.currency.ar || '' };
  const row = { id: uuid(), slug: newCode(d.client.name || 'offer', (Proposals.rows || []).map(x => x.slug)), data, status: 'off', expires_on: null, searchable: false,
    client_id: r.client_id || null, access: r.client_id ? 'account' : 'link', created_at: new Date().toISOString() };
  (Proposals.rows || (Proposals.rows = [])).unshift(row);
  if (!(await saveProposal(row))) { toast(Proposals.message || 'Couldn\'t make the offer.'); return; }
  toast('Price offer made. Check it, then switch it on.');
  Admin.sel.proposal = row.id; openPanel('proposals');
}

/* ================= REQUEST SETTINGS ================= */
export async function panelRfqSettings(body) {
  const K = kit(), touch = () => { Store.draft.rfqKit = K; scheduleSave(); updateTop(); };
  body.append(h('p', { class: 'adm-intro', text: 'Defaults for new price requests and the message that goes with the link. Saved with the site settings; changing them never changes requests you already made.' }));
  if (editable()) await rfqPeople();
  if (!body.isConnected) return;
  const people = Rfqs.people || [];
  const rec = h('select', { 'aria-label': 'Usual team member' }, h('option', { value: '', text: '— Choose each time —' }), ...people.map(p => h('option', { value: p.user_id, text: (p.name || p.email) + ' · ' + p.role_name, selected: p.user_id === K.receiver || null })));
  rec.addEventListener('change', () => { K.receiver = rec.value; touch(); });
  const prev = h('span', { class: 'hint' }); const drawPrev = () => { prev.textContent = 'Requests are numbered ' + rfqNumber(1, K.prefix) + ', ' + rfqNumber(2, K.prefix) + '…'; }; drawPrev();
  body.append(card('New requests', h('div', { class: 'fields' },
    F(K, 'prefix', 'text', 'Number starts with', { lang: 'en', noAi: true }, () => { drawPrev(); touch(); }),
    F(K, 'currency', 'text', 'Currency', { lang: 'en', noAi: true }, touch),
    h('label', { class: 'field' }, h('span', { text: 'Usual team member' }), rec),
    F(K, 'uploads', 'toggle', 'The team member can add pictures and files to their answer', {}, touch),
    F(K, 'note', 'area', 'Note shown to the team member on every new request (optional)', { lang: 'en', noAi: true, wide: true, rows: 3, rich: false }, touch)), prev));
  body.append(card('Message with the link', h('div', { class: 'fields' },
    F(K, 'lang', 'select', 'Message language', { options: [['both', 'English and Arabic'], ['en', 'English'], ['ar', 'Arabic']] }, touch),
    F(K.message, 'en', 'area', 'Message in English (empty = the built-in one)', { lang: 'en', noAi: true, wide: true, rows: 6, rich: false }, touch),
    (() => { const f = F(K.message, 'ar', 'area', 'الرسالة بالعربية (فارغة = الرسالة الجاهزة)', { lang: 'ar', noAi: true, wide: true, rows: 6, rich: false }, touch); f.querySelectorAll('textarea').forEach(t => { t.dir = 'rtl'; t.lang = 'ar'; }); return f; })()),
    h('p', { class: 'hint', text: 'Fill-ins: [name] the team member, [client], [number], [due] the date prices are needed by, [link] the request link. Arabic: [الاسم] [العميل] [الرقم] [الموعد] [الرابط].' }),
    h('p', { class: 'hint', text: 'Built-in message: ' + rfqMessage({ link: rfqLink(siteUrl(), '…'), name: 'Ahmed', client: 'Acme', number: rfqNumber(12, K.prefix), lang: 'en' }).split('\n').filter(Boolean).slice(0, 2).join(' ') }),
    ));
  body.append(card('Who can do what', h('p', { class: 'adm-intro', style: 'margin:0' },
    'Team → Permissions → “Price requests”: View reads every request and answer, Edit writes and sends them. ',
    'A team member with the fixed role “Pricing only” signs in at #rfq and sees only the requests sent to them: no studio, no site draft, no other requests. ',
    'Anyone on the team can receive a request; the database lets each person open only their own.')));
}
