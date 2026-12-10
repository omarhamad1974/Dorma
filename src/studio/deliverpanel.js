/* ================= STUDIO › SITE CARE › CLIENT HOSTING (owner only) =================
   The "Basic build": the same site, repository and Supabase database, built for a client's own web address and put
   on the client's hosting, from a button instead of the command line. Logic: deliver.js. Builds: the GitHub workflow
   deliver.yml, started by the edge function "deliver". Client list: table delivery_plan (never published). */
import './care.css';
import { h, clone } from './core';
import { Store, loadDelivery, saveDelivery, deliverCall, listSites } from './store';
import { card, toast, confirmInline } from './admin';
import { METHODS, DEFAULT_PORT, idFrom, cleanUrl, cleanDir, secretName, zipName, zipUrl, runIsFor, normalizePlan, problems, loginProblem, FINAL_BUILD_STEPS } from './deliver';
import { REPO_URL } from '../config';

const API = REPO_URL.replace('https://github.com/', 'https://api.github.com/repos/');
const WF_URL = REPO_URL + '/actions/workflows/deliver.yml';
const when = t => { const d = Date.parse(t || ''); return isNaN(d) ? '' : new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const ago = t => { const ms = Date.now() - Date.parse(t || ''); if (isNaN(ms)) return ''; const m = Math.round(ms / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
const mb = n => (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB';
/* plan: the saved client list; svc: the delivery service's answer; runs/zips: what GitHub shows publicly */
const DV = { plan: null, svc: undefined, runs: null, zips: {}, open: {}, pw: {}, sites: null };
/* Which site a client gets: Dorma, or one made in Sites and hosting → Other sites (only published ones show anything). */
function siteChoices(cur) {
  const out = [['', 'Dorma (this site)']];
  for (const s of DV.sites || []) out.push([s.id, (s.name || s.id) + (s.hasLive ? '' : ' (not published yet)')]);
  if (cur && !out.some(o => o[0] === cur)) out.push([cur, cur + ' (not found)']);
  return out;
}

async function loadRuns() {
  try { const r = await fetch(API + '/actions/workflows/deliver.yml/runs?per_page=30', { headers: { Accept: 'application/vnd.github+json' } }); DV.runs = r.ok ? (await r.json()).workflow_runs || [] : []; } catch { DV.runs = []; }
}
async function loadZip(id) {
  try {
    const r = await fetch(API + '/releases/tags/deliver-' + id, { headers: { Accept: 'application/vnd.github+json' } });
    const d = r.ok ? await r.json() : null, a = d && (d.assets || []).find(x => x.name === zipName(id));
    DV.zips[id] = a ? { size: a.size, at: a.updated_at || d.published_at, notes: d.body || '' } : null;
  } catch { DV.zips[id] = null; }
}
async function loadService() { DV.svc = await deliverCall('status'); }
const save = async () => { if (!await saveDelivery(clone(DV.plan))) toast("Couldn't save the client list. Check the connection."); };

/* a plain field that doesn't touch the site draft */
function input(label, value, set, o = {}) {
  const id = 'dv' + Math.random().toString(36).slice(2, 8);
  const i = h('input', { id, type: o.type || 'text', value: value ?? '', placeholder: o.placeholder || '', autocomplete: o.type === 'password' ? 'new-password' : 'off', spellcheck: 'false' });
  i.addEventListener('change', () => set(i.value));
  return h('div', { class: 'field' + (o.wide ? ' wide' : '') }, h('label', { for: id, text: label }), i, o.hint ? h('p', { class: 'hint', text: o.hint }) : null);
}
function select(label, value, options, set) {
  const id = 'dv' + Math.random().toString(36).slice(2, 8);
  const s = h('select', { id, onchange: () => set(s.value) }, ...options.map(([v, l]) => h('option', { value: v, text: l, selected: v === value })));
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), s);
}
function toggle(label, value, set) {
  const c = h('input', { type: 'checkbox', checked: !!value, onchange: () => set(c.checked) });
  return h('label', { class: 'ch-check' }, c, h('span', { text: label }));
}

function setupCard() {
  const svc = DV.svc;
  if (svc === undefined) return h('p', { class: 'hint', text: 'Checking the delivery service…' });
  const needToken = !svc.ok && svc.code === 'setup', needSecrets = svc.ok && !svc.secretsOk;
  if (svc.ok && svc.secretsOk) return null;
  if (!svc.ok && !needToken) return h('p', { class: 'hint', text: svc.message || 'The delivery service did not answer.' });
  return card(needToken ? 'One-time setup (free)' : 'One more permission for uploads',
    h('p', { class: 'adm-intro', text: needToken
      ? 'The studio starts the build on GitHub, so it needs a GitHub token. It is the same token that gives instant static page updates after Publish, so if you set that up you only add the Secrets permission.'
      : 'Building the ZIP works. To save FTP or SFTP logins, the GitHub token also needs the permission "Secrets: Read and write".' }),
    h('ol', {},
      h('li', {}, 'On GitHub: your picture → Settings → Developer settings → Fine-grained tokens → Generate new token (or edit your DORMA token). Repository access: only Dorma. Permissions: Actions → Read and write, and Secrets → Read and write. Copy the token.'),
      needToken ? h('li', {}, 'In Supabase: the Dorma project → Edge Functions → Secrets → Add new secret. Name: DORMA_GITHUB_TOKEN, value: the token.') : null,
      h('li', {}, 'Come back here and press Check again.')),
    h('button', { class: 'btn sm', type: 'button', text: 'Check again', onclick: async () => { DV.svc = undefined; redraw(); await loadService(); redraw(); } }),
    h('p', { class: 'hint' }, 'Without the token you can still build a client ZIP by hand: ', h('a', { href: WF_URL, target: '_blank', rel: 'noopener', text: 'open the workflow on GitHub' }), ', press "Run workflow" and type the client id and address.'));
}

function runLine(t) {
  const run = (DV.runs || []).find(r => runIsFor(r, t.id));
  if (DV.runs === null) return h('p', { class: 'hint', text: 'Checking GitHub…' });
  if (!run) return h('p', { class: 'hint', text: 'Not built yet.' });
  const state = run.status === 'completed' ? (run.conclusion === 'success' ? 'finished' : run.conclusion === 'failure' ? 'failed (open it to see why)' : run.conclusion || 'finished') : run.status === 'in_progress' ? 'running now' : 'waiting to start';
  return h('p', { class: 'hint' }, 'Latest build: ', h('b', { text: state }), ' · ' + ago(run.created_at) + ' · ', h('a', { href: run.html_url, target: '_blank', rel: 'noopener', text: 'open on GitHub' }));
}

function loginBox(t) {
  const saved = DV.svc && DV.svc.ok && DV.svc.logins ? DV.svc.logins[secretName(t.id)] : '';
  const L = { method: t.method, host: t.login?.host || '', port: t.login?.port || '', user: t.login?.user || '', dir: t.login?.dir || 'public_html', verify: true, password: '' };
  const box = h('div', { class: 'ch-login' });
  box.append(h('b', { text: 'Upload login' }),
    h('p', { class: 'hint', text: saved ? 'Saved on GitHub ' + ago(saved) + ' (encrypted; the password can\'t be read back). Type it again only to change it.' : 'From the client\'s hosting panel (cPanel, Plesk…): FTP or SFTP account. The password goes straight to GitHub as an encrypted secret; it is not kept in the studio or the database.' }),
    h('div', { class: 'fields' },
      input('Server', L.host, v => { L.host = v.trim(); }, { placeholder: 'ftp.client.com' }),
      input('Port (empty: ' + (DEFAULT_PORT[t.method] || 21) + ')', L.port, v => { L.port = v; }, { placeholder: String(DEFAULT_PORT[t.method] || 21) }),
      input('User name', L.user, v => { L.user = v.trim(); }),
      input('Password', '', v => { L.password = v; }, { type: 'password' }),
      input('Folder on the server', L.dir, v => { L.dir = v; }, { placeholder: 'public_html', hint: 'Where the site\'s files go. Usually public_html, www or htdocs. Empty: the folder the login opens in.' }),
      t.method === 'ftps' ? toggle('Check the server\'s certificate (turn off only if the hosting uses a self-made one)', L.verify, v => { L.verify = v; }) : null),
    h('div', { class: 'seo-bar' },
      h('button', { class: 'btn sm primary', type: 'button', text: saved ? 'Save new login' : 'Save login', onclick: async e => {
        const l = { ...L, method: t.method, dir: cleanDir(L.dir) }, why = loginProblem({ ...L, method: t.method });
        if (why) { toast(why); return; }
        const b = e.currentTarget; b.disabled = true;
        const r = await deliverCall('login', { id: t.id, method: l.method, host: l.host, port: +l.port || 0, user: l.user, password: L.password, dir: l.dir, verify: l.verify });
        b.disabled = false; toast(r.message || (r.ok ? 'Saved.' : 'Not saved.'));
        if (r.ok) { t.login = { host: l.host, user: l.user, port: +l.port || 0, dir: l.dir, method: l.method, saved_at: new Date().toISOString() }; await save(); await loadService(); redraw(); }
      } }),
      saved ? h('button', { class: 'btn sm', type: 'button', text: 'Remove login', onclick: e => confirmInline(e.currentTarget, 'Remove the saved login from GitHub?', async () => {
        const r = await deliverCall('forget', { id: t.id }); toast(r.message || ''); if (r.ok) { t.login = null; await save(); await loadService(); redraw(); }
      }) }) : null));
  return box;
}

function targetRow(t) {
  const P = DV.plan, saved = !!(DV.svc && DV.svc.ok && DV.svc.logins && DV.svc.logins[secretName(t.id)]);
  const zip = DV.zips[t.id];
  const d = h('details', { class: 'seo-page', ontoggle: () => { DV.open[t.id] = d.open; if (d.open && !(t.id in DV.zips)) void loadZip(t.id).then(redraw); } });
  d.open = !!DV.open[t.id];
  d.append(h('summary', {}, h('span', { class: 'seo-name', text: t.name || t.id }), h('span', { class: 'seo-path mono', text: t.url || 'no address yet' }),
    h('span', { class: 'seo-tag ' + (t.method === 'zip' ? 'out' : 'in'), text: t.method === 'zip' ? 'ZIP' : t.method.toUpperCase() })));
  const miss = problems(t, saved);
  const body = h('div', { class: 'seo-body' },
    h('div', { class: 'fields' },
      input('Client or site name', t.name, v => { t.name = v.trim(); void save(); redraw(); }),
      input('Client\'s web address', t.url, v => { const u = cleanUrl(v); if (v && !u) toast('That doesn\'t look like a web address. Example: https://www.client.com/'); t.url = u; void save(); redraw(); }, { placeholder: 'https://www.client.com/', wide: true, hint: 'Every canonical link, share link, the sitemap and robots.txt use this address. Put the folder at the end if the site lives in one (https://client.com/site/).' }),
      DV.sites && DV.sites.length || t.site ? select('Which site', t.site || '', siteChoices(t.site), v => { t.site = v; void save(); redraw(); }) : null,
      select('How it gets there', t.method, METHODS, v => { t.method = v; void save(); redraw(); }),
      t.method !== 'zip' ? toggle('Also remove files in that server folder that the site no longer has (keeps the folder tidy; leave off if other things live there)', t.clean, v => { t.clean = v; void save(); }) : null,
      input('Note (only you see it)', t.note, v => { t.note = v; void save(); }, { wide: true })),
    t.method !== 'zip' ? loginBox(t) : null,
    h('div', { class: 'ch-go' },
      miss.length ? h('p', { class: 'hint', text: miss.join(' ') }) : null,
      h('div', { class: 'seo-bar' },
        h('button', { class: 'btn primary sm', type: 'button', disabled: !!miss.length || !(DV.svc && DV.svc.ok), text: t.method === 'zip' ? 'Build the ZIP' : 'Build and upload', onclick: async e => {
          const b = e.currentTarget; b.disabled = true;
          const r = await deliverCall('run', { id: t.id, url: t.url, upload: t.method, clean: t.clean, site: t.site || '' });
          b.disabled = false; toast(r.message || (r.ok ? 'Started.' : 'Not started.'));
          if (r.ok) { t.last = { at: new Date().toISOString(), url: t.url, method: t.method, site: t.site || '' }; await save(); setTimeout(() => { void loadRuns().then(redraw); }, 5000); }
        } }),
        zip ? h('a', { class: 'btn sm', href: zipUrl(REPO_URL, t.id), text: 'Download ZIP (' + mb(zip.size) + ')' }) : null,
        t.url ? h('a', { class: 'btn sm', href: t.url, target: '_blank', rel: 'noopener', text: 'Open client site' }) : null,
        h('button', { class: 'btn sm', type: 'button', text: 'Check again', onclick: async () => { await Promise.all([loadRuns(), loadZip(t.id)]); redraw(); } })),
      runLine(t),
      zip ? h('p', { class: 'hint', text: 'ZIP built ' + ago(zip.at) + ' (' + when(zip.at) + ').' + (t.last && t.last.url && zip.notes && !zip.notes.includes(t.last.url) ? ' It was made for another address: build again.' : '') }) : (t.id in DV.zips ? h('p', { class: 'hint', text: 'No ZIP yet.' }) : null),
      t.method === 'zip' ? h('p', { class: 'hint', text: 'Upload it yourself: in the client\'s hosting panel open File Manager, go to the web folder (often public_html), upload the ZIP and Extract it there. Replace the old files when asked.' }) : null),
    h('div', { class: 'seo-bar' }, h('button', { class: 'btn sm danger', type: 'button', text: 'Remove this client site', onclick: e => confirmInline(e.currentTarget, 'Remove ' + (t.name || t.id) + ' from the list' + (saved ? ' and its login from GitHub' : '') + '? Their hosting is not touched.', async () => {
      if (saved) await deliverCall('forget', { id: t.id });
      P.targets = P.targets.filter(x => x !== t); await save(); redraw();
    }) })),
    h('p', { class: 'hint mono', text: 'Id: ' + t.id }));
  d.append(body);
  return d;
}

function addCard() {
  const f = { name: '', url: '' };
  return card('Add a client site',
    h('div', { class: 'fields' },
      input('Client or site name', '', v => { f.name = v.trim(); }, { placeholder: 'Acme Trading' }),
      input('Their web address', '', v => { f.url = v; }, { placeholder: 'https://www.acme.com/', wide: true })),
    h('button', { class: 'btn primary sm', type: 'button', text: 'Add', onclick: async () => {
      const url = cleanUrl(f.url);
      if (!f.name) { toast('Type a name.'); return; }
      if (f.url && !url) { toast('That doesn\'t look like a web address. Example: https://www.acme.com/'); return; }
      const id = idFrom(f.name, DV.plan.targets.map(t => t.id));
      DV.plan.targets.push({ id, name: f.name, url, method: 'zip', clean: false, note: '', login: null, last: null });
      DV.open[id] = true; await save(); redraw();
    } }));
}

function finalCard() {
  return card('Later: Final build (own database)',
    h('p', { class: 'adm-intro', text: 'Not built yet. The Basic build above keeps the client\'s site on Dorma\'s database, so you keep editing it from this studio and every Publish shows on their site too. The Final build hands the client a site that runs on its own:' }),
    h('ol', {}, ...FINAL_BUILD_STEPS.map(s => h('li', { text: s }))),
    h('p', { class: 'hint', text: 'Ask for it when a client needs it. It stays free on Supabase\'s free plan (two active free projects per account).' }));
}

function tipsCard() {
  return card('Good to know',
    h('ul', {},
      h('li', { text: 'Which site: Dorma, or any site from Sites and kits. A site from there must be published first; its client address then shows that site only, with its own pages and Publish.' }),
      h('li', { text: 'Same content: the client\'s site reads the published site from the same database. A Publish shows there straight away; build again only to refresh the static pages search engines read (titles, share pictures, sitemap).' }),
      h('li', { text: 'Their domain and HTTPS are set up in the client\'s hosting panel. Build after the address works, so the links in the static pages are right.' }),
      h('li', { text: 'The studio also works on their address (add #admin). For sign-in emails (invites, password reset) that open their address, add it in Supabase → Authentication → URL Configuration → Redirect URLs.' }),
      h('li', { text: 'The ZIP sits on a public GitHub release (deliver-<id>) so anyone with the link can download it, like the site itself. It holds the published site only: no logins, no drafts, no client lists.' })));
}

let BODY = null;
function redraw() {
  if (!BODY || !BODY.isConnected) return;
  BODY.textContent = '';
  BODY.append(h('p', { class: 'adm-intro', text: 'Put this site on a client\'s own hosting with their web address. GitHub and Supabase stay as they are: GitHub builds a copy for the client\'s address, and you download it as a ZIP or let GitHub upload it to their hosting by FTP or SFTP.' }));
  if (!Store.isOwner) { BODY.append(h('p', { class: 'hint', text: 'Only the studio owner can deliver the site to client hosting.' })); return; }
  if (!DV.plan) { BODY.append(h('p', { class: 'hint', text: 'Loading…' })); return; }
  const set = setupCard(); if (set) BODY.append(set);
  const list = h('div', { class: 'seo-pages' }, ...DV.plan.targets.map(targetRow));
  BODY.append(card('Client sites', DV.plan.targets.length ? list : h('p', { class: 'hint', text: 'No client sites yet. Add one below.' }),
    h('div', { class: 'seo-bar' }, h('a', { class: 'btn sm', href: WF_URL, target: '_blank', rel: 'noopener', text: 'All delivery builds on GitHub' }))),
  addCard(), tipsCard(), finalCard());
}

export function panelDeliver(body) {
  BODY = body;
  redraw();
  if (!Store.isOwner) return;
  if (!DV.plan) void loadDelivery().then(d => { DV.plan = normalizePlan(d); redraw(); });
  if (DV.svc === undefined) void loadService().then(redraw);
  if (DV.runs === null) void loadRuns().then(redraw);
  if (DV.sites === null) void listSites().then(l => { DV.sites = l; redraw(); }).catch(() => { DV.sites = []; });
}
