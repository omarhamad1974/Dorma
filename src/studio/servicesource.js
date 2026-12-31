/* ================= A SERVICE AS THE SOURCE =================
   One way to say what something is made from: which service (or group, or company) of the services tree, and how deep to
   go. The service then brings its own name, texts, pictures and voice. Used by New carousel and Video from a service.
   - c.voice = { line:{en,ar}, file:{en,ar}, secs:{en,ar} }: one sentence about the service and its recording (a Library
     voice file) in each language, recorded once and used by every video about it.
   - slide.vo has the same shape (plus its own timing, voiceover.js): a slide's copy, free to change.
   Pure, no DOM. tests/servicesource.test.ts. */
import { childCategories, isServiceCat, shownCategories, catFamily, levelMark } from './libcats';
import { rulePool } from './smartfill';
import { treeServices } from './servicesfill';
import { normalizeVo, spokenText } from './voiceover';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const two = (v) => (isObj(v) ? { en: String(v.en || ''), ar: String(v.ar || '') } : { en: String(v || ''), ar: '' });
const has = (v) => { const t = two(v); return !!(t.en.trim() || t.ar.trim()); };
const byId = (cfg, id) => ((cfg && cfg.categories) || []).find((c) => c && c.id === id) || null;

/** How deep to go: this one alone, the level under it, or every service at the bottom of the tree. */
export const DEPTHS = [['self', 'Just this one'], ['1', 'The next level'], ['all', 'Every service under it']];
/**
 * The depths that make sense for a service, each with how many it gives: [{ key, label, n }].
 * A service with nothing under it has only "Just this one"; "Every service" is left out when it is the same as the next level.
 */
export function depthChoices(cfg, id) {
  const c = byId(cfg, id); if (!c) return [];
  const out = [{ key: 'self', label: DEPTHS[0][1], n: 1 }], next = childCategories(cfg, id).filter((k) => !k.off);
  if (!next.length) return out;
  out.push({ key: '1', label: DEPTHS[1][1], n: next.length });
  const deep = servicesAt(cfg, id, 'all'); if (deep.length !== next.length || deep.some((x) => !next.includes(x))) out.push({ key: 'all', label: DEPTHS[2][1], n: deep.length });
  return out;
}
/** The services a choice stands for, in tree order. */
export function servicesAt(cfg, id, depth) {
  const c = byId(cfg, id); if (!c) return [];
  if (depth === 'self') return [c];
  const next = childCategories(cfg, id).filter((k) => !k.off); if (!next.length) return [c];
  // A "+" (as in "all+") puts the main service itself first, before the ones under it.
  const list = String(depth).startsWith('1') ? next : treeServices(cfg, id);
  return String(depth).endsWith('+') ? [c, ...list.filter((k) => k.id !== c.id)] : list;
}
/** The depth to use: the one asked for when this service has it, else the nearest it has. */
export function depthOr(cfg, id, want, fallback = '1') {
  const keys = depthChoices(cfg, id).map((x) => x.key), base = String(want || '').replace('+', '');
  const k = [base, fallback, 'all', '1', 'self'].find((x) => keys.includes(x)) || 'self';
  return k !== 'self' && String(want || '').endsWith('+') ? k + '+' : k;
}

/* ---------- a folder instead of a service ---------- */
/** A Library folder (office photos, 3D models…) has files and no texts. */
export const isFolder = (cfg, id) => !!byId(cfg, id) && !isServiceCat(cfg, id);
/** What a folder can put on slides: { files: pictures and clips first, else its 3D models, models: true when they are models }. */
export function folderFiles(cfg, id) {
  const files = isFolder(cfg, id) ? rulePool(cfg, { cats: [id], kinds: 'both' }) : []; if (files.length || !isFolder(cfg, id)) return { files, models: false };
  const fam = catFamily(cfg, id), models = ((cfg && cfg.media) || []).filter((m) => m && m.kind === 'model' && !m.hidden && fam.has(m.category)); return { files: models, models: models.length > 0 };
}
/**
 * The folders to offer after the services: [{ id, label, n, why }]. why = what to do when nothing in it can be used.
 * Folders that only hold sounds or documents are left out.
 */
export function folderChoices(cfg) {
  return shownCategories(cfg).filter((c) => !isServiceCat(cfg, c.id)).map((c) => { const n = folderFiles(cfg, c.id).files.length, name = levelMark(cfg, c) + (two(c.label).en || two(c.label).ar || c.id), fam = catFamily(cfg, c.id);
    const has = ((cfg && cfg.media) || []).filter((m) => m && fam.has(m.category)), seen = has.filter((m) => !m.hidden && (m.kind === 'image' || m.kind === 'video')).length;
    return n || seen || !has.length ? { id: c.id, label: name, n, why: n ? '' : seen ? 'none marked For the website' : 'empty' } : null; }).filter(Boolean);
}
/** How many slides a folder can give: [3, 5, 8, 12, 20] below what it has, then all of it (20 at most). */
export function folderCounts(cfg, id, most = 20) { const n = Math.min(most, folderFiles(cfg, id).files.length); return n ? [...[3, 5, 8, 12].filter((x) => x < n), n] : []; }
export const folderCount = (cfg, id, want) => { const L = folderCounts(cfg, id), n = L[L.length - 1] || 0; return n ? Math.max(1, Math.min(n, +want || 5)) : 0; };

/* ---------- the voice ---------- */
/** A service's voice with every gap filled. */
export const voiceOf = (c) => { const v = normalizeVo(c && c.voice); return { line: v.line, file: v.file, secs: v.secs }; };
export const hasVoice = (c, lang) => { const v = voiceOf(c); return lang ? !!v.file[lang] : !!(v.file.en || v.file.ar); };
/** Writes a service's voice, or takes the key away when nothing is left in it. */
export function setServiceVoice(c, v) {
  const n = voiceOf({ voice: v }); if (has(n.line) || n.file.en || n.file.ar) c.voice = n; else delete c.voice; return c;
}
/** A slide's words as a sentence to say: its text, else its title, without formatting marks. */
export const slideWords = (s, lang) => { const clean = (v) => two(v)[lang].replace(/[*_#]+/g, ' ').replace(/\s+/g, ' ').trim(); return clean(s && (s.lede || s.text)) || clean(s && s.title); };
/**
 * Gives every slide without a voice its sentence and recording: its service's own (once per service), else the slide's words.
 * Changes the slides in place; returns how many were filled.
 */
export function fillVoices(cfg, slides) {
  const said = new Set((slides || []).filter((s) => s && isObj(s.vo) && s.category).map((s) => s.category)); let n = 0;
  (slides || []).forEach((s) => { if (!isObj(s) || isObj(s.vo)) return;
    const c = s.category && !said.has(s.category) ? byId(cfg, s.category) : null, v = voiceOf(c); if (c) said.add(c.id);
    const o = normalizeVo(null);
    ['en', 'ar'].forEach((l) => { if (v.line[l].trim() || v.file[l]) { o.line[l] = v.line[l]; o.file[l] = v.file[l]; o.secs[l] = v.secs[l]; } else o.line[l] = slideWords(s, l); });
    s.vo = o; n++; });
  return n;
}
/** The slides whose recording is not (yet) their service's: [{ slide, cat }], one per service. */
export function voicesToKeep(cfg, slides) {
  const seen = new Set(), out = [];
  (slides || []).forEach((s) => { const c = isObj(s) && s.category && !seen.has(s.category) ? byId(cfg, s.category) : null; if (!c) return; seen.add(c.id);
    const mine = voiceOf(c), v = voiceOf({ voice: s.vo }); if (['en', 'ar'].some((l) => v.file[l] && (v.file[l] !== mine.file[l] || spokenText(v.line[l]) !== spokenText(mine.line[l])))) out.push({ slide: s, cat: c }); });
  return out;
}
/** Keeps those recordings with their services, so the next video about them has them. The other language stays as it was. */
export function keepVoices(cfg, slides) {
  const list = voicesToKeep(cfg, slides);
  list.forEach(({ slide, cat }) => { const v = voiceOf({ voice: slide.vo }), o = voiceOf(cat); ['en', 'ar'].forEach((l) => { if (v.file[l]) { o.line[l] = v.line[l]; o.file[l] = v.file[l]; o.secs[l] = v.secs[l]; } }); setServiceVoice(cat, o); });
  return list.length;
}

/* ---------- what it brings ---------- */
/** What the slides have: { slides, pictures, texts, voices:{en,ar}, bare:[names of those with no picture] }. */
export function brings(slides) {
  const L = (slides || []).filter((s) => s && !s.hidden), file = (l) => L.filter((s) => isObj(s.vo) && s.vo.file && s.vo.file[l]).length;
  return { slides: L.length, pictures: L.filter((s) => s.media).length, texts: L.filter((s) => has(s.lede)).length, voices: { en: file('en'), ar: file('ar') }, bare: L.filter((s) => !s.media).map((s) => two(s.title).en || two(s.title).ar) };
}
/** Sentences of a text in both languages, paired only when both have the same number (or one language is empty). */
export function sentencePairs(text) {
  const t = two(text), cut = (s) => (s.replace(/\s+/g, ' ').trim().match(/[^.!?؟]+[.!?؟]*/g) || []).map((x) => x.trim()).filter((x) => x.length > 12);
  const en = cut(t.en), ar = cut(t.ar); if (en.length && ar.length && en.length !== ar.length) return [];
  return Array.from({ length: Math.max(en.length, ar.length) }, (_, i) => ({ en: en[i] || '', ar: ar[i] || '' }));
}

/** Gives slides their service's saved voice, and shows the saved sentence on screen so both say the same thing.
    A slide with its own recording or sentence is left alone. One voice per service. */
export function applySavedVoices(cfg, slides, catOf) {
  const said = new Set(); let n = 0;
  (slides || []).forEach((s) => {
    const id = catOf(s); if (!id || said.has(id)) return; said.add(id);
    const v = voiceOf(byId(cfg, id)), own = s.vo && ['en', 'ar'].some((l) => (s.vo.file && s.vo.file[l]) || (s.vo.line && s.vo.line[l]));
    if (own || !['en', 'ar'].some((l) => v.file[l] || v.line[l].trim())) return;
    const o = normalizeVo(null);
    ['en', 'ar'].forEach((l) => { o.line[l] = v.line[l]; o.file[l] = v.file[l]; o.secs[l] = v.secs[l]; if (v.line[l].trim()) s.text = { ...s.text, [l]: v.line[l] }; });
    s.vo = o; s.showText = true; n++;
  });
  return n;
}
