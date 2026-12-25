/* ================= STUDIO › TEAM (owner only) =================
   People: who can use the studio, with which role; add someone (a password you send them, or an emailed invite),
   change their role, turn them off in one click, set a new password, remove them.
   Roles: each role is a list of areas with a level (None, View, Edit, Publish). Owner is fixed.
   Change log: who changed which areas and when, requests for approval, and Undo (puts back the copy of the
   draft saved just before that person's round of edits).
   Everything here is enforced by the database (migration 0010) and the edge function "team". */
import './team.css';
import { h } from './core';
import { Store, loadBadges, teamCall, listRoles, saveRole, deleteRole, changeLog, undoChange, markRequestDone } from './store';
import { IC, card, toast, confirmInline, openPanel, renderAdmin } from './admin';
import { AREAS, LEVELS, PUBLISHED_AREAS, GUEST_DAYS, areaName, cleanPerms, daysOn, makePassword, passwordOk, emailOk, usernameOk, loginAddress, loginName, isUsername, roleId, roleSummary } from './roles';

const when = t => { const d = Date.parse(t || ''); return isNaN(d) ? '' : new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const ago = t => { const ms = Date.now() - Date.parse(t || ''); if (isNaN(ms)) return 'never'; const m = Math.round(ms / 60000);
  return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) === 1 ? 'yesterday' : Math.round(m / 1440) + ' days ago'; };
const offlineNote = () => h('p', { class: 'adm-intro tm-note', text: 'The team is managed in the online studio. This copy saves in your browser only, so there is nobody else to add here.' });
const copy = async (text, what = 'Copied.') => { try { await navigator.clipboard.writeText(text); toast(what); } catch { toast('Copy did not work here. Select the text and copy it.'); } };
const siteUrl = () => location.origin + location.pathname;

/* ================= PEOPLE ================= */
const TM = { members: null, roles: null, busy: false };
async function loadTeam(force) {
  if (TM.members && !force) return;
  const [r, roles] = await Promise.all([teamCall('list'), listRoles()]);
  TM.roles = roles;
  TM.members = r.ok ? r.members : null;
  TM.error = r.ok ? '' : r.message;
}
function roleSelect(value, onChange, { disabled = false } = {}) {
  const s = h('select', { class: 'tm-role', 'aria-label': 'Role', disabled: disabled || null });
  (TM.roles || []).forEach(r => s.append(h('option', { value: r.id, text: r.name, selected: r.id === value || null })));
  s.addEventListener('change', () => onChange(s.value));
  return s;
}
/** How long a guest's sign-in works. value 0 = "New end date…" on someone already here. */
function daysSelect(value, onChange) {
  const s = h('select', { class: 'tm-role', 'aria-label': 'Works for' }, value ? null : h('option', { value: '', text: 'New end date…', selected: true }), ...GUEST_DAYS.map(d => h('option', { value: d, text: d === 1 ? 'Works for 1 day' : 'Works for ' + d + ' days', selected: d === value || null })));
  s.addEventListener('change', () => { if (s.value) onChange(+s.value); });
  return s;
}
function loginMessage(address, password, role = '', until = '') {
  const email = loginName(address), user = isUsername(address), word = user ? 'Username: ' : 'Email: ';
  if (role === 'pricing') return 'Hello,\n\nDorma will send you price requests on its website.\n\nSign in: ' + siteUrl() + '#rfq\n' + word + email + '\nPassword: ' + password +
    '\n\nYou will see only the requests sent to you. Please keep this password private.\n';
  if (role === 'guest') return 'مرحبًا،\n\nيمكنك إضافة الصور والروابط لفريق دورما من هذه الصفحة.\n\nالرابط: ' + siteUrl() + '#dish\n' + (user ? 'اسم المستخدم: ' : 'البريد الإلكتروني: ') + email + '\nكلمة المرور: ' + password +
    (until ? '\nمتاح حتى: ' + new Date(until).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '') + '\n\nيُرجى الحفاظ على سرية كلمة المرور.\n';
  if (role === 'dish') return 'مرحبًا،\n\nأصبح لديك حساب على لوحة الفريق «طبق اليوم».\n\nالرابط: ' + siteUrl() + '#dish\n' + (user ? 'اسم المستخدم: ' : 'البريد الإلكتروني: ') + email + '\nكلمة المرور: ' + password +
    '\n\nيُرجى الحفاظ على سرية كلمة المرور.\n';
  return 'Hello,\n\nYou now have access to the Dorma website studio.\n\nOpen: ' + siteUrl() + '#admin\n' + word + email + '\nPassword: ' + password +
    '\n\nPlease keep this password private. The studio only shows you the parts your role allows.\n';
}

function panelTeam(body) {
  body.append(h('p', { class: 'adm-intro', text: 'Who can use the studio, and what each person may do. Roles are set in the Roles tab. Everything is checked by the database, so a person never gets more than their role allows, even outside the studio.' }));
  if (Store.mode !== 'db') { body.append(offlineNote()); return; }
  const list = h('div', { class: 'tm-list' }), addBox = h('div', {});
  body.append(card('People', list), card('Add a person', addBox));
  const draw = () => {
    list.textContent = '';
    if (!TM.members) { list.append(h('p', { class: 'tm-note', text: TM.error || 'Loading…' })); return; }
    TM.members.forEach(m => list.append(memberRow(m, draw)));
  };
  const form = addForm(async () => { await loadTeam(true); draw(); }); addBox.append(form);
  draw();
  loadTeam(true).then(() => { draw(); form._draw(); }); // the roles to pick from have arrived
}
function memberRow(m, redraw) {
  const role = (TM.roles || []).find(r => r.id === m.role);
  const row = h('div', { class: 'tm-row' + (m.disabled ? ' is-off' : '') });
  const act = async (action, extra, ok) => { const r = await teamCall(action, { user_id: m.user_id, ...extra }); if (!r.ok) { toast(r.message || 'That did not work.'); return false; } if (ok) toast(ok); await loadTeam(true); redraw(); return true; };
  const pwBox = h('div', { class: 'tm-pw', hidden: true });
  const onOff = h('button', { class: 'vis-pill tm-onoff', type: 'button', disabled: m.me || null, title: m.me ? 'This is you' : m.disabled ? 'Turned off: can\'t sign in. Tap to turn on' : 'Can sign in. Tap to turn off',
    html: (m.disabled ? IC.eyeOff : IC.eye) + '<span>' + (m.disabled ? 'Off' : 'On') + '</span>', onclick: () => act('update', { disabled: !m.disabled }, m.disabled ? 'Turned on. They can sign in again.' : 'Turned off. They are signed out within the hour and can\'t sign back in.') });
  row.append(
    h('div', { class: 'tm-who' }, h('b', { text: m.name || loginName(m.email) }), h('small', { text: (m.name ? loginName(m.email) + ' · ' : '') + 'last signed in ' + ago(m.last_sign_in_at) + (m.me ? ' · you' : '') + (m.role === 'guest' && m.expires_at ? ' · ' + (Date.parse(m.expires_at) > Date.now() ? 'until ' : 'ended ') + when(m.expires_at) : '') })),
    h('div', { class: 'tm-ctrl' },
      m.role === 'guest' ? daysSelect(0, v => act('update', { until: daysOn(v) }, 'New end date saved.')) : null,
      roleSelect(m.role, v => act('update', { role: v }, 'Role changed. It applies the next time they open the studio.'), { disabled: m.me }),
      onOff,
      h('button', { class: 'btn sm', type: 'button', text: 'Sign-in details', onclick: () => { pwBox.hidden = !pwBox.hidden; } }),
      m.me ? null : h('button', { class: 'x', type: 'button', title: 'Remove from the team', 'aria-label': 'Remove from the team', html: IC.x, onclick: e => confirmInline(e.currentTarget.closest('.tm-row'), 'Remove ' + (m.name || loginName(m.email)) + ' from the studio? Their sign-in is turned off.', () => act('remove', {}, 'Removed from the team.')) })),
    role ? h('p', { class: 'tm-sum', text: role.builtin && role.note ? role.note : roleSummary(role.id === 'owner' ? Object.fromEntries(AREAS.map(a => [a[0], 'publish'])) : role.perms) }) : null,
    pwBox);
  const pw = h('input', { type: 'text', value: makePassword(), 'aria-label': 'New password', autocomplete: 'off', spellcheck: 'false' });
  pwBox.append(pw, h('button', { class: 'btn sm', type: 'button', text: 'Another', onclick: () => { pw.value = makePassword(); } }),
    h('button', { class: 'btn sm primary', type: 'button', text: 'Set this password', onclick: async () => { if (!passwordOk(pw.value)) { toast('Use 10 to 72 characters.'); return; }
      if (await act('password', { password: pw.value })) copy(loginMessage(m.email, pw.value, m.role, m.expires_at), 'Password set. A message with the sign-in details is copied, ready to send.'); } }));
  if (!m.me) { // a username now, their real email later
    const login = h('input', { type: 'text', value: loginName(m.email), 'aria-label': 'Email or username', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
    pwBox.append(login, h('button', { class: 'btn sm', type: 'button', text: 'Change email or username', onclick: () => { const bad = badLogin(login.value); if (bad) { toast(bad); return; } const a = loginAddress(login.value); if (a !== m.email) void act('login', { email: a }, 'Changed. They sign in with it from now on; the password stays.'); } }));
  }
  return row;
}
/** Why a typed email or username can't be used ('' = fine). */
const badLogin = v => (String(v).includes('@') ? emailOk(v) : usernameOk(v)) ? '' : 'Type an email, or a username of 3 to 30 English letters and numbers with no spaces.';
function addForm(done) {
  const f = { email: '', name: '', role: 'editor', password: makePassword(), how: 'password', days: 7 };
  const box = h('div', { class: 'tm-add' });
  const draw = () => {
    box.textContent = '';
    const email = h('input', { type: 'text', value: f.email, placeholder: 'name@example.com or a username', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', oninput: e => { f.email = e.target.value.trim(); } });
    const name = h('input', { type: 'text', value: f.name, placeholder: 'Their name (optional)', oninput: e => { f.name = e.target.value; } });
    const pw = h('input', { type: 'text', value: f.password, autocomplete: 'off', spellcheck: 'false', oninput: e => { f.password = e.target.value; } });
    const how = (v, l, hint) => h('label', { class: 'tm-how' }, h('input', { type: 'radio', name: 'tm-how', checked: f.how === v || null, onchange: () => { f.how = v; draw(); } }), h('span', {}, h('b', { text: l }), h('small', { text: hint })));
    const go = h('button', { class: 'btn primary', type: 'button', html: IC.plus + 'Add to the team', onclick: async () => {
      const user = !!f.email && !f.email.includes('@'), address = loginAddress(f.email);
      if (badLogin(f.email)) { toast(badLogin(f.email)); return; }
      if (user && f.how === 'invite') { toast('A username can\'t get an email. Choose “I set a password and send it”.'); return; }
      if ((TM.members || []).some(m => String(m.email).toLowerCase() === address.toLowerCase())) { toast(user ? 'That username is taken. Pick another.' : 'That person is already on the team.'); return; }
      if (f.how === 'password' && !passwordOk(f.password)) { toast('The password needs 10 to 72 characters.'); return; }
      go.disabled = true; const until = f.role === 'guest' ? daysOn(f.days) : undefined;
      const r = await teamCall('add', { email: address, name: f.name, role: f.role, until, password: f.how === 'password' ? f.password : undefined, invite: f.how === 'invite', redirect: siteUrl() + (f.role === 'pricing' ? '#rfq' : f.role === 'dish' || f.role === 'guest' ? '#dish' : '#admin') });
      go.disabled = false;
      if (!r.ok) { toast(r.message || 'That did not work.'); return; }
      if (f.how === 'password') { await copy(loginMessage(address, f.password, f.role, until), 'Added. A message with the sign-in details is copied, ready to send.'); }
      else toast('Added. Supabase emails them an invite link.');
      Object.assign(f, { email: '', name: '', password: makePassword() }); draw(); done();
    } });
    box.append(
      h('div', { class: 'tm-grid' }, h('label', {}, h('span', { text: 'Email or username' }), email), h('label', {}, h('span', { text: 'Name' }), name), h('label', {}, h('span', { text: 'Role' }), roleSelect(f.role, v => { f.role = v; draw(); })), f.role === 'guest' ? h('label', {}, h('span', { text: 'How long' }), daysSelect(f.days, v => { f.days = v; })) : null),
      h('div', { class: 'tm-hows' }, how('password', 'I set a password and send it', 'Most reliable. After adding, a ready-to-send message is copied for you.'),
        how('invite', 'Email them an invite link', 'Sent by Supabase\'s free mailer, a few emails an hour. They pick their own password.')),
      f.how === 'password' ? h('div', { class: 'tm-pw' }, pw, h('button', { class: 'btn sm', type: 'button', text: 'Another', onclick: () => { f.password = makePassword(); draw(); } })) : null,
      go);
  };
  draw(); box._draw = draw;
  return box;
}

/* ================= ROLES ================= */
const RL = { sel: 'editor' };
function panelRoles(body) {
  body.append(h('p', { class: 'adm-intro', text: 'A role is what a person may do in each area. View: can look. Edit: can change it in the draft. Publish: can also make it live. Someone without Publish sends their edits for approval and you publish them.' }));
  if (Store.mode !== 'db') { body.append(offlineNote()); return; }
  const wrap = h('div', { class: 'cols' }); body.append(wrap);
  const draw = async () => {
    TM.roles = await listRoles();
    wrap.textContent = '';
    const list = h('div', { class: 'list md-list' }), det = h('div', { class: 'tm-role-det' });
    if (!TM.roles.some(r => r.id === RL.sel)) RL.sel = (TM.roles[1] || TM.roles[0] || {}).id;
    TM.roles.forEach(r => list.append(h('button', { class: 'li' + (r.id === RL.sel ? ' on' : ''), type: 'button', onclick: () => { RL.sel = r.id; draw(); } }, r.name, h('small', { text: r.builtin ? 'Fixed' : '' }))));
    list.append(h('button', { class: 'btn sm', type: 'button', style: 'margin-top:6px', html: IC.plus + 'New role', onclick: async () => { const r = { id: roleId('New role', TM.roles), name: 'New role', note: '', perms: { words: 'view' } }; const e = await saveRole(r, true); if (e) toast(e); else { RL.sel = r.id; draw(); } } }));
    const cur = TM.roles.find(r => r.id === RL.sel);
    if (cur) det.append(...[].concat(roleEditor(cur, draw)));
    wrap.append(list, det);
  };
  draw();
}
function roleEditor(r, redraw) {
  if (r.id === 'pricing') return card('Pricing only', h('p', { class: 'tm-note', text: 'For people who only price requests (Clients and messages → Price requests). They sign in at #rfq and see only the requests sent to them: no studio, no site draft, no other requests, no Library. This role can\'t be changed.' }));
  if (r.id === 'dish' || r.id === 'guest') return card(r.name, h('p', { class: 'tm-note', text: r.id === 'dish' ? 'They sign in at #dish and get the team board alone: tasks, notes, ideas and files. No studio, no site draft, no Library, no messages or clients. Files stay on the task; one they add to the Library waits there until you approve it. This role can\'t be changed; for the board plus something else, make a new role.'
    : 'A temporary sign-in with an end date. They sign in at #dish and can only pick a category (or Unclassified) and add images or links. Images wait for your approval; links show on the team board under From guests. They can\'t see the board, the Library or the studio. This role can\'t be changed.' }));
  if (r.builtin) return card('Owner', h('p', { class: 'tm-note', text: 'The owner can do everything, including the team, roles and undoing other people\'s edits. This role can\'t be changed. The team always keeps at least one owner.' }));
  const R = { ...r, perms: cleanPerms(r.perms) };
  let timer = 0;
  const save = () => { clearTimeout(timer); timer = setTimeout(async () => { const e = await saveRole(R, false); toast(e || 'Role saved. It applies the next time people with it open the studio.'); }, 600); };
  const grid = h('div', { class: 'tm-perms', role: 'table', 'aria-label': 'What this role may do' });
  grid.append(h('div', { class: 'tm-ph', role: 'row' }, h('span', { role: 'columnheader', text: 'Area' }), ...LEVELS.map(([, l]) => h('span', { role: 'columnheader', text: l }))));
  AREAS.forEach(([id, name, hint]) => {
    const rowEl = h('div', { class: 'tm-pr', role: 'row' }, h('span', { class: 'tm-pa', role: 'cell' }, h('b', { text: name }), h('small', { text: hint })));
    LEVELS.forEach(([lv, l]) => {
      const pubOnly = lv === 'publish' && !PUBLISHED_AREAS.has(id);
      rowEl.append(h('label', { class: 'tm-pc', role: 'cell', title: pubOnly ? 'Changes here take effect straight away, so Edit is enough' : l },
        h('input', { type: 'radio', name: 'p-' + id, 'aria-label': name + ': ' + l, disabled: pubOnly || null, checked: (R.perms[id] || 'none') === lv || null, onchange: () => { if (lv === 'none') delete R.perms[id]; else R.perms[id] = lv; save(); sum.textContent = roleSummary(R.perms); } })));
    });
    grid.append(rowEl);
  });
  const sum = h('p', { class: 'tm-sum', text: roleSummary(R.perms) });
  const name = h('input', { type: 'text', value: R.name, oninput: e => { R.name = e.target.value.slice(0, 60) || 'Role'; save(); } });
  const note = h('input', { type: 'text', value: R.note, placeholder: 'What this role is for (optional)', oninput: e => { R.note = e.target.value.slice(0, 300); save(); } });
  return [
    card('Role', h('div', { class: 'tm-grid' }, h('label', {}, h('span', { text: 'Name' }), name), h('label', {}, h('span', { text: 'Note' }), note)), sum),
    card('What this role may do', grid, h('p', { class: 'tm-note', text: 'Text and pictures without Pages and outline: the person sees the words and picture choices of each section but can\'t add, remove, reorder or restyle sections.' })),
    h('div', { class: 'tm-danger' },
      h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Duplicate role', onclick: async () => { const c = { ...R, id: roleId(R.name + ' copy', TM.roles), name: R.name + ' (copy)' }; const e = await saveRole(c, true); if (e) toast(e); else { RL.sel = c.id; redraw(); } } }),
      h('button', { class: 'btn sm danger', type: 'button', text: 'Delete role', onclick: e => confirmInline(e.currentTarget, 'Delete the role “' + R.name + '”?', async () => { const er = await deleteRole(R.id); if (er) toast(er); else { toast('Role deleted.'); redraw(); } }, 'Delete') }))
  ];
}

/* ================= CHANGE LOG ================= */
const KIND = { edit: 'Edited', publish: 'Published', request: 'Asked for approval', restore: 'Undid edits' };
function panelChangeLog(body) {
  body.append(h('p', { class: 'adm-intro', text: 'Who changed which parts of the site, and when. Edits by one person within 15 minutes are one row. Before anyone other than you starts a round of edits, a copy of the draft is kept, so you can undo their edits here. Undo puts the whole draft back to that moment (later edits too); the draft just before the undo is kept in Site care → Backups and versions.' }));
  if (Store.mode !== 'db') { body.append(offlineNote()); return; }
  const out = h('div', { class: 'tm-log' }); body.append(out);
  const draw = async () => {
    out.textContent = ''; out.append(h('p', { class: 'tm-note', text: 'Loading…' }));
    const rows = await changeLog(200); out.textContent = '';
    const open = rows.filter(r => r.kind === 'request' && !r.done);
    if (open.length) out.append(card('Waiting for your approval', ...open.map(r => h('div', { class: 'tm-req' },
      h('div', { class: 'tm-who' }, h('b', { text: loginName(r.email) }), h('small', { text: when(r.at) + ' · ' + r.areas.map(areaName).join(', ') + (r.note ? ' · “' + r.note + '”' : '') })),
      h('div', { class: 'tm-ctrl' },
        h('button', { class: 'btn sm primary', type: 'button', text: 'Review and publish', title: 'Shows what changed, with Publish', onclick: () => document.dispatchEvent(new CustomEvent('studio:changes')) }),
        h('button', { class: 'btn sm', type: 'button', text: 'Dismiss', onclick: async () => { await markRequestDone(r.id); await loadBadges(); draw(); } }))))));
    if (!rows.length) { out.append(h('p', { class: 'tm-note', text: 'Nothing yet. Changes show here from now on.' })); return; }
    const tbl = h('div', { class: 'tm-rows' });
    rows.forEach(r => tbl.append(h('div', { class: 'tm-lr k-' + r.kind + (r.kind === 'request' && !r.done ? ' is-open' : '') },
      h('span', { class: 'tm-when', text: when(r.at) }),
      h('span', { class: 'tm-who' }, h('b', { text: loginName(r.email) || 'Someone' }), h('small', { text: KIND[r.kind] + (r.saves > 1 ? ' · ' + r.saves + ' saves' : '') + (r.note ? ' · ' + r.note : '') })),
      h('span', { class: 'tm-areas' }, ...r.areas.map(a => h('i', { text: areaName(a) }))),
      r.version_id && r.kind === 'edit' ? h('button', { class: 'btn sm', type: 'button', text: 'Undo', title: 'Put the draft back to just before these edits', onclick: e => confirmInline(e.currentTarget.closest('.tm-lr'),
        'Put the draft back to how it was before ' + (loginName(r.email) || 'these edits') + ' started (' + when(r.started_at || r.at) + ')? Later edits are undone too; a copy of the current draft is kept in Backups.',
        async () => { if (await undoChange(r.id)) { toast('Done. The draft is back to before those edits. Publish when ready.'); await renderAdmin(); openPanel('changelog'); } else toast('That copy is no longer kept, so this can\'t be undone here. See Site care → Backups and versions.'); }, 'Undo') }) : h('span', {}))));
    out.append(card('Changes', tbl));
  };
  draw();
}

export { panelTeam, panelRoles, panelChangeLog };
