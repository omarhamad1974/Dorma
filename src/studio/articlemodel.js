/* ================= CREATE AN ARTICLE: plain helpers =================
   Studio › Pages and content › News and articles › Create an article.
   No page or browser code here, so tests/article.test.ts can check it. The screen is in articlepanel.js and the AI
   service in supabase/functions/ai-write/articlewrite.ts.
   An article's body is the post's own Markdown text: paragraphs separated by an empty line. A "section" is one block of it.
   Between two sections the editor can insert a Library picture or video ([[id|caption]], as the Body box already does)
   or a button ([[button:Label|target]], shown by renderProse in core.js). */

import { knows } from './aiknow.js';
import { textLengths, rangeText } from './ailengths';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isTx = (v) => isObj(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => k === 'en' || k === 'ar');

/** Article types: [key, label, post kind, what it is]. News story, announcement and event recap are News; the others are Blog articles. */
export const ARTICLE_TYPES = [
  ['news', 'News story', 'news', 'What happened, the details and why it matters.'],
  ['announcement', 'Announcement', 'news', 'Something new: what it is, who it helps, what to do next.'],
  ['howto', 'How-to guide', 'article', 'Practical advice in order, with things the reader can check.'],
  ['case', 'Case study', 'article', 'The situation, what was done and what came of it (only facts you give).'],
  ['event', 'Event recap', 'news', 'What the event was, the highlights and what is next.'],
];
export const ARTICLE_LENGTHS = [
  ['short', 'Short', '2 headings', '3 paragraphs'],
  ['medium', 'Medium', '3 or 4 headings', '5 paragraphs'],
  ['long', 'Long', '4 to 6 headings', '7 paragraphs'],
];
export const ARTICLE_LAYOUTS = [
  ['headings', 'Headings and lists', 'An opening, headings with short text and lists, a closing line to contact Dorma, and tags.'],
  ['plain', 'Plain paragraphs', 'Paragraphs only, no headings or lists.'],
];
const LENGTH_PART = { short: 'artShort', medium: 'artMedium', long: 'artLong' };
/** The word range a length means (Writing help → AI writer → Lengths and style). */
export const articleWords = (ai, length) => textLengths(ai)[LENGTH_PART[length] || 'artMedium'].en;
/** "3 or 4 headings, 280–380 words" */
export function lengthHint(ai, length, layout) {
  const l = ARTICLE_LENGTHS.find((x) => x[0] === length) || ARTICLE_LENGTHS[1];
  return (layout === 'plain' ? l[3] : l[2]) + ', ' + rangeText(articleWords(ai, length)) + ' words';
}
/** The Gemini model for articles: Flash unless "The same as above" is chosen. */
export const articleModel = (ai) => (ai && ai.articleModel === 'same' && ai.model === 'lite' ? 'lite' : 'flash');
export const kindFor = (type) => (ARTICLE_TYPES.find((t) => t[0] === type) || ARTICLE_TYPES[0])[2];

export const FORM_BLANK = () => ({ type: 'news', tone: 'auto', length: 'medium', layout: 'headings', arabic: true, category: '', topic: '', notes: '', link: '' });
/** A form read back from saved settings (the last choices are remembered in cfg.ai.article), with anything odd replaced. */
export function cleanForm(f, toneKeys = []) {
  const b = FORM_BLANK(), o = isObj(f) ? f : {};
  return {
    type: ARTICLE_TYPES.some((t) => t[0] === o.type) ? o.type : b.type,
    tone: o.tone === 'auto' || toneKeys.includes(o.tone) ? o.tone : b.tone,
    length: ARTICLE_LENGTHS.some((l) => l[0] === o.length) ? o.length : b.length,
    layout: ARTICLE_LAYOUTS.some((l) => l[0] === o.layout) ? o.layout : b.layout, arabic: o.arabic !== false,
    category: typeof o.category === 'string' ? o.category : '',
    topic: typeof o.topic === 'string' ? o.topic : '', notes: typeof o.notes === 'string' ? o.notes : '', link: typeof o.link === 'string' ? o.link : '',
  };
}

/* ---------- references ---------- */
/** A typed link made safe: https:// added when missing; "" when it isn't a web address. */
export function normalizeLink(s) {
  let t = String(s || '').trim(); if (!t) return '';
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) t = 'https://' + t.replace(/^\/+/, '');
  try { const u = new URL(t); if (!/^https?:$/.test(u.protocol) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return ''; return u.href; } catch { return ''; }
}
/** The links the AI reads: the main link first, then the category's own, then the global ones. 3 pages at most. */
export function mergeRefs({ main = '', category = [], global = [] } = {}, max = 3) {
  const out = [];
  [normalizeLink(main), ...(category || []).map(normalizeLink), ...(global || []).map(normalizeLink)].forEach((u) => { if (u && !out.includes(u) && out.length < max) out.push(u); });
  return out;
}
/** How many references each part adds, for the "will be used" line: { main, category, global, total, over }. A link both in
    the main box and in a category counts once (for the main link). */
export function refSummary({ main = '', category = [], global = [] } = {}, max = 3) {
  const out = { main: 0, category: 0, global: 0 }, seen = [];
  const add = (key, u) => { const n = normalizeLink(u); if (!n || seen.includes(n)) return; seen.push(n); if (seen.length <= max) out[key]++; };
  if (main) add('main', main);
  (category || []).forEach((u) => add('category', u)); (global || []).forEach((u) => add('global', u));
  return { ...out, total: Math.min(seen.length, max), over: Math.max(0, seen.length - max) };
}

/* ---------- the request to the AI service ---------- */
/** The body for ai-write's "articleWrite". ctx: { ai (cfg.ai), categoryName {en,ar}, svcRef (the category's reference text), refUrls, glossary, order, mode, from, lang } */
export function articleRequest(form, ctx = {}) {
  const ai = ctx.ai || {}, f = form || FORM_BLANK();
  return {
    action: 'articleWrite', mode: ctx.mode === 'translate' ? 'translate' : 'write', lang: ctx.lang === 'ar' ? 'ar' : 'en',
    type: f.type, tone: f.tone, length: f.length, layout: f.layout === 'plain' ? 'plain' : 'headings', words: articleWords(ai, f.length), topic: String(f.topic || '').trim(), notes: String(f.notes || '').trim(),
    category: { en: (ctx.categoryName && ctx.categoryName.en) || '', ar: (ctx.categoryName && ctx.categoryName.ar) || '' },
    svcRef: ctx.svcRef || '', refs: ctx.refUrls || [], from: ctx.from,
    brand: ai.brand || '', arabic: ai.arabic || '', avoid: ai.avoid || '', general: knows(ai, 'article'),
    model: articleModel(ai), order: ctx.order, glossary: ctx.glossary || null,
  };
}
/** The body for ai-write's "articleTopics". ctx: { ai, categoryName, svcRef, services (names, when no category), order } */
export function topicsRequest(cfg, ctx = {}) {
  const ai = ctx.ai || {}, name = ctx.categoryName || {};
  const have = ((cfg && cfg.posts) || []).map((p) => txGet(p && p.title, 'en').trim() || txGet(p && p.title, 'ar').trim()).filter(Boolean);
  return { action: 'articleTopics', count: 5, category: { en: name.en || '', ar: name.ar || '' }, hint: String(ctx.hint || '').trim(), have, services: name.en || name.ar ? [] : ctx.services || [],
    svcRef: ctx.svcRef || '', brand: ai.brand || '', avoid: ai.avoid || '', general: knows(ai, 'topics'), model: articleModel(ai), order: ctx.order };
}

/* ---------- a body as sections ---------- */
/** The blocks of a body: paragraphs, headings, quotes, lists, pictures and buttons, in order. */
export const splitBlocks = (text) => String(text || '').replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
export const joinBlocks = (blocks) => (blocks || []).map((b) => String(b || '').trim()).filter(Boolean).join('\n\n');

const BUTTON = /^\[\[button:([^|\]]*)\|([^\]]*)\]\]$/;
const MEDIA = /^\[\[([\w-]+)(?:\|([^\]]*))?\]\]$/;
const clean1 = (s) => String(s || '').replace(/[\r\n|\]\[]+/g, ' ').replace(/\s+/g, ' ').trim();
export const mediaToken = (id, caption = '') => '[[' + String(id) + '|' + clean1(caption) + ']]';
/** A button block. target: a web address (https://…) or a page id of the site. */
export const buttonToken = (label, target) => '[[button:' + clean1(label) + '|' + clean1(target) + ']]';
/** What one block is: { type:'text', text } | { type:'media', id, caption } | { type:'button', label, target }. */
export function blockInfo(block) {
  const b = String(block || '').trim(), bt = BUTTON.exec(b);
  if (bt) return { type: 'button', label: bt[1].trim(), target: bt[2].trim() };
  const m = MEDIA.exec(b);
  if (m) return { type: 'media', id: m[1], caption: (m[2] || '').trim() };
  return { type: 'text', text: b };
}
/** Sections of a body: [{ i, block, type, … }]. */
export const sectionsOf = (text) => splitBlocks(text).map((block, i) => ({ i, block, ...blockInfo(block) }));
/** Only the written blocks (what gets translated), in order. */
export const textBlocks = (text) => sectionsOf(text).filter((s) => s.type === 'text').map((s) => s.text);

/** The words of one language's value, whatever its shape (a string on an English-only site, or { en, ar }). */
export const txGet = (v, lang) => (isTx(v) ? String(v[lang] ?? '') : typeof v === 'string' ? (lang === 'en' ? v : '') : '');
/** Writes one language into a value in the shape the site uses: a plain string when the site is English only, else { en, ar }. */
export function txSet(v, lang, text, siteLanguages = 'en') {
  const t = String(text ?? '');
  if (!siteLanguages || siteLanguages === 'en') return lang === 'en' ? t : (typeof v === 'string' ? v : txGet(v, 'en'));
  const cur = isTx(v) ? v : { en: typeof v === 'string' ? v : '', ar: '' };
  return { en: String(cur.en ?? ''), ar: String(cur.ar ?? ''), [lang]: t };
}

/** Puts a block in at a place (index = how many blocks come before it; 0 = first; n = last). */
export function insertBlock(text, index, block) {
  const bl = splitBlocks(text), at = Math.max(0, Math.min(bl.length, Math.round(+index) || 0));
  bl.splice(at, 0, String(block || '').trim()); return joinBlocks(bl);
}
export function replaceBlock(text, index, block) {
  const bl = splitBlocks(text); if (index < 0 || index >= bl.length) return joinBlocks(bl);
  bl[index] = String(block ?? '').trim(); return joinBlocks(bl);
}
export function removeBlock(text, index) { const bl = splitBlocks(text); if (index >= 0 && index < bl.length) bl.splice(index, 1); return joinBlocks(bl); }
export function moveBlock(text, index, by) {
  const bl = splitBlocks(text), to = index + by; if (index < 0 || index >= bl.length || to < 0 || to >= bl.length) return joinBlocks(bl);
  const [x] = bl.splice(index, 1); bl.splice(to, 0, x); return joinBlocks(bl);
}
/**
 * The same change in both languages' bodies. body: the post's body (string or { en, ar }); lang: the language being edited;
 * fn(text, language) → the changed text (it gets each language's own text, so a button can carry that language's label).
 * The other language gets the change too when it has the same number of sections (so a picture sits in the same place in
 * both); otherwise only lang changes. Returns { body, both }.
 */
export function changeBoth(body, lang, siteLanguages, fn) {
  const other = lang === 'en' ? 'ar' : 'en';
  const mine = txGet(body, lang), theirs = txGet(body, other);
  const same = !!theirs.trim() && splitBlocks(mine).length === splitBlocks(theirs).length;
  let out = txSet(body, lang, fn(mine, lang), siteLanguages);
  if (same && siteLanguages && siteLanguages !== 'en') out = txSet(out, other, fn(theirs, other), siteLanguages);
  return { body: out, both: same };
}

/* ---------- the written article ---------- */
/** The article as the AI wrote it → the post's fields for one language. Returns { title, excerpt, body } (strings) and tags. */
export function articleFields(ans) {
  const a = isObj(ans) ? ans : {};
  return { title: String(a.title || '').trim(), excerpt: String(a.excerpt || '').trim(), body: joinBlocks(Array.isArray(a.paragraphs) ? a.paragraphs : []), tags: Array.isArray(a.tags) ? a.tags.filter((t) => typeof t === 'string' && t.trim()) : [] };
}
/** The English article to translate: title, short text and the written paragraphs (pictures and buttons stay out). */
export function translateSource(post) {
  return { title: txGet(post.title, 'en').trim(), excerpt: txGet(post.excerpt, 'en').trim(), paragraphs: textBlocks(txGet(post.body, 'en')) };
}
/**
 * The Arabic body from the English one: the written blocks become the Arabic paragraphs in order; pictures and buttons
 * stay where they are. Returns '' when the number of paragraphs doesn't match.
 */
export function bodyFromTranslation(bodyEn, paragraphs) {
  const secs = sectionsOf(bodyEn), texts = secs.filter((s) => s.type === 'text');
  if (!Array.isArray(paragraphs) || texts.length !== paragraphs.length) return '';
  let k = 0; return joinBlocks(secs.map((s) => (s.type === 'text' ? paragraphs[k++] : s.block)));
}

/** A rough word count of a body without its picture and button blocks. */
export const wordCount = (text) => textBlocks(text).join(' ').replace(/[#*_>`\-]/g, ' ').split(/\s+/).filter(Boolean).length;

/** What to remember on the post about how it was made (for "Write it again"). */
export const madeNote = (form) => ({ type: form.type, tone: form.tone, length: form.length, layout: form.layout, topic: String(form.topic || '').trim(), link: normalizeLink(form.link) });

/** A post address (slug) from an English title that no other post has: "new-laser-cutter", "new-laser-cutter-2"… */
export function slugFor(title, taken = []) {
  const base = String(title || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '') || 'article';
  const used = new Set(taken); let s = base, n = 2; while (used.has(s)) s = base + '-' + n++;
  return s;
}
