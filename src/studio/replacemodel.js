/* ================= REPLACE EVERYWHERE (plain helpers) =================
   Studio › Writing help › Replace everywhere. Finds a word or a sentence in every text visitors can read
   (pages and their sections and hero slides, saved blocks, pop-ups, flows, news posts, ads carousels, products,
   categories, the site's own words, the phone bottom menu, presentation templates and library captions),
   lists each place with the text before and after, and replaces the ticked ones in one go, with one Undo.
   Matching uses the AI glossary's rules (supabase/functions/ai-write/glossary.ts): whole words, any spacing, any
   case in English; in Arabic the joined و ف ب ل ك and "ال" in front, "لل", the alef / ya / ta marbuta forms and
   short vowels. Links, picture tokens and web addresses are never touched.
   No DOM and no network, so tests/replacemodel.test.ts can check it. */
import { finder } from '../../supabase/functions/ai-write/glossary';

/* The same rules as glossary.ts's own (not exported there; kept here so a studio change doesn't redeploy the AI function). */
const AR_MARKS = '[\\u064B-\\u065F\\u0670\\u0640]*';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isArabic = (s) => /[؀-ۿ]/.test(s);
function pattern(word) {
  const w = word.trim();
  if (!isArabic(w)) return w.split(/\s+/).map(esc).join('\\s+');
  return [...w].map((ch) => {
    if (/\s/.test(ch)) return '\\s+';
    if (/[ً-ٰٟـ]/.test(ch)) return '';
    const cls = /[اأإآ]/.test(ch) ? '[اأإآ]' : /[يى]/.test(ch) ? '[يى]' : /[ةه]/.test(ch) ? '[ةه]' : esc(ch);
    return cls + AR_MARKS;
  }).join('').replace(/(\\s\+)+/g, '\\s+');
}
/* links, picture tokens and web addresses are never touched */
function guarded(text) {
  const out = [];
  const re = /\[\[[^\]]*\]\]|\]\([^)]*\)|https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|⟦\d+⟧/g;
  let m;
  while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]);
  return out;
}
/* English: keep the look of what was there (ALL CAPS stays, a capital first letter stays) */
function sameCase(found, to) {
  if (isArabic(to)) return to;
  if (found.length > 1 && found === found.toUpperCase() && /[A-Z]/.test(found)) return to.toUpperCase();
  if (/^[A-Z]/.test(found) && /^[a-z]/.test(to)) return to[0].toUpperCase() + to.slice(1);
  return to;
}

const isTx = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => k === 'en' || k === 'ar');
const P = (v) => (isTx(v) ? String(v.en || v.ar || '') : typeof v === 'string' ? v : '');
/* keys that never hold words visitors read (ids, addresses, codes…) */
const SKIP = new Set(['id', 'slug', 'path', 'url', 'href', 'src', 'target', 'code', 'css', 'homePage', 'logo', 'logoLight', 'image', 'video', 'poster',
  'anchor', 'quoteEmail', 'email', 'phone', 'whatsapp', 'section', 'blockId', 'flowId', 'media', 'icon', 'headIcon', 'svg', 'font', 'color', 'colour', 'ref']); // ref: a service's writing reference (studio notes, not visitor text)
const pretty = (k) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());

/* "لل" in front: للانتاج is ل + الانتاج with the alef dropped */
function lilFinder(word) {
  const base = word.trim().replace(/^[اأإآ]ل/, '');
  if (!base || !isArabic(word)) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])((?:[وف])?لل)${pattern(base)}(?![\\p{L}\\p{N}])`, 'gu');
}

/* an Arabic word typed with "ال": the word without it (the finder adds "ال" and the joined letters back) */
const artBase = (w) => (isArabic(w) && /^[اأإآ]ل\S/.test(w) ? w.replace(/^[اأإآ]ل/, '') : '');

/** Every match of a word or sentence in a text: [{ start, end, pre, word }] (pre: the joined letters kept in front). */
export function matchesIn(text, from) {
  const t = String(text ?? ''), w = String(from ?? '').trim();
  if (!t || !w) return [];
  const g = guarded(t), out = [];
  const take = (re) => {
    if (!re) return;
    let m;
    while ((m = re.exec(t))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      const a = m.index, b = a + m[0].length;
      if (g.some(([x, y]) => a < y && b > x)) continue;
      if (out.some((o) => a < o.end && b > o.start)) continue;
      out.push({ start: a, end: b, pre: m[1] || '', word: m[0].slice((m[1] || '').length) });
    }
  };
  const base = artBase(w);
  take(finder(base || w)); // "الانتاج" also finds انتاج, والانتاج, بالانتاج…
  take(lilFinder(w));
  return out.sort((a, b) => a.start - b.start);
}

/** What a match becomes: the joined letters stay, "ال" is not doubled, English keeps its capitals. */
function replacement(m, from, to) {
  let pre = m.pre;
  const next = sameCase(m.word, to);
  if (/لل$/.test(pre)) return pre + next.replace(/^ال/, '');
  if (/ال$/.test(pre) && /^ال/.test(next)) pre = pre.slice(0, -2);
  else if (artBase(from) && !/ال$/.test(pre)) return pre + next.replace(/^ال(?=\S)/, ''); // انتاج سريع → تصنيع سريع
  return pre + next;
}

/** Replaces every match in a text: { text, n }. */
export function replaceText(text, from, to) {
  const t = String(text ?? ''), list = matchesIn(t, from);
  if (!list.length) return { text: t, n: 0 };
  let out = '', at = 0, n = 0;
  list.forEach((m) => {
    const r = replacement(m, String(from).trim(), String(to ?? ''));
    out += t.slice(at, m.start) + r; at = m.end;
    if (r !== t.slice(m.start, m.end)) n++;
  });
  return { text: out + t.slice(at), n };
}

/** A short piece of the text around the matches, as parts to show: [{ t, hit }] (hit = the found words). */
export function snippet(text, from, { around = 50 } = {}) {
  const t = String(text ?? ''), list = matchesIn(t, from);
  if (!list.length) return [{ t: t.slice(0, around * 2), hit: false }];
  const a = Math.max(0, list[0].start - around), b = Math.min(t.length, list[list.length - 1].end + around);
  const parts = [];
  if (a > 0) parts.push({ t: '…', hit: false });
  let at = a;
  list.forEach((m) => { if (m.start > at) parts.push({ t: t.slice(at, m.start), hit: false }); parts.push({ t: t.slice(m.start, m.end), hit: true }); at = m.end; });
  if (b > at) parts.push({ t: t.slice(at, b), hit: false });
  if (b < t.length) parts.push({ t: '…', hit: false });
  return parts;
}

/* the parts of the site that hold words visitors read, and the studio tab that edits each */
const secName = (s) => P(s && s.title) || P(s && s.eyebrow) || (s && s.slides && s.slides[0] && P(s.slides[0].title)) || (s && s.type) || 'Section';
const itemName = (x, i) => (x && typeof x === 'object' && (P(x.title) || P(x.label) || P(x.name))) || 'Item ' + (i + 1);

/**
 * Every text that holds the words. One row per language of each box (or line of a list):
 * { id, obj, key, lang, idx, text, n, where:[…], go:{panel,sel,section} }
 *   obj[key] is the box; lang 'en'|'ar'; idx: the line number when the box holds a list of lines (else -1).
 * @param {any} cfg the draft  @param {string} from the words to find
 */
export function findEverywhere(cfg, from) {
  const rows = [];
  if (!cfg || typeof cfg !== 'object' || !String(from ?? '').trim()) return rows;
  const seen = new WeakSet();
  const box = (obj, key, where, go) => {
    const v = obj[key];
    ['en', 'ar'].forEach((lang) => {
      const x = v[lang];
      const one = (text, idx) => {
        if (typeof text !== 'string') return;
        const n = matchesIn(text, from).length;
        if (n) rows.push({ id: 'r' + rows.length, obj, key, lang, idx, text, n, where, go });
      };
      if (Array.isArray(x)) x.forEach((s, i) => one(s, i)); else one(x, -1);
    });
  };
  /* walks any part, finding two-language boxes; `where` grows with the names of the things inside */
  const walk = (o, where, go) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) { o.forEach((x, i) => walk(x, [...where, itemName(x, i)], go)); return; }
    Object.keys(o).forEach((k) => {
      if (SKIP.has(k)) return;
      const v = o[k];
      if (isTx(v)) box(o, k, [...where, pretty(k)], go);
      else if (Array.isArray(v) && v.some(isTx)) v.forEach((x, i) => { if (isTx(x)) box(v, i, [...where, pretty(k) + ' ' + (i + 1)], go); else walk(x, [...where, pretty(k), itemName(x, i)], go); });
      else if (v && typeof v === 'object') walk(v, [...where, pretty(k)], go);
    });
  };
  const list = (k) => (Array.isArray(cfg[k]) ? cfg[k] : []).filter((x) => x && typeof x === 'object');

  list('pages').forEach((p) => {
    const at = ['Page: ' + (P(p.title) || p.id)];
    const { sections, ...own } = p;
    walk(own, at, { panel: 'pages', sel: p.id });
    (sections || []).forEach((s) => {
      if (!s || typeof s !== 'object') return;
      const go = s.type === 'heroCarousel' ? { panel: 'carousels', sel: s.id } : { panel: 'pages', sel: p.id, section: s.id };
      walk(s, [...at, secName(s)], go);
    });
  });
  list('blocks').forEach((b) => walk(b, ['Saved block: ' + (P(b.name) || b.id)], { panel: 'blockLib', sel: b.id }));
  list('modals').forEach((m) => walk(m, ['Pop-up: ' + (P(m.name) || P(m.title) || m.id)], { panel: 'modals', sel: m.id }));
  list('flows').forEach((f) => walk(f, ['Flow: ' + (P(f.name) || f.id)], { panel: 'flows', sel: f.id }));
  list('posts').forEach((p) => walk(p, ['News: ' + (P(p.title) || p.slug || p.id) + (p.published ? '' : ' (draft)')], { panel: 'blog', sel: p.id }));
  list('adCarousels').forEach((a) => walk(a, ['Ads carousel: ' + (P(a.name) || a.id)], { panel: 'socialAds', sel: a.id }));
  list('products').forEach((x) => walk(x, ['Product: ' + (P(x.title) || P(x.name) || x.id)], { panel: 'shop' }));
  list('categories').forEach((c) => walk(c, ['Category: ' + (P(c.label) || c.id)], { panel: 'categories' }));
  list('media').forEach((m) => walk(m, ['Library: ' + (P(m.label) || m.id)], { panel: 'media', sel: m.id }));
  [['site', 'Brand and languages', 'site'], ['bottomBar', 'Phone bottom menu', 'bottomBar'], ['shop', 'Shop settings', 'shop'], ['proposalKit', 'Presentation templates', 'proposals']]
    .forEach(([k, name, panel]) => { if (cfg[k] && typeof cfg[k] === 'object') walk(cfg[k], [name], { panel }); });
  return rows;
}

/** Rows grouped by their first place (a page, pop-up, flow…), keeping the order. */
export function groupRows(rows) {
  const g = new Map();
  rows.forEach((r) => { const k = r.where[0] || 'Site'; if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
  return [...g.entries()].map(([name, list]) => ({ name, go: { ...list[0].go, section: undefined }, rows: list }));
}

const read = (r) => { const v = r.obj[r.key] && r.obj[r.key][r.lang]; return r.idx >= 0 ? (Array.isArray(v) ? v[r.idx] : undefined) : v; };
const write = (r, val) => { const box = r.obj[r.key]; if (r.idx >= 0) box[r.lang][r.idx] = val; else box[r.lang] = val; };

/** The text a row will have after the replace. */
export const afterText = (r, from, to) => replaceText(read(r) ?? r.text, from, to).text;

/**
 * Replaces the words in the chosen rows. Returns what Undo needs: { done:[{row, old}], count } (count = words replaced).
 * A row whose text changed since it was found is replaced in its new text.
 */
export function applyReplace(rows, from, to) {
  const done = []; let count = 0;
  rows.forEach((r) => {
    const old = read(r); if (typeof old !== 'string') return;
    const res = replaceText(old, from, to); if (!res.n) return;
    write(r, res.text); done.push({ row: r, old, now: res.text }); count += res.n;
  });
  return { done, count };
}

/** Puts back what applyReplace changed (only boxes still holding the replaced text). Returns how many came back. */
export function undoReplace(rec) {
  let n = 0;
  (rec && rec.done || []).forEach(({ row, old, now }) => { if (read(row) === now) { write(row, old); n++; } });
  return n;
}

/**
 * Saves the change to the AI glossary so the AI writes the new wording from now on:
 * a "Never use" entry for the old words with the new ones as the replacement (updating one already there),
 * and the same change inside "Always use this wording" entries, so the glossary's own fixes don't put the old words back.
 * Returns the glossary as it was, for Undo.
 */
export function saveToGlossary(cfg, from, to, { note = '' } = {}) {
  const before = cfg.glossary ? JSON.parse(JSON.stringify(cfg.glossary)) : null;
  if (!cfg.glossary || typeof cfg.glossary !== 'object') cfg.glossary = { enabled: true, check: 'fix', terms: [], closings: [], closingUse: 'fits', tone: '' };
  const G = cfg.glossary; if (!Array.isArray(G.terms)) G.terms = [];
  const f = String(from).trim(), t = String(to ?? '').trim(), ar = isArabic(f);
  const same = (a) => !!a && pattern(a).toLowerCase() === pattern(f).toLowerCase();
  let entry = G.terms.find((x) => x && x.kind === 'avoid' && (same(ar ? x.ar : x.en) || ((ar ? x.alsoAr : x.alsoEn) || []).some(same)));
  if (!entry) {
    entry = { id: 'g-' + Date.now().toString(36), en: '', ar: '', kind: 'avoid', group: 'general', alsoEn: [], alsoAr: [], insteadEn: '', insteadAr: '', note, on: true };
    G.terms.push(entry);
  }
  if (ar) { if (!same(entry.ar) && !(entry.alsoAr || []).some(same)) entry.ar = f; entry.insteadAr = t; }
  else { if (!same(entry.en) && !(entry.alsoEn || []).some(same)) entry.en = f; entry.insteadEn = t; }
  entry.on = true; if (note && !entry.note) entry.note = note;
  let exact = 0;
  if (t) G.terms.forEach((x) => {
    if (!x || x.kind !== 'exact') return;
    const k = ar ? 'ar' : 'en';
    const r = replaceText(x[k] || '', f, t); if (r.n) { x[k] = r.text; exact++; }
  });
  return { before, exact };
}
