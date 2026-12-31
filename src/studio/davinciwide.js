/* ================= DA VINCI · EVERYTHING THE STUDIO HAS (pure) =================
   Design → Da Vinci used to mix only the ordinary parts. This file lets it reach the rest: big and moving flows, carousels
   made of printed dots, a 3D object or a walk through a hall, the seven site styles, the modern designs, 3D models and the
   print effects. Free, no AI.
   - POOL: one entry per design: `fam` (its family, never twice in three), `idea` (what leads it, see IDEAS), `at` (levels),
     `ok(X)` (can this material fill it?) and `make(X)` → the section. New entries go here, in the job or kind they suit.
   - wide(…) makes one of them as a mix (surprise.js shape), so previews, thumbs up and "Use this design" work as before.
   - threeOf(…) puts three together: another family each time, and another leading idea whenever the material allows it.
   A design whose words would stay samples, or that needs facts only the editor has, is not offered.
   No DOM. Tested in tests/davinciwide.test.ts. */
import { TEMPLATES, PAGE_STARTERS, blankSection } from './blocks';
import { makeSection, makeFlow, moodFor } from './surprise';
import { setLean, choose, wowFlow, picsFor } from './surprisewow';
import { fillNew } from './followservice';
import { childCategories, isServiceCat } from './libcats';
import { mendQuotes } from './templatefit';
import { serviceModel } from './modelsections';
import { applyPageTheme } from './pagethemes';
import { STYLES, styleOfType, styleOf } from './stylekit';
import { FRESH } from './fresh';
import { showKind, FLOW_SHOW } from './flowshowmodel';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const has = (v) => (isObj(v) ? !!(String(v.en || '').trim() || String(v.ar || '').trim()) : !!String(v ?? '').trim());
const pick = (l, rng) => l[Math.floor(rng() * l.length) % l.length];
function shuffle(list, rng) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** What can lead a design, in the words the picker shows. */
export const IDEAS = { object: 'a 3D object', space: 'depth', motion: 'movement', picture: 'pictures', words: 'big words', colour: 'blocks of colour', list: 'names in order', layout: 'its layout' };
export const ideaWords = (id) => (IDEAS[id] ? 'Led by ' + IDEAS[id] : '');

/* ---------- the material, once for all entries ---------- */
/** X: what an entry may ask. kids = shown services under the chosen one, models = how many of them have a 3D model. */
function about(cfg, M, rng, uid, level) {
  const cat = M.catId || '', kids = cat && isServiceCat(cfg, cat) ? childCategories(cfg, cat).filter((c) => c && !c.off && !c.hidden) : [];
  const models = kids.map((c) => serviceModel(cfg, c.id));
  return { cfg, M, rng, uid, level, cat, kids, models, model: (cat && serviceModel(cfg, cat)) || models.find(Boolean) || '', pics: picsFor(M), items: M.items || [], mood: moodFor(level === 'wild' ? 'wild' : level === 'fresh' ? 'wow' : 'tidy', rng) };
}
const tree = (X) => X.kids.length > 1, photos = (X) => X.pics.length >= 3, anyPic = (X) => X.pics.length > 0, listed = (X) => X.items.length > 1;
const template = (id) => TEMPLATES.find((t) => t.id === id);

/* ---------- filling a ready section ---------- */
const HEADS = ['eyebrow', 'title', 'text'];
const slideButton = (a) => ({ label: a && a.type !== 'none' ? { en: 'See more', ar: 'اعرف المزيد' } : '', action: clone(a || { type: 'none', target: '' }) });
/** The words and pictures of the material, written straight in (a page's own words, or the samples to replace). */
function pourWords(s, M, X) {
  const b = blankSection(s.type) || {}; HEADS.forEach((k) => { if (k in s || k in b) s[k] = clone(M[k] || ''); });
  if ('media' in s || 'media' in b) s.media = X.pics[0] || '';
  if (Array.isArray(s.items) && s.items.length && X.items.length) { const it = s.items[0]; s.items = X.items.slice(0, 8).map((m) => ({ ...clone(it), title: clone(m.title), text: clone(m.text || ''), ...('media' in it ? { media: m.media || '' } : {}), ...('icon' in it ? { icon: m.icon || '' } : {}), ...(isObj(it.button) ? { button: slideButton(m.action) } : {}), ...(isObj(it.action) ? { action: clone(m.action) } : {}) })); }
}
/** The source of a list: the services, the Library folder, or the material's own pictures. */
function source(s, X) {
  const b = blankSection(s.type) || {};
  if (s.source === 'library' && X.M.from !== 'category') { s.source = 'pick'; if ('photos' in b) s.photos = X.pics.slice(0, 12).map((media) => ({ media, caption: '' })); }
  else if (s.source === 'library' && 'categories' in b) s.categories = [X.cat];
  if ('category' in b && (s.source === 'tree' || !('source' in b))) s.category = X.cat;
}
/** Ready sections, new and filled. keep: their own headline stays (a closing says its own thing). */
function ready(X, ids, { set = {}, keep = false } = {}) {
  const list = ids.map((id) => { const t = template(id); if (!t) return null; const s = { ...blankSection(t.type), ...clone(t.make()), ...clone(set), id: X.uid('s'), type: t.type }; source(s, X); return s; }).filter(Boolean);
  if (!keep) { const open = list.filter((s) => !/Contact$/.test(s.type)); if (X.M.from === 'category') fillNew(X.cfg, open, X.cat); else open.forEach((s) => pourWords(s, X.M, X)); }
  list.forEach((s) => { mendQuotes(X.cfg, s); if ('model' in s && X.model) s.model = X.model; if ('media' in s && !s.media && s.type !== 'freeLayout') s.media = X.pics[0] || ''; }); // an optional picture is left empty by fillNew: these designs need it
  return list;
}
const one = (id, o) => (X) => ready(X, [id], o)[0];

/** An ordinary section in one of its modern designs. */
const modern = (type, fresh, more = {}) => (X) => {
  const s = makeSection(X.M, type, { rng: X.rng, uid: X.uid, level: 'tidy', mood: X.mood }); if (!s) return null;
  ['imgfx', 'bgfx', 'edgeTop', 'edgeBottom', 'cardLook', 'arrange'].forEach((k) => delete s[k]);
  return { ...s, headStyle: 'none', fresh, freshPaint: X.level === 'close' ? 'calm' : pick(['', '', 'calm'], X.rng), ...more };
};

/* ---------- carousels ---------- */
/** A Hero carousel in a ready look: it follows the services when there are some under the chosen one. */
const carousel = (id, set = () => ({}), slide = {}) => (X) => {
  const t = id && template(id), s = { ...blankSection('heroCarousel'), hud: false, autoplay: true, controls: pick(['sides', 'bottom', 'bar'], X.rng), ...(t ? clone(t.make()) : {}), id: X.uid('s'), type: 'heroCarousel', timing: { ...((t && t.make().timing) || {}) }, ...set(X) };
  if (tree(X)) Object.assign(s, { source: 'tree', category: X.cat, linkTo: 'page', levels: '', lineFrom: 'bank', linkLabel: { en: 'See the service', ar: 'عرض الخدمة' }, slides: [] });
  else {
    delete s.source; s.steps = ''; const L = X.items.length > 1 ? X.items.slice(0, 6) : X.pics.slice(0, 5).map((media, i) => ({ title: i ? '' : X.M.title, text: i ? '' : X.M.text, media }));
    s.slides = L.map((it, i) => ({ ...clone(slide), eyebrow: clone(X.M.title || ''), title: clone(it.title || X.M.title || ''), lede: clone(it.text || ''), media: it.media || X.pics[i % Math.max(1, X.pics.length)] || 'm-nebula', flowId: '' }));
  }
  s.headIn = choose('headIn', X.mood.headIn, X.rng); return s;
};
/** The carousel that follows the page's style, in one of its five looks. */
const slides = (look) => (X) => {
  const s = { ...blankSection('styleSlides'), id: X.uid('s'), type: 'styleSlides', look, eyebrow: clone(X.M.eyebrow || ''), title: clone(X.M.title || ''), auto: pick([0, 5, 7], X.rng), tone: '', limit: 8 };
  if (tree(X) && look !== 'strip') return { ...s, source: 'tree', category: X.cat };
  if (X.items.filter((it) => it.media).length > 2) return { ...s, source: 'pick', items: X.items.slice(0, 8).map((it) => ({ title: clone(it.title), text: clone(it.text || ''), media: it.media || '', button: slideButton(it.action) })) };
  return { ...s, source: 'pick', items: X.pics.slice(0, 8).map((media) => ({ title: '', text: '', media, button: slideButton(null) })) };
};
/** Every service as its own 3D object; pick one and it comes forward. */
const objects = (X) => ({ ...blankSection('modelGallery'), id: X.uid('s'), type: 'modelGallery', title: clone(X.M.title || ''), text: clone(X.M.text || ''), layout: pick(['under', 'beside'], X.rng), source: 'pick', sway: true,
  items: X.kids.map((c, i) => ({ c, model: X.models[i] })).filter((x) => x.model).slice(0, 8).map(({ c, model }) => ({ model, title: clone(c.label), text: clone(c.text || ''), service: c.id, button: { label: '', action: { type: 'none', target: '' } } })) });
const varied = (X) => new Set(X.models.filter(Boolean)).size;

const ALL = ['close', 'fresh', 'wild'], LIVELY = ['fresh', 'wild'];
const E = (fam, idea, name, at, ok, make) => ({ fam, idea, name, at, ok, make });
const CAROUSELS = [
  E('dots', 'motion', 'Printed dots', LIVELY, (X) => photos(X), carousel('hero-steps-dots', (X) => ({ dotSize: pick([0.7, 1, 1.4], X.rng) }))),
  E('walk', 'space', 'Walk through a hall', LIVELY, (X) => photos(X), carousel('hero-walk', (X) => ({ hallGates: X.rng() < 0.7, hallMirror: X.rng() < 0.7 }))),
  E('guide', 'object', 'One 3D object that moves along', LIVELY, (X) => tree(X) && !!X.model && anyPic(X), carousel('hero-object-guide', (X) => ({ objModel: X.model }))),
  E('object', 'object', 'A 3D object for each service', LIVELY, (X) => tree(X) && varied(X) > 1 && X.models.filter(Boolean).length * 2 >= X.kids.length, carousel('hero-object-each')),
  E('shelf3d', 'object', '3D objects to pick and turn', LIVELY, (X) => varied(X) > 2, objects),
  E('film', 'picture', 'Film strip', LIVELY, (X) => photos(X), slides('film')),
  E('posters', 'colour', 'Posters', LIVELY, (X) => photos(X), slides('posters')),
  E('strip', 'picture', 'Wide pictures in a strip', LIVELY, (X) => photos(X), slides('strip')),
  E('spread', 'words', 'Magazine pages', ALL, (X) => photos(X) && listed(X), slides('spread')),
  E('shelf', 'list', 'A calm row of cards', ['close'], (X) => photos(X), slides('shelf')),
  E('stage', 'words', 'Rounded stage, giant title', ALL, () => true, carousel('', (X) => ({ fresh: 'poster', freshPaint: X.level === 'close' ? 'calm' : '' }))),
  E('circle', 'layout', 'Words beside a round picture', ALL, () => true, carousel('', (X) => ({ layout: 'side', sideShape: pick(['circle', 'ring'], X.rng) }))),
];

/* ---------- sections, by job ---------- */
const service = (id) => E(id, 'list', '', LIVELY, tree, one(id));
const PICTURES = (id, idea = 'picture') => E(id, idea, '', LIVELY, photos, one(id));
const FRESH_WORDS = (type, v) => ((FRESH[type] || []).find((x) => x[0] === v) || [])[1] || v;
const M = (type, v, idea, ok, o = {}) => E('m-' + type + '-' + v, idea, 'Modern: ' + FRESH_WORDS(type, v).replace(/^./, (c) => c.toLowerCase()), ALL, ok, modern(type, v, o));
const JOBS = {
  open: [
    E('press-hero', 'motion', '', LIVELY, anyPic, one('press-hero')), E('street-gate', 'motion', '', LIVELY, anyPic, one('street-gate')), E('street-hero', 'words', '', LIVELY, anyPic, one('street-hero')), E('press-intro', 'words', '', LIVELY, anyPic, one('press-intro')),
    E('screen-open', 'space', '', LIVELY, tree, one('screen-open')), E('wall-open', 'colour', '', LIVELY, tree, one('wall-open')), E('cover-open', 'picture', '', LIVELY, anyPic, one('cover-open')), E('table-hero', 'picture', '', LIVELY, anyPic, one('table-hero')),
    E('model-hero', 'object', '', LIVELY, (X) => !!X.model, one('model-hero')), E('model-hero-giant', 'object', '', ['wild'], (X) => !!X.model, one('model-hero-giant')),
    E('dots-word', 'motion', 'Moving dots that form your name', LIVELY, (X) => has((X.cfg.site || {}).brand), one('dots-word')), E('print-opening', 'motion', '', LIVELY, anyPic, one('print-opening')), E('cmyk-opening', 'picture', '', LIVELY, anyPic, one('cmyk-opening')),
    M('hero', 'split', 'colour', anyPic), M('hero', 'frame', 'picture', anyPic)],
  services: [
    ...['press-fan', 'press-follow', 'street-list', 'street-panels', 'table-stack', 'cover-services'].map(service),
    E('screen-services', 'space', '', LIVELY, tree, one('screen-services')), E('screen-detail', 'motion', '', LIVELY, tree, one('screen-detail')), E('wall-services', 'colour', '', LIVELY, tree, one('wall-services')), E('reveal-services', 'motion', '', LIVELY, (X) => tree(X) && photos(X), one('reveal-services')),
    E('show-services', 'object', '', LIVELY, (X) => tree(X) && varied(X) > 1, one('show-services')), E('model-menu', 'object', '', LIVELY, (X) => tree(X) && varied(X) > 1, one('model-menu')), E('objects', 'object', '3D objects to pick and turn', LIVELY, (X) => varied(X) > 2, objects),
    M('cards', 'solid', 'colour', listed), M('cards', 'posters', 'picture', (X) => X.items.filter((i) => i.media).length > 1), M('features', 'blocks', 'colour', listed), M('tabs', 'doors', 'words', listed), M('tabs', 'stage', 'layout', listed), M('services', 'bold', 'words', tree, { layout: 'columns' })],
  story: [
    E('press-intro', 'words', '', LIVELY, anyPic, one('press-intro')), E('screen-intro', 'motion', '', LIVELY, anyPic, one('screen-intro')), E('wall-intro', 'colour', '', LIVELY, anyPic, one('wall-intro')), E('cover-intro', 'words', '', LIVELY, anyPic, one('cover-intro')), E('show-intro', 'object', '', LIVELY, (X) => !!X.model, one('show-intro')),
    E('cmyk-part', 'picture', '', LIVELY, anyPic, one('cmyk-part')), E('print-part', 'motion', '', LIVELY, anyPic, one('print-part')),
    M('imageText', 'layer', 'picture', anyPic), M('division', 'panel', 'colour', (X) => listed(X) && anyPic(X)), M('about', 'giant', 'words', (X) => has(X.M.text))],
  pictures: [
    ...['press-sheets', 'street-road', 'table-desk', 'screen-work', 'show-work', 'wall-work', 'cover-work'].map((id, i) => PICTURES(id, ['motion', 'space', 'layout', 'picture', 'space', 'colour', 'words'][i])),
    E('film', 'picture', 'Film strip', LIVELY, photos, slides('film')),
    ...[['stagger', 'layout'], ['wall', 'picture'], ['lead', 'picture']].map(([v, idea]) => M('gallery', v, idea, (X) => X.M.from === 'category' && photos(X)))],
  contact: [
    ...STYLES.map((s) => E(s.id + '-contact', { press: 'layout', street: 'words', table: 'list', screen: 'space', show: 'colour', wall: 'colour', cover: 'picture' }[s.id], '', LIVELY, () => true, one(s.id + '-contact', { keep: true }))),
    ...['block', 'ticket', 'line', 'burst'].map((v, i) => M('cta', v, ['colour', 'layout', 'words', 'motion'][i], () => true))],
  offer: [
    ...['block', 'ticket', 'line', 'burst'].map((v, i) => M('cta', v, ['colour', 'layout', 'words', 'motion'][i], () => true)),
    E('fl-poster-ring', 'picture', '', LIVELY, (X) => X.M.from === 'category' && photos(X), one('fl-poster-ring')), E('cmyk-part', 'picture', '', LIVELY, anyPic, one('cmyk-part')), E('model-hero-giant', 'object', '', LIVELY, (X) => !!X.model, one('model-hero-giant')), E('print-part', 'motion', '', LIVELY, anyPic, one('print-part'))],
};

/* ---------- flows ---------- */
const FLOW_WORDS = { wheel: ['Big wheel', 'the pictures turn to the pointer'], road: ['Step path as a road', 'the steps stand along a road that draws itself'], story: ['Story down the page', 'each step comes forward as you scroll'], panels: ['Picture panels', 'tap a name and its picture opens'], orbit: ['Circle', 'small buttons in a circle'], path: ['Step path', 'small steps on a line'], timeline: ['Timeline', 'steps on a line, one under the other'], row: ['Row', 'small buttons in a row'], reveal: ['Row that opens', 'each item opens its own panel'] };
/** The family of a flow: the big look it gets, or how the simple one stands. */
export const flowFam = (cfg, f) => showKind(cfg, f, '') || (f.display === 'reveal' ? 'reveal' : f.display === 'tabs' ? 'tabs' : f.design || 'row');
const flowOf = (design, display, look) => (X) => {
  const f = X.level === 'close' ? makeFlow(X.M, { rng: X.rng, uid: X.uid, level: 'tidy', mood: X.mood }) : wowFlow(X.M, X.mood, X.rng, X.uid, { display });
  Object.assign(f, { design, display, look, progress: design === 'path' || design === 'timeline' });
  if (look === 'show') { f.auto = pick(['', 4, 7, 0], X.rng); f.picSide = pick(['', 'end'], X.rng); f.items.forEach((it, i) => { if (!it.media) it.media = X.pics[i % X.pics.length] || ''; }); }
  return f;
};
const FLOWS = [
  ...[['wheel', 'motion', 'orbit', 'row'], ['road', 'layout', 'path', 'row'], ['story', 'picture', 'timeline', 'row'], ['panels', 'colour', 'row', 'tabs']].map(([fam, idea, d, disp]) => E(fam, idea, '', LIVELY, (X) => listed(X) && X.items.length > 2 && photos(X), flowOf(d, disp, 'show'))),
  ...['orbit', 'path', 'timeline', 'row'].map((d) => E(d, 'list', '', ['close'], () => true, flowOf(d, 'row', 'plain'))),
  E('reveal', 'words', '', LIVELY, (X) => X.items.length > 2, flowOf('row', 'reveal', 'plain')),
];

/* ---------- whole pages in one site style ---------- */
/** Parts that need facts or words only the editor has. */
const NEEDS_YOU = new Set(['giant-numbers', 'table-numbers', 'press-state', 'street-full', 'show-cards', 'press-cards', 'screen-cards', 'wall-cards', 'cover-cards', 'table-talk', 'table-line']);
const partsOf = (p) => p.parts.filter((id) => !NEEDS_YOU.has(id));
const starters = PAGE_STARTERS.filter((p) => p.theme && styleOf(p.theme) && !/about$/.test(p.id) && partsOf(p).length > 2);
const WHAT = { press: 'motion', street: 'words', table: 'picture', screen: 'space', show: 'object', wall: 'colour', cover: 'layout' };
const PAGES = starters.map((p) => E(p.theme, WHAT[p.theme], p.theme, LIVELY, (X) => tree(X) && photos(X), (X) => {
  const page = { sections: ready(X, partsOf(p)) }; applyPageTheme(page, p.theme); return page;
}));

const poolOf = (S) => (S.kind === 'carousel' ? CAROUSELS : S.kind === 'flow' ? FLOWS : S.kind === 'page' ? PAGES : JOBS[S.job] || JOBS.open);
/** Every design there is for a question (the tests walk through it). */
export const POOL = { carousel: CAROUSELS, flow: FLOWS, page: PAGES, ...JOBS };
const nameOf = (e) => { const t = template(e.fam); return e.name || (t ? String(t.short || t.label).split(':').pop().replace(/\s*\(.*\)\s*$/, '').trim().replace(/^./, (c) => c.toUpperCase()) : e.fam); };

/** One design of the pool as a mix, or null when this material can't fill it.
 * @param {any} cfg @param {any} S @param {any} M0 @param {any} entry @param {{ rng?: () => number, uid?: any, lean?: any }} [o] @returns {any} */
export function wide(cfg, S, M0, entry, { rng = Math.random, uid, lean = null } = {}) {
  setLean(lean);
  try {
    const X = about(cfg, M0, rng, uid, S.level); if (!entry.ok(X)) return null; const got = entry.make(X); if (!got) return null;
    const say = (more) => [ideaWords(entry.idea), more].filter(Boolean).join(' · '), base = { kind: S.kind || 'section', level: S.level, idea: entry.idea, fam: entry.fam, sig: 'w:' + entry.fam, flows: [] };
    if (S.kind === 'flow') { const w = FLOW_WORDS[entry.fam]; return { ...base, label: w[0], sub: say(w[1]), flow: got, flows: [got] }; }
    if (S.kind === 'page') { const st = styleOf(entry.fam); return { ...base, label: st.label, sub: 'A whole page in this site style · ' + got.sections.length + ' parts', page: { nav: false, layout: 'cinematic', title: has(M0.title) ? clone(M0.title) : { en: 'New page', ar: 'صفحة جديدة' }, category: X.cat, ...got } }; }
    const st = styleOf(styleOfType(got.type)); return { ...base, label: nameOf(entry), sub: say(st ? 'from the style “' + st.label + '”' : ''), section: got };
  } finally { setLean(null); }
}

/* ---------- three that differ ---------- */
const MIX_IDEA = { slider3d: 'space', hero3d: 'space', photo: 'picture', pageBanner: 'picture', hero: 'picture', heroCarousel: 'picture', gallery: 'picture', imageText: 'picture', bento: 'layout', marquee: 'motion', flowStrip: 'motion', timeline: 'list', cta: 'words', about: 'words', cards: 'list', features: 'list', steps: 'list', tabs: 'layout', services: 'list', division: 'layout' };
/** What a design is, for telling it from the next: its family and what leads it. d: { spec } | { mix }. */
export function whatIs(cfg, d) {
  if (d.spec) return { fam: 'new:' + String(d.name || '').split(',')[0], idea: 'layout' };
  const m = d.mix; if (m.fam) return { fam: m.fam, idea: m.idea };
  if (m.kind === 'flow') { const fam = flowFam(cfg, m.flow); return { fam, idea: (FLOWS.find((e) => e.fam === fam) || {}).idea || 'list' }; }
  if (m.kind === 'page') return { fam: 'mix:' + m.mood, idea: 'mix' };
  return { fam: m.section.type, idea: MIX_IDEA[m.section.type] || 'layout' };
}
/** Where each of the three comes from. wide = this file, layout = a new layout (davincirules.js), mix = surprise.js. */
export function planFor(S) {
  const close = S.level === 'close', wild = S.level === 'wild';
  if (S.kind === 'flow') return ['wide', 'wide', 'wide'];
  if (S.kind === 'carousel') return close ? ['mix', 'wide', 'wide'] : wild ? ['wide', 'wide', 'wide'] : ['wide', 'wide', 'mix'];
  if (S.kind === 'page') return close ? ['mix', 'mix', 'mix'] : ['wide', 'wide', 'mix'];
  return close ? ['mix', 'wide', 'mix'] : wild ? ['wide', 'wide', 'mix'] : ['wide', 'layout', 'mix'];
}
/**
 * n designs, each from another family and, as far as the material allows, each led by something else.
 * from: { wide, layout, mix } = makers of one design (or null); have: designs already chosen; seen: families shown before
 * ('fam:…'), so "Three more" goes through all of them before one comes back.
 * @param {any} cfg @param {any} S @param {any} M0
 * @param {{ n?: number, rng?: () => number, uid?: any, seen?: Set<string>, have?: any[], ok?: (d: any) => boolean, lean?: any, layout?: null | (() => any), mix: () => any }} o
 */
export function threeOf(cfg, S, M0, { n = 3, rng = Math.random, uid, seen = new Set(), have = [], ok = () => true, lean = null, layout = null, mix }) {
  const out = [], known = have.map((d) => whatIs(cfg, d)), fams = new Set(known.map((x) => x.fam)), ideas = new Set(known.map((x) => x.idea));
  const key = (e) => 'fam:' + S.kind + (S.job || '') + ':' + (e.fam || e), X = about(cfg, M0, rng, uid, S.level), all = poolOf(S).filter((e) => e.at.includes(S.level) && e.ok(X));
  const take = (d, w) => { fams.add(w.fam); ideas.add(w.idea); out.push(d); };
  const wideOne = () => {
    const free = shuffle(all.filter((e) => !fams.has(e.fam)), rng); if (!free.length) return false;
    if (free.every((e) => seen.has(key(e)))) all.forEach((e) => { if (!fams.has(e.fam)) seen.delete(key(e)); }); // all of them were shown: start again
    /* new to the eye first, then another leading idea */
    const like = lean && Array.isArray(lean.flowDesign) && S.kind === 'flow' ? new Set(lean.flowDesign.map((d) => FLOW_SHOW[d] || 'panels')) : null; // the AI read a direction from an idea or a picture
    const rank = (e) => (like && like.has(e.fam) ? -4 : 0) + (seen.has(key(e)) ? 2 : 0) + (ideas.has(e.idea) ? 1 : 0);
    for (const e of free.sort((a, b) => rank(a) - rank(b))) {
      const m = wide(cfg, S, M0, e, { rng, uid, lean }); if (!m) continue; const d = { name: m.label, say: m.sub, by: 'rules', mix: m }; if (!ok(d)) continue;
      seen.add(key(e)); take(d, e); return true;
    }
    return false;
  };
  const other = (make) => { let last = null; // another idea is asked for first; then another family is enough
    for (let t = 0; t < 24; t++) { const d = make && make(); if (!d) break; const w = whatIs(cfg, d); if (fams.has(w.fam) || !ok(d)) continue; if (!ideas.has(w.idea)) { take(d, w); return true; } last = last || [d, w]; if (t > 11) break; }
    if (last) { take(last[0], last[1]); return true; } return false; };
  const by = { wide: wideOne, layout: () => other(layout), mix: () => other(mix) };
  const plan = planFor(S).slice(0, n); for (const p of plan) { if (out.length < n && !by[p]()) for (const q of ['wide', 'mix', 'layout']) if (q !== p && by[q]()) break; }
  /* too little to choose from (sample words, no pictures): ordinary mixes, different ones, make up the number */
  for (let t = 0; t < 12 && out.length < n; t++) { const d = mix && mix(); if (!d) break; if (ok(d)) out.push(d); }
  return out;
}
