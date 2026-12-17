/* ================= CAMPAIGN TAGS (ChatGPT brief C09) =================
   A link to the site with ?c=<tag> (for example https://…/?c=spring-signs#home) says which campaign brought a visitor.
   The site counts one visit per browser session and tag (count_visit(), 0026_sales_pipeline.sql), remembers the tag
   for 30 days in this browser only (no cookie, nothing personal), and a message or wish list sent later carries it
   (send_tagged()). Social → Campaign results shows visits, messages, wish lists and deals per tag.
   Pure helpers (no DOM except what is passed in). Tested in tests/campaigntags.test.ts. */

export const TAG_PARAM = 'c';
export const TAG_DAYS = 30;
const TAG_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;

/** A tag as the database accepts it: lower case letters, numbers and dashes, at most 40. '' when nothing is left. */
export function cleanTag(v) {
  const t = String(v || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  return TAG_RE.test(t) ? t : '';
}
export const isTag = (t) => TAG_RE.test(String(t || ''));

/** The tag in an address (?c=…), cleaned; '' when there is none. */
export function tagFromUrl(href) {
  try { return cleanTag(new URL(href).searchParams.get(TAG_PARAM) || ''); } catch { return ''; }
}
/** The same address without ?c=… (what the browser shows once the tag is taken). */
export function withoutTag(href) {
  try { const u = new URL(href); u.searchParams.delete(TAG_PARAM); return u.pathname + u.search + u.hash; } catch { return href; }
}
/**
 * A link to share: the site's address with ?c=<tag> and the page (#id). site = another site's id (kept as ?site=).
 * network adds a short ending so each network counts on its own: spring-signs-ig.
 */
export function tagLink(base, { page = '', tag = '', network = '', site = '' } = {}) {
  const t = cleanTag([tag, NETWORK_END[network] || ''].filter(Boolean).join('-'));
  let u; try { u = new URL(base); } catch { return ''; }
  u.hash = '';
  if (site) u.searchParams.set('site', site);
  if (t) u.searchParams.set(TAG_PARAM, t);
  return u.toString().replace(/\?$/, '') + (page && page !== 'home' ? '#' + page : '');
}
export const NETWORKS = [['', 'Any (one tag)'], ['linkedin', 'LinkedIn'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['email', 'Email'], ['print', 'Printed (QR code)']];
const NETWORK_END = { linkedin: 'li', facebook: 'fb', instagram: 'ig', whatsapp: 'wa', email: 'em', print: 'qr' };
/** The tag without a network ending (spring-signs-ig → spring-signs), to add the networks of one campaign together. */
export function baseTag(t) {
  const ends = Object.values(NETWORK_END).join('|');
  return String(t || '').replace(new RegExp('-(' + ends + ')$'), '');
}

/** The remembered tag, if it is younger than TAG_DAYS. store = { get(k), set(k,v) } (localStorage in the browser). */
export function currentTag(store, now = Date.now()) {
  try {
    const v = JSON.parse(store.get('dorma.cmp') || 'null');
    if (!v || !isTag(v.tag) || !(now - Number(v.at) < TAG_DAYS * 864e5)) return '';
    return v.tag;
  } catch { return ''; }
}
export function rememberTag(store, tag, now = Date.now()) {
  if (!isTag(tag)) return false;
  try { store.set('dorma.cmp', JSON.stringify({ tag, at: now })); return true; } catch { return false; }
}

/**
 * Rows for the results table: the database's rows ({tag, visits, messages, wishlists, deals, won}) with the campaign's
 * name when a campaign in the studio uses the tag, and a total row. group = add each network's ending to its campaign.
 */
export function resultRows(rows, campaigns = [], { group = false } = {}) {
  const names = new Map((campaigns || []).filter((c) => c && c.tag).map((c) => [c.tag, c.name || c.tag]));
  const map = new Map();
  const KEYS = ['visits', 'messages', 'wishlists', 'deals', 'won'];
  (rows || []).forEach((r) => {
    if (!r || !isTag(r.tag)) return;
    const tag = group ? baseTag(r.tag) : r.tag;
    const o = map.get(tag) || { tag, name: names.get(tag) || names.get(baseTag(tag)) || '', visits: 0, messages: 0, wishlists: 0, deals: 0, won: 0 };
    KEYS.forEach((k) => { o[k] += Number(r[k]) || 0; });
    map.set(tag, o);
  });
  const list = [...map.values()].map((o) => ({ ...o, rate: o.visits ? Math.round(((o.messages + o.wishlists) / o.visits) * 1000) / 10 : null }))
    .sort((a, b) => b.visits - a.visits || b.messages - a.messages || a.tag.localeCompare(b.tag));
  const total = KEYS.reduce((t, k) => ({ ...t, [k]: list.reduce((s, o) => s + o[k], 0) }), { tag: '', name: 'All tags' });
  total.rate = total.visits ? Math.round(((total.messages + total.wishlists) / total.visits) * 1000) / 10 : null;
  return { rows: list, total };
}

/** The days for a range: 7, 30, 90 or 365 days up to today (UTC dates as YYYY-MM-DD). */
export function rangeDays(days, now = new Date()) {
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const from = new Date(to.getTime() - (Math.max(1, days) - 1) * 864e5);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}
