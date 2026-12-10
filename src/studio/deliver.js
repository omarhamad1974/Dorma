/* ================= CLIENT HOSTING (pure logic) =================
   Studio → Sites and hosting → Client hosting (deliverpanel.js). The "Basic build": the same site, the same GitHub repository
   and the same Supabase database, built for a client's own web address and put on the client's hosting.

   The GitHub workflow .github/workflows/deliver.yml builds it (npm run build + the static pages with the client's
   address in every canonical link, the sitemap and robots.txt), saves it as a ZIP on a GitHub release named
   deliver-<id>, and, when asked, uploads it to the client's hosting by FTP, FTPS or SFTP with the login saved as the
   encrypted GitHub secret DELIVER_<ID>.

   Later, the "Final build" gives a client a Supabase database of their own with the data moved across. Not built
   yet; FINAL_BUILD_STEPS below is what it will do, shown in the studio so the plan stays visible. */

export const METHODS = [
  ['zip', 'Download a ZIP and upload it myself'],
  ['ftp', 'Upload by FTP'],
  ['ftps', 'Upload by FTPS (FTP with encryption)'],
  ['sftp', 'Upload by SFTP (SSH)']
];
export const METHOD_IDS = METHODS.map(m => m[0]);
export const DEFAULT_PORT = { ftp: 21, ftps: 21, sftp: 22 };

/** A target id: lower-case letters, digits and dashes, 2-30 long, starting with a letter. */
/** A site from Sites and hosting → Other sites (same rule as sitekits.siteIdOk; '' means Dorma). */
export const siteOk = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(id) && !['dorma', 'live', 'draft', 'admin'].includes(id);
export const idOk = id => typeof id === 'string' && /^[a-z][a-z0-9-]{1,29}$/.test(id) && !id.endsWith('-') && !id.includes('--');
/** "Acme Trading LLC" → "acme-trading-llc" (clipped to 30). */
export function idFrom(name, taken = []) {
  let base = String(name || '').toLowerCase().normalize('NFKD').replace(/[^\x00-\x7f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!/^[a-z]/.test(base)) base = 'client' + (base ? '-' + base : '');
  base = base.slice(0, 26).replace(/-+$/, '');
  let id = base, n = 2;
  while (taken.includes(id)) id = base + '-' + n++;
  return id;
}

/** The client's address cleaned to "https://host/path/" (always ending in "/"), or "" when it isn't a web address. */
export function cleanUrl(u) {
  let s = String(u || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let x;
  try { x = new URL(s); } catch { return ''; }
  if (!/^https?:$/.test(x.protocol) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x.hostname) || x.username || x.password) return '';
  const path = x.pathname.replace(/\/?$/, '/');
  return x.protocol + '//' + x.hostname.toLowerCase() + (x.port ? ':' + x.port : '') + path;
}

/** The secret on GitHub that holds a target's upload login. */
export const secretName = id => 'DELIVER_' + String(id).toUpperCase().replace(/-/g, '_');
export const releaseTag = id => 'deliver-' + id;
export const zipName = id => 'dorma-site-' + id + '.zip';
export const zipUrl = (repoUrl, id) => repoUrl + '/releases/download/' + releaseTag(id) + '/' + zipName(id);
/** The workflow run's title, so the studio can find each target's runs ("Deliver acme → https://acme.com/"). */
export const runTitle = (id, url) => 'Deliver ' + id + ' → ' + url;
export const runIsFor = (run, id) => !!run && typeof run.display_title === 'string' && run.display_title.startsWith('Deliver ' + id + ' ');

/** A folder on the server: "public_html", "public_html/site", "." (the login's home). No "..", no leading "/". */
export function cleanDir(d) {
  const s = String(d ?? '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!s) return '.';
  if (s.split('/').some(p => p === '..' || !/^[\w .@+-]+$/.test(p))) return '';
  return s;
}

const str = (v, max = 200) => typeof v === 'string' ? v.slice(0, max) : '';
export function normalizeTarget(t) {
  const o = t && typeof t === 'object' ? t : {};
  return {
    id: idOk(o.id) ? o.id : '',
    name: str(o.name, 80),
    url: cleanUrl(o.url),
    site: siteOk(o.site) ? o.site : '',     // '' = Dorma; else one of Sites and kits (studio ?site=<id>)
    method: METHOD_IDS.includes(o.method) ? o.method : 'zip',
    clean: o.clean === true,              // remove server files the site no longer has (only inside the folder)
    note: str(o.note, 500),
    login: o.login && typeof o.login === 'object' ? { host: str(o.login.host, 120), user: str(o.login.user, 80), port: +o.login.port || 0, dir: str(o.login.dir, 120), method: METHOD_IDS.includes(o.login.method) ? o.login.method : '', saved_at: str(o.login.saved_at, 40) } : null,
    last: o.last && typeof o.last === 'object' ? { at: str(o.last.at, 40), url: str(o.last.url, 200), method: str(o.last.method, 10), site: siteOk(o.last.site) ? o.last.site : '' } : null
  };
}
export function normalizePlan(p) {
  const o = p && typeof p === 'object' ? p : {};
  const seen = new Set();
  const targets = (Array.isArray(o.targets) ? o.targets : []).map(normalizeTarget).filter(t => t.id && !seen.has(t.id) && seen.add(t.id));
  return { targets };
}

/** What's missing before a target can be built (empty: ready). */
export function problems(t, loginSaved) {
  const out = [];
  if (!t.url) out.push('Type the client\'s web address.');
  if (t.method !== 'zip' && !loginSaved) out.push('Save the upload login first (or choose Download a ZIP).');
  return out;
}

/** Checks a login before it goes to GitHub. Returns an error text, or "". */
export function loginProblem(l) {
  if (!l || !METHOD_IDS.includes(l.method) || l.method === 'zip') return 'Choose FTP, FTPS or SFTP.';
  if (!/^[a-z0-9.-]+$/i.test(String(l.host || '').trim()) || !String(l.host).includes('.')) return 'Type the server name, for example ftp.client.com (no ftp:// in front).';
  if (!/^[A-Za-z0-9_.@+=-]+$/.test(String(l.user || '').trim())) return 'Type the user name (letters, digits and _ . @ + = - only).';
  if (!l.password || String(l.password).length > 200) return 'Type the password.';
  const port = +l.port || DEFAULT_PORT[l.method];
  if (!(port >= 1 && port <= 65535)) return 'The port is a number from 1 to 65535.';
  if (cleanDir(l.dir) === '') return 'The folder may use letters, digits, spaces and . _ - @ + only, with / between folders.';
  return '';
}

export const FINAL_BUILD_STEPS = [
  'Make a new free Supabase project for the client (their own account, or one you keep for them).',
  'Copy the database layout to it (the files in supabase/migrations) and move the published site, the library uploads and anything the client should keep.',
  'Build the site with the new project\'s address and public key, so the client\'s site and studio read and save only their own data.',
  'Add the client as the owner of their studio, and stop updating their copy from Dorma.'
];
