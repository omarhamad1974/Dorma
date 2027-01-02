/* ================= TEAM ROLES · MODEL =================
   Pure helpers for studio roles (no DOM, tested in tests/roles.test.ts). The database enforces the same rules
   (supabase/migrations/0010_team_roles.sql); this copy decides what the studio shows, and explains a refusal
   before a save is even sent. Keep the two in step: AREAS, WORD_KEYS, keyArea and configAreas mirror
   dorma_areas, dorma_word_keys, dorma_key_area and config_areas. */

/** Areas a role can have a level in, in the order the studio shows them. */
export const AREAS = [
  ['words', 'Text and pictures', 'The words and picture choices on pages, sections, pop-ups, flows and site titles'],
  ['pages', 'Pages and outline', 'Add, remove and reorder pages and sections, the menu, carousels and section settings'],
  ['blocks', 'Saved sections, flows, pop-ups and icons', 'Sections kept for reuse, and what buttons open'],
  ['blog', 'Blog', 'Blog posts'],
  ['shop', 'Shop', 'Products, product types, prices and the wish list settings'],
  ['design', 'Design', 'Colours, fonts, logo, animation, site style and site settings'],
  ['library', 'Library', 'Upload, sort and remove pictures, videos and PDFs'],
  ['proposals', 'Presentations', 'Presentations, proposals and offers for clients, and their templates'],
  ['clients', 'Clients and leads', 'Client and lead details, logins for clients'],
  ['costs', 'Print costs and prices', 'The print price calculator: what paper, presses and materials cost you, and your margin'],
  ['dish', 'Dish of the Day', 'The team board: tasks, notes, ideas, files and guest upload links. Alone, it opens only the board'],
  ['social', 'Social', 'Social posts, calendar and video maker. Publish also allows Post now'],
  ['inbox', 'Inbox', 'Messages from the site forms'],
  ['ai', 'AI writing', 'Write with AI and its archive'],
  ['care', 'Site care', 'Health check and backups']
];
export const AREA_IDS = AREAS.map(a => a[0]);
export const LEVELS = [['none', 'None'], ['view', 'View'], ['edit', 'Edit'], ['publish', 'Publish']];
/* Social: Publish = may press Post now (public posts); Edit = prepares them. */
/* Areas whose changes go live with Publish. In the others, Edit already takes effect (they are not part of the site settings). */
export const PUBLISHED_AREAS = new Set(['words', 'pages', 'blocks', 'blog', 'shop', 'design', 'library', 'social']);
const RANK = { none: 0, view: 1, edit: 2, publish: 3 };
export const rank = l => RANK[l] || 0;
export const areaName = id => (AREAS.find(a => a[0] === id) || [id, id])[1];

/** The owner's levels: everything, plus the team. */
export const OWNER_PERMS = Object.fromEntries([...AREA_IDS.map(a => [a, 'publish']), ['team', 'publish']]);
/** A role's levels with anything unknown dropped. */
export function cleanPerms(p) {
  const out = {};
  for (const a of AREA_IDS) { const v = p && p[a]; if (v && RANK[v]) out[a] = v; }
  return out;
}
/** The team board and nothing else: such an account never sees the studio (mirrors board_only_perms, 0032). */
export const boardOnlyPerms = (p) => !!p && rank(p.dish) > 0 && Object.keys(p).every(a => a === 'dish' || !rank(p[a]));
export const can = (perms, area, need) => !!perms && rank(perms[area]) >= rank(need) && rank(need) > 0;

/** Which area each studio tab belongs to. A tab is shown when the account can at least view its area. */
export const PANEL_AREA = {
  outline: 'pages', connections: 'pages', categories: 'library', services: 'pages', pages: 'words', blog: 'blog', proposals: 'proposals', portfolio: 'proposals', clients: 'clients', printCosts: 'costs', wishlists: 'clients', shop: 'shop', catalogues: 'shop', printForms: 'shop',
  import: 'pages', langcheck: 'words', replace: 'words', ai: 'ai', glossary: 'ai', aiArchive: 'ai', inbox: 'inbox', inboxSet: 'design', style: 'design', davinci: 'design', theme: 'design', text: 'design', iconLook: 'design', buttons: 'design', pictures: 'design', carousels: 'design', layout: 'design', cards: 'design', headerMenu: 'design', logo: 'design',
  motion: 'design', needs: 'design', branches: 'design', site: 'design', studioOpts: 'design', bottomBar: 'design', waButton: 'design', blockLib: 'blocks', flows: 'blocks', modals: 'blocks', icons: 'blocks', media: 'library', missing: 'library', stock: 'library', mockups: 'library',
  social: 'social', contentPlan: 'social', socialCal: 'social', socialVideo: 'social', socialTemplates: 'social', socialImage: 'social', socialSaved: 'social', socialSet: 'social', socialQuick: 'social', socialCarousel: 'social', carouselLib: 'social', campaigns: 'social', campaignResults: 'social', pipeline: 'clients', dish: 'dish',
  health: 'care', seo: 'design', deliver: 'team', sites: 'team', backups: 'care', team: 'team', roles: 'team', changelog: 'team'
};
/** On these tabs, an account with only "Text and pictures" sees the words and pictures but not the structure. */
export const WORDS_TABS = new Set(['pages', 'modals', 'flows', 'blockLib']);
export const panelArea = k => PANEL_AREA[k] || 'design';
export function panelLevel(perms, k) {
  const a = panelArea(k);
  if (WORDS_TABS.has(k)) { const other = k === 'pages' ? 'pages' : 'blocks'; return rank(perms && perms[other]) > rank(perms && perms.words) ? perms[other] : (perms && perms.words) || 'none'; }
  return (perms && perms[a]) || 'none';
}
/** True when, on this tab, the account may change words and pictures but not the structure around them. */
export function wordsOnly(perms, k) {
  if (!WORDS_TABS.has(k)) return false;
  const other = k === 'pages' ? 'pages' : 'blocks';
  return can(perms, 'words', 'edit') && !can(perms, other, 'edit');
}

/* ---------- which areas a change touches (mirrors config_areas in SQL) ---------- */
export const WORD_KEYS = new Set(['title', 'eyebrow', 'lede', 'text', 'label', 'detail', 'excerpt', 'body', 'caption', 'bullets', 'quote', 'role', 'footer',
  'hint', 'summary', 'sub', 'subtitle', 'brief', 'kicker', 'alt', 'intro', 'note', 'name', 'en', 'ar',
  'image', 'media', 'cover', 'poster', 'images', 'photo', 'gallery', 'video']);
const empty = c => c == null || c === '' || c === false || (Array.isArray(c) && !c.length) || (typeof c === 'object' && !Array.isArray(c) && !Object.keys(c).length);
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** The value without visitor text and picture choices, and without empty defaults. */
export function stripWords(j, words = true) {
  if (j == null) return null;
  if (Array.isArray(j)) return j.map(x => stripWords(x, words));
  if (typeof j !== 'object') return j;
  const out = {};
  for (const k of Object.keys(j).sort()) {
    if (words && WORD_KEYS.has(k)) continue;
    const c = stripWords(j[k], words);
    if (empty(c)) continue;
    if (k === 'bgfx' && sameJson(c, { type: 'default' })) continue;
    if (k === 'flowUnder' && !c.flowId) continue;
    if (sameJson(c, { align: 'start' }) || sameJson(c, { mode: 'default' })) continue;
    out[k] = c;
  }
  return out;
}
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;
const sameDeep = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
export function keyArea(k) {
  if (k === 'pages') return 'pages';
  if (k === 'modals' || k === 'flows' || k === 'icons' || k === 'blocks') return 'blocks';
  if (k === 'posts') return 'blog';
  if (k === 'products' || k === 'shop' || k === 'catalogues') return 'shop';
  if (['media', 'categories', 'uploads', 'libIgnore', 'libLinks', 'sysTake', 'catMoved', 'stock', 'mockups'].includes(k)) return 'library';
  if (k === 'ai') return 'ai';
  if (k === 'proposalKit') return 'proposals';
  if (k === 'rfqKit') return 'rfq'; // the removed Price requests: the database still has the area, with no tab
  if (k === 'adCarousels') return 'social';
  if (k === 'backups' || k === 'health') return 'care';
  return 'design';
}
/** The areas that differ between two versions of the settings. */
export function configAreas(a, b) {
  const out = [], A = a || {}, B = b || {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (k === 'version' || k === 'contentVersion') continue;
    if (sameDeep(A[k], B[k]) || sameDeep(stripWords(A[k], false), stripWords(B[k], false))) continue;
    let area;
    if (sameDeep(stripWords(A[k]), stripWords(B[k]))) {
      area = ['pages', 'modals', 'flows', 'blocks', 'site'].includes(k) ? 'words' : keyArea(k);
    } else area = keyArea(k);
    if (!out.includes(area)) out.push(area);
  }
  return out;
}
/** Areas in the list this account can't do at the level asked. */
export const missing = (perms, areas, need) => areas.filter(a => !can(perms, a, need));

/** "not allowed: design, pages" from the database, in words. */
export function refusalText(msg) {
  const m = /not allowed( to publish)?: ([a-z, ]+)/i.exec(String(msg || ''));
  if (!m) return '';
  const names = m[2].split(',').map(s => areaName(s.trim())).join(', ');
  return m[1] ? 'Your role can\'t publish changes to ' + names + '. Send them for approval instead.' : 'Your role can\'t change ' + names + '. That change was not saved.';
}

/* ---------- people ---------- */
/** A guest's sign-in works for one of these many days. */
export const GUEST_DAYS = [1, 3, 7, 14, 30, 90];
export const daysOn = (d, now = Date.now()) => new Date(now + d * 864e5).toISOString();
/** A password people can read out and type: three short words of letters and digits, 14+ characters. */
export function makePassword(rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) {
  const a = 'abcdefghjkmnpqrstuvwxyz', d = '23456789';
  const part = n => Array.from({ length: n }, () => a[Math.floor(rand() * a.length)]).join('');
  return part(4) + '-' + Array.from({ length: 4 }, () => d[Math.floor(rand() * d.length)]).join('') + '-' + part(4);
}
export const passwordOk = p => typeof p === 'string' && p.length >= 10 && p.length <= 72;
export const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim());
/* A username instead of an email. Supabase needs an address for every account, so a username is kept as
   <username>@team.invalid: ".invalid" can never receive mail, so nobody can ask for a new password by email.
   The owner sets a new one in Team → People. */
const USER_AT = '@team.invalid';
export const usernameOk = u => /^[a-z0-9][a-z0-9._-]{2,29}$/.test(String(u || '').trim().toLowerCase());
/** What was typed at sign-in (an email or a username) as the account's address. */
export const loginAddress = v => { const s = String(v || '').trim(); return !s || s.includes('@') ? s : s.toLowerCase() + USER_AT; };
/** The account's address as people know it: a username without the hidden ending, an email as it is. */
export const loginName = a => { const s = String(a || ''); return s.endsWith(USER_AT) ? s.slice(0, -USER_AT.length) : s; };
export const isUsername = a => String(a || '').endsWith(USER_AT);
/** A role id from its name: "Sales team" → "sales-team" (unique against the list). */
export function roleId(name, list = []) {
  let b = String(name || 'role').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'role';
  if (!/^[a-z]/.test(b)) b = 'r-' + b;
  if (b.length < 2) b += '-1';
  let id = b, n = 2; while (list.some(r => r.id === id)) id = b + '-' + n++;
  return id;
}
/** One line about a role: "Text and pictures: Publish · Library: Edit · 3 more to view". */
export function roleSummary(perms) {
  const p = cleanPerms(perms), parts = [], views = [];
  for (const [id, name] of AREAS) { const v = p[id]; if (v === 'publish' || v === 'edit') parts.push(name + ': ' + (v === 'publish' ? 'Publish' : 'Edit')); else if (v === 'view') views.push(name); }
  if (views.length) parts.push(views.length === 1 ? views[0] + ': View' : views.length + ' more to view');
  return parts.join(' · ') || 'No access';
}
