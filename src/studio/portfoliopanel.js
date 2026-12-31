/* ================= STUDIO › CLIENTS › PORTFOLIO PDF =================
   Makes a printable portfolio from the services tree and the Library. Settings on one side, the real pages on the other.
   Rules: portfolio.js. The pages: portfoliodoc.js + portfolio.css (drawn in a frame here, and in a tab of their own to
   save as PDF through the browser's print window). Rows live in the presentations table with data.kind 'portfolio' and are
   always switched off, so no visitor can open one. Changes save straight away; nothing here touches the site. */
import './portfoliopanel.css';
import css from './portfolio.css?inline';
import { h, plain, clone, uid, mediaItem, mediaUrl, logoVersionUrl } from './core';
import { Store, Proposals, loadProposals, Clients, loadClients, saveProposal, scheduleProposalSave, deleteProposal } from './store';
import { IC, PICK, card, toast, touch, openPanel, F, fieldsFor, masterDetail, Admin, libBrowser } from './admin';
import { askConfirm } from './confirmdlg';
import { newCode, normalizeProposal } from './proposals';
import { normalizeClient, clientName } from './clients';
import { allLabels } from './labels';
import { inCategory } from './libcats';
import { TEMPLATES, DENSITY, PER_SERVICE, LANG_OPTS, FORMATS, PARTS, STEP_ICONS, WORDS, isPortfolio, newProfile, canSquare, sizeOf, itemsOf, setItems, normalizePortfolio, portfolioNotes, pagesOf, photosFor, unitsOf, moveUnit, serviceTree, chosenServices, servicePool,
  siteWords, setWords, contactOf, dpiAt, quality, fileName, photoScale } from './portfolio';
import { PURPOSES, purposeOf, withPurpose, withTrade, startPdf, changesOf, copyFor, gapsOf } from './portfoliopurpose';
import { TRADES, tradesOf, tradeById, tradeWhy } from './portfoliotrades';
import { isWhite, photoMark, guest } from './portfoliowhite';
import { portfolioHtml, placedPhotos, fitPages, baseColours } from './portfoliodoc';

const SHOP_DPI = 0, SHARE_DPI = 220; // 0 = the photo's full size
const V = { open: '', add: '', page: {}, fold: {}, was: {} }; // was: a PDF before its purpose changed, to put it back
const rowsOf = () => (Proposals.rows || []).filter(isPortfolio);
const id = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const nameOf = (r) => { const p = r.data.portfolio || {}, c = plain(r.data.client && r.data.client.name); return p.name || c || (p.kind === 'profile' ? 'Company profile' : 'Portfolio for anyone'); };
const kindOf = (r) => { const p = normalizePortfolio(r.data.portfolio); return TEMPLATES.find((t) => t.id === p.style).label + ' · ' + ({ ar: 'Arabic', both: 'English and Arabic' }[p.lang] || 'English'); };
const firstLang = (p) => (p.lang === 'ar' ? 'ar' : 'en');
/** A photo's address; our drawn objects sit beside the site's own files. */
const picUrl = (m) => (m.still ? import.meta.env.BASE_URL + m.still : mediaUrl(m));
const again = () => openPanel('portfolio');

/* ---------- list ---------- */
function newRow(portfolio) {
  const data = normalizeProposal({ kind: 'portfolio', portfolio: normalizePortfolio(portfolio) });
  return { id: id(), slug: newCode('portfolio', (Proposals.rows || []).map((r) => r.slug)), data, status: 'off', expires_on: null, searchable: false, access: 'link', client_id: null, created_at: new Date().toISOString() };
}
async function addRow(row, say) {
  (Proposals.rows || (Proposals.rows = [])).unshift(row);
  if (!(await saveProposal(row))) { Proposals.rows = Proposals.rows.filter((r) => r !== row); toast(Proposals.message || "Couldn't save the portfolio."); return; }
  Admin.sel.portfolio = row.id; V.open = ''; toast(say); again();
}
export async function panelPortfolio(body) {
  body.append(h('p', { class: 'adm-intro', text: 'Loading portfolios…' }));
  await Promise.all([loadProposals(), loadClients().catch(() => [])]); if (!body.isConnected) return;
  Clients.rows = (Clients.rows || []).map(normalizeClient);
  body.textContent = '';
  const ro = Admin.readOnly, list = rowsOf();
  body.append(h('p', { class: 'adm-intro', text: 'A portfolio is a PDF of your work to send to a client. It starts from your services, their texts and the photos you labelled. What you change here stays in this portfolio: the site stays as it is. A company profile is made the same way, with pages for what you do, your machines and how you work.' }), saveNote());
  if (!ro) body.append(h('div', { class: 'pr-tools' }, h('button', { class: 'btn primary sm', type: 'button', html: IC.plus + 'New PDF for a client', onclick: startDialog }), h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'New portfolio', onclick: () => void addRow(newRow({}), 'Portfolio made from your services. Change anything you like.') }),
    ...[['inks', 'New company profile'], ['agency', 'New Agency profile']].map(([style, text]) => h('button', { class: 'btn sm', type: 'button', html: IC.plus + text, onclick: () => void addRow(newRow(newProfile(Store.draft, style)), 'Profile made. Fill in the machines and change anything you like.') }))));
  if (!list.length) { body.append(tradesCard(), card('No portfolios yet', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Press New PDF for a client, New portfolio, or New company profile. All its pages are filled for you, then you pick the look, the services and the photos.' }))); return; }
  masterDetail(body, { items: rowsOf, selKey: 'portfolio', label: nameOf, kind: kindOf, detail: (r, redrawList) => detail(r, redrawList) });
  body.append(tradesCard());
}
function saveNote() {
  const el = h('p', { class: 'soc-save mono', role: 'status' });
  const draw = () => { const st = Proposals.status; el.textContent = (st === 'saving' || st === 'pending' ? 'Saving… · ' : st === 'error' ? (Proposals.message || "Couldn't save") + ' · ' : '') + (Proposals.where === 'db' ? 'Saved in the studio, only your team sees it' : 'Saved in this browser only (offline copy)'); el.classList.toggle('err', st === 'error'); };
  draw(); Proposals.listeners = [draw]; return el;
}

/* ---------- one portfolio ---------- */
function detail(r, redrawList) {
  const D = Store.draft, p = r.data.portfolio = normalizePortfolio(r.data.portfolio), c = r.data.client;
  const pv = preview(r, p), pages = h('div', { class: 'pf-units' }), services = h('div', { class: 'pf-tree' });
  /** what: 'words' keeps the lists as they are (someone is typing), anything else redraws them. */
  const changed = (what) => { scheduleProposalSave(r); redrawList(); if (what !== 'words') { drawServices(); drawPages(); } pv.draw(); };
  const drawServices = () => servicesList(D, p, services, changed);
  const drawPages = () => pagesList(D, r, p, pages, changed, pv);
  drawServices(); drawPages(); pv.draw(true);
  return h('div', { class: 'pf-cols' },
    h('div', { class: 'pf-set' },
      card('What it is for', purposeFields(D, r, p, c)),
      card('Who it is for', clientFields(r, p, c, changed), rowButtons(r, p)),
      card('White label', whiteFields(D, p, changed)),
      card('Template and colours', lookFields(D, p, changed)),
      card('Services and photos', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Tick what this client should see. The number is how many photos each one can use.' }), services, photoFields(D, p, changed)),
      card('Extra parts', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Switch on what this PDF needs. Each part then shows under Pages, where you fill it in.' }), partFields(p, changed)),
      card('Pages', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Move, hide or edit each part. Start with the cover photo: it is the first thing the client sees.' }), pages, h('div', { class: 'pf-acts' }, addPage(p, changed), addCase(p, changed))),
      card('Your contact details', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Shown on the last page. Empty boxes use the ones in Site basics.' }), contactFields(D, p, changed))),
    pv.el);
}

function setClient(r, id) {
  const x = (Clients.rows || []).find((y) => y.id === id), c = r.data.client; r.client_id = x ? x.id : null;
  if (x) { c.name = { en: x.name || '', ar: x.data.name.ar || '' }; c.logo = x.data.logo.id || ''; c.logoSrc = x.data.logo.src || ''; c.logoBg = x.data.logo.bg || 'white'; }
}
function clientFields(r, p, c, changed) {
  const pick = h('select', { id: 'pf-client' }, h('option', { value: '', text: 'Nobody in particular, or type the name below' }),
    ...(Clients.rows || []).map((x) => h('option', { value: x.id, selected: x.id === r.client_id || null, text: clientName(x) + (x.kind === 'lead' ? ' (lead)' : '') })));
  pick.addEventListener('change', () => { setClient(r, pick.value); changed(); again(); });
  return h('div', { class: 'fields' },
    h('div', { class: 'field wide' }, h('label', { for: 'pf-client', text: 'Client or lead' }), pick),
    F(c, 'name', 'text', 'Name on the cover (empty = none)', { wide: true, noAi: true }, () => changed('words')),
    F(c, 'logo', 'media', 'Their logo (from the Library)', { wide: true, cat: 'brand' }, () => { const m = c.logo ? mediaItem(Store.draft, c.logo) : null; c.logoSrc = (m && mediaUrl(m)) || ''; changed('words'); }),
    F(c, 'logoBg', 'select', 'Behind their logo', { options: [['white', 'White tile (for colour or dark logos)'], ['none', 'Nothing (for white logos)']] }, () => changed('words')),
    F(p, 'lang', 'select', 'Language of the PDF', { options: LANG_OPTS }, () => { changed(); }),
    F(p, 'name', 'text', 'Name in the studio (only you see it)', { noAi: true }, () => changed('words')));
}
function partFields(p, changed) {
  const on = Object.fromEntries(PARTS.map(([k]) => [k, p.parts.includes(k)]));
  return fieldsFor(on, PARTS.map(([k, l]) => [k, 'toggle', l]), () => { p.parts = PARTS.map((x) => x[0]).filter((k) => on[k]); changed(); });
}
function rowButtons(r, p) {
  if (Admin.readOnly) return null;
  return h('div', { class: 'pf-acts' },
    h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Duplicate for another client', onclick: () => copyDialog(r, p) }),
    h('button', { class: 'btn sm', type: 'button', html: IC.x + 'Delete', onclick: () => askConfirm({ msg: 'Delete the portfolio “' + nameOf(r) + '”? Your photos and services stay as they are.', yesLabel: 'Delete',
      yes: async () => { if (await deleteProposal(r)) { toast('Portfolio deleted'); again(); } else toast("Couldn't delete it. Try again."); } }) }));
}
/** A copy for someone else: what belonged to the first client stays behind unless it is ticked. */
function copyDialog(r, p) {
  const keep = { photos: true, words: true, pages: false, person: true };
  askConfirm({ title: 'Duplicate for another client', msg: 'The look, services and page order are copied. The client, the words on the cover, what the client asked for and white label are left behind, and so is any text with this client’s name in it.\nWhat else should come along?', yesLabel: 'Duplicate', noLabel: 'Cancel',
    extra: fieldsFor(keep, [['photos', 'toggle', 'The photos I chose'], ['words', 'toggle', 'The words and captions I changed'], ['pages', 'toggle', 'Case studies and pages of my own'], ['person', 'toggle', 'The contact details I typed']], () => {}),
    yes: () => void addRow(newRow(copyFor(p, r.data.client, keep)), 'Copied without the client. Pick the new one.') });
}

/* ---------- what it is for ---------- */
const NONE = [['', 'Any kind of business']];
const tradeList = (D) => [...NONE, ...tradesOf(D).map((t) => [t.id, plain(t.title) || 'No name yet'])];
function purposeTiles(get, set) {
  const box = h('div', { class: 'pf-looks', role: 'radiogroup', 'aria-label': 'What it is for' });
  const draw = () => { box.textContent = ''; PURPOSES.forEach((x) => box.append(h('button', { type: 'button', role: 'radio', class: 'pf-look' + (get() === x.id ? ' on' : ''), 'aria-checked': String(get() === x.id), onclick: () => { set(x.id); draw(); } }, h('b', { text: x.label }), h('span', { text: x.say })))); };
  draw(); return box;
}
const serviceOpts = (D) => serviceTree(D).map(({ c, depth }) => [c.id, '\u2003'.repeat(depth) + plain(c.label)]);
function startDialog() {
  const D = Store.draft, q = { purpose: 'intro', trade: '', service: (serviceOpts(D)[0] || [''])[0], client: '', lang: 'en' }, more = h('div', { class: 'fields' }), count = h('p', { class: 'hint', role: 'status' });
  const tell = () => { const p = startPdf(D, q), n = pagesOf(D, p, {}).length; count.textContent = 'About ' + n + (n === 1 ? ' page' : ' pages') + '. You can change everything afterwards.'; };
  const fields = () => { more.textContent = '';
    more.append(fieldsFor(q, [q.purpose === 'service' ? ['service', 'select', 'Which service', { options: serviceOpts(D) }] : ['trade', 'select', 'Kind of business', { options: tradeList(D) }],
      ['client', 'select', 'Client or lead', { options: [['', 'Nobody yet'], ...(Clients.rows || []).map((x) => [x.id, clientName(x)])] }], ['lang', 'select', 'Language of the PDF', { options: LANG_OPTS }]], tell)); tell(); };
  fields();
  askConfirm({ title: 'New PDF for a client', titleAr: 'ملف جديد لعميل', msg: 'What is it for? The pages are filled from your services and photos.', yesLabel: 'Make it', noLabel: 'Cancel',
    extra: h('div', { class: 'pf-stack pf-start' }, purposeTiles(() => q.purpose, (x) => { q.purpose = x; fields(); }), more, count),
    yes: () => { const r = newRow(startPdf(D, q)); if (q.client) setClient(r, q.client); void addRow(r, 'PDF made. Look at the pages and change anything you like.'); } });
}
const unitName = (u, p) => { const t = p && p.own[u.id] && plain(p.own[u.id].title); return u.kind === 'service' ? t || plain(u.c.label) : u.kind === 'extra' ? t || 'Page of your own' : u.kind === 'case' ? 'Case study: ' + (t || 'no name yet') : UNIT[u.id] || u.id; };
const listOf = (a) => (a.length > 6 ? a.slice(0, 6).join(', ') + ' and ' + (a.length - 6) + ' more' : a.join(', '));
function purposeFields(D, r, p, c) {
  const now = purposeOf(p), t = tradeById(D, p.trade), q = { trade: t ? p.trade : '' };
  /* nothing changes before the list of changes is read and agreed */
  const ask = (next, what) => { const d = changesOf(D, p, next, c, unitName);
    askConfirm({ title: what, msg: ['It has ' + d.from + ' pages now and would have ' + d.to + '.', d.add.length ? 'Added: ' + listOf(d.add) + '.' : '', d.gone.length ? 'Hidden or taken out: ' + listOf(d.gone) + '.' : '', 'Your words, photos, look and client stay. Which pages show, their order and the number of photos start again.'].filter(Boolean).join('\n'), yesLabel: 'Change it', noLabel: 'Leave it', no: again,
      yes: () => { V.was[r.id] = clone(p); r.data.portfolio = next; scheduleProposalSave(r); again(); } }); };
  const box = h('div', { class: 'pf-stack' }, purposeTiles(() => purposeOf(p), (id) => { if (id === now) return;
    if (id !== 'service') { ask(withPurpose(D, p, id), PURPOSES.find((x) => x.id === id).label); return; }
    const s = { service: (chosenServices(D, p)[0] || {}).id || '' }; askConfirm({ title: 'One service', msg: 'Which service is it about?', yesLabel: 'Next', noLabel: 'Cancel', no: again, extra: fieldsFor(s, [['service', 'select', 'Service', { options: serviceOpts(D) }]], () => {}), yes: () => { setTimeout(() => ask(withPurpose(D, p, 'service', s), 'One service')); } }); }),
    fieldsFor(q, [['trade', 'select', 'Kind of business', { options: tradeList(D), wide: true }]], () => ask(withTrade(D, p, q.trade), q.trade ? plain(tradeById(D, q.trade).title) : 'Any kind of business')));
  if (V.was[r.id]) box.append(h('button', { type: 'button', class: 'btn sm', text: 'Put it back as it was before the last change', onclick: () => { r.data.portfolio = V.was[r.id]; delete V.was[r.id]; scheduleProposalSave(r); again(); } }));
  return box;
}

/* ---------- kinds of business: the list ---------- */
function tradesCard() {
  const D = Store.draft, body = h('div', { class: 'pf-stack' }), own = () => Array.isArray((D.proposalKit || {}).trades), list = clone(tradesOf(D)), ro = Admin.readOnly;
  const keep = () => { D.proposalKit = D.proposalKit || {}; D.proposalKit.trades = list; touch(); }, blank = () => ({ en: '', ar: '' });
  const b = (label, html, on) => h('button', { type: 'button', class: 'btn sm', title: label, 'aria-label': label, html, onclick: on });
  const draw = () => { body.textContent = '';
    body.append(h('p', { class: 'adm-intro', style: 'margin:0', text: 'What each kind of business usually needs, and which of your services make it. Picking one in a PDF ticks those services and adds a page of its needs. A need without a service you offer is never shown.' }));
    list.forEach((t, i) => { const d = h('details', { class: 'pf-trade', open: V.fold.trade === t.id || null }, h('summary', { text: (plain(t.title) || 'No name yet') + ' (' + t.needs.length + ')' })); d.addEventListener('toggle', () => { if (d.open) { V.fold.trade = t.id; if (!d.dataset.full) fill(); } });
      const fill = () => { d.dataset.full = '1'; d.append(fieldsFor(t, [['title', 'text', 'Kind of business', { wide: true }], ['label', 'select', 'Photos with this label come first', { options: [['', 'No label'], ...allLabels(D.media).map((x) => [x.label, x.label])] }]], keep),
        ...t.needs.map((n, j) => h('div', { class: 'pf-line' }, h('div', { class: 'pf-row' }, h('b', { text: 'Need ' + (j + 1) }), ro ? null : b('Take out', IC.x, () => { t.needs.splice(j, 1); keep(); draw(); })), fieldsFor(n, [['title', 'text', 'What they need'], ['services', 'categories', 'Services that make it', { services: true, wide: true }]], keep))),
        ro ? null : h('div', { class: 'pf-acts' }, h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add a need', onclick: () => { t.needs.push({ title: blank(), services: [] }); keep(); draw(); } }), h('button', { type: 'button', class: 'btn sm', html: IC.x + 'Delete this kind of business', onclick: () => askConfirm({ msg: 'Delete “' + (plain(t.title) || 'this kind of business') + '” from the list? PDFs already made keep their services.', yesLabel: 'Delete', yes: () => { list.splice(i, 1); keep(); draw(); } }) }))); };
      if (d.open) fill(); body.append(d); });
    if (!ro) body.append(h('div', { class: 'pf-acts' }, h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add a kind of business', onclick: () => { const t = { id: uid('trade-'), title: blank(), label: '', needs: [{ title: blank(), services: [] }] }; list.push(t); V.fold.trade = t.id; keep(); draw(); } }),
      own() ? h('button', { type: 'button', class: 'btn sm', text: 'Back to the ready list', onclick: () => askConfirm({ msg: 'Replace your list with the ready one? Your changes to it are lost.', yesLabel: 'Replace', yes: () => { delete D.proposalKit.trades; list.splice(0, list.length, ...clone(TRADES)); touch(); draw(); } }) }) : null)); };
  draw(); const c = h('details', { class: 'pf-trades', open: V.fold.trades || null }, h('summary', { text: 'Kinds of business' }), body); c.addEventListener('toggle', () => { V.fold.trades = c.open; }); return c;
}

/* ---------- white label ---------- */
function whiteFields(D, p, changed) {
  const w = p.white, box = h('div', { class: 'pf-stack' }), pics = () => photoMark(placedPhotos(p, pagesOf(D, p, {})));
  const draw = () => { box.textContent = '';
    box.append(h('p', { class: 'adm-intro', style: 'margin:0', text: 'For another agency to send as its own. Your name, logo, contacts, branches, About text, client logos and letters are left out, and so is any sentence that names your company.' }),
      fieldsFor(w, [['on', 'toggle', 'Make this PDF white label']], () => { changed(); again(); })); if (!w.on) return;
    box.append(fieldsFor(w, [['plain', 'toggle', 'No name at all (neutral)']], () => { changed(); draw(); }));
    if (!w.plain) box.append(fieldsFor(w, [['name', 'text', 'The partner’s name', { wide: true, noAi: true }], ['logo', 'media', 'The partner’s logo (from the Library)', { wide: true, cat: 'brand' }], ['logoBg', 'select', 'Behind the logo', { options: [['none', 'Nothing'], ['white', 'White tile (for a dark logo on dark pages)']] }]], () => { const m = w.logo ? mediaItem(D, w.logo) : null; w.logoSrc = (m && mediaUrl(m)) || ''; changed('words'); }));
    const mark = pics(), chk = { ok: !!mark && w.checked === mark };
    box.append(h('p', { class: 'adm-intro', style: 'margin:0', text: 'Colours: pick the partner’s main colour under Template and colours. Contacts: type the partner’s under Your contact details. Empty boxes stay empty here.' }),
      fieldsFor(chk, [['ok', 'toggle', 'I checked the photos: no sign, logo or vehicle of ours in them']], () => { w.checked = chk.ok ? pics() : ''; changed('words'); })); };
  draw(); return box;
}
function lookFields(D, p, changed) {
  const size = h('div', {});
  const box = h('div', { class: 'pf-looks', role: 'radiogroup', 'aria-label': 'Template' }), cols = h('div', {});
  const draw = () => { box.textContent = '';
    TEMPLATES.forEach((t) => box.append(h('button', { type: 'button', role: 'radio', class: 'pf-look' + (p.style === t.id ? ' on' : ''), 'aria-checked': String(p.style === t.id), onclick: () => { p.style = t.id; draw(); changed(); } },
      h('i', { class: 'pf-art a-' + t.id, 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('b', { text: t.label }), h('span', { text: t.say }))));
    const s = baseColours(D, p.style), o = (k) => ({ optional: true, fallback: s[k], globalLabel: "Use the style's colour", placeholder: 'Style' }), done = () => changed('words');
    cols.textContent = ''; cols.append(fieldsFor(p.colours, [['pop', 'color', 'Main colour', o('pop')], ['paper', 'color', 'Light colour (paper)', o('paper')], ['deep', 'color', 'Dark colour (words)', o('deep')]], done));
    size.textContent = ''; size.append(canSquare(p.style) ? fieldsFor(p, [['format', 'select', 'Page size', { options: FORMATS }], p.style === 'agency' ? ['brand', 'text', "Name on the pages (empty = the site's name)", { wide: true, noAi: true }] : null], () => changed())
      : h('p', { class: 'adm-intro', style: 'margin:0', text: 'This template is A4 landscape. Square pages come with Print and production and with Agency.' })); };
  draw();
  return h('div', { class: 'pf-stack' }, box, size, cols);
}
function photoFields(D, p, changed) {
  const labels = allLabels(D.media).map((x) => x.label), opts = [['', 'Every photo of the service'], ...labels.map((l) => [l, 'Only photos labelled “' + l + '”'])];
  if (p.label && !labels.some((l) => l === p.label)) opts.push([p.label, 'Only photos labelled “' + p.label + '” (none yet)']);
  return fieldsFor(p, [['label', 'select', 'Photos to use', { options: opts, wide: true }], ['perService', 'select', 'Photos per service', { options: PER_SERVICE }], ['density', 'select', 'Photos on a page', { options: DENSITY }],
    ['numbers', 'toggle', "Show the site's numbers on the About page"], ['clients', 'toggle', 'Add a page of client logos']], () => changed());
}
function contactFields(D, p, changed) {
  const white = isWhite(p), site = contactOf(D, { ...p, contact: { person: {}, phone: '', whatsapp: '', email: '', web: '' } });
  return fieldsFor(p.contact, [['person', 'text', 'Person to ask for', { wide: true, noAi: true }], ...[['phone', 'Phone'], ['whatsapp', 'WhatsApp'], ['email', 'Email'], ['web', 'Website']].map(([k, l]) => [k, 'text', l, { placeholder: white ? '' : site[k], lang: 'en', noAi: true }])], () => changed('words'));
}

/* ---------- services ---------- */
function servicesList(D, p, box, changed) {
  const chosen = chosenServices(D, p).map((c) => c.id), trade = tradeById(D, p.trade); box.textContent = '';
  serviceTree(D).forEach(({ c, depth }) => {
    const on = chosen.includes(c.id), n = servicePool(D, p, c.id, chosen).length, why = trade ? tradeWhy(D, trade, c.id) : [];
    const i = h('input', { type: 'checkbox' }); i.checked = on;
    i.addEventListener('change', () => { const set = new Set(chosen); if (i.checked) set.add(c.id); else set.delete(c.id); p.services = [...set]; changed(); });
    box.append(h('label', { class: 'pf-svc d' + Math.min(depth, 3) + (n ? '' : ' none') }, i, h('span', { text: plain(c.label) }), h('small', { text: n ? n + (n === 1 ? ' photo' : ' photos') : 'no photos' }), why.length ? h('em', { text: 'For ' + why.map((x) => plain(x).toLowerCase()).join(', ') }) : null));
  });
  if (p.services) box.append(h('button', { type: 'button', class: 'btn sm', text: 'Back to the main services', onclick: () => { p.services = null; changed(); } }));
}

/* ---------- pages ---------- */
const UNIT = { cover: 'Cover', about: 'About', contents: 'Contents', clients: 'Client logos', contact: 'Contact', company: 'What we do', printing: 'Printing machines', finishing: 'Finishing machines', workflow: 'How we work', thanks: 'Letters of appreciation', asked: 'What the client asked for', trade: 'What this kind of business needs' };
function pagesList(D, r, p, box, changed, pv) {
  const units = unitsOf(D, p), pics = photosFor(D, p), pages = pagesOf(D, p, r.data.client), placed = placedPhotos(p, pages);
  box.textContent = '';
  units.forEach((u, i) => {
    const nos = pages.filter((x) => x.unit === u.id && x.lang === firstLang(p)).map((x) => x.no), list = pics[u.id] || [], open = V.open === r.id + u.id;
    const title = unitName(u, p);
    const act = (label, html, on, off) => h('button', { type: 'button', class: 'btn sm', title: label, 'aria-label': label + ': ' + title, html, disabled: off || null, onclick: on });
    box.append(h('div', { class: 'pf-unit' + (u.hidden ? ' off' : '') + (open ? ' open' : '') },
      h('div', { class: 'pf-row' },
        h('button', { type: 'button', class: 'pf-name', 'aria-expanded': String(open), onclick: () => { V.open = open ? '' : r.id + u.id; V.add = ''; pagesList(D, r, p, box, changed, pv); if (!open && nos[0]) pv.go(nos[0]); } },
          h('b', { text: title }), h('small', { text: u.hidden ? 'Hidden' : !nos.length ? 'Empty, so left out' : (nos.length > 1 ? 'Pages ' + nos[0] + ' to ' + nos[nos.length - 1] : 'Page ' + nos[0]) + (['contact', 'machines'].includes(u.kind) ? '' : list.length ? '' : ' · no photo') })),
        act('Move up', '&#8593;', () => { if (moveUnit(D, p, u.id, -1)) changed(); }, i < 2),
        act('Move down', '&#8595;', () => { if (moveUnit(D, p, u.id, 1)) changed(); }, i < 1 || i === units.length - 1),
        h('button', { type: 'button', class: 'btn sm', text: u.hidden ? 'Show' : 'Hide', 'aria-label': (u.hidden ? 'Show: ' : 'Hide: ') + title, onclick: () => { p.hide = u.hidden ? p.hide.filter((x) => x !== u.id) : [...p.hide, u.id]; changed(); } })),
      open ? unitEditor(D, r, p, u, list, placed, changed, () => pagesList(D, r, p, box, changed, pv)) : null));
  });
}
function addPage(p, changed) {
  if (Admin.readOnly) return null;
  return h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add a page of your own', onclick: () => { const u = uid('x'); p.extra.push(u); p.own[u] = { title: { ...WORDS.extra }, text: { en: '', ar: '' }, media: [], captions: {} }; V.open = Admin.sel.portfolio + u; changed(); } });
}
function addCase(p, changed) {
  if (Admin.readOnly) return null;
  return h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add a case study', onclick: () => { const u = uid('case-'); p.cases.push(u); p.own[u] = { title: { en: '', ar: '' }, text: { en: '', ar: '' }, media: [], captions: {} }; V.open = Admin.sel.portfolio + u; changed(); } });
}
/* the lines of a part: [what one is called, its fields, can lines be added] */
const LINES = {
  company: ['Service', [['title', 'text', 'Name'], ['text', 'area', 'A line about it', { wide: true, rich: false }]], true],
  asked: ['Point', [['title', 'text', 'In a few words'], ['text', 'area', 'A line about it', { wide: true, rich: false }]], true],
  trade: ['Need', [['title', 'text', 'Name'], ['text', 'area', 'A line about it', { wide: true, rich: false }]], true],
  machines: ['Machine', [['what', 'text', 'What it is for'], ['title', 'text', 'Name and model'], ['text', 'area', 'Facts, one per line (for example “Largest sheet: 35 × 50 cm”)', { wide: true, rich: false, noAi: true }], ['media', 'media', 'Its photo', { wide: true }]], true],
  workflow: ['Step', [['title', 'text', 'Name'], ['text', 'area', 'What happens', { wide: true, rich: false }], ['icon', 'select', 'Drawing', { options: STEP_ICONS }]], true],
  case: ['Part', [['what', 'text', 'Heading'], ['text', 'area', 'Text', { wide: true, rich: false }]], false],
};
function linesEditor(D, p, u, changed) {
  const [noun, fields, more] = LINES[u.id] || LINES[u.kind], items = clone(itemsOf(D, p, u)), box = h('div', { class: 'pf-lines' }), own = !!(p.own[u.id] && p.own[u.id].items);
  const keep = (what) => { setItems(D, p, u, items); changed(what); };
  const b = (label, html, on, off) => h('button', { type: 'button', class: 'btn sm', title: label, 'aria-label': label, html, disabled: off || null, onclick: on });
  items.forEach((x, i) => box.append(h('div', { class: 'pf-line' },
    h('div', { class: 'pf-row' }, h('b', { text: noun + ' ' + (i + 1) }), ...(more ? [b('Earlier', '&#8593;', () => { items.splice(i - 1, 0, items.splice(i, 1)[0]); keep(); }, !i), b('Later', '&#8595;', () => { items.splice(i + 1, 0, items.splice(i, 1)[0]); keep(); }, i === items.length - 1), b('Take out', IC.x, () => { items.splice(i, 1); keep(); })] : [])),
    fieldsFor(x, fields, () => keep('words')))));
  const acts = [more ? h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add a ' + noun.toLowerCase(), onclick: () => { items.push({ what: { en: '', ar: '' }, title: { en: '', ar: '' }, text: { en: '', ar: '' }, media: '', icon: '' }); keep(); } }) : null,
    own && u.kind !== 'case' && u.id !== 'asked' ? h('button', { type: 'button', class: 'btn sm', text: u.id === 'company' ? 'Back to your services' : 'Back to the first list', onclick: () => { delete p.own[u.id].items; changed(); } }) : null].filter(Boolean);
  if (u.kind === 'machines') box.prepend(h('p', { class: 'adm-intro', style: 'margin:0', text: 'Use your own photo and the figures from the machine’s papers. Anything left empty shows “to be added” on the page.' }));
  return h('div', { class: 'pf-pics' }, box, h('div', { class: 'pf-acts' }, ...acts));
}
const ONE = ['cover', 'about', 'contents', 'company', 'workflow'];
const SAY = { good: 'Prints well', fair: 'Prints fine', soft: 'Small for print' };
function unitEditor(D, r, p, u, list, placed, changed, redraw) {
  const site = siteWords(guest(D, p), u), o = p.own[u.id] || {}, now = { title: { en: '', ar: '' }, text: { en: '', ar: '' } }, box = h('div', { class: 'pf-edit' });
  ['title', 'text'].forEach((k) => { const v = o[k] || {}; now[k] = { en: v.en || site[k].en, ar: v.ar || site[k].ar }; });
  const typed = () => { setWords(p, u, site, now); changed('words'); };
  const own = !!(o.title && (o.title.en || o.title.ar || o.text.en || o.text.ar)), words = u.kind !== 'contents' && u.kind !== 'clients';
  box.append(fieldsFor(now, [['title', 'text', 'Title', { wide: true }], words ? ['text', 'area', u.kind === 'cover' ? 'Line under the title (optional)' : LINES[u.kind] || u.kind === 'thanks' ? 'Opening line (optional)' : 'Text', { wide: true, rich: false }] : null], typed));
  if (own && u.kind !== 'extra' && u.kind !== 'case') box.append(h('button', { type: 'button', class: 'btn sm', text: "Back to the site's words", onclick: () => { p.own[u.id].title = { en: '', ar: '' }; p.own[u.id].text = { en: '', ar: '' }; changed(); } }));
  if (LINES[u.kind]) box.append(linesEditor(D, p, u, changed));
  if (u.kind !== 'contact' && u.kind !== 'machines') box.append(photosEditor(D, p, u, list, placed, changed, redraw));
  if (u.kind === 'extra' || u.kind === 'case') box.append(h('button', { type: 'button', class: 'btn sm', html: IC.x + (u.kind === 'case' ? 'Delete this case study' : 'Delete this page'), onclick: () => askConfirm({ msg: 'Delete this page from the portfolio? Its photos stay in the Library.', yesLabel: 'Delete', yes: () => { p.extra = p.extra.filter((x) => x !== u.id); p.cases = p.cases.filter((x) => x !== u.id); delete p.own[u.id]; V.open = ''; changed(); } }) }));
  return box;
}
function photosEditor(D, p, u, list, placed, changed, redraw) {
  const one = ONE.includes(u.kind), key = u.id, grid = h('div', { class: 'pf-photos' + (one ? ' one' : '') }), auto = !(p.own[key] && p.own[key].media);
  const rec = () => (p.own[key] = p.own[key] || { title: { en: '', ar: '' }, text: { en: '', ar: '' }, captions: {} });
  const put = (ids) => { rec().media = ids; changed(); };
  const ids = list.map((m) => m.id);
  list.forEach((m, i) => {
    const q = placed.find((x) => x.unit === key && x.m.id === m.id), ql = q && quality(dpiAt(m, q.w, q.h));
    const cap = { x: (o => o && (o.en || o.ar) ? o : m.title && plain(m.title) ? m.title : m.caption || '')(p.own[key] && p.own[key].captions[m.id]) };
    cap.x = typeof cap.x === 'string' ? { en: cap.x, ar: '' } : { en: cap.x.en || '', ar: cap.x.ar || '' };
    const swap = (d) => { const n = ids.slice(), j = i + d; [n[i], n[j]] = [n[j], n[i]]; put(n); };
    const b = (label, html, on, off) => h('button', { type: 'button', class: 'btn sm', title: label, 'aria-label': label, html, disabled: off || null, onclick: on });
    grid.append(h('figure', { class: 'pf-photo' }, h('img', { src: picUrl(m), alt: plain(m.label) || '', loading: 'lazy' }),
      ql ? h('em', { class: 'q-' + ql, text: SAY[ql] }) : null,
      one || u.kind === 'clients' && !list.length ? null : h('div', { class: 'pf-pbtn' }, b('Earlier', '&#8249;', () => swap(-1), !i), b('Later', '&#8250;', () => swap(1), i === list.length - 1), b('Take out', IC.x, () => put(ids.filter((x) => x !== m.id)))),
      one || u.kind === 'clients' ? null : h('div', {}, ...(p.lang === 'both' ? ['en', 'ar'] : [p.lang]).map((l) => F(cap.x, l, 'text', l === 'ar' ? 'Caption (Arabic)' : 'Caption', { noAi: true, lang: l }, () => { rec().captions[m.id] = cap.x; changed('words'); })))));
  });
  const drawer = h('div', { class: 'pf-drawer' }), was = { ...PICK };
  const close = () => { Object.assign(PICK, was); V.add = ''; drawer.textContent = ''; };
  const openPick = () => { /* starts on the same photos the page fills itself with: this service, this label */
    const cat = u.c && D.media.some((m) => m.kind === 'image' && inCategory(D, m.category, u.c.id)) ? u.c.id : '';
    Object.assign(PICK, { use: 'all', kind: '', cat: u.kind === 'clients' ? p.clientsCat : cat, q: u.kind === 'clients' || !p.label ? '' : p.label });
    drawer.textContent = ''; drawer.append(libBrowser({ kinds: ['image'], noun: 'photos', upload: false, ...(one ? { current: ids[0], onPick: (m) => { close(); put([m.id]); } } : { multi: true, addLabel: 'Add', onAdd: (more) => { close(); put([...ids, ...more.filter((x) => !ids.includes(x))]); } }), onClose: close }));
    drawer.scrollIntoView({ block: 'nearest' }); };
  return h('div', { class: 'pf-pics' }, h('b', { text: one ? 'Photo' : 'Photos' + (list.length ? ' (' + list.length + ')' : '') }), list.length ? grid : h('p', { class: 'adm-intro', style: 'margin:0', text: 'No photos yet.' }),
    h('div', { class: 'pf-acts' }, h('button', { type: 'button', class: 'btn sm primary', html: (one ? IC.media : IC.plus) + (one ? 'Choose the photo' : 'Add photos'), onclick: openPick }),
      one && list.length ? h('button', { type: 'button', class: 'btn sm', text: 'No photo', onclick: () => put([]) }) : null,
      !auto && !['extra', 'case', 'thanks'].includes(u.kind) ? h('button', { type: 'button', class: 'btn sm', text: 'Back to automatic photos', onclick: () => { delete p.own[key].media; changed(); } }) : null), drawer);
}

/* ---------- the pages, drawn ---------- */
const abs = (u) => { try { return u ? new URL(u, location.href).href : ''; } catch { return ''; } };
function options(p, c, extra) {
  const D = Store.draft, lg = c.logo ? mediaItem(D, c.logo) : null, w = p.white, wl = isWhite(p) && !w.plain ? (w.logo && mediaItem(D, w.logo) ? mediaUrl(mediaItem(D, w.logo)) : w.logoSrc) : '';
  return { css, src: (m) => abs(picUrl(m)), logos: isWhite(p) ? { light: abs(wl), dark: abs(wl) } : { light: abs(logoVersionUrl(D, 'colour')), dark: abs(logoVersionUrl(D, 'white')) }, logoTile: isWhite(p) && w.logoBg === 'white', clientLogo: abs((lg && mediaUrl(lg)) || c.logoSrc), clientBg: c.logoBg, ...extra };
}
function preview(r, p) {
  const frame = h('iframe', { class: 'pf-frame', title: 'The pages of the PDF', tabindex: '-1' }), stage = h('div', { class: 'pf-stage' }, frame), notes = h('div', { class: 'pf-notes' }), count = h('span', { class: 'pf-count', role: 'status' });
  let PW = 0, PH = 0, pages = [], timer = 0, last = [], long = [];
  const at = () => Math.max(1, Math.min(pages.length, V.page[r.id] || 1));
  const size = () => { const z = sizeOf(p); PW = z.w / 25.4 * 96; PH = z.h / 25.4 * 96; const w = stage.clientWidth; if (!w) return; frame.style.width = PW + 'px'; frame.style.height = PH + 'px'; frame.style.transform = 'scale(' + w / PW + ')'; stage.style.height = Math.floor(w * PH / PW) + 'px'; };
  const show = () => { const d = frame.contentDocument, n = at(); if (!d || !d.body) return; d.querySelectorAll('.sheet').forEach((s) => { s.style.visibility = +s.dataset.no === n ? '' : 'hidden'; s.style.position = 'absolute'; s.style.top = '0'; });
    count.textContent = 'Page ' + n + ' of ' + pages.length; prev.disabled = n <= 1; next.disabled = n >= pages.length; };
  const go = (n) => { V.page[r.id] = n; show(); };
  const prev = h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Previous page', html: '&#8249;', onclick: () => go(at() - 1) }), next = h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Next page', html: '&#8250;', onclick: () => go(at() + 1) });
  const drawNotes = () => { const all = [...gapsOf(Store.draft, p, pages, placedPhotos(p, pages), r.data.client, fileName(Store.draft, p, r.data.client)), ...portfolioNotes(pages, placedPhotos(p, pages), p.kind === 'profile' ? p.label : ''), ...long.map((n) => ({ page: n, text: 'Page ' + n + ': the text is too long for the page. Shorten it.' }))]; notes.textContent = '';
    if (!all.length) { notes.append(h('p', { class: 'ok', text: 'Nothing to fix. Every page has its photos and texts.' })); return; }
    const d = h('details', { open: V.fold.notes || null }, h('summary', { text: all.length + (all.length === 1 ? ' thing' : ' things') + ' to look at before sending' }), h('ul', {}, ...all.map((x) => h('li', {}, h('button', { type: 'button', class: 'linkish', text: x.text, onclick: () => go(x.page) })))));
    d.addEventListener('toggle', () => { V.fold.notes = d.open; }); notes.append(d); };
  const fit = () => { const d = frame.contentDocument; if (!d || !d.body) return; long = fitPages(d); drawNotes(); };
  const paint = () => {
    pages = pagesOf(Store.draft, p, r.data.client);
    const doc = new DOMParser().parseFromString(portfolioHtml(Store.draft, p, r.data.client, options(p, r.data.client, { pages })), 'text/html'), d = frame.contentDocument;
    if (!d) return;
    const headKey = p.style + p.lang;
    /* only the pages that changed are replaced, so typing doesn't make the photos blink */
    const now = [...doc.querySelectorAll('.sheet')].map((s) => s.outerHTML);
    [...d.documentElement.attributes].forEach((a) => d.documentElement.removeAttribute(a.name)); [...doc.documentElement.attributes].forEach((a) => d.documentElement.setAttribute(a.name, a.value));
    if (d.head.dataset.f !== headKey) { d.head.innerHTML = doc.head.innerHTML; d.head.dataset.f = headKey; }
    const sheets = [...d.querySelectorAll('.sheet')];
    now.forEach((s, i) => { if (last[i] === s && sheets[i]) return; const t = d.createElement('div'); t.innerHTML = s; if (sheets[i]) sheets[i].replaceWith(t.firstChild); else d.body.append(t.firstChild); });
    sheets.slice(now.length).forEach((s) => s.remove()); last = now;
    d.body.style.overflow = 'hidden'; show(); fit(); (d.fonts ? d.fonts.ready : Promise.resolve()).then(() => setTimeout(fit, 60));
  };
  const draw = (first) => { clearTimeout(timer); timer = setTimeout(() => { if (frame.isConnected) { size(); paint(); } }, first ? 0 : 350); };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(size).observe(stage);
  const busy = h('p', { class: 'pf-busy', role: 'status' });
  const save = (shop) => { const go = () => void savePdf(r, p, shop, (t) => { busy.textContent = t; }), now = pagesOf(Store.draft, p, r.data.client), stop = gapsOf(Store.draft, p, now, placedPhotos(p, now), r.data.client, fileName(Store.draft, p, r.data.client)).filter((x) => x.stop);
    if (!stop.length) { go(); return; }
    askConfirm({ title: 'Look at this first', msg: 'This PDF is white label, and something in it may show who made it:', yesLabel: 'Save it anyway', noLabel: 'Not yet', extra: h('ul', { class: 'pf-stop' }, ...stop.slice(0, 8).map((x) => h('li', { text: x.text })), stop.length > 8 ? h('li', { text: 'and ' + (stop.length - 8) + ' more' }) : null), yes: go }); };
  const el = h('aside', { class: 'pf-pv' }, stage, h('div', { class: 'pf-nav' }, prev, count, next),
    h('div', { class: 'pf-acts' }, h('button', { type: 'button', class: 'btn primary', html: IC.down + 'Save as PDF', onclick: () => save(false) }), h('button', { type: 'button', class: 'btn sm', title: 'Photos at full size, 3 mm of extra colour around the page and cut marks', text: 'For the print shop', onclick: () => save(true) })), busy, notes);
  return { el, draw, go };
}

/* ---------- Save as PDF ---------- */
/** A photo as a JPEG at the size it needs (keeps the PDF light); its own address when that can't be done. */
async function jpeg(url, k, q) {
  try {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url + (url.includes('?') ? '&' : '?') + 'pf=1'; await im.decode(); // its own address: a copy cached without permission to read pixels would fail
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const x = c.getContext('2d'); if (!x) return url; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q)); return b ? URL.createObjectURL(b) : url;
  } catch { return url; }
}
async function savePdf(r, p, shop, say) {
  const w = window.open('', '_blank'); if (!w) { toast('The browser stopped the new tab. Allow pop-ups for the studio, then press it again.'); return; }
  w.document.write('<!DOCTYPE html><title>Portfolio</title><body style="font:16px system-ui;padding:40px;background:#14181f;color:#fff">Getting the photos ready…</body>');
  const D = Store.draft, c = r.data.client, pages = pagesOf(D, p, c), need = photoScale(placedPhotos(p, pages), shop ? SHOP_DPI : SHARE_DPI), made = new Map(), jobs = [...need.values()]; let done = 0;
  const work = async () => { for (let j = jobs.pop(); j; j = jobs.pop()) { if (j.m.still) continue; made.set(j.m.id, await jpeg(abs(mediaUrl(j.m)), j.k, shop ? 0.95 : 0.86)); say('Getting the photos ready… ' + ++done + ' of ' + need.size); if (w.closed) return; } };
  await Promise.all([work(), work(), work(), work()]); say('');
  const drop = () => made.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
  if (w.closed) { drop(); return; }
  const o = options(p, c, { pages, shop, title: fileName(D, p, c, shop) }), src = o.src; o.src = (m) => made.get(m.id) || src(m);
  const d = w.document; d.open(); d.write(portfolioHtml(D, p, c, o)); d.close(); d.body.classList.add('own');
  const btn = d.createElement('button'); btn.type = 'button'; btn.textContent = 'Save as PDF'; btn.addEventListener('click', () => w.print());
  const t = d.createElement('span'); t.textContent = 'In the window that opens, choose “Save as PDF” as the printer. Leave the margins on Default, switch Background graphics on and Headers and footers off. Chrome or Edge on a computer gives the best result.';
  const bar = d.createElement('div'); bar.className = 'pf-bar'; bar.append(btn, t); d.body.prepend(bar);
  /* photos and fonts, but never waiting more than ten seconds for a slow one */
  await Promise.race([new Promise((ok) => setTimeout(ok, 10000)), Promise.all([...[...d.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; }))), d.fonts ? d.fonts.ready.catch(() => null) : null])]);
  if (w.closed) { drop(); return; }
  fitPages(d); w.addEventListener('pagehide', drop); w.focus(); setTimeout(() => { if (!w.closed) w.print(); }, 300);
}
