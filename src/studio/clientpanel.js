/* ================= STUDIO › CLIENTS › CLIENTS AND LEADS =================
   One place for the people Dorma works with or talks to: name (English and Arabic), logo, contact details, notes,
   status, the services they use and the ones they may want, their presentations, and their sign-ins.
   A sign-in (username and password) lets the client open #client on the site and see the presentations linked
   to them. Passwords are hashed in the database: the studio shows a new password once, in a message to send.
   Rows save as soon as they change (no Publish: clients are never part of the public site settings). */
import { isPortfolio } from './portfolio';
import './clients.css';
import { h, plain, mediaItem, mediaUrl } from './core';
import { Store, Clients, loadClients, scheduleClientSave, saveClient, deleteClient, Proposals, loadProposals, saveProposal,
  clientLogins, addClientLogin, setClientPassword, setClientLoginOff, removeClientLogin, clientOpens } from './store';
import { IC, card, toast, openPanel, F, confirmInline, masterDetail, Admin } from './admin';
import { CLIENT_KINDS, CLIENT_STATUSES, CONTACT_FIELDS, normalizeClient, newClient, clientName, kindName, statusName, usernameFrom, usernameOk, clientLoginMessage, loginState } from './clients';
import { proposalPages, proposalState, STATUS_NAME, proposalDefaults, applyKit, newCode } from './proposals';
import { can, makePassword, passwordOk } from './roles';
import { offerData } from './offerpanel';
import { isServicePage } from './servicelook';
import { clientWishCard } from './wishpanel';

const VIEW = { show: 'all' };
const today = () => new Date().toISOString().slice(0, 10);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const siteUrl = () => location.origin + location.pathname;
const copy = async (text, what) => { try { await navigator.clipboard.writeText(text); toast(what); } catch { toast('Copy did not work here. Select the text and copy it.'); } };
const editable = () => can(Store.perms, 'clients', 'edit');
const when = t => { const d = Date.parse(t || ''); return isNaN(d) ? '' : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

function saveNote() {
  const el = h('p', { class: 'soc-save mono', role: 'status' });
  const draw = () => { const st = Clients.status, where = Clients.where === 'db' ? 'Saved in the studio database (never shown on the public site)' : Clients.missing ? 'The clients table isn\'t set up yet: saved in this browser only' : 'Saved in this browser only (offline copy)';
    el.textContent = (st === 'saving' || st === 'pending' ? 'Saving… · ' : st === 'error' ? (Clients.message || 'Couldn\'t save') + ' · ' : '') + where; el.classList.toggle('err', st === 'error'); };
  draw(); Clients.listeners = [draw]; return el;
}

async function panelClients(body) {
  body.append(h('p', { class: 'adm-intro', text: 'Loading clients…' }));
  await Promise.all([loadClients(), loadProposals()]); if (!body.isConnected) return;
  Clients.rows = Clients.rows.map(normalizeClient);
  body.textContent = ''; drawPanel(body);
}

function drawPanel(body) {
  const rows = Clients.rows;
  body.append(h('p', { class: 'adm-intro' },
    'Clients and leads you work with or talk to: their names in English and Arabic, logo, contact details, notes and the services they use or may want. ',
    'Give one a sign-in and they can open the presentations you link to them, and nothing else.'));
  body.append(saveNote());
  const add = kind => { const r = newClient(uuid(), kind); rows.unshift(r); Admin.sel.client = r.id; VIEW.show = 'all'; void saveClient(r); openPanel('clients'); };
  const n = k => rows.filter(r => r.kind === k).length;
  body.append(h('div', { class: 'pr-tools' },
    editable() ? h('button', { class: 'btn primary sm', type: 'button', html: IC.plus + 'New client', onclick: () => add('client') }) : null,
    editable() ? h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'New lead', onclick: () => add('lead') }) : null,
    h('div', { class: 'pr-view', role: 'group', 'aria-label': 'Show' },
      ...[['all', 'All', rows.length], ['client', 'Clients', n('client')], ['lead', 'Leads', n('lead')]].map(([k, l, c]) =>
        h('button', { type: 'button', class: 'btn sm' + (VIEW.show === k ? ' on' : ''), 'aria-pressed': String(VIEW.show === k), text: l + ' (' + c + ')', onclick: () => { VIEW.show = k; openPanel('clients'); } })))));
  const items = () => Clients.rows.filter(r => VIEW.show === 'all' || r.kind === VIEW.show);
  if (!items().length) {
    body.append(card(rows.length ? 'Nothing here' : 'No clients or leads yet', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Add one with New client or New lead. Their name and logo then fill in by themselves on the presentations you make for them.' })));
    return;
  }
  masterDetail(body, { items, selKey: 'client', label: r => clientName(r), kind: r => kindName(r.kind) + ' · ' + statusName(r.status) + presCount(r), detail: (r, redrawList) => detail(r, redrawList) });
}
const linked = r => (Proposals.rows || []).filter(p => p.client_id === r.id && !isPortfolio(p));
const presCount = r => { const n = linked(r).length; return n ? ' · ' + n + (n === 1 ? ' presentation' : ' presentations') : ''; };

/* ---------- one client ---------- */
function detail(r, redrawList) {
  const changed = () => { scheduleClientSave(r); redrawList(); };
  const cards = [aboutCard(r, changed), contactCard(r, changed), servicesCard(r, changed), presentationsCard(r), clientWishCard(r.id), loginsCard(r), notesCard(r, changed)];
  if (editable()) cards.push(card('Remove', h('p', { class: 'hint', text: 'Removes this ' + kindName(r.kind).toLowerCase() + ' and their sign-ins. Their presentations stay, without a client.' }),
    h('div', { class: 'pr-actions' }, h('button', { class: 'btn sm danger', type: 'button', text: 'Remove this ' + kindName(r.kind).toLowerCase(), onclick: e => confirmInline(e.currentTarget.parentNode, 'Remove ' + clientName(r) + ' and their sign-ins?', async () => { if (await deleteClient(r)) { toast('Removed'); openPanel('clients'); } else toast('Couldn\'t remove it. Try again.'); }, 'Remove') }))));
  return cards;
}

function aboutCard(r, changed) {
  const d = r.data;
  const nameEn = F(r, 'name', 'text', 'Name', { lang: 'en', noAi: true }, changed);
  const nameAr = F(d.name, 'ar', 'text', 'الاسم بالعربية', { lang: 'ar', noAi: true }, changed);
  nameAr.querySelectorAll('input').forEach(i => { i.dir = 'rtl'; i.lang = 'ar'; });
  nameEn.classList.add('bi-en'); nameAr.classList.add('bi-ar');
  return card(h('span', { class: 'grow' }, 'Name and logo'),
    h('div', { class: 'fields' },
      h('div', { class: 'field bi wide' }, h('span', { class: 'bi-label', text: 'Name (English and Arabic)' }), h('div', { class: 'bi-row' }, nameEn, nameAr)),
      F(r, 'kind', 'select', 'Client or lead', { options: CLIENT_KINDS.map(([k, l]) => [k, l + (k === 'lead' ? ' (someone you may work with)' : ' (someone you work with)')]) }, changed),
      F(r, 'status', 'select', 'Status', { options: CLIENT_STATUSES }, changed),
      F(d.logo, 'id', 'media', 'Logo (from the Library)', { wide: true, cat: 'brand' }, () => { const m = d.logo.id ? mediaItem(Store.draft, d.logo.id) : null; d.logo.src = (m && mediaUrl(m)) || ''; changed(); }),
      F(d.logo, 'bg', 'select', 'Logo background', { options: [['white', 'White tile (for colour or dark logos)'], ['none', 'None (for white or light logos)']] }, changed),
      F(d, 'source', 'text', 'How they found us (optional)', { lang: 'en', noAi: true }, changed)),
    h('p', { class: 'hint', text: 'Add the logo to the Library first (Library → Upload, Brand & Identity). The name and logo fill in by themselves on presentations for them.' }));
}

function contactCard(r, changed) {
  const c = r.data.contact;
  return card('Contact details', h('div', { class: 'fields' },
    ...CONTACT_FIELDS.map(([k, l]) => F(c, k, k === 'address' ? 'area' : 'text', l, { lang: 'en', noAi: true, wide: k === 'address', rows: 2 }, changed))),
    c.email || c.phone || c.whatsapp ? h('div', { class: 'pr-actions' },
      c.email ? h('a', { class: 'btn sm', href: 'mailto:' + c.email, text: 'Email' }) : null,
      c.phone ? h('a', { class: 'btn sm', href: 'tel:' + c.phone.replace(/[^\d+]/g, ''), text: 'Call' }) : null,
      c.whatsapp ? h('a', { class: 'btn sm', href: 'https://wa.me/' + c.whatsapp.replace(/\D/g, ''), target: '_blank', rel: 'noopener', text: 'WhatsApp' }) : null) : null);
}

/* Services they use, and services they may want: ticks against the site's pages (service pages first). */
function servicesCard(r, changed) {
  const d = r.data, pages = proposalPages(Store.draft);
  const svc = p => isServicePage(Store.draft, p), list = [...pages.filter(svc), ...pages.filter(p => !svc(p))];
  const row = p => {
    const one = (k, label) => { const id = 'cs-' + k + '-' + r.id.slice(0, 6) + '-' + p.id, i = h('input', { type: 'checkbox', id, checked: d[k].includes(p.id) || null, disabled: !editable() || null });
      i.addEventListener('change', () => { d[k] = i.checked ? [...d[k], p.id] : d[k].filter(x => x !== p.id); changed(); });
      return h('label', { class: 'cs-tick', for: id, title: label }, i, h('span', { class: 'cs-sr', text: label })); };
    return h('div', { class: 'cs-row' }, h('span', { class: 'cs-name', text: plain(p.title) || p.id }), one('uses', 'Uses'), one('interests', 'May want'));
  };
  const gone = [...d.uses, ...d.interests].filter(id => !pages.some(p => p.id === id));
  return card('Services', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Tick what they use now and what they may want. New presentations for them start with the "may want" services ticked.' }),
    h('div', { class: 'cs-grid' }, h('div', { class: 'cs-row cs-head' }, h('span', { text: 'Page' }), h('span', { text: 'Uses' }), h('span', { text: 'May want' })), ...list.map(row)),
    gone.length ? h('p', { class: 'hint', text: gone.length + ' ticked page(s) no longer exist on the site.' }) : null);
}

function notesCard(r, changed) {
  return card('Notes', h('div', { class: 'fields' }, F(r.data, 'notes', 'area', 'Notes for the team (never shown to the client)', { lang: 'en', wide: true, rows: 5, noAi: true }, changed)));
}

/* ---------- their presentations ---------- */
function presentationsCard(r) {
  const list = linked(r), T0 = today();
  const box = h('div', { class: 'tm-rows' });
  list.forEach(p => box.append(h('div', { class: 'tm-row' },
    h('div', { class: 'tm-who' }, h('b', { text: plain(p.data && p.data.title) || plain(p.data && p.data.client && p.data.client.name) || p.slug }),
      h('small', { text: STATUS_NAME[proposalState(p, T0)] + ' · ' + (p.access === 'account' ? 'Only their sign-ins' : 'Anyone with the link') + ' · #for/' + p.slug })),
    h('div', { class: 'tm-ctrl' }, h('button', { class: 'btn sm', type: 'button', text: 'Open in Presentations', onclick: () => { Admin.sel.proposal = p.id; openPanel('proposals'); } })))));
  if (!list.length) box.append(h('p', { class: 'tm-note', text: 'No presentations for them yet.' }));
  const make = async (offer = false) => {
    const data = applyKit(proposalDefaults(T0), Store.draft.proposalKit);
    if (offer) offerData(data);
    data.client.name = { en: r.name || '', ar: r.data.name.ar || '' };
    data.client.logo = r.data.logo.id; data.client.logoSrc = r.data.logo.src; data.client.logoBg = r.data.logo.bg;
    if (!offer) data.services = r.data.interests.filter(id => proposalPages(Store.draft).some(p => p.id === id)).map(page => ({ page, hide: [], note: { en: '', ar: '' } }));
    const row = { id: uuid(), slug: newCode(r.name || 'client', (Proposals.rows || []).map(x => x.slug)), data, status: 'off', expires_on: null, searchable: false, client_id: r.id, access: 'account', created_at: new Date().toISOString() };
    (Proposals.rows || (Proposals.rows = [])).unshift(row);
    if (!(await saveProposal(row))) { toast(Proposals.message || 'Couldn\'t save the presentation.'); return; }
    Admin.sel.proposal = row.id; openPanel('proposals');
  };
  const opens = h('div', {});
  if (list.length && Proposals.where === 'db') void clientOpens(list.map(p => p.id)).then(o => {
    if (!o.length || !opens.isConnected) return; const bySlug = Object.fromEntries(list.map(p => [p.id, p.slug]));
    opens.append(h('p', { class: 'tm-note', text: 'Last opened: ' + when(o[0].opened_at) + ' (' + bySlug[o[0].proposal_id] + ')' + (o.some(x => x.account_id) ? ', ' + o.filter(x => x.account_id).length + ' of the last ' + o.length + ' opens while signed in.' : '.') }));
  });
  const can_ = can(Store.perms, 'proposals', 'edit');
  return card(h('span', { class: 'grow' }, 'Presentations'), box, opens,
    can_ ? h('div', { class: 'pr-actions' }, h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'New price offer for them', onclick: () => make(true) }), h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'New presentation for them', onclick: () => make(false) })) : null,
    h('p', { class: 'hint', text: 'A new one starts switched off, with their name, logo and the services they may want, and opens only for their sign-ins. Change that in Presentations.' }));
}

/* ---------- sign-ins ---------- */
const sentBox = (msgText, title) => {
  const ta = h('textarea', { class: 'cl-msgbox', rows: 9, readonly: true, spellcheck: 'false' }); ta.value = msgText;
  return h('div', { class: 'cl-sent' }, h('p', { class: 'tm-note', html: '<b>' + title + '</b> The password is shown only now: send it, then close this.' }), ta,
    h('div', { class: 'pr-actions' },
      h('button', { class: 'btn sm primary', type: 'button', html: IC.copy + 'Copy the message', onclick: () => copy(ta.value, 'Message copied, ready to send') }),
      h('button', { class: 'btn sm', type: 'button', text: 'Done', onclick: e => e.currentTarget.closest('.cl-sent').remove() })));
};
function loginsCard(r) {
  const box = h('div', { class: 'tm-rows' }), slot = h('div', {});
  const lang = () => (Store.draft.site.languages === 'ar' ? 'ar' : Store.draft.site.languages === 'en' ? 'en' : 'both');
  const msg = (u, pw) => clientLoginMessage({ url: siteUrl(), username: u, password: pw, name: lang() === 'ar' ? (r.data.name.ar || r.name) : (r.data.contact.person || ''), lang: lang() });
  const draw = async () => {
    box.textContent = ''; box.append(h('p', { class: 'tm-note', text: 'Loading…' }));
    const list = await clientLogins(r.id); if (!box.isConnected) return; box.textContent = '';
    if (Clients.where !== 'db') { box.append(h('p', { class: 'tm-note', text: Clients.missing ? 'Sign-ins work once the database update for clients is applied (it is applied when this change goes live).' : 'Sign-ins are made in the online studio.' })); return; }
    list.forEach(a => {
      const row = h('div', { class: 'tm-row' + (a.disabled ? ' is-off' : '') },
        h('div', { class: 'tm-who' }, h('b', { text: a.username }), h('small', { text: loginState(a) })));
      if (editable()) row.append(h('div', { class: 'tm-ctrl' },
        h('button', { class: 'btn sm', type: 'button', text: 'New password', onclick: async e => { const b = e.currentTarget; b.disabled = true; const pw = makePassword(crypto.getRandomValues ? () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 : Math.random);
          const res = await setClientPassword(a.id, pw); b.disabled = false; if (!res.ok) { toast(res.error); return; } slot.textContent = ''; slot.append(sentBox(msg(a.username, pw), 'New password set. They are signed out everywhere.')); void draw(); } }),
        h('button', { class: 'btn sm', type: 'button', text: a.disabled ? 'Turn on' : 'Turn off', onclick: async () => { const res = await setClientLoginOff(a.id, !a.disabled); if (!res.ok) toast(res.error); else { toast(a.disabled ? 'Turned on' : 'Turned off and signed out'); void draw(); } } }),
        h('button', { class: 'btn sm danger', type: 'button', text: 'Remove', onclick: e => confirmInline(e.currentTarget.parentNode, 'Remove the sign-in ' + a.username + '?', async () => { const res = await removeClientLogin(a.id); if (!res.ok) toast(res.error); else void draw(); }, 'Remove') })));
      box.append(row);
    });
    if (!list.length) box.append(h('p', { class: 'tm-note', text: 'No sign-ins yet.' }));
    if (editable()) box.append(addForm(list));
  };
  const addForm = list => {
    const user = h('input', { type: 'text', value: usernameFrom(r.name || r.data.name.ar, list.map(a => a.username)), spellcheck: 'false', autocapitalize: 'none', 'aria-label': 'Username' });
    const pw = h('input', { type: 'text', value: makePassword(), spellcheck: 'false', 'aria-label': 'Password' });
    const err = h('p', { class: 'tm-note', style: 'color:var(--bad)', hidden: true });
    const go = h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Add sign-in', onclick: async () => {
      const u = user.value.trim().toLowerCase(), p = pw.value;
      err.hidden = true;
      if (!usernameOk(u)) { err.textContent = 'The username needs 3 to 40 small letters, digits, dots, dashes or underscores.'; err.hidden = false; return; }
      if (!passwordOk(p)) { err.textContent = 'The password needs 10 to 72 characters.'; err.hidden = false; return; }
      go.disabled = true; const res = await addClientLogin(r.id, u, p); go.disabled = false;
      if (!res.ok) { err.textContent = res.error; err.hidden = false; return; }
      slot.textContent = ''; slot.append(sentBox(msg(u, p), 'Sign-in added.')); void draw();
    } });
    return h('div', { class: 'tm-add' }, h('div', { class: 'tm-grid' }, h('label', {}, h('span', { text: 'Username' }), user), h('label', {}, h('span', { text: 'Password' }), pw)),
      err, h('div', { class: 'pr-actions' }, go, h('button', { class: 'btn sm', type: 'button', text: 'Another password', onclick: () => { pw.value = makePassword(); } })));
  };
  void draw();
  return card(h('span', { class: 'grow' }, 'Sign-ins'),
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'A sign-in lets them open ' + siteUrl().replace(/^https?:\/\//, '') + '#client and see the live presentations linked to them. Passwords are stored scrambled: if one is lost, set a new one. Five wrong tries pause the sign-in for 15 minutes.' }),
    slot, box);
}

export { panelClients };
