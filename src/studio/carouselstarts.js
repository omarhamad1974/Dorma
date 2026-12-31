/* ================= NEW CAROUSEL: TEMPLATES AND WHAT GOES IN =================
   A new carousel starts from a template (its look, movement and timing) and from something Dorma already has: a service,
   a page, or a few typed lines. The words and pictures are the site's own; nothing is made up.
   Templates: every ready Hero carousel in blocks.js TEMPLATES (so a new look added there is offered here and on pages),
   then the carousels saved with "Use as a template" (tpl). My carousels, drawn by carousellibpanel.js.
   Pure, no DOM. tests/carouselstarts.test.ts. */
import { shownTemplates, sectionFromTemplate, blankSection, expandBlocks } from './blocks';
import { adCarousels, adName, plainCarousel, addCarousel } from './adcarousels';
import { treeSlides } from './servicesfill';
import { childCategories, catDepth, topCategories } from './libcats';
import { buildEntries } from './catbuild';
import { sentencePairs, isFolder, folderFiles, folderCount } from './servicesource';
import { bankOf, ownLines } from './sentencebank';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const P = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? ''));
const has = (v) => (isObj(v) ? !!(String(v.en || '').trim() || String(v.ar || '').trim()) : !!String(v ?? '').trim());
const T2 = (en, ar) => ({ en, ar });
const two = (v) => (isObj(v) ? { en: v.en || '', ar: v.ar || '' } : { en: String(v || ''), ar: '' });
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
/** Most slides one press makes; more can be added on the timeline. */
export const MAX_SLIDES = 8;
/** The same when the editor chose how deep to go: the whole of a big tree still fits a video. */
export const MAX_DEEP = 20;

/** The templates a new carousel can start from: [{ id, label, hint, own, own words }]. Blank is last. */
export function carouselStarts(cfg) {
  const ready = shownTemplates().filter((t) => t.type === 'heroCarousel').map((t) => ({ id: t.id, label: t.short || t.label.replace(/^Hero carousel:\s*/i, '').replace(/^./, (c) => c.toUpperCase()), hint: t.hint || '', own: false }));
  const own = adCarousels(cfg).filter((a) => a.tpl).map((a) => ({ id: 'own:' + a.id, label: adName(a), hint: 'Your own template.', own: true }));
  return [...ready, ...own, { id: 'blank', label: 'Blank', hint: 'One empty slide and the site’s own settings.', own: false }];
}
/** The carousel section a template gives, with its own sample slides. */
export function startSection(cfg, id) {
  const own = /^own:(.+)$/.exec(id || ''), a = own && adCarousels(cfg).find((x) => x.id === own[1]);
  if (a) { const s = clone(plainCarousel(a)); delete s.name; return s; }
  const t = id && id !== 'blank' ? sectionFromTemplate(id) : null;
  return t && t.type === 'heroCarousel' ? t : { id: rid('s'), type: 'heroCarousel', ...blankSection('heroCarousel'), slides: [{ eyebrow: '', title: T2('New slide', 'شريحة جديدة'), lede: '', media: '' }] };
}

/* ---------- what it is about ---------- */
const buttonFlow = (cfg, name, items) => ({ id: rid('f'), name, separator: 'none', size: 'm', progress: false, display: 'row', design: 'row', center: '', spin: false, details: false, numbers: false,
  anim: { ...((cfg.motion && cfg.motion.flow) || {}) }, custom: { anim: false, colors: false }, colors: {},
  items: items.map((it) => ({ id: rid('x'), kind: 'button', icon: '', svg: '', showIndex: false, detail: '', anim: null, ...it })) });
const pageButton = (page) => ({ label: T2('See more', 'اعرف المزيد'), action: { type: 'page', target: page } });
const slideOf = (e) => ({ eyebrow: two(e.eyebrow), title: two(e.title), lede: two(e.text), media: e.media || '' });

/** Slides about a service: one per service under it (or, with steps, one per group and its services as the steps);
    a service with nothing under it gets one slide per picture of it. depth (servicesource.js DEPTHS): how deep to go,
    '' = what suits the template. */
function fromService(cfg, sec, id, depth = '', per = 0) {
  const c = (cfg.categories || []).find((x) => x && x.id === id); if (!c) return { slides: [], flows: [] };
  const kids = childCategories(cfg, id).filter((k) => !k.off);
  if (!kids.length || depth === 'self') {
    /* its first slide says its short line; the next ones a sentence each of its longer description, when its bank is empty */
    const more = bankOf(cfg, id).length ? [] : sentencePairs(c.desc);
    const E = buildEntries(cfg, id, per > 1 ? per : 5, { seed: id }), slides = E.map((e, i) => slideOf(i ? { eyebrow: c.label, title: e.title, text: more[i - 1] || (more.length ? '' : e.text), media: e.media } : { eyebrow: e.group, title: c.label, text: has(c.text) ? c.text : e.text, media: c.cover || e.media }));
    const flow = c.page && (cfg.pages || []).some((p) => p && p.id === c.page) ? buttonFlow(cfg, P(c.label) + ' button', [pageButton(c.page)]) : null;
    if (flow && slides[0]) slides[0].flowId = flow.id;
    if (!slides.length) slides.push(slideOf({ title: c.label, text: c.text, media: c.cover }));
    slides[0].category = id;
    return { slides, flows: flow && slides[0].flowId ? [flow] : [] };
  }
  const plus = depth.endsWith('+'); depth = depth.replace('+', '');
  const steps = sec.steps === 'stay', R = treeSlides(cfg, { id: rid('n'), category: id, steps: sec.steps, linkTo: 'page', levels: depth === '1' ? '1' : depth === 'all' || steps ? '' : catDepth(cfg, id) <= 1 ? '1' : '' });
  const slides = [], flows = [];
  R.slides.slice(0, depth ? MAX_DEEP : MAX_SLIDES).forEach((s) => { const f = R.flows.find((x) => x.id === s.flowId), k = (cfg.categories || []).find((y) => y && y.id === s._cat);
    /* its own sentence, else its own short text: a sentence borrowed from the company would be the same on every slide */
    const x = { ...slideOf({ eyebrow: s.eyebrow, title: s.title, text: k && !ownLines(k).length && has(k.text) ? k.text : s.lede, media: s.media }), category: s._cat };
    if (f) { const n = clone(f); n.id = rid('f'); delete n.auto; n.name = P(s.title) + (steps ? ' steps' : ' button'); (n.items || []).forEach((it) => { it.id = rid('x'); }); flows.push(n); x.flowId = n.id; }
    slides.push(x); if (k && per > 1 && !steps) slides.push(...morePictures(cfg, k, s.media, per - 1)); });
  if (plus) slides.unshift({ ...slideOf({ title: c.label, text: c.text, media: (buildEntries(cfg, id, 1, { seed: id })[0] || {}).media }), category: id });
  return { slides: slides.slice(0, MAX_DEEP * 2), flows };
}
/** More slides about one service: its other pictures, each with one of its own sentences (none left: no text). */
function morePictures(cfg, c, first, n) {
  const seen = new Set([first]), own = ownLines(c).slice(1).map((l) => l.text), words = own.length ? own : sentencePairs(c.desc);
  return buildEntries(cfg, c.id, n + 6, { seed: c.id }).filter((e) => e.media && !seen.has(e.media) && seen.add(e.media)).slice(0, n).map((e, i) => ({ ...slideOf({ title: c.label, text: words[i] || '', media: e.media }), category: c.id }));
}
/** Slides from a Library folder: one for each picture, clip or 3D model. The words, first found first: the lines typed
    for it (one per slide); on the first slide its name and short description; the file's own title or caption; the
    folder's own sentences (its bank, else those of its longer description). A folder with no texts gives none. */
function fromFolder(cfg, sec, id, count, lines) {
  const c = (cfg.categories || []).find((x) => x && x.id === id), { files, models } = folderFiles(cfg, id), typed = linesToSlides(lines), name = (t) => has(t) && !/\.\w{2,5}$/.test(P(t).trim());
  const own = ownLines(c), more = own.length ? own.map((l) => l.text) : sentencePairs(c.desc), first = has(c.text), top = files.findIndex((m) => m.id === c.cover);
  if (top > 0) files.unshift(...files.splice(top, 1)); let k = 0;
  const slides = files.slice(0, folderCount(cfg, id, count)).map((m, i) => { const t = [m.title, m.caption].find(name) || '', w = typed[i];
    const s = w ? { ...w, media: '' } : !i && first ? slideOf({ title: c.label, text: c.text }) : slideOf({ title: t, text: has(m.description) ? m.description : more[k++] || '' }); if (models) s.model = m.id; else s.media = m.id; return s; });
  if (slides[0]) slides[0].category = id;
  if (models && slides.length) { if (sec.object !== 'step') sec.object = 'slide'; if (!sec.objBehind) sec.objBehind = 'colour'; }
  return { slides, flows: [] };
}
/** Slides (and their step buttons) for a carousel that is about a service or folder (followservice.js). n: a folder's number of files, 0 = what suits. */
export function serviceSlides(cfg, sec, id, depth = '', n = 0) { return isFolder(cfg, id) ? fromFolder(cfg, sec, id, n, '') : fromService(cfg, sec, id, depth); }
/** Slides from a page: one per section that has a title, with its picture (or one of the page's service). */
function fromPage(cfg, id) {
  const page = (expandBlocks(cfg).pages || []).find((p) => p && p.id === id); if (!page) return { slides: [], flows: [] };
  const firstPic = (s) => s.media || s.image || ((s.items || s.slides || s.photos || []).find((x) => x && (x.media || x.image)) || {}).media || ((s.items || []).find((x) => x && x.image) || {}).image || '';
  const secs = (page.sections || []).filter((s) => isObj(s) && !s.hidden && !s.previewOnly && !['contact', 'quote', 'brief', 'gallery', 'logoWall', 'marquee'].includes(s.type));
  const slides = [];
  secs.forEach((s) => { if (s.type === 'heroCarousel') { (s.slides || []).filter((x) => x && !x.hidden && has(x.title)).slice(0, 2).forEach((x) => slides.push(slideOf({ eyebrow: x.eyebrow, title: x.title, text: x.lede, media: x.media || s.defaultMedia }))); return; }
    if (has(s.title)) slides.push(slideOf({ eyebrow: has(s.eyebrow) ? s.eyebrow : page.title, title: s.title, text: has(s.lede) ? s.lede : s.text, media: firstPic(s) })); });
  if (!slides.length) slides.push(slideOf({ title: page.title }));
  slides.length = Math.min(slides.length, MAX_SLIDES);
  fillPictures(cfg, slides, page.category || ((cfg.categories || []).find((c) => c && c.page === id) || {}).id || '');
  const flow = buttonFlow(cfg, P(page.title) + ' button', [pageButton(id)]); slides[0].flowId = flow.id;
  return { slides, flows: [flow] };
}
const AR = /[؀-ۿ]/;
/** Typed lines: one slide per line, "Title: short text" (or Title | text). Arabic lines go in the Arabic boxes; "English / عربي" fills both. */
export function linesToSlides(text) {
  return String(text || '').split(/\n+/).map((l) => l.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').trim()).filter(Boolean).slice(0, 20).map((line) => {
    const m = /^(.{2,80}?)\s*(?:\||:\s|：|\s[–-]\s)\s*(.+)$/.exec(line), parts = m ? [m[1], m[2]] : [line, ''];
    const put = (t) => { const b = /^(.+?)\s+\/\s+(.+)$/.exec(t); if (b && AR.test(b[1]) !== AR.test(b[2])) return AR.test(b[1]) ? T2(b[2], b[1]) : T2(b[1], b[2]); return AR.test(t) ? T2('', t) : T2(t, ''); };
    return { eyebrow: '', title: put(parts[0]), lede: put(parts[1]), media: '' };
  });
}
function fillPictures(cfg, slides, cat) {
  const empty = slides.filter((s) => !s.media); if (!empty.length || !cat) return;
  const used = new Set(slides.map((s) => s.media)), pics = buildEntries(cfg, cat, empty.length + used.size, { seed: cat }).map((e) => e.media).filter((m) => m && !used.has(m));
  empty.forEach((s, i) => { if (pics[i]) s.media = pics[i]; });
}

/**
 * A new carousel from a template, filled. Nothing is saved.
 * @param {any} cfg @param {string} start @param {any} about { kind:'service', id, depth, n, per (pictures for each service), lines (a folder: how many files, typed words) } | { kind:'page', id } | { kind:'words', text, pics:<category id> } | { kind:'' } = the template's own words.
 * @returns {{ section:any, flows:any[], name:string }}
 */
export function planCarousel(cfg, start, about = { kind: '' }) {
  const sec = startSection(cfg, start), base = (sec.slides || [])[0] || {}, a = about || { kind: '' };
  const label = (carouselStarts(cfg).find((s) => s.id === start) || {}).label || 'New carousel';
  let R = null, name = label;
  if (a.kind === 'service') { R = isFolder(cfg, a.id) ? fromFolder(cfg, sec, a.id, a.n, a.lines) : fromService(cfg, sec, a.id, a.depth || '', a.per); name = P(((cfg.categories || []).find((c) => c && c.id === a.id) || {}).label) || name; }
  else if (a.kind === 'page') { R = fromPage(cfg, a.id); name = P(((cfg.pages || []).find((p) => p && p.id === a.id) || {}).title) || name; }
  else if (a.kind === 'words') { const slides = linesToSlides(a.text); fillPictures(cfg, slides, a.pics || ''); R = { slides, flows: [] }; if (slides[0]) name = P(slides[0].title); }
  if (R && R.slides.length) {
    /* a slide keeps what the template set on its slides (places, look, timing), never its words, picture or buttons */
    const style = clone(base) || {}; ['id', 'title', 'eyebrow', 'lede', 'media', 'mobileMedia', 'model', 'skins', 'flowId', 'hidden', 'bankLine', 'category', 'icon', 'svg'].forEach((k) => delete style[k]);
    sec.slides = R.slides.map((s) => ({ ...clone(style), ...s })); delete sec.source; sec.flowId = '';
  } else if (sec.source === 'tree') { // a template that fills itself: with nothing picked, the first company
    const first = topCategories(cfg).find((c) => c.kind === 'service' && !c.off && childCategories(cfg, c.id).length);
    if (first) { const r = planCarousel(cfg, start, { kind: 'service', id: first.id }); return { ...r, name: label }; }
  }
  return { section: sec, flows: (R && R.flows) || [], name };
}
/** Saves a planned carousel: adds its step buttons and the carousel itself. Returns the carousel. */
export function savePlan(cfg, plan, name = '') {
  if (plan.flows.length) cfg.flows = [...(cfg.flows || []), ...plan.flows];
  return addCarousel(cfg, plan.section, { name: name || plan.name, linkPage: '' });
}

/* ---------- on a page ---------- */
const OPENERS = new Set(['hero', 'heroCarousel', 'hero3d', 'pageBanner', 'modelHero', 'forCover']);
/** The page's opening section when a carousel could stand in for it. */
export const openingOf = (page) => { const s = ((page && page.sections) || []).find((x) => isObj(x) && !x.hidden); return s && OPENERS.has(s.type) ? s : null; };
/**
 * Puts a section on a page: 'start' at the top, 'instead' in place of the opening (which stays there, hidden), 'end' last.
 * @returns {any} the section that was hidden, or null
 */
export function placeOn(page, section, where = 'end') {
  page.sections = Array.isArray(page.sections) ? page.sections : [];
  const old = where === 'instead' ? openingOf(page) : null;
  if (old) { old.hidden = true; page.sections.splice(page.sections.indexOf(old), 0, section); return old; }
  if (where === 'end') page.sections.push(section); else page.sections.unshift(section);
  return null;
}
