/* ================= SERVICE REFERENCES FOR AI WRITING (pure) =================
   Each service in the services tree (cfg.categories) can carry a writing reference, c.ref:
     { num: "1.1", brief: "what to write about it", briefAr: "", links: [{ url, label }], notes: "editorial notes, never published" }
   and the site keeps the house rules for service copy in cfg.ai.svcRefs { on, rules, title, intro, loose: [entries not linked yet] }.
   The editor brings them in from a Markdown file (## company › ### 1 group › #### 1.1 service, "English | العربية" in the heading,
   a paragraph for the brief, "- [label](url)" for links, "Notes: …" for editorial notes) and gets the same file back out.
   Every AI writer in the studio (Write with AI, Fill missing content) adds the reference of the service it is writing about:
   the service of the section/page/pop-up being edited, else the services named in the text. */
import { foldText } from './searchtext.js';
import { catChain, isServiceCat, shownCategories, labelOf } from './libcats.js';
import { offCategories } from './serviceoff.js';
import { textLengths } from './ailengths.js';

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const str = (v) => (typeof v === 'string' ? v : '');
const tx = (v, l) => (typeof v === 'string' ? (l === 'en' ? v : '') : isObj(v) ? str(v[l]) : '');
const AR = /[؀-ۿ]/;
/** Arabic line or English one? By the most letters: Arabic lines often hold words such as "UV DTF". */
const mostlyArabic = (t) => (t.match(/[؀-ۿ]/g) || []).length > (t.match(/[a-z]/gi) || []).length;
export const MAX_LINKS = 6;
export const MAX_PROMPT = 3500;

/* ---------- the record ---------- */
/** A clean reference (or null when it holds nothing). */
export function cleanRef(r) {
  if (!isObj(r)) return null;
  const links = (Array.isArray(r.links) ? r.links : []).filter(isObj).map((l) => ({ url: str(l.url).trim(), label: str(l.label).trim() }))
    .filter((l) => /^https?:\/\/\S+$/i.test(l.url)).slice(0, MAX_LINKS);
  const out = { num: str(r.num).trim(), brief: str(r.brief).trim(), briefAr: str(r.briefAr).trim(), links, notes: str(r.notes).trim() };
  if (r.off === true) out.off = true;
  return out.brief || out.briefAr || out.links.length || out.notes ? out : null;
}
export const hasRef = (c) => !!(c && cleanRef(c.ref));
/** The site settings with every gap filled. */
export function refSettings(cfg) {
  const s = isObj(cfg && cfg.ai) && isObj(cfg.ai.svcRefs) ? cfg.ai.svcRefs : {};
  return { on: s.on !== false, links: s.links !== false, rules: str(s.rules), title: str(s.title), intro: str(s.intro),
    loose: Array.isArray(s.loose) ? s.loose.filter(isObj) : [] };
}

/* ---------- reading the Markdown file ---------- */
const LINK = /\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/;
/** "1.1 Graphic design & identity | تصميم الجرافيكس والهوية" → { num, en, ar } */
export function splitHeading(t) {
  let s = String(t || '').trim(), num = '';
  const m = s.match(/^(\d+(?:\.\d+)*)[.)]?\s+(.*)$/); if (m) { num = m[1]; s = m[2]; }
  const parts = s.split(/\s+[|｜]\s+/);
  let en = parts[0] || '', ar = parts.slice(1).join(' | ');
  if (!ar && AR.test(en) && !/[a-z]/i.test(en)) { ar = en; en = ''; }
  return { num, en: en.trim(), ar: ar.trim() };
}
/**
 * The file as { title, intro, rules, entries[{ level, num, en, ar, brief, briefAr, links, notes }] }.
 * level 0 = company (##), 1 = service group (###), 2 = service (####). A heading without "|" or a number
 * at level ## ("How to use this file") holds the house rules.
 */
export function parseRefs(md) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
  const out = { title: '', intro: '', rules: '', entries: [] };
  let cur = null, mode = 'intro';
  const intro = [], rules = [];
  const text = (e, line) => {
    const t = line.trim(); if (!t) return;
    const nm = t.match(/^(?:>\s*)?(?:\*\*)?(?:notes?|editorial notes?|ملاحظات)(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*(.*)$/i);
    if (nm) { e.notes = (e.notes ? e.notes + '\n' : '') + nm[1]; e._n = true; return; }
    if (/^>\s?/.test(t) && e._n) { e.notes += '\n' + t.replace(/^>\s?/, ''); return; }
    const lm = t.match(/^[-*+]\s+(.*)$/);
    if (lm) {
      const k = lm[1].match(LINK);
      if (k) { e.links.push({ url: k[2], label: k[1].trim() }); return; }
      const bare = lm[1].match(/^<?(https?:\/\/\S+?)>?$/);
      if (bare) { e.links.push({ url: bare[1], label: '' }); return; }
      e.notes = (e.notes ? e.notes + '\n' : '') + '- ' + lm[1]; e._n = true; return;
    }
    e._n = false;
    const k = mostlyArabic(t) ? 'briefAr' : 'brief';
    e[k] = e[k] ? e[k] + ' ' + t : t;
  };
  for (const raw of lines) {
    const hm = raw.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (hm) {
      const n = hm[1].length, t = hm[2];
      if (n === 1) { out.title = t; mode = 'intro'; cur = null; continue; }
      const sp = splitHeading(t);
      if (n === 2 && !sp.num && !sp.ar) { mode = 'rules'; cur = null; continue; }
      mode = 'entry';
      cur = { level: Math.min(2, n - 2), num: sp.num, en: sp.en, ar: sp.ar, brief: '', briefAr: '', links: [], notes: '' };
      out.entries.push(cur); continue;
    }
    if (mode === 'intro') { if (raw.trim()) intro.push(raw.trim()); }
    else if (mode === 'rules') rules.push(raw);
    else if (cur) text(cur, raw);
  }
  out.intro = intro.join('\n');
  out.rules = rules.join('\n').replace(/^\n+|\n+$/g, '');
  out.entries.forEach((e) => { delete e._n; e.notes = e.notes.trim(); });
  return out;
}

/* ---------- matching entries to the services tree ---------- */
const STOP = new Set(['and', 'the', 'of', 'for', 'a', 'an', 'و', 'في', 'من', 'خدمات', 'services', 'service']);
const words = (s) => foldText(String(s || '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}\s]/gu, ' ')).split(' ').filter((w) => w && !STOP.has(w));
const same = (a, b) => { const x = words(a).join(' '), y = words(b).join(' '); return !!x && x === y; };
function overlap(a, b) {
  const A = new Set(words(a)), B = new Set(words(b)); if (!A.size || !B.size) return 0;
  let n = 0; A.forEach((w) => { if (B.has(w)) n++; });
  return n / Math.max(A.size, B.size);
}
/** Service categories that can hold a reference, in tree order. */
/** Library folders that have a writing reference (an event, the office). */
export const foldersWithRef = (cfg) => shownCategories(cfg, '', { all: true }).filter((c) => !isServiceCat(cfg, c.id) && hasRef(c));
export function serviceCats(cfg) { return shownCategories(cfg, '', { all: true }).filter((c) => isServiceCat(cfg, c.id)); }
const depthOf = (cfg, c) => Math.max(0, catChain(cfg, c.id).length - 1);

/**
 * Finds the service for each entry: the one that already carries its number from an earlier import,
 * then the same English or Arabic name (forgiving: case, "&", Arabic letter forms), then a close name at the same level.
 * Returns [{ entry, id, how: 'num'|'en'|'ar'|'close'|'' }]; each service is used once.
 */
export function matchEntries(cfg, entries) {
  const cats = serviceCats(cfg), used = new Set();
  const ar = (c) => tx(c.label, 'ar'), en = (c) => labelOf(c);
  const out = entries.map((entry) => ({ entry, id: '', how: '' }));
  const pass = (how, test) => out.forEach((m) => {
    if (m.id) return;
    const hits = cats.filter((c) => !used.has(c.id) && test(c, m.entry));
    const lv = hits.filter((c) => depthOf(cfg, c) === m.entry.level);
    const c = (lv.length ? lv : hits)[0];
    if (c) { m.id = c.id; m.how = how; used.add(c.id); }
  });
  pass('num', (c, e) => !!e.num && cleanRef(c.ref)?.num === e.num && (same(en(c), e.en) || same(ar(c), e.ar) || overlap(en(c), e.en) >= 0.5));
  pass('en', (c, e) => !!e.en && same(en(c), e.en));
  pass('ar', (c, e) => !!e.ar && same(ar(c), e.ar));
  pass('close', (c, e) => depthOf(cfg, c) === e.level && (overlap(en(c), e.en) >= 0.6 || (!!e.ar && overlap(ar(c), e.ar) >= 0.67)));
  return out;
}

/**
 * Brings a parsed file in. Matched entries become (or replace) their service's c.ref; unmatched ones wait in
 * cfg.ai.svcRefs.loose for the editor to link. The file's house rules, title and intro replace the saved ones
 * when the file has them. Returns { linked, loose, undo } where undo() puts everything back.
 */
export function applyImport(cfg, parsed, matches) {
  const before = { refs: new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c.ref])), set: cfg.ai && cfg.ai.svcRefs };
  cfg.ai = isObj(cfg.ai) ? cfg.ai : {};
  const s = isObj(cfg.ai.svcRefs) ? { ...cfg.ai.svcRefs } : { on: true };
  if (parsed.rules) s.rules = parsed.rules;
  if (parsed.title) s.title = parsed.title;
  if (parsed.intro) s.intro = parsed.intro;
  const byId = new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c]));
  const loose = []; let linked = 0;
  matches.forEach(({ entry, id }) => {
    const ref = cleanRef(entry), c = id && byId.get(id);
    if (c) { if (ref) c.ref = ref; else delete c.ref; linked++; }
    else if (ref || entry.en || entry.ar) loose.push(looseOf(entry));
  });
  const kept = (Array.isArray(s.loose) ? s.loose : []).filter((l) => !loose.some((x) => sameEntry(x, l)) && !matches.some((m) => m.id && sameEntry(m.entry, l)));
  s.loose = [...kept, ...loose];
  cfg.ai.svcRefs = s;
  const undo = () => {
    (cfg.categories || []).forEach((c) => { if (!isObj(c)) return; const r = before.refs.get(c.id); if (r === undefined) delete c.ref; else c.ref = r; });
    if (before.set === undefined) delete cfg.ai.svcRefs; else cfg.ai.svcRefs = before.set;
  };
  return { linked, loose: loose.length, undo };
}
const looseOf = (e) => ({ level: e.level || 0, num: str(e.num), en: str(e.en), ar: str(e.ar), ...(cleanRef(e) || { brief: '', briefAr: '', links: [], notes: '' }) });
const sameEntry = (a, b) => (a.en && same(a.en, b.en)) || (a.ar && same(a.ar, b.ar));

/** Links a waiting entry to a service (moving it out of the waiting list). */
export function linkLoose(cfg, i, id) {
  const s = cfg.ai && cfg.ai.svcRefs, l = s && Array.isArray(s.loose) ? s.loose[i] : null;
  const c = (cfg.categories || []).find((x) => isObj(x) && x.id === id);
  if (!l || !c) return false;
  const ref = cleanRef(l); if (ref) c.ref = ref; else delete c.ref;
  s.loose.splice(i, 1);
  return true;
}

/* ---------- writing the Markdown file back out ---------- */
const head = (n, num, en, ar) => '#'.repeat(n) + ' ' + [num, [en, ar].filter(Boolean).join(' | ')].filter(Boolean).join(' ');
function block(ref) {
  const out = [];
  if (ref.brief) out.push('', ref.brief);
  if (ref.briefAr) out.push('', ref.briefAr);
  if (ref.links.length) { out.push(''); ref.links.forEach((l) => out.push(`- [${l.label || hostOf(l.url)}](${l.url})`)); }
  if (ref.notes) out.push('', 'Notes: ' + ref.notes.split('\n').join('\n> '));
  return out;
}
export const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

/** The whole services tree with its references, as a Markdown file in the same shape it is read from. */
export function exportRefs(cfg) {
  const s = refSettings(cfg), cats = serviceCats(cfg);
  const nSvc = cats.filter((c) => depthOf(cfg, c) === 2).length, nGrp = cats.filter((c) => depthOf(cfg, c) === 1).length;
  const nLinks = cats.reduce((n, c) => n + (cleanRef(c.ref)?.links.length || 0), 0);
  const out = ['# ' + (s.title || 'Service references'), ''];
  out.push(s.intro || `${nGrp} categories · ${nSvc} services · ${nLinks} links`);
  if (s.rules) out.push('', '## How to use this file', '', s.rules);
  const auto = { g: 0, s: {} };
  cats.forEach((c) => {
    const d = depthOf(cfg, c), ref = cleanRef(c.ref) || { num: '', brief: '', briefAr: '', links: [], notes: '' };
    let num = ref.num;
    if (!num && d === 1) num = String(++auto.g);
    if (!num && d === 2) { const p = (cats.find((x) => x.id === c.parent) || {}); const pn = cleanRef(p.ref)?.num || '0'; auto.s[pn] = (auto.s[pn] || 0) + 1; num = pn + '.' + auto.s[pn]; }
    if (d === 1 && /^\d+$/.test(ref.num)) auto.g = Math.max(auto.g, +ref.num);
    out.push('', head(d + 2, d ? num : '', labelOf(c), tx(c.label, 'ar')), ...block(ref));
  });
  if (s.loose.length) {
    out.push('', '## Not linked to a service yet | لم تُربط بخدمة بعد');
    s.loose.forEach((l) => out.push('', head(4, l.num, l.en, l.ar), ...block(cleanRef(l) || { brief: '', briefAr: '', links: [], notes: '' })));
  }
  return out.join('\n') + '\n';
}

/* ---------- what the AI gets ---------- */
/** The category of the thing that holds `obj` (a section, a slide, an item…): the deepest one on the way down, else its page's. */
export function categoryOf(cfg, obj) {
  if (!obj || !cfg) return '';
  if ((cfg.categories || []).includes(obj)) return obj.id || '';
  const pageCat = (p) => (p && typeof p.category === 'string' && p.category) || ((cfg.categories || []).find((c) => isObj(c) && c.page && p && c.page === p.id) || {}).id || '';
  const seen = new Set();
  const walk = (node, cat) => {
    if (!node || typeof node !== 'object' || seen.has(node)) return null;
    seen.add(node);
    const here = isObj(node) && typeof node.category === 'string' && node.category ? node.category : cat;
    if (node === obj) return here || '';
    for (const v of Object.values(node)) { const r = walk(v, here); if (r != null) return r; }
    return null;
  };
  for (const c of cfg.categories || []) { if (isObj(c)) { const r = walk(c, c.id); if (r != null) return r; } }
  for (const p of [...(cfg.pages || []), ...(cfg.modals || [])]) { const r = walk(p, pageCat(p)); if (r != null) return r; }
  for (const k of ['carousels', 'flows', 'posts']) { const r = walk(cfg[k], ''); if (r != null) return r; }
  return '';
}

/** Services named in a text (English or Arabic name, forgiving), most specific first. */
export function servicesNamed(cfg, text) {
  const t = ' ' + words(text).join(' ') + ' ';
  if (t.trim() === '') return [];
  return serviceCats(cfg).filter((c) => [labelOf(c), tx(c.label, 'ar')].some((n) => { const w = words(n).join(' '); return w.length > 2 && t.includes(' ' + w + ' '); }))
    .sort((a, b) => depthOf(cfg, b) - depthOf(cfg, a));
}

/**
 * The services to use for one request: the one picked (or the one the box belongs to), else those named in the text.
 * Each comes with the parents above it that have a reference. Returns the chosen ids, most specific first.
 */
export function refsToUse(cfg, { pick = '', cat = '', text = '' } = {}) {
  if (!refSettings(cfg).on || pick === 'none') return [];
  const start = pick ? [pick] : cat && (isServiceCat(cfg, cat) || (cfg.categories || []).some((c) => isObj(c) && c.id === cat && hasRef(c))) ? [cat] : servicesNamed(cfg, text).slice(0, 2).map((c) => c.id);
  const out = [];
  start.forEach((id) => catChain(cfg, id).forEach((c) => { if (!out.includes(c.id) && hasRef(c) && !cleanRef(c.ref).off) out.push(c.id); }));
  return out.slice(0, 4);
}

/** The block for the AI's rules, and the reference links to read (the service's own first). */
export function refPrompt(cfg, ids, { maxLinks = 3 } = {}) {
  const s = refSettings(cfg); if (!ids.length) return { text: '', urls: [], names: [] };
  const byId = new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c]));
  const parts = [], urls = [], names = [];
  ids.forEach((id, i) => {
    const c = byId.get(id), r = c && cleanRef(c.ref); if (!r) return;
    const name = [labelOf(c), tx(c.label, 'ar')].filter(Boolean).join(' | ');
    names.push(labelOf(c) || tx(c.label, 'ar'));
    const up = catChain(cfg, id).slice(1).map((x) => labelOf(x)).filter(Boolean).reverse().join(' › ');
    parts.push(`${i ? 'Related' : 'Service'}: ${r.num ? r.num + ' ' : ''}${name}${up ? ' (part of ' + up + ')' : ''}`);
    if (r.brief) parts.push('Writing brief: ' + r.brief);
    if (r.briefAr) parts.push('Writing brief (Arabic): ' + r.briefAr);
    if (r.notes) parts.push('Editorial notes (for you only; never publish them): ' + r.notes);
    if (r.links.length) parts.push('Reference links: ' + r.links.map((l) => l.url).join(' '));
    if (s.links) r.links.forEach((l) => { if (!urls.includes(l.url)) urls.push(l.url); });
    parts.push('');
  });
  if (!parts.length) return { text: '', urls: [], names: [] };
  let text = (s.rules ? 'House rules for service copy:\n' + s.rules.trim() + '\n\n' : '') + parts.join('\n').trim();
  if (text.length > MAX_PROMPT) text = text.slice(0, MAX_PROMPT) + ' …';
  /* the service's own links first, then its group's, up to maxLinks pages */
  return { text, urls: urls.slice(0, maxLinks), names };
}

/**
 * Which services have a reference, in tree order: [{ id, state, brief, links, notes, unused, from, hidden }].
 * state: 'none' (nothing written), 'part' (no brief or no links), 'full'. from: the service above it whose reference the AI
 * uses meanwhile. hidden: Hidden for now (itself or a level above), so it isn't counted as missing.
 */
export function refStatus(cfg) {
  const off = offCategories(cfg);
  return serviceCats(cfg).map((c) => {
    const r = cleanRef(c.ref), brief = !!(r && (r.brief || r.briefAr)), links = r ? r.links.length : 0;
    const up = r ? null : catChain(cfg, c.id).slice(1).find((x) => hasRef(x) && !cleanRef(x.ref).off);
    return { id: c.id, state: !r ? 'none' : brief && links ? 'full' : 'part', brief, links, notes: !!(r && r.notes), unused: !!(r && r.off), from: up ? up.id : '', hidden: off.has(c.id) };
  });
}
/** Counts for the panel: services on the site, how many have no reference or only part of one, and entries not linked yet. */
export function refCounts(cfg) {
  const rows = refStatus(cfg).filter((r) => !r.hidden), n = (s) => rows.filter((r) => r.state === s).length;
  return { services: rows.length, missing: n('none'), part: n('part'), withRef: rows.length - n('none'), loose: refSettings(cfg).loose.length };
}

/* ---------- names from the file ---------- */
const pairOf = (v) => ({ en: tx(v, 'en'), ar: tx(v, 'ar') });
/** Services whose English or Arabic name in the file differs from the studio's: [{ id, from:{en,ar}, to:{en,ar} }]. */
export function nameChanges(cfg, matches) {
  const byId = new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c]));
  const out = [];
  matches.forEach(({ entry, id }) => {
    const c = id && byId.get(id); if (!c) return;
    const from = pairOf(c.label), to = { en: entry.en || from.en, ar: entry.ar || from.ar };
    if (to.en.trim() !== from.en.trim() || to.ar.trim() !== from.ar.trim()) out.push({ id, from, to });
  });
  return out;
}
/** Sets the names (English and Arabic). Returns undo(). */
export function applyNames(cfg, changes) {
  const byId = new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c]));
  const before = [];
  changes.forEach(({ id, to }) => { const c = byId.get(id); if (!c) return; before.push([c, c.label]); c.label = { en: to.en, ar: to.ar }; });
  return () => before.forEach(([c, l]) => { c.label = l; });
}
/**
 * Adds every service name (English ↔ Arabic) to Writing help → Approved wording as an exact pair, group "service",
 * so every AI text keeps them. A term for the same service (id svc-<id>) or the same English name is updated.
 * Returns { added, updated, undo }.
 */
export function namesToGlossary(cfg, ids) {
  const before = cfg.glossary === undefined ? undefined : JSON.parse(JSON.stringify(cfg.glossary));
  const g = isObj(cfg.glossary) ? cfg.glossary : (cfg.glossary = { enabled: true, check: 'fix', terms: [], closings: [], closingUse: 'fits', tone: '' });
  g.terms = Array.isArray(g.terms) ? g.terms : [];
  let added = 0, updated = 0;
  const byId = new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c]));
  ids.forEach((id) => {
    const c = byId.get(id); if (!c) return;
    const { en, ar } = pairOf(c.label); if (!en || !ar) return;
    const t = g.terms.find((x) => isObj(x) && (x.id === 'svc-' + id || (x.kind !== 'avoid' && same(x.en, en))));
    if (t) { if (t.en !== en || t.ar !== ar || t.kind !== 'exact') { t.en = en; t.ar = ar; t.kind = 'exact'; updated++; } return; }
    g.terms.push({ id: 'svc-' + id, en, ar, kind: 'exact', group: 'service', alsoEn: [], alsoAr: [], insteadEn: '', insteadAr: '', note: 'Service name (Service references)', on: true });
    added++;
  });
  return { added, updated, undo: () => { if (before === undefined) delete cfg.glossary; else cfg.glossary = before; } };
}

/* ---------- writing every service ---------- */
export const WRITE_PARTS = [
  ['short', 'Short name', 'For tight spaces: menus, tabs, small cards (e.g. SEO). Shows where a Services section has "Use short names" on.'],
  ['brief', 'Short description', 'The short line on its card, pop-up and page banner.'],
  ['desc', 'Longer description', 'Shown in its pop-up, in "Opens right here" panels and on pages made from it.'],
  ['nameAr', 'Arabic name (only where it has none)', 'Services already named in Arabic keep their name.'],
];
export const KEY = { short: 'short', brief: 'text', desc: 'desc' };
const filled = (v) => { const p = pairOf(v); return { en: !!p.en.trim(), ar: !!p.ar.trim() }; };
/**
 * The services to write and what each one needs.
 * opts: { parts: ['short','brief','desc','nameAr'], only: 'empty'|'all', which: 'ref'|'all', arabic: true }
 * Returns [{ id, want }] in tree order (services with nothing to write are left out).
 */
export function writePlan(cfg, { parts = ['brief', 'desc'], only = 'empty', which = 'ref', arabic = true, ids = /** @type {string[]} */ ([]) } = {}) {
  const pick = new Set(ids); // which 'pick': only the services ticked by hand (with or without a reference)
  return serviceCats(cfg).filter((c) => !c.off && (which === 'pick' ? pick.has(c.id) : which === 'all' || hasRef(c))).map((c) => {
    const want = parts.filter((p) => {
      if (p === 'nameAr') return arabic && !pairOf(c.label).ar.trim();
      if (only === 'all') return true;
      const f = filled(c[KEY[p]]); return !f.en || (arabic && !f.ar);
    });
    return { id: c.id, want };
  }).filter((x) => x.want.length);
}
/** The service word ranges for serviceWrite: { words:{brief,desc} (English), wordsAr:{brief,desc} }. */
export function svcWords(cfg) {
  const L = textLengths(cfg && cfg.ai);
  return { words: { brief: L.brief.en, desc: L.desc.en }, wordsAr: { brief: L.brief.ar, desc: L.desc.ar } };
}
/** The ai-write request for one service. The word ranges come from Writing help → AI writer → Lengths and style (cfg.ai.lengths). */
export function serviceRequest(cfg, id, want, { note = '', tune = {}, general = false, ai = {}, glossary = null } = {}) {
  const byId = new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c]));
  const c = byId.get(id); if (!c) return null;
  const chain = catChain(cfg, id), up = chain.slice(1).map((x) => labelOf(x)).filter(Boolean).reverse().join(' › ');
  const kids = (cfg.categories || []).filter((x) => isObj(x) && x.parent === id && !x.off).map((x) => labelOf(x)).filter(Boolean);
  const ref = refPrompt(cfg, refsToUse(cfg, { pick: id }));
  return {
    action: 'serviceWrite', service: { en: labelOf(c), ar: tx(c.label, 'ar'), level: Math.min(2, chain.length - 1), up, kids }, want,
    now: { brief: pairOf(c.text), desc: pairOf(c.desc) }, ...svcWords(cfg),
    svcRef: ref.text, refs: ref.urls, note, tune, general: !!general,
    brand: ai.brand || '', arabic: ai.arabic || '', avoid: ai.avoid || '', model: ai.model === 'lite' ? 'lite' : 'flash', order: ai.order || '',
    glossary,
  };
}
/**
 * Puts the ticked results in. rows: [{ id, part, en, ar, use }] (part short|brief|desc|nameAr; nameAr uses ar).
 * Only the languages asked for are written; the other language is kept. Returns { n, undo }.
 */
export function applyWritten(cfg, rows, { arabic = true, fillOnly = false } = {}) {
  const byId = new Map((cfg.categories || []).filter(isObj).map((c) => [c.id, c]));
  const before = new Map(); let n = 0;
  rows.filter((r) => r.use).forEach((r) => {
    const c = byId.get(r.id); if (!c) return;
    if (!before.has(c)) before.set(c, { label: c.label, text: c.text, short: c.short, desc: c.desc, wrote: c.wrote });
    if (r.part === 'nameAr') { if (r.ar && r.ar.trim()) { c.label = { en: labelOf(c), ar: r.ar.trim() }; n++; } return; }
    const k = KEY[r.part], cur = pairOf(c[k]);
    /* fillOnly: words already written stay as they are; only the empty language is filled */
    const pick = (now, got) => (fillOnly && now.trim() ? now : (got || '').trim() || now);
    const v = { en: pick(cur.en, r.en), ar: arabic ? pick(cur.ar, r.ar) : cur.ar };
    if (v.en || v.ar) { c[k] = v; n++; }
  });
  return { n, undo: () => before.forEach((b, c) => { ['label', 'text', 'short', 'desc', 'wrote'].forEach((k) => { if (b[k] === undefined) delete c[k]; else c[k] = b[k]; }); }) };
}
