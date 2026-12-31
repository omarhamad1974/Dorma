/* ================= CHOOSING A SERVICE FILLS THE PART =================
   Choosing a service (or a Library folder) on a section, a card, a flow or a page puts that service in at once: its name,
   texts, picture and 3D model, and one card, slide or step for each service under it.
   - What goes: a template's sample words and pictures, words that are some service's own, and what this file put there
     before (part.fill.s = short marks of those values). What the editor wrote or picked stays.
   - What a service doesn't have is left empty: part.fill.b names those places for the studio (toFill), never for visitors.
     A card with nothing in it is hidden (item.fillOff) until its service has something.
   - The nearest choice wins: card → section → page (or pop-up). When a page gets another service, only the parts that
     still follow it change (followPage).
   Everything written is ordinary content. A part with no `fill` was made before this and is never touched by syncServices.
   Pure, no DOM. tests/followservice.test.ts. */
import { SECTION_TYPES, SECTION_BLANK } from './data';
import { TEMPLATES } from './blocks';
import { catFamily, childCategories } from './libcats';
import { coverOf } from './servicesfill';
import { listField } from './catbuild';
import { makePicker, rulePool, pageCategory, findSection, ownerCategory } from './smartfill';
import { serviceModel } from './modelsections';
import { markAllows } from './webmark';
import { ownLines } from './sentencebank';
import { isFolder, servicesAt, sentencePairs } from './servicesource';
import { serviceSlides } from './carouselstarts';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const two = (v) => (isObj(v) ? { en: String(v.en || ''), ar: String(v.ar || '') } : { en: String(v || ''), ar: '' });
const has = (v) => { const t = two(v); return !!(t.en.trim() || t.ar.trim()); };
const byId = (cfg, id) => ((cfg && cfg.categories) || []).find((c) => c && c.id === id) || null;
const fields = (type) => (SECTION_TYPES[type] || {}).fields || [];
const hash = (s) => { let x = 2166136261; for (const ch of s) { x ^= ch.codePointAt(0); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
/** A short mark of a value, the same however its languages are stored. */
export const markOf = (v) => { const t = two(v); return hash(t.en.trim() + '\u0001' + t.ar.trim()); };

/* ---------- which parts take a service ---------- */
/** Sections about one thing: their own title, text, picture and 3D model come from the service. */
const ONE = new Set(['scratch', 'bigType', 'checklist', 'hotspots', 'pageBanner', 'hero', 'hero3d', 'about', 'photo', 'banner', 'video', 'imageText', 'division', 'turn3d', 'modelHero', 'modelTour', 'styleScreens', 'tableTry', 'printReveal', 'cmykReveal', 'cutReveal', 'bindReveal', 'freeLayout', 'streetGate',
  ...['press', 'street', 'table', 'screen', 'show', 'wall', 'cover'].flatMap((s) => [s + 'Hero', s + 'Intro', s + 'Open'])]);
/** Sections with a list: one card, tab or tile for each service under the one chosen. */
const MANY = new Set(['infiniteCanvas', 'tunnel', 'glassNav', 'magnifier', 'cards', 'grid', 'division', 'accordion', 'chapters', 'features', 'tabs', 'bento', 'slider3d', 'pressFan', 'tableLine', 'tablePick', 'tableTalk', 'styleSlides', 'styleReveal',
  ...['press', 'street', 'table', 'screen', 'show', 'wall', 'cover'].flatMap((s) => [s + 'Cards', s + 'Full', s + 'Services', s + 'Detail', s + 'List', s + 'Panels', s + 'Follow', s + 'Stack'])]);
/** Lists that already fill themselves while the page is drawn. */
const FILLS_ITSELF = new Set(['tree', 'library', 'news']);
/** Lists whose items hold only words: they need services under the one chosen. */
const WORDS_ONLY = new Set(['features']);
export const takesService = (type) => ONE.has(type) || MANY.has(type) || type === 'heroCarousel' || type === 'services' || type === 'gallery';
/** Do its cards take a service each? */
export const cardsTakeService = (type) => MANY.has(type) && fields(type).some((f) => f[1] === 'list');
/** Is its list filled while the page is drawn (from the tree, the Library or the news)? */
export const fillsItself = (sec) => FILLS_ITSELF.has(sec && sec.source);
/** Most cards, slides or steps one choice makes. */
export const MOST_CARDS = 12;

/* ---------- whose words are these ---------- */
let samples = null;
/** The marks of every word and picture the ready sections come with. */
function sampleMarks() {
  if (samples) return samples; const out = new Set();
  const walk = (v) => eachValue(v, (x) => out.add(markOf(x)));
  TEMPLATES.forEach((t) => { if (takesService(t.type) || t.type === 'flowStrip') walk(t.make()); });
  Object.entries(SECTION_BLANK).forEach(([t, make]) => { if (takesService(t)) walk(make()); });
  Object.values(SECTION_TYPES).forEach((T) => (T.fields || []).forEach((f) => { const b = f[3] && f[3].blank; if (f[1] === 'list' && typeof b === 'function') walk(b()); }));
  return (samples = out);
}
/** Everything a value is compared with, worked out once for one change. */
function helper(cfg) {
  const words = new Set(); (cfg.categories || []).forEach((c) => { if (isObj(c)) [c.label, c.text, c.desc, ...ownLines(c).map((l) => l.text), ...sentencePairs(c.desc)].forEach((t) => { if (has(t)) words.add(markOf(t)); }); });
  const scenes = new Set((cfg.media || []).filter((m) => m && m.kind === 'scene').map((m) => m.id)), pick = makePicker(cfg), media = new Map((cfg.media || []).filter(Boolean).map((m) => [m.id, m]));
  return { words, scenes, pick, media, sample: sampleMarks() };
}
const marks = (part) => new Set((isObj(part.fill) && Array.isArray(part.fill.s) && part.fill.s) || []);
const blanks = (part) => new Set((isObj(part.fill) && Array.isArray(part.fill.b) && part.fill.b) || []);
/** Writes into one part (section or flow) and remembers what it wrote. first: the editor just chose the service, so places never filled before may be filled. */
function writer(H, part, first = false) {
  const was = marks(part), empty = blanks(part), before = isObj(part.fill) ? part.fill : null, s = new Set(), b = new Set(); let n = 0;
  const W = {
    /** While true, empty places count as free (a card that is as it was made). */
    free: false, extra: {},
    ours: (v, key, word) => { if (!has(v)) return W.free || empty.has(key) || (first && (!before || !word)); const m = markOf(v); return was.has(m) || H.sample.has(m) || (word ? H.words.has(m) : H.scenes.has(v)); },
    /** Puts v in o[key] when that place still follows. name: how the place is remembered when it stays empty. */
    set: (o, key, v, name = key, word = true) => { if ((!(key in o) && !has(v)) || !W.ours(o[key], name, word)) return false;
      const val = word ? two(v) : String(v || ''); if (has(val)) s.add(markOf(val)); else b.add(name); if (markOf(o[key]) !== markOf(val)) { o[key] = val; n++; } return true; },
    /** Points a button at the service's page: a button that opens nothing yet, or one this file pointed before. */
    go: (o, key, to) => { const a = o[key], mine = isObj(a) && a.type === 'page' && was.has(markOf('page ' + a.target)); if (!noAction(a) && !mine) return false; const v = to || { type: 'none', target: '' }; if (to) s.add(markOf('page ' + to.target));
      if (!isObj(a) || a.type !== v.type || (a.target || '') !== v.target) { o[key] = { ...v }; n++; } return !!to; },
    wrote: () => n > 0, touch: () => { n++; }, keep: (v) => { if (has(v)) s.add(markOf(v)); },
    /** Writes the record: the new marks, and the earlier ones whose words or pictures are still there. */
    done: (cat) => { if (was.size) eachValue(part, (v) => { const m = markOf(v); if (was.has(m)) s.add(m); }, (a) => { const m = markOf('page ' + a.target); if (was.has(m)) s.add(m); }); if (before && before.cat === cat) empty.forEach((k) => b.add(k));
      part.fill = { cat, s: [...s].sort(), ...(b.size ? { b: [...b].sort() } : {}), ...W.extra }; return n; },
  };
  return W;
}
/** Calls f with every word and picture of a part, g with every action. */
function eachValue(v, f, g = () => {}) {
  if (typeof v === 'string') { if (v.trim()) f(v); return; } if (Array.isArray(v)) { v.forEach((x) => eachValue(x, f, g)); return; } if (!isObj(v)) return;
  if ('en' in v || 'ar' in v) { if (has(v)) f(v); return; } if (v.type === 'page' && v.target) g(v); Object.entries(v).forEach(([k, x]) => { if (k !== 'fill') eachValue(x, f, g); });
}

/* ---------- what a service gives ---------- */
/** A picture for a place: the one it has when it still fits the service, else the cover, else one not used elsewhere. */
function picture(cfg, H, c, now = '', cover = false) {
  const fam = catFamily(cfg, c.id), m = now && H.media.get(now); if (m && !m.hidden && fam.has(m.category) && markAllows(cfg, m)) return now;
  if (cover) { const x = coverOf(cfg, c); if (x) return x; }
  return H.pick.take({ cats: [c.id], kinds: 'image', order: 'newest', unusedFirst: true }, 1)[0] || '';
}
/** The nth text about it on a page: its short description, then the longer one, then its sentences; '' when all are used. */
function textFor(c, nth) { const L = [c.text, c.desc, ...ownLines(c).map((l) => l.text)].filter(has); return L[nth] || (nth ? L[0] || '' : ''); }
const named = (cfg, c) => !isFolder(cfg, c.id) || has(c.text) || has(c.desc); // a folder that only sorts files gives pictures, never its name
const pageOf = (cfg, c) => (c.page && (cfg.pages || []).some((p) => p && p.id === c.page) ? { type: 'page', target: c.page } : null);
const noAction = (a) => !isObj(a) || !a.type || a.type === 'none' || (['page', 'modal'].includes(a.type) && !a.target);

/* ---------- a section about one service ---------- */
function fillOne(cfg, H, W, sec, c, nth) {
  const F = fields(sec.type), say = named(cfg, c), up = c.parent && byId(cfg, c.parent);
  if (sec.type === 'freeLayout') { fillBoxes(cfg, H, W, sec, c, nth, say); return; }
  if (say) {
    if (F.some((f) => f[0] === 'title')) W.set(sec, 'title', c.label);
    if (F.some((f) => f[0] === 'eyebrow') && has(sec.eyebrow)) W.set(sec, 'eyebrow', up ? up.label : '');
    const tk = ['text', 'lede'].find((k) => F.some((f) => f[0] === k)); if (tk) W.set(sec, tk, textFor(c, nth));
    if (Array.isArray(sec.bullets) && sec.bullets.length && sec.bullets.every((b) => W.ours(b, 'bullets', true))) { const L = childCategories(cfg, c.id).filter((k) => !k.off).slice(0, 6).map((k) => two(k.label)); L.forEach(W.keep); if (JSON.stringify(sec.bullets) !== JSON.stringify(L)) { sec.bullets = L; W.touch(); } }
    if (isObj(sec.button) && has(sec.button.label)) W.go(sec.button, 'action', pageOf(cfg, c));
  }
  F.filter((f) => f[1] === 'media').forEach(([key, , , o = {}]) => { const kinds = o.kinds || []; if (/^(logo|mobile|default|still|art|video|clip)/i.test(key) || isObj(sec[key + 'Auto'])) return;
    if (kinds.includes('model')) { const m = serviceModel(cfg, c.id); if (key === 'model') W.set(sec, key, m, key, false); return; }
    if (kinds.length && !kinds.includes('image')) return; if (o.allowNone && !sec[key]) return;
    W.set(sec, key, picture(cfg, H, c, sec[key], !nth && key === 'media'), key, false); });
  if (sec.type === 'turn3d' && Array.isArray(sec.stops) && say) sec.stops.forEach((s, i) => { const kids = childCategories(cfg, c.id).filter((k) => !k.off), k = kids.length > 1 ? kids[i] : null, T = sentencePairs(c.desc);
    W.set(s, 'title', k ? k.label : i ? '' : c.label, 'stops.title'); W.set(s, 'text', k ? k.text : i ? T[i] || '' : textFor(c, 0), 'stops.text'); if (s.model) W.set(s, 'model', k ? serviceModel(cfg, k.id) : '', 'stops.model', false); });
}
/** A free layout: its largest words are the title, the next ones the text; every picture place takes a picture. */
function fillBoxes(cfg, H, W, sec, c, nth, say) {
  const B = (Array.isArray(sec.boxes) ? sec.boxes : []).filter((b) => isObj(b) && !b.hidden), size = (b) => ({ giant: 6, xl: 5, h1: 5, l: 4, h2: 4, m: 3, h3: 3, s: 1 })[b.size] || 2;
  const was = blanks(sec), words = B.filter((b) => b.kind === 'text' && (has(b.text) || was.size)).sort((a, b) => size(b) - size(a)), [title, text] = words;
  if (say) { if (title) W.set(title, 'text', c.label, 'title'); if (text && size(text) < size(title)) W.set(text, 'text', textFor(c, nth), 'text'); }
  B.filter((b) => b.kind === 'picture').forEach((b, i) => W.set(b, 'media', picture(cfg, H, c, b.media, !i && !nth), 'media', false));
}

/* ---------- a list: one card for each service ---------- */
const itemKeys = (type) => { const L = listField(type); if (!L) return null; const f = fields(type).find((x) => x[0] === L.key), sub = ((f && f[3]) || {}).fields || []; return { ...L, model: (sub.find((x) => x[1] === 'media' && ((x[3] || {}).kinds || []).includes('model')) || [])[0] || '', button: sub.some((x) => x[0] === 'button'), action: sub.some((x) => x[0] === 'action'), picture: (sub.find((x) => x[1] === 'media' && !((x[3] || {}).kinds || []).includes('model')) || [])[0] || '' }; };
/** Puts one service (or one picture of it: e) on one card. */
function fillCard(cfg, H, W, it, K, c, e = null) {
  if (e) { if (K.picture) W.set(it, K.picture, e.media, 'items.media', false); if (K.title) W.set(it, K.title, e.title, 'items.title'); if (K.text) W.set(it, K.text, e.text, 'items.text'); }
  else {
    const say = named(cfg, c); if (K.title && say) W.set(it, K.title, c.label, 'items.title'); if (K.text && say) W.set(it, K.text, c.text, 'items.text');
    if (K.picture) W.set(it, K.picture, picture(cfg, H, c, it[K.picture], true), 'items.media', false); if (K.model) W.set(it, K.model, serviceModel(cfg, c.id), 'items.model', false);
    const go = pageOf(cfg, c); if (K.button && isObj(it.button) && W.go(it.button, 'action', go) && !has(it.button.label)) { it.button.label = { en: 'See more', ar: 'اعرف المزيد' }; W.touch(); }
    if (K.action) W.go(it, 'action', go);
  }
  if (it.icon !== undefined && !e && (!it.icon || W.ours(it.icon, 'items.icon', true))) { const icon = c.icon || ''; W.keep(icon); if (it.icon !== icon) { it.icon = icon; W.touch(); } }
  const empty = ![K.title, K.text, K.picture, K.model].some((k) => k && has(it[k]));
  if (empty && !it.hidden) { it.hidden = true; it.fillOff = true; W.touch(); } else if (!empty && it.fillOff) { delete it.fillOff; delete it.hidden; W.touch(); }
}
/** Is a card still as it was made (nothing typed or picked on it)? */
const cardOurs = (W, it, K) => [[K.title, 1], [K.text, 1], [K.picture, 0], [K.model, 0]].every(([k, w]) => !k || !has(it[k]) || W.ours(it[k], '', !!w));
/** The services (or pictures of a service with nothing under it) a list shows. */
function listOf(cfg, H, c, depth, n) {
  const kids = isFolder(cfg, c.id) ? [] : servicesAt(cfg, c.id, depth === 'self' ? 'self' : depth === 'all' ? 'all' : '1').filter((k) => k !== c);
  if (kids.length) return { kids: kids.slice(0, MOST_CARDS), files: [] };
  const L = H.pick.take({ cats: [c.id], kinds: 'image', order: 'newest', unusedFirst: true }, n), seen = new Set(), S = [...ownLines(c).map((l) => l.text), ...sentencePairs(c.desc)];
  const files = L.filter((id) => !seen.has(id) && seen.add(id)).map((id, i) => { const m = H.media.get(id) || {}, t = [m.title, m.caption].find((x) => has(x) && !/\.\w{2,5}$/.test(two(x).en.trim())); return { media: id, title: t || '', text: S[i] || '' }; });
  return { kids: [], files };
}
const NOTHING = { media: '', title: '', text: '' };
/** Which service each item is about (Map item → service), after adding and taking away items. mold: makes a new one. whole: every item is as it was made. */
function shareOut(W, list, free, kids, { fill, again, whole, ours, mold }) {
  const to = new Map(); W.extra.kids = kids.map((k) => k.id); W.extra.whole = whole;
  if (again) { // a new choice: in tree order
    if (whole) { while (free.length > kids.length) { list.splice(list.indexOf(free.pop()), 1); W.touch(); } while (free.length < kids.length) { const it = mold(); free.push(it); list.push(it); W.touch(); } free.forEach((it, i) => to.set(it, kids[i])); }
    else { let k = 0; free.forEach((it) => { if (ours(it)) to.set(it, kids[k++] || null); }); }
  } else { // the same one: every item stays with its service, wherever the editor moved it
    const known = new Set(fill.kids || []); free.forEach((it) => { const k = kids.find((x) => x.id === it.fromSvc); if (k) to.set(it, k); else if (it.fromSvc && ours(it)) { list.splice(list.indexOf(it), 1); W.touch(); } });
    if (fill.whole) kids.filter((k) => !known.has(k.id) && list.length < MOST_CARDS).forEach((k) => { const it = mold(); list.push(it); to.set(it, k); W.touch(); }); W.extra.whole = !!fill.whole;
  }
  to.forEach((k, it) => { if (k) it.fromSvc = k.id; else delete it.fromSvc; }); return to;
}
function fillMany(cfg, H, W, sec, c, explicit) {
  const K = itemKeys(sec.type); if (!K || FILLS_ITSELF.has(sec.source)) return; const list = Array.isArray(sec[K.key]) ? sec[K.key] : (sec[K.key] = []), fill = isObj(sec.fill) ? sec.fill : null;
  const again = explicit || !fill || fill.cat !== c.id, free = list.filter((it) => isObj(it) && !it.category), ours = (it) => cardOurs(W, it, K), taken = new Set(list.map((it) => isObj(it) && it.category).filter(Boolean)), { kids: under, files } = again || (fill && fill.kids) ? listOf(cfg, H, c, sec.fillDepth || '', Math.max(1, free.length)) : { kids: [], files: [] };
  const kids = under.filter((k) => !taken.has(k.id)); // a card with its own service already shows that one
  if (!under.length && WORDS_ONLY.has(sec.type)) return;
  const fresh = (it, f) => { W.free = again && ours(it); f(); W.free = false; };
  if (under.length) {
    const like = list[list.length - 1];
    const mold = () => { const it = isObj(like) ? JSON.parse(JSON.stringify(like)) : {}; ['id', 'hidden', 'fillOff', 'icon', 'kicker', 'tag', 'action', 'fromSvc', 'category'].forEach((k) => { if (k in it) delete it[k]; }); [K.title, K.text].filter(Boolean).forEach((k) => { it[k] = { en: '', ar: '' }; }); [K.picture, K.model].filter(Boolean).forEach((k) => { it[k] = ''; }); if (isObj(like) && 'icon' in like) it.icon = ''; if (K.action) it.action = { type: 'none', target: '' }; if (isObj(it.button)) it.button.action = { type: 'none', target: '' }; return it; };
    const to = shareOut(W, list, free, kids, { fill: fill || {}, again, whole: free.every(ours), ours, mold });
    to.forEach((k, it) => { W.free = again || !fill.kids.includes(k && k.id); fillCard(cfg, H, W, it, K, k || c, k ? null : NOTHING); W.free = false; });
  } else if (again) free.filter(ours).forEach((it, i) => fresh(it, () => { delete it.fromSvc; fillCard(cfg, H, W, it, K, c, files[i] || NOTHING); }));
  list.forEach((it) => { const own = isObj(it) && it.category && byId(cfg, it.category); if (own) fillCard(cfg, H, W, it, K, own); });
}

/* ---------- a Hero carousel ---------- */
function fillCarousel(cfg, H, W, sec, c, explicit) {
  if (sec.source === 'tree') return; const list = Array.isArray(sec.slides) ? sec.slides : (sec.slides = []), fill = isObj(sec.fill) ? sec.fill : null, ours = (s) => isObj(s) && [['title', 1], ['lede', 1], ['media', 0]].every(([k, w]) => !has(s[k]) || W.ours(s[k], '', !!w));
  if (explicit || !fill || fill.cat !== c.id) {
    const whole = list.every(ours), R = serviceSlides(cfg, sec, c.id, sec.fillDepth || '', whole ? 0 : list.length); if (!R.slides.length) return;
    const base = JSON.parse(JSON.stringify(list[0] || {})); ['id', 'title', 'eyebrow', 'lede', 'media', 'mobileMedia', 'model', 'skins', 'flowId', 'hidden', 'bankLine', 'category', 'icon', 'svg', 'vo'].forEach((k) => delete base[k]);
    let k = 0; sec.slides = whole ? R.slides.map((s) => ({ ...JSON.parse(JSON.stringify(base)), ...s })) : list.map((s) => (ours(s) && R.slides[k] ? { ...s, ...R.slides[k++] } : s));
    delete sec.fill; // its own list of step buttons doesn't count as showing them; done() writes it again
    const used = new Set(sec.slides.map((s) => s && s.flowId).filter(Boolean)), flows = R.flows.filter((f) => used.has(f.id)), shown = JSON.stringify([cfg.pages, cfg.modals, cfg.blocks, cfg.adCarousels, cfg.site, sec]);
    /* the step buttons made for the service before go, unless something still shows them */
    const gone = new Set(((fill && fill.flows) || []).filter((id) => !shown.includes('"' + id + '"')));
    cfg.flows = [...(cfg.flows || []).filter((f) => !f || !gone.has(f.id)), ...flows]; W.extra.flows = flows.map((f) => f.id); W.touch();
    R.slides.forEach((s) => [s.title, s.lede, s.eyebrow, s.media].forEach(W.keep));
  } else { if (fill.flows) W.extra.flows = fill.flows; list.forEach((s) => { const x = isObj(s) && s.category && byId(cfg, s.category); if (!x || isFolder(cfg, x.id)) return; W.set(s, 'title', x.label, 'slides.title'); if (!ownLines(x).length && has(x.text)) W.set(s, 'lede', x.text, 'slides.text'); }); }
}

/* ---------- filling one part ---------- */
/**
 * Fills a section from a service or folder, in place. Returns how many places changed.
 * @param {any} cfg the draft (a carousel adds its step buttons to cfg.flows)
 * @param {{ nth?: number, explicit?: boolean, gentle?: boolean, H?: any }} o nth: the how-manieth part about the same service on the page;
 *   explicit: the editor just chose it; gentle: chosen for the whole page, so a part made before keeps its empty places and any service words in it
 */
export function fillSection(cfg, sec, cat, { nth = 0, explicit = true, gentle = false, H = helper(cfg) } = {}) {
  const c = byId(cfg, cat); if (!isObj(sec) || !takesService(sec.type)) return 0;
  const own = MANY.has(sec.type) && !FILLS_ITSELF.has(sec.source) && (sec[(itemKeys(sec.type) || {}).key] || []).some((it) => isObj(it) && it.category);
  if (!c && !own) return 0;
  if (gentle && !isObj(sec.fill)) H = { ...H, words: new Set() };
  const W = writer(H, sec, explicit && !gentle);
  if (c) {
    if (sec.type === 'services') { if (sec.source !== 'tree' && !isFolder(cfg, cat) && (sec.groups || []).every((g) => !g || ((!has(g.title) || W.ours(g.title, '', true)) && (g.items || []).every((it) => !it || !has(it.title) || W.ours(it.title, '', true))))) { sec.source = 'tree'; W.touch(); } }
    else if (sec.type === 'gallery') { if (sec.source !== 'library' && !(sec.photos || []).some((p) => p && has(p.media) && !W.ours(p.media, '', false))) { sec.source = 'library'; sec.photos = []; W.touch(); } }
    else if (sec.type === 'heroCarousel') fillCarousel(cfg, H, W, sec, c, explicit);
    else { if (ONE.has(sec.type)) fillOne(cfg, H, W, sec, c, nth); if (MANY.has(sec.type)) { if (!ONE.has(sec.type)) heading(cfg, W, sec, c, nth); fillMany(cfg, H, W, sec, c, explicit); } }
    if (sec.type === 'services' || sec.type === 'gallery') heading(cfg, W, sec, c, nth);
  } else { const K = itemKeys(sec.type); (sec[K.key] || []).forEach((it) => { const x = isObj(it) && it.category && byId(cfg, it.category); if (x) fillCard(cfg, H, W, it, K, x); }); }
  if (gentle && !W.wrote() && !isObj(sec.fill)) return 0; // nothing in it follows: it stays exactly as it was
  return W.done(cat || '');
}
/** The heading of a list: the service's name and text over its services. */
function heading(cfg, W, sec, c, nth) {
  if (!named(cfg, c)) return; const F = fields(sec.type), up = c.parent && byId(cfg, c.parent);
  if (F.some((f) => f[0] === 'title') && has(sec.title)) W.set(sec, 'title', c.label); if (has(sec.eyebrow)) W.set(sec, 'eyebrow', up ? up.label : ''); if (F.some((f) => f[0] === 'text') && has(sec.text)) W.set(sec, 'text', textFor(c, nth));
}
/** Fills a flow (step buttons): one step for each service under the one chosen, else its pictures. Returns how many places changed; -1 = its steps are the editor's own, so they stayed. */
export function fillFlow(cfg, flow, cat, { explicit = true, H = helper(cfg) } = {}) {
  const c = byId(cfg, cat); if (!c || !isObj(flow)) return 0; const W = writer(H, flow, explicit), list = Array.isArray(flow.items) ? flow.items : (flow.items = []), fill = isObj(flow.fill) ? flow.fill : null, again = explicit || !fill || fill.cat !== c.id;
  const ours = (it) => isObj(it) && [['label', 1], ['detail', 1], ['media', 0]].every(([k, w]) => !has(it[k]) || W.ours(it[k], '', !!w)), whole = list.every(ours);
  if (again && list.length && !whole) return -1;
  const { kids, files } = again || fill.kids ? listOf(cfg, H, c, flow.fillDepth || '', Math.max(3, list.length)) : { kids: [], files: [] }; if (again && !kids.length && !files.length) return 0;
  const kind = (list[0] && list[0].kind) || 'button', mold = () => ({ id: 'x-' + Math.random().toString(36).slice(2, 8), kind, icon: '', svg: '', showIndex: false, anim: null, label: { en: '', ar: '' }, detail: { en: '', ar: '' }, media: '', action: { type: 'none', target: '' } });
  const put = (it, label, detail, media, go) => { W.set(it, 'label', label, 'items.label'); W.set(it, 'detail', detail, 'items.detail'); W.set(it, 'media', media, 'items.media', false); W.go(it, 'action', go); };
  if (kids.length) shareOut(W, list, [...list], kids, { fill: fill || {}, again, whole, ours, mold }).forEach((k, it) => { W.free = again || !(fill.kids || []).includes(k.id); put(it, k.label, k.text, picture(cfg, H, k, it.media, true), pageOf(cfg, k)); if (k.icon && (!it.icon || W.ours(it.icon, '', true))) { W.keep(k.icon); if (it.icon !== k.icon) { it.icon = k.icon; W.touch(); } } W.free = false; });
  else if (again) { while (list.length > files.length) { list.pop(); W.touch(); } while (list.length < files.length) { list.push(mold()); W.touch(); } W.free = true; list.forEach((it, i) => { delete it.fromSvc; put(it, has(files[i].title) ? files[i].title : c.label, files[i].text, files[i].media, pageOf(cfg, c)); }); W.free = false; }
  return W.done(cat);
}

/* ---------- a page, and everything that follows ---------- */
/**
 * Fills the parts of a page (or pop-up) that have no service of their own. Returns how many parts changed.
 * explicit: the page's service was just chosen. only: just these sections, which were just added (made: from a template).
 */
export function followPage(cfg, host, cat, { explicit = true, only = null } = {}) {
  if (!isObj(host) || !Array.isArray(host.sections)) return 0; const H = helper(cfg), nth = new Map(); let n = 0;
  host.sections.forEach((s) => { if (!isObj(s)) return; const c = s.category || cat || '', k = nth.get(c) || 0; if (c && takesService(s.type)) nth.set(c, k + 1);
    if (only && !only.includes(s)) return; const made = !!only, had = isObj(s.fill), choice = explicit && (made || !s.category);
    if (s.type === 'flowStrip') { const f = s.flowId && !s.category && c && (cfg.flows || []).find((x) => x && x.id === s.flowId); if (f && !f.category && (explicit || (isObj(f.fill) && f.fill.cat)) && fillFlow(cfg, f, c, { explicit, H }) > 0) n++; return; }
    if (!explicit && (!had || (!s.fill.cat && c))) return; // made before this, or a saved section still waiting for a choice
    if (fillSection(cfg, s, c, { nth: k, explicit: choice, gentle: choice && !made, H })) n++; });
  return n;
}
/** Fills one part that is already in the draft, after its own service was chosen or taken away (then it takes its page's). Returns how many places changed. */
export function followOne(cfg, sec) {
  const w = findSection(cfg, sec.id), owner = ownerCategory(cfg, w), cat = sec.category || owner; if (!cat && !(sec.items || []).some((it) => isObj(it) && it.category)) return 0;
  let nth = 0;
  if (w && w.kind !== 'block') for (const s of w.owner.sections) { if (s === sec) break; if (isObj(s) && takesService(s.type) && (s.category || owner) === cat) nth++; }
  return fillSection(cfg, sec, cat, { nth });
}
/** Sections about to be added to a page (siblings = what is on it) take its service. Copies of saved sections wait for a choice; Da Vinci's already have their words. */
export function fillNew(cfg, secs, cat, siblings = []) {
  const L = (Array.isArray(secs) ? secs : [secs]).filter((s) => isObj(s) && !s.dv && !(isObj(s.fill) && !s.fill.cat)); if (!cat || !L.length) return 0;
  return followPage(cfg, { sections: [...siblings, ...(Array.isArray(secs) ? secs : [secs])] }, cat, { only: L });
}
/** One picture from a service or folder for a background: one nothing on the site uses first, never one in `not` while others are left. { id, left } (left = how many it can choose from). */
export function onePicture(cfg, cat, not = []) {
  const rule = { cats: [cat], kinds: 'image', order: 'newest', unusedFirst: true }, L = byId(cfg, cat) ? rulePool(cfg, rule) : []; if (!L.length) return { id: '', left: 0 };
  const all = makePicker(cfg).take(rule, L.length); return { id: all.find((id) => !not.includes(id)) || all.find((id) => id !== not[not.length - 1]) || all[0], left: L.length };
}
/**
 * A page that was just written from a service (the website maker): its parts about that service follow it from now on.
 * Only where following gives exactly what is there, so nothing on the page changes. Returns how many parts follow.
 */
export function adoptService(cfg, host, cat) {
  const c = byId(cfg, cat); if (!c || !isObj(host) || !Array.isArray(host.sections)) return 0; const H = helper(cfg); let nth = 0, n = 0;
  const bare = (s) => JSON.stringify({ ...s, fill: null }), its = new Set([c.label, c.text, c.desc, ...ownLines(c).map((l) => l.text)].filter(has).map(markOf));
  host.sections.forEach((s) => {
    if (!isObj(s) || isObj(s.fill) || !takesService(s.type) || (s.category && s.category !== cat)) return; const k = nth++; if (!ONE.has(s.type)) return;
    const s1 = new Set(); eachValue(s, (v) => { const m = markOf(v), pic = typeof v === 'string' && H.media.get(v); if (its.has(m) || (pic && catFamily(cfg, cat).has(pic.category)) || v === serviceModel(cfg, cat)) s1.add(m); }); if (!s1.size) return;
    const t = JSON.parse(JSON.stringify({ ...s, fill: { cat, s: [...s1].sort() } })); fillSection(cfg, t, cat, { nth: k, explicit: false, H });
    if (bare(t) === bare(s)) { s.fill = t.fill; n++; }
  });
  return n;
}
/** Every part that follows a service, brought up to date (a service's words changed, it was moved, or got a page). Returns how many parts changed. */
export function syncServices(cfg) {
  let n = 0; if (!cfg) return 0;
  (cfg.pages || []).forEach((p) => { if (p && (p.sections || []).some((s) => s && (isObj(s.fill) || s.type === 'flowStrip'))) n += followPage(cfg, p, pageCategory(cfg, p), { explicit: false }); });
  (cfg.modals || []).forEach((m) => { if (m && (m.sections || []).some((s) => s && isObj(s.fill))) n += followPage(cfg, m, m.category || '', { explicit: false }); });
  (cfg.blocks || []).forEach((b) => { if (b && b.section && isObj(b.section.fill) && b.section.category && fillSection(cfg, b.section, b.section.category, { explicit: false })) n++; });
  (cfg.flows || []).forEach((f) => { if (f && isObj(f.fill) && f.category && fillFlow(cfg, f, f.category, { explicit: false }) > 0) n++; });
  return n;
}
/** A copy of a saved section: its words and pictures count as a template's, so choosing a service swaps them. Until then it stays as it is. */
export function asTemplate(sec) {
  if (!isObj(sec) || !takesService(sec.type)) return sec; const s = new Set(), K = itemKeys(sec.type);
  ['title', 'eyebrow', 'text', 'lede', 'media', 'model', 'bullets', 'slides', 'boxes', 'stops', 'groups', 'photos', 'computer', 'tablet', 'phone', 'button', K && K.key].filter(Boolean).forEach((k) => eachValue(sec[k], (v) => s.add(markOf(v)), (a) => s.add(markOf('page ' + a.target))));
  sec.fill = { cat: '', s: [...s] }; return sec;
}
const PLACE = { 'items.label': 'names of some steps', 'items.detail': 'texts of some steps', title: 'title', text: 'text', lede: 'text', eyebrow: '', media: 'picture', model: '3D model', computer: 'computer picture', tablet: 'tablet picture', phone: 'phone picture', 'items.title': 'titles of some cards', 'items.text': 'texts of some cards', 'items.media': 'pictures of some cards', 'items.model': '3D models of some cards', 'slides.title': 'titles of some slides', 'slides.text': 'texts of some slides', 'stops.title': 'titles of some stops', 'stops.text': 'texts of some stops', 'stops.model': '3D models of some stops' };
/** The places the service had nothing for and that are still empty, in words: ["picture", "text"]. */
export function toFill(part) {
  const still = (k) => { const [a, b] = k.split('.'); if (!b) return !has(part[k]); const K = a === 'items' ? itemKeys(part.type) : null, L = K ? part[K.key] : part[a], key = K ? { title: K.title, text: K.text, media: K.picture, model: K.model }[b] : b === 'text' && a === 'slides' ? 'lede' : b;
    return (Array.isArray(L) ? L : []).some((x) => isObj(x) && (!x.hidden || x.fillOff) && !has(x[key])); };
  return [...new Set([...blanks(part)].filter((k) => PLACE[k] && still(k)).map((k) => PLACE[k]))];
}
