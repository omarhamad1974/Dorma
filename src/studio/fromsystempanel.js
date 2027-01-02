/* ================= SERVICES AND CATEGORIES › FROM DORMA X =================
   On a website: choose what to take from Dorma X, see what is new there, and per service which parts are this site's own.
   In Dorma X: which website uses which service. Rules in fromsystem.js; nothing here changes Dorma X. */
import './fromsystem.css';
import { h, plain } from './core';
import { Store, SysLib, loadSystem, siteCategories } from './store';
import { isSystem, SYSTEM_NAME } from './dormax';
import { catChain } from './libcats';
import { follow, hasTaken, linkOwn, offers, sameHere, ownParts, siteNames, skipNew, stopFollowing, take, takeAgain, takeNew, tick, usersOf, whatsNew } from './fromsystem';
import { askConfirm } from './confirmdlg';
import { Admin, card, toast, touch } from './admin';

const many = (n, one, more = one + 's') => n + ' ' + (n === 1 ? one : more);
const isOwner = () => Store.isOwner || Store.mode === 'local';
const V = { open: false, set: null, pictures: true, words: true, writer: false, q: '', users: null };
const keep = () => { touch(); if (Admin.hist) Admin.hist.commit(); };
const PARTS = { label: 'name', text: 'short description', desc: 'longer description', short: 'short name', lines: 'sentences', ref: 'writing reference', icon: 'icon', color: 'colour', cover: 'cover', cardMedia: 'card picture', cardPic: 'card picture', model: '3D model', guide: 'helpful guide', hideDesc: 'short description on cards' };
const partNames = (list) => [...new Set(list.map((k) => PARTS[k] || 'other settings'))].join(', ');

/** On opening a site's studio: what changed in Dorma X reaches this draft, where nothing was changed here. */
export async function followDormaX() {
  const D = Store.draft; if (!Store.siteId || isSystem(Store.siteId) || !isOwner() || !hasTaken(D)) return;
  const sys = await loadSystem(true); if (!sys || Store.draft !== D) return;
  const n = follow(D, sys); if (!n) return; keep(); toast('Dorma X changed: ' + many(n, 'place') + ' updated in this draft. Visitors see it after Publish.');
}

/* ---------- choosing ---------- */
function chooser(sys, done) {
  const D = Store.draft, all = offers(sys, D), have = new Set(all.filter((o) => o.state === 'taken').map((o) => o.id)); if (!V.set) V.set = new Set();
  const box = h('ul', { class: 'fx-tree' }), sum = h('p', { class: 'hint', role: 'status' }), q = h('input', { type: 'search', class: 'fx-q', placeholder: 'Find a service or folder', 'aria-label': 'Find a service or folder' }); q.value = V.q;
  const go = h('button', { type: 'button', class: 'btn sm primary', text: 'Take them', onclick: () => {
    const r = take(D, sys, { ids: V.set, pictures: V.pictures, words: V.words, writer: V.writer }); keep(); V.open = false; V.set = null;
    toast('Taken: ' + [many(r.services, 'service'), many(r.folders, 'folder'), many(r.files, 'file'), r.words ? many(r.words, 'approved word') : ''].filter(Boolean).join(', ') + '. Undo takes it back.'); done(); } });
  const row = (o) => { const i = h('input', { type: 'checkbox' }), fixed = have.has(o.id); i.checked = fixed || V.set.has(o.id); i.disabled = fixed;
    i.addEventListener('change', () => { V.set = tick(sys, V.set, o.id, i.checked); have.forEach((x) => V.set.delete(x)); draw(); });
    return h('li', { style: '--d:' + (V.q.trim() ? 0 : o.depth), class: o.depth ? '' : 'top' }, h('label', {}, i, h('span', { dir: 'auto', text: plain(o.label) || o.id }),
      h('small', { text: [fixed ? 'taken' : o.state === 'own' ? 'this site has its own: only empty places are filled' : '', o.lines ? many(o.lines, 'sentence') : '', o.files ? many(o.files, 'file') : ''].filter(Boolean).join(' · ') }))); };
  const draw = () => { const w = V.q.trim().toLowerCase(), list = all.filter((o) => !w || [o.label && o.label.en, o.label && o.label.ar].join(' ').toLowerCase().includes(w)), part = (t, l) => (l.length ? [h('li', { class: 'fx-h' }, h('b', { text: t })), ...l.map(row)] : []);
    const top = box.scrollTop; box.replaceChildren(...part('Services', list.filter((o) => o.service)), ...part('Library folders', list.filter((o) => !o.service))); box.scrollTop = top; if (!box.firstChild) box.append(h('li', { class: 'hint', text: 'Nothing with that name.' }));
    const picked = all.filter((o) => V.set.has(o.id)), svc = picked.filter((o) => o.service).length, files = picked.filter((o) => V.pictures || !o.service).reduce((n, o) => n + o.files, 0);
    sum.textContent = picked.length ? many(svc, 'service') + ', ' + many(picked.length - svc, 'folder') + ' and ' + many(files, 'file') + ' ticked.' : 'Nothing ticked yet.'; go.disabled = !picked.length && !V.words && !V.writer; };
  q.addEventListener('input', () => { V.q = q.value; draw(); });
  const opt = (k, label, hint) => { const i = h('input', { type: 'checkbox' }); i.checked = V[k]; i.addEventListener('change', () => { V[k] = i.checked; draw(); }); return h('label', { class: 'fx-opt' }, i, h('span', {}, label, h('small', { text: hint }))); };
  draw(); const name = siteNames(D);
  return [h('p', { class: 'adm-intro', text: 'Tick what this site needs. Texts arrive in this draft with “' + (name.en || 'this site’s name') + '” where Dorma X keeps a place for the name. Files are not copied, so they take no extra space.' }), q, box,
    opt('pictures', 'With the pictures of the services', 'Without them a service comes with its texts and icon only.'),
    opt('words', 'Approved wording', 'The English and Arabic terms the AI must use. Your own terms stay.'),
    opt('writer', 'How the AI writes', 'House rules, lengths and words to avoid. Replaces this site’s own.'),
    sum, h('div', { class: 'row' }, go, h('button', { type: 'button', class: 'btn sm', text: 'Cancel', onclick: () => { V.open = false; V.set = null; done(); } }))];
}

/** The card on top of Services and categories, on every site but Dorma. */
export function fromSystemCard(redraw) {
  const D = Store.draft, body = h('div', { class: 'fx' });
  const draw = () => {
    const sys = SysLib.src, taken = (D.categories || []).filter((c) => c && c.sys), may = isOwner();
    if (V.open && sys) { body.replaceChildren(...chooser(sys, () => redraw())); return; }
    const start = async (e) => { e.currentTarget.disabled = true; await loadSystem(true); V.open = !!SysLib.src; V.q = ''; draw(); };
    const w = sys && taken.length + (D.sysTake ? 1 : 0) ? whatsNew(D, sys) : null, fresh = w ? [w.services.length && many(w.services.length, 'service'), w.files.length && many(w.files.length, 'file'), w.words.length && many(w.words.length, 'approved word')].filter(Boolean) : [];
    const same = sys && may ? sameHere(D, sys).length : 0;
    const mine = taken.filter((c) => ownParts(c).length).length;
    body.replaceChildren(...[
      h('p', { class: 'adm-intro', text: 'Dorma X holds services with their texts, sentences, facts and pictures, ready for any site. Take what you need, then change anything: what you change is this site’s own, what you leave alone follows Dorma X.' }),
      SysLib.error ? h('p', { class: 'fx-err', role: 'status', text: SysLib.error + ' Everything already taken still works.' }) : null,
      SysLib.at && !sys && !SysLib.error ? h('p', { class: 'hint', text: 'Dorma X is not set up yet. The owner does that in Dorma’s studio: Site care → Other sites.' }) : null,
      taken.length ? h('p', { class: 'hint', text: many(taken.length, 'service or folder', 'services and folders') + ' from Dorma X' + (mine ? ', ' + mine + ' with changes of this site' : '') + '.' }) : null,
      fresh.length && may ? h('div', { class: 'fx-new' }, h('p', {}, h('b', { text: 'New in Dorma X: ' }), fresh.join(', ') + '.', w.services.length ? h('small', { dir: 'auto', text: w.services.map((id) => plain((sys.categories.find((c) => c && c.id === id) || {}).label)).join(', ') }) : null),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm primary', text: 'Bring them in', onclick: () => { takeNew(D, sys); keep(); toast('Brought in. Undo takes it back.'); redraw(); } }),
          h('button', { type: 'button', class: 'btn sm', text: 'Not for this site', onclick: () => { skipNew(D, sys); keep(); draw(); } }))) : null,
      same ? h('div', { class: 'fx-new' }, h('p', {}, many(same, 'service or folder', 'services and folders') + ' of this site ' + (same === 1 ? 'is' : 'are') + ' in Dorma X too. ', h('small', { text: 'Let them follow Dorma X: nothing here changes now, and what reads differently stays this site’s own.' })),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm', text: 'Follow Dorma X with these', onclick: () => { const r = linkOwn(D, sys); keep(); toast(many(r.linked, 'service or folder', 'services and folders') + ' follow Dorma X now. Undo takes it back.'); redraw(); } }))) : null,
      may ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm' + (taken.length ? '' : ' primary'), disabled: (SysLib.at && !sys && !SysLib.error) || null, text: taken.length ? 'Take more' : 'Choose what to take', onclick: start })) : h('p', { class: 'hint', text: 'Only the owner can take parts from Dorma X.' }),
    ].filter(Boolean));
  };
  draw(); void loadSystem().then(() => { if (body.isConnected && !V.open) draw(); });
  const c = card('From ' + SYSTEM_NAME, body); c.classList.add('fx-card'); return c;
}

/** In an open service that came from Dorma X: what is this site's own, and the two ways out. */
export function systemPart(c, redraw) {
  const own = ownParts(c), may = isOwner();
  const again = async () => { const sys = await loadSystem(); if (!sys || !sys.categories.some((x) => x && x.id === c.sys.id)) { toast(SysLib.error || 'This service isn’t in Dorma X any more. It stays here as it is.'); return; }
    askConfirm({ msg: 'Use Dorma X’s version of ' + plain(c.label) + ' again?\nThis site’s own ' + partNames(own) + ' will be replaced. Undo brings them back.', yesLabel: 'Use Dorma X’s', yes: () => { takeAgain(Store.draft, sys, c); keep(); redraw(); } }); };
  return h('div', { class: 'fx-part' }, h('p', {}, h('b', { text: 'From Dorma X. ' }), own.length ? 'This site’s own: ' + partNames(own) + '. The rest follows Dorma X.' : 'It follows Dorma X. Change any text here and it becomes this site’s own.'),
    may ? h('div', { class: 'row' }, own.length ? h('button', { type: 'button', class: 'btn sm', text: 'Use Dorma X’s version again', onclick: again }) : null,
      h('button', { type: 'button', class: 'btn sm', text: 'Stop following', onclick: () => askConfirm({ msg: 'Stop following Dorma X for ' + plain(c.label) + '?\nEverything stays as it is now, and later changes in Dorma X no longer arrive here.', yesLabel: 'Stop following', yes: () => { stopFollowing(c); keep(); redraw(); } }) })) : null);
}

/* ---------- in Dorma X: who uses what ---------- */
/** One sentence for a confirm: which sites use this service. '' on a website. */
export function usersLine(id) {
  if (!isSystem(Store.siteId)) return ''; if (!V.users) return '\nIt could not be checked which sites use it. They keep what they took.';
  const l = V.users.get(id); return l ? '\nUsed by ' + l.map((u) => u.name).join(', ') + '. They keep what they took, and it stops following.' : '';
}
export function whoUsesCard() {
  const body = h('div', { class: 'fx' }, h('p', { class: 'hint', text: 'Looking at your websites…' }));
  const draw = (sites) => {
    if (!sites) { V.users = null; body.replaceChildren(h('p', { class: 'hint', text: 'The websites could not be read now.' })); return; }
    V.users = usersOf(sites); const D = Store.draft, seen = [...V.users].filter(([id]) => D.categories.some((c) => c && c.id === id));
    const bySite = new Map(); seen.forEach(([id, l]) => l.forEach((u) => { const x = bySite.get(u.name) || []; x.push({ id, own: u.own }); bySite.set(u.name, x); }));
    body.replaceChildren(h('p', { class: 'adm-intro', text: 'What you change here reaches the draft of each site that took it the next time its studio opens, except where that site wrote its own. Visitors see it after that site’s Publish.' }),
      bySite.size ? h('ul', { class: 'fx-users' }, ...[...bySite].map(([name, list]) => h('li', {}, h('details', {}, h('summary', {}, h('b', { dir: 'auto', text: name }), ' uses ' + list.length + ', ' + list.filter((x) => x.own.length).length + ' with its own changes'),
        h('ul', {}, ...list.map((x) => h('li', {}, h('span', { dir: 'auto', text: catChain(D, x.id).reverse().map((c) => plain(c.label)).join(' › ') }), x.own.length ? h('small', { text: 'own: ' + partNames(x.own) }) : null))))))) : h('p', { class: 'hint', text: 'No site has taken anything yet. On a site: Services and categories → From Dorma X.' }));
  };
  void siteCategories().then(draw, () => draw(null)); return card('Who uses what', body);
}
