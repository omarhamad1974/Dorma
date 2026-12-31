/* ================= PORTFOLIO PDF · WHITE LABEL (pure) =================
   A PDF another agency sends to its own client: p.white = { on, plain, name, logo, logoSrc, logoBg, checked }.
   While it is on, everything is made from guest(cfg, p): a copy of the settings without the company's name, contacts, branches,
   web address, About text, client logos and letters. A sentence that names the company is left out, never rewritten.
   What somebody types by hand is not touched: leaks() finds the company in it, and in the partner's own details.
   checked = the photos somebody looked at (photoMark); it no longer counts when the photos change.
   Tested in tests/portfoliopurpose.test.ts. */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const T = (en = '', ar = '') => ({ en, ar });
const txOf = (v) => (isObj(v) ? T(String(v.en || ''), String(v.ar || '')) : T(typeof v === 'string' ? v : ''));
export const WHITE = () => ({ on: false, plain: false, name: T(), logo: '', logoSrc: '', logoBg: 'none', checked: '' });
export function normalizeWhite(v) {
  const w = isObj(v) ? v : {}, s = (k) => (typeof w[k] === 'string' ? w[k] : '');
  return { on: w.on === true, plain: w.plain === true, name: txOf(w.name), logo: s('logo'), logoSrc: s('logoSrc'), logoBg: s('logoBg') === 'white' ? 'white' : 'none', checked: s('checked') };
}
export const isWhite = (p) => !!(p && p.white && p.white.on);

/* ---------- finding the company in a text ---------- */
const fold = (s) => String(s || '').toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا');
const COMMON = new Set('the and print printing press advertising design designs studio agency company group media creative production productions digital sign signs shop house al el شركه شركة مطبعة مطابع وكالة مجموعة مؤسسة'.split(' ').map(fold));
/** Words that give the company away: its names, the first word of each name, its web address and email; and its numbers. */
export function companyWords(cfg) {
  if (cfg && cfg[GUEST]) return cfg[GUEST];
  const site = (cfg && cfg.site) || {}, c = site.contact || {}, names = [], words = new Set(), nums = new Set();
  [site.brand, ...((cfg && cfg.branches) || []).filter(Boolean).map((b) => b.what)].forEach((v) => { const t = txOf(v); names.push(t.en, t.ar); });
  names.map((n) => fold(n).trim()).filter((n) => n.length > 2).forEach((n) => { if (!COMMON.has(n)) words.add(n); const first = n.split(/\s+/)[0]; if (first.length >= 4 && !COMMON.has(first)) words.add(first); });
  const web = String((site.seo || {}).siteUrl || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); if (web) words.add(fold(web));
  const phones = [c.phone, c.whatsapp, ...((cfg && cfg.branches) || []).filter(Boolean).flatMap((b) => [b.phone, b.phone2, b.whatsapp])], mails = [c.email, ...((cfg && cfg.branches) || []).filter(Boolean).map((b) => b.email)];
  mails.filter(Boolean).forEach((m) => words.add(fold(m)));
  phones.map((x) => String(x || '').replace(/\D/g, '')).filter((d) => d.length >= 7).forEach((d) => nums.add(d.slice(-9)));
  return { words: [...words], nums: [...nums] };
}
/** The company word found in a text, or ''. */
export function findCompany(text, k) {
  const s = fold(text), w = k.words.find((x) => s.includes(x)); if (w) return w;
  const d = s.replace(/[\s().+-]/g, ''); return k.nums.find((n) => d.includes(n)) || '';
}
/** A text without the sentences that name the company. */
export function withoutCompany(text, k) {
  if (!text || !findCompany(text, k)) return text || '';
  return String(text).split('\n').map((l) => (findCompany(l, k) ? (l.match(/[^.!?؟]+(?:[.!?؟]+(?=\s|$)|[.!?؟]+|$)\s*/g) || []).reduce((out, x) => { const last = out[out.length - 1]; // "3.5" and web addresses are not the end of a sentence
    if (last && !/\s$/.test(last)) out[out.length - 1] += x; else out.push(x); return out; }, []).filter((x) => !findCompany(x, k)).join('').trim() : l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/* ---------- the settings a white label PDF is made from ---------- */
const GUEST = Symbol('guest');
export function guest(cfg, p) {
  if (!isWhite(p) || !cfg || cfg[GUEST]) return cfg;
  const k = companyWords(cfg), tx = (v) => { const t = txOf(v); return T(withoutCompany(t.en, k), withoutCompany(t.ar, k)); };
  const bad = (v) => { const t = txOf(v); return !!(findCompany(t.en, k) || findCompany(t.ar, k)); };
  const fix = (o, keys) => { const hit = keys.filter((x) => o[x] && bad(o[x])); return hit.length ? { ...o, ...Object.fromEntries(hit.map((x) => [x, tx(o[x])])) } : o; };
  const kit = cfg.proposalKit || {};
  return { ...cfg, [GUEST]: k, site: { brand: p.white.plain ? T() : p.white.name, contact: {}, seo: {} }, branches: [], pages: [],
    categories: (cfg.categories || []).map((c) => (c ? fix(c, ['label', 'text', 'desc', 'short']) : c)),
    media: (cfg.media || []).filter((m) => !(m && m.watermark)).map((m) => (m ? fix(m, ['title', 'caption']) : m)), // copies with the company's logo on them stay out
    proposalKit: kit };
}
/** Pages a white label PDF leaves out unless they were written by hand. */
export const notForGuests = (u, own) => u.kind === 'clients' || u.kind === 'thanks' || (u.kind === 'about' && !own);

/* ---------- checking it ---------- */
/** Every place that still names the company: [{ page, unit, word, text }]. `cfg` = the real settings. */
export function leaks(cfg, pages, extra = []) {
  const k = companyWords(cfg), out = [], see = (v, page, unit) => {
    if (typeof v === 'string') { const w = findCompany(v, k); if (w) out.push({ page, unit, word: w, text: v }); } else if (Array.isArray(v)) v.forEach((x) => see(x, page, unit)); };
  pages.forEach((x) => { see([x.title, x.text, x.above, x.brand, ...(x.subs || []), ...(x.items || []).flatMap((i) => [i.title, i.text, i.what]), ...(x.stats || []).flatMap((s) => [s.value, s.label]), ...(x.caps || [])], x.no, x.unit);
    if (x.contact) see([...Object.values(x.contact).flatMap((v) => (isObj(v) ? [v.en, v.ar] : v))].filter((v) => typeof v === 'string'), x.no, x.unit); });
  extra.forEach((v) => see(v, 1, 'cover'));
  return out.filter((a, i) => out.findIndex((b) => b.page === a.page && b.text === a.text) === i);
}
/** The photos of the PDF as one word, to know whether they are still the ones somebody checked. */
export const photoMark = (placed) => [...new Set(placed.map((q) => q.m && !q.m.still && q.m.id).filter(Boolean))].sort().join(' ');
