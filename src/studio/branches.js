/* ================= COMPANY BRANCHES · MODEL =================
   Site basics → Branches: cfg.branches [{ id, title, what, address, phone, phone2, whatsapp, email, hours, map, zoom, media, hidden }].
   The section "branches" (branchsite.js) shows them; changing a branch changes it everywhere.
   Maps are Google's ordinary free embed (no key, no account). What the editor may paste in `map` (readMap):
   the "Embed a map" code, a Google Maps address, or coordinates. Empty = the pin is found from the written address.
   Pure (no DOM; tested in tests/branches.test.ts). */
import { phoneOk, emailOk } from './contact';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v) => String(v ?? '').trim();
/** One language of a two-language text, falling back to the other. */
const tx = (v, lang = 'en') => (isObj(v) ? str(v[lang]) || str(v[lang === 'ar' ? 'en' : 'ar']) : str(v));

export const BRANCH_BLANK = { title: '', what: '', address: '', phone: '', phone2: '', whatsapp: '', email: '', hours: '', map: '', zoom: 15, media: '', hidden: false };
export const BRANCH_LAYOUTS = [['cards', 'Cards, each with its own map'], ['map', 'A list beside one large map']];
export const MAP_LOOKS = [['', "Google's own colours"], ['grey', 'Greys'], ['match', 'Dark on dark pages']];
export const MAP_HEIGHTS = [['s', 'Low'], ['m', 'Medium'], ['l', 'Tall']];
export const MAP_LOADS = [['auto', 'By itself, when the visitor reaches it'], ['tap', 'Only when the visitor presses “Show the map”']];

/** Every branch complete, with an id of its own. */
export function normalizeBranches(cfg) {
  const seen = new Set();
  cfg.branches = (Array.isArray(cfg.branches) ? cfg.branches : []).filter(isObj);
  cfg.branches.forEach((b, i) => {
    Object.keys(BRANCH_BLANK).forEach((k) => { if (b[k] === undefined || b[k] === null) b[k] = BRANCH_BLANK[k]; });
    let id = str(b.id) || 'branch-' + (i + 1); while (seen.has(id)) id += '-2';
    b.id = id; seen.add(id);
  });
  return cfg;
}

/** The branches visitors see: shown ones with a name or an address; with a section, the ones it picks (none ticked = all). */
export function shownBranches(cfg, sec) {
  const list = ((cfg && cfg.branches) || []).filter((b) => isObj(b) && !b.hidden && (tx(b.title) || tx(b.address)));
  const only = sec && Array.isArray(sec.only) ? sec.only.filter((id) => ((cfg && cfg.branches) || []).some((b) => b && b.id === id)) : [];
  return only.length ? list.filter((b) => only.includes(b.id)) : list;
}

/* ---------- maps ---------- */
const NUM = '(-?\\d{1,3}(?:\\.\\d+)?)';
const pair = (a, b) => { const lat = +a, lng = +b; return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null; };
const asPair = (s) => { const m = new RegExp('^\\(?\\s*' + NUM + '\\s*[,،;\\s]\\s*' + NUM + '\\s*\\)?$').exec(str(s)); return m ? pair(m[1], m[2]) : null; };
const googleHost = (h) => /^(www\.|maps\.)?google\.(com|[a-z]{2,3})(\.[a-z]{2})?$/.test(h);
const SHORT = new Set(['maps.app.goo.gl', 'goo.gl', 'g.co', 'share.google']);
const decode = (s) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };

/**
 * What was pasted in the map box.
 * kind: 'empty' | 'embed' (src is ready to show) | 'point' (lat, lng) | 'place' (q = words to look for)
 *       | 'short' (a phone's share link: opens the place, but can't be shown inside a page) | 'bad'
 * @returns {{ kind: string, src?: string, lat?: number, lng?: number, q?: string, url?: string }}
 */
export function readMap(v) {
  let s = str(v); if (!s) return { kind: 'empty' };
  const p = asPair(s); if (p) return { kind: 'point', ...p };
  const code = /<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i.exec(s); if (code) s = code[1].replace(/&amp;/g, '&');
  const at = /https?:\/\/\S+/i.exec(s); if (!at) return { kind: 'bad' }; // a shared text may hold the name first, then the link
  let u; try { u = new URL(at[0]); } catch { return { kind: 'bad' }; }
  u.protocol = 'https:';
  if (SHORT.has(u.hostname)) return { kind: 'short', url: u.href };
  if (!googleHost(u.hostname) || !(u.pathname.startsWith('/maps') || u.hostname.startsWith('maps.'))) return { kind: 'bad' };
  if (/^\/maps(\/d)?\/embed/.test(u.pathname)) return /^\/maps\/embed\/v1/.test(u.pathname) ? { kind: 'bad' } : { kind: 'embed', src: u.href }; // v1 is the one that needs a key
  const all = u.pathname + u.search + u.hash;
  const pin = new RegExp('!3d' + NUM + '!4d' + NUM).exec(all); // the pin itself; "@…" is only the middle of the screen
  const pt = pin && pair(pin[1], pin[2]); if (pt) return { kind: 'point', ...pt, url: u.href };
  const q = str(u.searchParams.get('q') || u.searchParams.get('query') || u.searchParams.get('destination'));
  if (q) { const qp = asPair(q); return qp ? { kind: 'point', ...qp, url: u.href } : { kind: 'place', q, url: u.href }; }
  const place = /\/maps\/(?:place|search)\/([^/@?]+)/.exec(u.pathname);
  if (place) { const w = decode(place[1]), wp = asPair(w); return wp ? { kind: 'point', ...wp, url: u.href } : { kind: 'place', q: w, url: u.href }; }
  const mid = new RegExp('@' + NUM + ',' + NUM).exec(all), m = mid && pair(mid[1], mid[2]);
  return m ? { kind: 'point', ...m, url: u.href } : { kind: 'bad' };
}

const oneLine = (s) => s.replace(/<[^>]*>|\*+/g, ' ').replace(/\s*[\r\n]+\s*/g, ', ').replace(/\s+/g, ' ').trim();
/** The words Google looks for when there is no exact pin: the English address first (it is found more reliably). */
export const addressLine = (b, lang = 'en') => oneLine(tx(b && b.address, lang));
const target = (b) => { const m = readMap(b && b.map); return m.kind === 'point' ? m.lat + ',' + m.lng : m.kind === 'place' ? m.q : str(b && b.pin) || addressLine(b); };
/** Before the settings become one language: keeps the address the pin is found from, so the Arabic page points at the same spot. */
export const pinBranches = (cfg) => (Array.isArray(cfg && cfg.branches) && cfg.branches.length ? { ...cfg, branches: cfg.branches.map((b) => (isObj(b) ? { ...b, pin: str(b.pin) || addressLine(b) } : b)) } : cfg);

/** Address of the map to show inside the page, or '' when there is nothing to point at. */
export function mapSrc(b, lang = 'en') {
  const m = readMap(b && b.map); if (m.kind === 'embed') return m.src || '';
  const q = target(b); if (!q) return '';
  const z = Math.max(3, Math.min(20, Math.round(+(b && b.zoom)) || 15));
  return 'https://www.google.com/maps?q=' + encodeURIComponent(q) + '&z=' + z + '&hl=' + (lang === 'ar' ? 'ar' : 'en') + '&output=embed';
}
/** Link for "Directions" (opens the visitor's own maps app or Google Maps), or ''. */
export function directionsHref(b) {
  const m = readMap(b && b.map); if (m.kind === 'short') return m.url || '';
  const q = target(b); if (q) return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q);
  const c = m.kind === 'embed' && new RegExp('!2d' + NUM + '!3d' + NUM).exec(m.src), p = c && pair(c[2], c[1]); // an embed code writes longitude first
  return p ? 'https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lng : '';
}

/* ---------- studio ---------- */
/** What the studio says under the map box: [ok, words]. @returns {[boolean, string]} */
export function mapNote(b) {
  const m = readMap(b && b.map), has = !!addressLine(b);
  if (m.kind === 'embed') return [true, 'Google’s own map code: the map shows exactly what you chose there.'];
  if (m.kind === 'point') return [true, 'Exact spot: ' + m.lat + ', ' + m.lng + '.'];
  if (m.kind === 'place') return [true, 'The map looks for “' + m.q + '”.'];
  if (m.kind === 'short') return has ? [true, 'This short link is used for the Directions button. The map finds the pin from the address above, so check it in the preview.'] : [false, 'Google doesn’t let a short link show inside a page. Write the address above, or paste the coordinates or the “Embed a map” code.'];
  if (m.kind === 'bad') return [false, 'This isn’t a Google Maps link, map code or coordinates.' + (has ? ' The map uses the address above.' : '')];
  return has ? [true, 'Empty: the pin is found from the address above. Check it in the preview.'] : [false, 'No address yet, so there is no map.'];
}
/** What to look at on one branch (words for the studio). */
export function branchIssues(b) {
  const out = [];
  if (!tx(b.title)) out.push('It has no name.');
  if (!tx(b.address)) out.push('It has no address.');
  if (!mapNote(b)[0] && (tx(b.address) || str(b.map))) out.push(mapNote(b)[1]);
  [['phone', 'phone number'], ['phone2', 'second phone number'], ['whatsapp', 'WhatsApp number']].forEach(([k, l]) => { if (str(b[k]) && !phoneOk(b[k])) out.push('The ' + l + ' looks too short.'); });
  if (str(b.email) && !emailOk(b.email)) out.push('The email address doesn’t look right.');
  return out;
}

/** The branches as schema.org places, for search engines (seo.js jsonLd). */
export function branchPlaces(cfg, lang = 'en') {
  return shownBranches(cfg).filter((b) => addressLine(b)).map((b) => {
    const m = readMap(b.map), o = { '@type': 'Place', name: oneLine(tx(b.title, lang)) || addressLine(b, lang), address: addressLine(b, lang) };
    if (phoneOk(b.phone)) o.telephone = str(b.phone);
    if (m.kind === 'point') o.geo = { '@type': 'GeoCoordinates', latitude: m.lat, longitude: m.lng };
    const d = directionsHref(b); if (d) o.hasMap = d;
    return o;
  });
}
