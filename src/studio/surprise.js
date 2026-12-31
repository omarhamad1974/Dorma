/* ================= DA VINCI · MODEL =================
   Pure helpers (no DOM; tested in tests/surprise.test.ts) behind Design → Da Vinci's mixes (davincimix.js). No AI and no cost:
   it mixes what the studio already has (section kinds, ready-made template looks, flow designs, section entrances,
   title styles, picture reveals and shapes, soft edges, background effects, edge shapes) with a few simple rules so the
   mix always looks tidy, and leaves out mixes the site already uses.

   What can be made (KINDS): a section of a chosen kind (or any), a saved section, a carousel, a flow, or a whole page.
   The words and pictures come from a category (its name, short line, sentence bank, the services or folders under it
   and their cover pictures), from a page's own words, or from sample words to replace. Nothing is ever invented.

   The rules ("moods" keep a section's effects in one family):
   - One mood per section, and one per page, so a page reads as one piece.
   - At most two loud effects on one section (a background effect, a loud title style, an edge shape, a picture shape).
   - A picture shape and soft picture edges never go together (both cut the picture); heroes get neither.
   - Picture effects only where there are pictures; card hover only on kinds that have cards.
   - On a page, an edge shape is only on one side of a boundary, and two sections in a row never share a background effect.
   - A mix whose fingerprint (kind, layout, entrance, title style, background effect, edges) is already on the site is
     tried again, so what comes out differs from what is there.
   - Columns follow the number of items (3 or 6 items → 3 columns, 4 or 8 → 4, 2 → 2). */
import { styleKind } from './secstyle';
import { TEMPLATES, blankSection } from './blocks';
import { restyle, lookOf, FLOW_LOOKS } from './restyle';
import { childCategories, isServiceCat } from './libcats';
import { picsOf, coverOf } from './servicesfill';
import { pickLine } from './sentencebank';
import { SLIDER_EFFECTS } from './motionlibs';
import { WILD_ALL_MOODS, WILD_PAGE_PLANS, wildDress, wildTouches, wildNeighbours } from './surprisewild';
import { WOW_MOODS, WOW_PAGE_PLANS, levelOf, isBig, setLean, choose, leanOrder, wowDress, wowSection, wowTouches, wowKindsFor, wowFlow, wowNeighbours, picsFor } from './surprisewow';
export { LEVELS } from './surprisewow';

const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const T2 = (en, ar) => ({ en, ar });
const A = (type = 'none', target = '') => ({ type, target });
const P = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v.en || v.ar || '' : String(v ?? ''));
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const filled = (v) => (isObj(v) ? !!(String(v.en || '').trim() || String(v.ar || '').trim()) : String(v ?? '').trim() !== '');

/** What the editor can ask for. */
export const KINDS = [['section', 'A section'], ['block', 'A saved section'], ['carousel', 'A carousel'], ['flow', 'A flow'], ['page', 'A whole page']];
/** Section kinds the mixer knows how to dress well, with their studio names. '' = any of them. */
export const SECTION_KINDS = [['', 'Any kind (surprise me)'], ['cards', 'Cards'], ['features', 'Feature list'], ['steps', 'Steps'], ['tabs', 'Tabs'], ['bento', 'Tile grid'],
  ['division', 'Division (picture, text and linked items)'], ['imageText', 'Image and text'], ['hero', 'Hero'], ['pageBanner', 'Banner'], ['about', 'Short statement'], ['cta', 'Call to action'],
  ['gallery', 'Photo grid'], ['services', 'Services (follows the tree)'],
  ['slider3d', '3D slider (Wow)'], ['hero3d', '3D moving picture hero (Wow)'], ['photo', 'Picture in a word or shape (Wow)'], ['marquee', 'Moving strip (Wow)'],
  ['flowStrip', 'Flow to explore, with pictures (Wow)'], ['timeline', 'Timeline (Wow)']];
/** Kinds that come up on their own only at the Wow level (they can still be picked by name at any level). */
/** Kinds whose pictures stand alone, so a picture shape or soft edges look right (not tiles, sliders or text over pictures). */
const CUT_OK = new Set(['imageText', 'division', 'gallery', 'cards', 'features', 'tabs', 'steps']);
const WOW_KINDS = new Set(['slider3d', 'hero3d', 'photo', 'marquee', 'flowStrip', 'timeline']);
const WITH_ITEMS = new Set(['cards', 'features', 'steps', 'tabs', 'bento', 'division']);
const HAS_CARDS = new Set(['cards', 'features', 'bento', 'tabs', 'services', 'steps']);
export const NAME = Object.fromEntries(SECTION_KINDS);

/* ---------- moods: effects that belong together ---------- */
export const MOODS = [
  { id: 'calm', label: 'Calm', in: ['fade', 'rise'], head: ['none', 'none', 'underline'], headIn: ['', 'fade', 'lines'], hover: ['lift', 'border'], reveal: ['none', 'wipe', 'blur'],
    shape: ['none', 'rounded'], feather: ['none', 'edges', 'bottom'], bgfx: ['none'], edge: ['none', 'none', 'curve'], flow: ['fade', 'rise'] },
  { id: 'bold', label: 'Bold', in: ['scale', 'zoom', 'skew', 'stagger'], head: ['gradient', 'marker', 'none'], headIn: ['words', 'chars'], hover: ['tilt', 'glow', 'zoom'], reveal: ['iris', 'diagonal', 'split'],
    shape: ['slant', 'notch', 'hexagon', 'none'], feather: ['none'], bgfx: ['contours', 'grid', 'waves', 'none'], edge: ['slant', 'zigzag', 'none'], flow: ['pop', 'scale'] },
  { id: 'print', label: 'Print house', in: ['wipe', 'rise', 'stagger'], head: ['cmyk', 'outline', 'none'], headIn: ['type', 'chars', ''], hover: ['shine', 'border'], reveal: ['cmyk', 'bars', 'tiles'],
    shape: ['none', 'notch'], feather: ['none', 'spray'], bgfx: ['stripes', 'goo', 'none'], edge: ['cmyk', 'torn', 'none'], flow: ['slideLeft', 'pop'] },
  { id: 'cinema', label: 'Cinematic', in: ['blur', 'curtain', 'iris'], head: ['shimmer', 'glow', 'none'], headIn: ['blur', 'lines'], hover: ['zoom', 'glow'], reveal: ['curtain', 'zoom', 'spot'],
    shape: ['none', 'arch'], feather: ['none', 'oval', 'topBottom'], bgfx: ['orbits', 'reveal', 'none'], edge: ['wave', 'curve', 'none'], flow: ['blur', 'fade'] },
  { id: 'soft', label: 'Soft', in: ['rise', 'fade', 'tilt'], head: ['none', 'gradient'], headIn: ['words', 'fade'], hover: ['lift', 'shine'], reveal: ['spot', 'blur', 'none'],
    shape: ['none', 'pill', 'blob'], feather: ['oval', 'brush', 'blob', 'none'], bgfx: ['waves', 'none'], edge: ['wave', 'curveIn', 'none'], flow: ['rise', 'fade'] },
];
const LOUD_HEAD = new Set(['gradient', 'shimmer', 'glow', 'cmyk', 'outline', 'marker']);
const any = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

/* ---------- where the words and pictures come from ---------- */
/**
 * The material: { from, catId, eyebrow, title, text, media: [picture ids], items: [{ title, text, media, icon, action }] }.
 * from: { category } | { page } | {} (sample words to replace).
 */
export function gather(cfg, from = {}) {
  const M = gatherWords(cfg, from), th = (cfg && cfg.theme) || {};
  /* an icon only counts when the site has it (the live site draws icons from cfg.icons only) */
  const have = new Set(((cfg && cfg.icons) || []).map((i) => i && i.id));
  M.items.forEach((it) => { if (it.icon && !have.has(it.icon)) it.icon = ''; });
  M.colors = { accent: th.accent || '', ink: th.ink || '' }; // the site's own colours (Wow colour filters use them)
  return M;
}
function gatherWords(cfg, from) {
  const cats = (cfg && cfg.categories) || [];
  const c = from.category ? cats.find((x) => x && x.id === from.category) : null;
  if (c) {
    const parent = cats.find((x) => x && x.id === c.parent);
    const pageOk = (id) => !!(id && ((cfg.pages || []).some((p) => p && p.id === id)));
    const line = (k, n) => (filled(k.text) ? clone(k.text) : clone(pickLine(cfg, k.id, n, 'surprise') || ''));
    const kids = childCategories(cfg, c.id).filter((k) => k && !k.off);
    const items = kids.map((k, i) => ({ title: clone(k.label), text: line(k, i), media: coverOf(cfg, k), icon: k.icon || '', action: pageOk(k.page) ? A('page', k.page) : A() }));
    const media = picsOf(cfg, c, 12);
    return { from: 'category', catId: c.id, service: isServiceCat(cfg, c.id), kids: kids.length, eyebrow: parent ? clone(parent.label) : '', title: clone(c.label), text: line(c, 0), media, items,
      button: pageOk(c.page) ? { label: T2('See more', 'المزيد'), action: A('page', c.page) } : null };
  }
  const p = from.page ? (cfg.pages || []).find((x) => x && x.id === from.page) : null;
  if (p) {
    const secs = (p.sections || []).filter((s) => s && !s.hidden);
    const head = secs.find((s) => filled(s.title)) || {};
    const withItems = secs.find((s) => Array.isArray(s.items) && s.items.filter((it) => it && filled(it.title)).length >= 2);
    const media = [];
    const addPic = (m) => { if (typeof m === 'string' && m && !m.startsWith('m-') && !media.includes(m)) media.push(m); };
    secs.forEach((s) => { addPic(s.media); (s.items || []).forEach((it) => it && addPic(it.media)); (s.slides || []).forEach((sl) => sl && addPic(sl.media)); });
    const items = withItems ? withItems.items.filter((it) => it && filled(it.title)).map((it) => ({ title: clone(it.title), text: clone(it.text || ''), media: it.media || it.image || '', icon: it.icon || '',
      action: it.button && it.button.action ? clone(it.button.action) : it.action ? clone(it.action) : A() })) : [];
    return { from: 'page', catId: p.category || '', service: false, kids: 0, eyebrow: clone(head.eyebrow || ''), title: clone(head.title || p.title || ''), text: clone(head.text || head.lede || ''), media, items, button: null };
  }
  const S = (en, ar) => T2(en, ar), LINE = S('One or two lines about it.', 'سطر أو سطران عنه.');
  return { from: 'sample', catId: '', service: false, kids: 0, eyebrow: S('A short label', 'عنوان صغير'), title: S('A clear heading for this part', 'عنوان واضح لهذا الجزء'),
    text: S('One sentence that says what the visitor will find here.', 'جملة واحدة تقول للزائر ما سيجده هنا.'), media: [],
    items: [S('First point', 'النقطة الأولى'), S('Second point', 'النقطة الثانية'), S('Third point', 'النقطة الثالثة')].map((t) => ({ title: t, text: LINE, media: '', icon: '', action: A() })),
    button: { label: S('Request a quote', 'اطلب عرض سعر'), action: A('modal', 'md-quote') } };
}
/** Which section kinds suit this material (a photo grid needs pictures, Services a service with something under it). */
export function kindsFor(M) {
  return SECTION_KINDS.map((k) => k[0]).filter((t) => {
    if (!t) return false;
    if (t === 'gallery') return M.from === 'category' && M.media.length >= 3;
    if (t === 'services') return M.from === 'category' && M.service && M.kids > 0;
    if (WITH_ITEMS.has(t)) return M.items.length >= 2;
    if (t === 'imageText') return M.media.length > 0;
    if (t === 'about') return filled(M.text);
    if (WOW_KINDS.has(t)) return wowKindsFor(M).includes(t);
    return true;
  });
}

/* ---------- one section ---------- */
const NOT_LOOK = new Set(['pick', 'sort', 'prices', 'open', 'filterBy', 'show', 'form', 'source', 'category', 'version', 'phoneFirst', 'fit', 'in', 'loop', 'mask', 'captions', 'layout', 'linkTo', 'levels', 'controls', 'auto', 'first', 'effect', 'dir']);
/** Random settings of the kind's own look (data.js SECTION_TYPES select fields that are not Advanced). */
function layoutDice(type, types, rng) {
  const T = types && types[type], out = {};
  if (!T || !Array.isArray(T.fields)) return out;
  T.fields.forEach(([k, kind, , o]) => {
    if (kind !== 'select' || !o || !Array.isArray(o.options) || o.adv || NOT_LOOK.has(k) || k === 'cols' || k === 'phoneCols') return;
    if (rng() < 0.55) { const v = any(o.options, rng)[0]; if (v !== '') out[k] = v; }
  });
  return out;
}
const colsFor = (n) => (n <= 2 ? 2 : n % 3 === 0 ? 3 : n % 4 === 0 ? 4 : n >= 5 ? 3 : n);

/** Dresses a section in a mood: entrance, title style, picture effects, background effect, edges. Follows the rules above. */
/** @param {any} sec @param {any} mood @param {() => number} rng @param {any} [o] */
export function dress(sec, mood, rng, { pics = true, edges = true, noBg = '', maxLoud = 2 } = {}) {
  const s = sec, hero = s.type === 'hero' || s.type === 'pageBanner' || s.type === 'heroCarousel';
  let loud = 0;
  const inPool = mood.in.filter((x) => x !== 'stagger' || WITH_ITEMS.has(s.type));
  s.anim = { ...(isObj(s.anim) ? s.anim : {}), in: hero ? '' : (inPool.length ? choose('in', inPool, rng) : 'fade') };
  let head = choose('head', mood.head, rng); if (LOUD_HEAD.has(head) && loud >= maxLoud) head = 'none'; s.headStyle = head; if (LOUD_HEAD.has(head)) loud++;
  s.headIn = choose('headIn', mood.headIn, rng);
  if (HAS_CARDS.has(s.type)) s.cardHover = choose('hover', mood.hover, rng);
  if (pics && !hero) {
    const shape = rng() < 0.6 && loud < maxLoud ? choose('shape', mood.shape, rng) : 'none';
    const fx = { reveal: choose('reveal', mood.reveal, rng), shape };
    if (shape !== 'none') loud++;
    else { const f = choose('feather', mood.feather, rng); if (f !== 'none') { fx.feather = f; fx.featherSize = 25 + Math.round(rng() * 20); } }
    s.imgfx = { ...(isObj(s.imgfx) ? s.imgfx : {}), ...fx };
  }
  if (!hero && loud < maxLoud && rng() < 0.5) { const b = choose('bgfx', mood.bgfx.filter((x) => x !== noBg), rng) || 'none'; if (b !== 'none') { s.bgfx = { type: b }; loud++; } }
  if (edges && loud < maxLoud && rng() < 0.55) { const e = choose('edge', mood.edge, rng); if (e !== 'none') { if (rng() < 0.5) s.edgeBottom = e; else s.edgeTop = e; s.edgeSize = 50 + Math.round(rng() * 4) * 10; s.edgeFlip = rng() < 0.5; } }
  return s;
}

/** The material as a cards section (the shape restyle() moves into any other kind). */
function asCards(M, n = 8) {
  return { id: 's-src', type: 'cards', eyebrow: clone(M.eyebrow || ''), title: clone(M.title || ''), text: clone(M.text || ''), media: M.media[0] || '',
    button: M.button ? clone(M.button) : { label: '', action: A() },
    items: M.items.slice(0, n).map((it) => ({ media: it.media || '', icon: it.icon || '', kicker: '', title: clone(it.title), text: clone(it.text || ''), tag: '', button: { label: '', action: clone(it.action || A()) }, whole: !!(it.action && it.action.type !== 'none') })) };
}
const lookFromTemplate = (type, rng) => {
  const list = TEMPLATES.filter((t) => t.type === type);
  if (!list.length) return {};
  const t = any(list, rng), made = { type, ...blankSection(type), ...clone(t.make()) };
  return lookOf(made);
};

/** A fresh section of a kind, filled with the material. uid(prefix) makes ids. */
/** @param {any} M @param {string} type @param {any} [o] */
export function makeSection(M, type, { rng = Math.random, types = null, uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8), mood = null, level = 'bold', flows = [] } = {}) {
  const lv = levelOf(level), md = mood || moodFor(lv, rng);
  let s;
  if (WOW_KINDS.has(type)) {
    s = wowSection(M, type, md, rng, uid, flows);
    if (!s) return makeSection(M, 'cta', { rng, types, uid, mood: md, level, flows });
  } else if (type === 'gallery') {
    s = { ...blankSection('gallery'), type: 'gallery', eyebrow: clone(M.title || ''), title: T2('Our work', 'من أعمالنا'), text: '', source: 'library', categories: M.catId ? [M.catId] : [], limit: 12 };
    Object.assign(s, lookFromTemplate('gallery', rng));
    s.source = 'library'; s.categories = M.catId ? [M.catId] : [];
  } else if (type === 'services') {
    s = { ...blankSection('services'), type: 'services', source: 'tree', category: M.catId, linkTo: 'page', levels: '', eyebrow: clone(M.title || ''), title: T2('What we do', 'ماذا نقدّم'), text: clone(M.text || ''),
      layout: any(['columns', 'cards', 'tiles', 'accordion', 'tabs', 'hub', 'mosaic', 'index'], rng), showText: true, showIcons: true, showPics: rng() < 0.6, groups: [] };
  } else {
    const src = asCards(M, type === 'tabs' ? 6 : 8);
    s = restyle(src, type, { ...lookFromTemplate(type, rng), ...layoutDice(type, types, rng) });
    if (!WITH_ITEMS.has(type)) delete s.items;
    if (type === 'hero') { s.height = any(['tall', 'compact', 'full'], rng); if (!s.media) s.media = M.media[0] || 'm-nebula'; }
    if (type === 'pageBanner' && !s.media && M.media[0]) s.media = M.media[0];
    if (type === 'imageText' && !s.media) s.media = M.media[1] || M.media[0] || '';
    if (type === 'division' && !s.media) s.media = M.media[0] || '';
    if (WITH_ITEMS.has(type) && 'cols' in s) s.cols = colsFor((s.items || []).length);
    if (type === 'cta' && !(s.button && filled(s.button.label))) s.button = M.button ? clone(M.button) : { label: T2('Get in touch', 'تواصل معنا'), action: A('modal', 'md-quote') };
  }
  if (!WOW_KINDS.has(type)) s.id = uid('s');
  const pics = type === 'gallery' || type === 'bento' || type === 'imageText' || type === 'division' || type === 'slider3d' || type === 'marquee' || ((s.items || []).some((it) => it && (it.media || it.image)));
  if (lv === 'wild') { const cut = CUT_OK.has(type) && !(type === 'cards' && styleKind(s) === 'overlay'); wildTouches(s, M, md, rng, uid, flows); wildDress(s, md, rng, { pics: pics && type !== 'photo' && type !== 'marquee', button: M.button, cut, colors: M.colors }); }
  else if (lv === 'wow') { wowTouches(s, M, md, rng, uid, flows); wowDress(s, md, rng, { pics: pics && type !== 'photo' && type !== 'marquee', button: M.button, cut: CUT_OK.has(type) && !(type === 'cards' && styleKind(s) === 'overlay') }); }
  else dress(s, md, rng, { pics: pics && type !== 'photo', maxLoud: lv === 'tidy' ? 1 : 2 });
  return s;
}
/** A mood that suits the level: calm ones for Tidy, the wider Wow families for Wow. */
export function moodFor(level, rng) {
  const lv = levelOf(level);
  const list = lv === 'wild' ? WILD_ALL_MOODS : lv === 'wow' ? WOW_MOODS : lv === 'tidy' ? MOODS.filter((m) => m.id === 'calm' || m.id === 'soft' || m.id === 'print') : MOODS;
  const id = choose('mood', list.map((m) => m.id), rng);
  return list.find((m) => m.id === id) || list[0];
}

/* ---------- flows and carousels ---------- */
/** [first item, the ones in between, last item] */
const KIND_PATTERNS = [['note', 'text', 'button'], ['button', 'button', 'button'], ['text', 'text', 'text'], ['icon', 'icon', 'button'], ['text', 'text', 'button']];
const PATTERN_WORDS = { 'note,text,button': 'a handwritten note first, a button last', 'button,button,button': 'all buttons', 'text,text,text': 'words only', 'icon,icon,button': 'icons, a button last', 'text,text,button': 'words, a button last' };
/** A new flow from the material's items (3 to 5 of them), in a ready flow look. */
/** @param {any} M @param {any} [o] */
export function makeFlow(M, { rng = Math.random, uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8), name = '', mood = null, level = 'bold' } = {}) {
  if (isBig(levelOf(level)) && M.items.length >= 3) {
    const f = wowFlow(M, mood || moodFor(level, rng), rng, uid, { name });
    Object.defineProperty(f, 'pattern', { value: { tabs: 'tap an item to see its picture and words', reveal: 'each item reveals its own panel', row: 'items with pictures' }[f.display] || '', enumerable: false });
    return f;
  }
  const items = M.items.slice(0, 5);
  while (items.length < 3) items.push({ title: [T2('Brief', 'الموجز'), T2('Design', 'التصميم'), T2('Delivery', 'التسليم')][items.length], text: '', icon: '', action: A() });
  const pat = any(KIND_PATTERNS, rng), look = clone(any(FLOW_LOOKS, rng)), md = mood || moodFor(level, rng);
  look.anim.preset = any(md.flow, rng);
  const kindAt = (i) => { const k = i === 0 ? pat[0] : i === items.length - 1 ? pat[2] : pat[1]; return (k === 'icon' || k === 'note') && !items[i].icon ? 'text' : k; };
  const f = { id: uid('f'), name: name || (P(M.title) ? P(M.title) + ' flow' : 'Da Vinci flow'), separator: look.separator || 'dots3', size: look.size, design: look.design || 'row', progress: false, display: 'row', details: true,
    anim: look.anim, custom: { anim: true, colors: false }, colors: {},
    items: items.map((it, i) => ({ id: uid('x'), kind: kindAt(i), label: clone(it.title), icon: it.icon || '', svg: '', showIndex: false, detail: clone(it.text || ''), action: clone(it.action || A()), anim: null, ...(kindAt(i) === 'note' ? { dots: true } : {}) })) };
  Object.defineProperty(f, 'pattern', { value: PATTERN_WORDS[pat.join(',')] || '', enumerable: false }); // words for the picker, never saved
  return f;
}
/** A new carousel: one slide per item (or per picture). A service with services under it follows the tree instead. */
/** @param {any} M @param {any} [o] */
export function makeCarousel(M, { rng = Math.random, uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8), withFlow = null, mood = null, level = 'bold' } = {}) {
  const lv = levelOf(level), md = mood || moodFor(lv, rng), flows = [];
  /* Wow: half the time a 3D slider (coverflow, cards, cube…) when there are pictures enough */
  if (isBig(lv) && picsFor(M).length >= 3 && rng() < 0.5) {
    const sl = makeSection(M, 'slider3d', { rng, uid, mood: md, level: lv, flows });
    sl.name = (P(M.title) || 'Da Vinci') + ' 3D slider';
    return { section: sl, flows };
  }
  const s = { ...blankSection('heroCarousel'), id: uid('s'), type: 'heroCarousel', name: (P(M.title) || 'Da Vinci') + ' carousel', hud: rng() < 0.4, autoplay: true, controls: any(['sides', 'bottom', 'bar'], rng), arrowsPhone: rng() < 0.7, timing: {} };
  if (M.from === 'category' && M.service && M.kids > 0) Object.assign(s, { source: 'tree', category: M.catId, linkTo: 'page', levels: '', lineFrom: 'bank', linkLabel: T2('See the service', 'عرض الخدمة'), slides: [] });
  else {
    const list = M.items.length >= 2 ? M.items.slice(0, 6) : (M.media.length ? M.media.slice(0, 4).map(() => ({ title: M.title, text: M.text })) : M.items);
    s.slides = list.map((it, i) => ({ eyebrow: clone(M.title || ''), title: clone(it.title || ''), lede: clone(it.text || ''), media: it.media || M.media[i] || M.media[0] || 'm-nebula', flowId: '' }));
    s.defaultMedia = M.media[0] || '';
  }
  const addFlow = withFlow === null ? (isBig(lv) ? true : rng() < 0.5) : withFlow;
  if (addFlow && M.items.length >= 2) { const f = isBig(lv) ? wowFlow(M, md, rng, uid, { display: 'row' }) : makeFlow(M, { rng, uid, mood: md }); flows.push(f); s.flowId = f.id; }
  s.headStyle = choose('head', md.head, rng); s.headIn = choose('headIn', md.headIn, rng);
  if (lv === 'tidy' && LOUD_HEAD.has(s.headStyle)) s.headStyle = 'none';
  if (isBig(lv)) { s.hud = rng() < 0.6; if (M.button && rng() < 0.6) s.ctaBlock = { show: true, button: clone(M.button), text: '', size: 'l', style: any(['site', 'ring'], rng), align: 'start', pos: 'bottom', in: 'pop', loop: any(md.cta || ['glow'], rng), delay: 0.6 }; }
  if (rng() < (isBig(lv) ? 0.6 : 0.4)) { const e = choose('edge', md.edge, rng); if (e !== 'none') { s.edgeBottom = e; s.edgeSize = 60; } }
  return { section: s, flows };
}

/* ---------- a whole page ---------- */
/** Page plans: an opener, the middle and an ending. "flow" is a flow strip, "carousel" a carousel. */
export const PAGE_PLANS = [
  ['hero', 'about', 'cards', 'gallery', 'cta'],
  ['carousel', 'imageText', 'features', 'steps', 'cta'],
  ['pageBanner', 'tabs', 'gallery', 'flow', 'cta'],
  ['hero', 'division', 'bento', 'cta'],
  ['pageBanner', 'imageText', 'services', 'gallery', 'cta'],
  ['carousel', 'about', 'bento', 'flow', 'cta'],
];
/** A new page: one mood for all of it, sections that suit the material, edges and background effects that never clash. */
/** @param {any} M @param {any} [o] */
export function makePage(M, { rng = Math.random, types = null, uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8), plan = null, level = 'bold' } = {}) {
  const lv = levelOf(level), md = moodFor(lv, rng), ok = new Set(kindsFor(M)), flows = [], sections = [];
  const lo = leanOrder();
  const P0 = plan || (lo && rng() < 0.5 ? lo : any(lv === 'wild' ? WILD_PAGE_PLANS : lv === 'wow' ? WOW_PAGE_PLANS : PAGE_PLANS, rng));
  let side = rng() < 0.5 ? 'left' : 'right';
  P0.forEach((k) => {
    let kind = k;
    if (k === 'services' && !ok.has('services')) kind = ok.has('cards') ? 'cards' : '';
    if (k === 'gallery' && !ok.has('gallery')) kind = '';
    if (WITH_ITEMS.has(k) && !ok.has(k)) kind = '';
    if (WOW_KINDS.has(k) && !ok.has(k)) kind = k === 'hero3d' ? 'hero' : k === 'slider3d' && ok.has('gallery') ? 'gallery' : '';
    if (!kind) return;
    if (kind === 'carousel') { const c = makeCarousel(M, { rng, uid, mood: md, withFlow: isBig(lv) ? null : false, level: lv }); delete c.section.edgeBottom; flows.push(...c.flows); sections.push(c.section); return; }
    if (kind === 'flow') { if (M.items.length < 2) return; const f = makeFlow(M, { rng, uid, mood: md, level: lv }); flows.push(f); sections.push({ id: uid('s'), type: 'flowStrip', num: '', eyebrow: '', title: '', flowId: f.id, anim: { in: any(md.in.filter((x) => x !== 'stagger'), rng) } }); return; }
    const s = makeSection(M, kind, { rng, types, uid, mood: md, level: lv, flows });
    if (kind === 'imageText') { s.side = side; side = side === 'left' ? 'right' : 'left'; }
    sections.push(s);
  });
  if (lv === 'wild') wildNeighbours(sections); else if (lv === 'wow') wowNeighbours(sections);
  /* rules between neighbours: one edge per boundary, no background effect twice in a row, at most two background effects (three on Wow) */
  let bg = 0; const bgMax = lv === 'wild' ? 5 : lv === 'wow' ? 3 : lv === 'tidy' ? 1 : 2;
  sections.forEach((s, i) => {
    const prev = sections[i - 1];
    if (prev && prev.edgeBottom && prev.edgeBottom !== 'none' && s.edgeTop && s.edgeTop !== 'none') delete s.edgeTop;
    if (s.bgfx && s.bgfx.type) { if ((prev && prev.bgfx && prev.bgfx.type) || bg >= bgMax) delete s.bgfx; else bg++; }
  });
  if (sections[0]) delete sections[0].edgeTop;
  const last = sections[sections.length - 1]; if (last) delete last.edgeBottom;
  return { sections, flows, mood: md };
}

/* ---------- different from what the site has ---------- */
const LAYOUT_KEYS = ['layout', 'style', 'look', 'cols', 'side', 'split', 'height', 'controls', 'effect', 'mask', 'shape', 'line', 'arrange', 'cardLook'];
/** A short fingerprint of how a section looks (its kind, layout and effects). */
export function mixSig(s) {
  if (!s) return '';
  const lay = LAYOUT_KEYS.map((k) => (k === 'style' ? styleKind(s) : typeof s[k] === 'string' || typeof s[k] === 'number' ? s[k] : '')).join(',');
  return [s.type, lay, (s.anim && s.anim.in) || '', s.headStyle || '', (s.bgfx && s.bgfx.type) || '', s.edgeTop || '', s.edgeBottom || '', (s.imgfx && (s.imgfx.reveal || '') + (s.imgfx.shape || '') + (s.imgfx.feather || '')) || ''].join('|');
}
/** Fingerprints of every section on the site (pages, modals, saved sections). */
export function siteSigs(cfg) {
  const out = new Set();
  const each = (list) => (list || []).forEach((s) => { if (s) out.add(mixSig(s)); });
  ((cfg && cfg.pages) || []).forEach((p) => p && each(p.sections));
  ((cfg && cfg.modals) || []).forEach((m) => m && each(m.sections));
  ((cfg && cfg.blocks) || []).forEach((b) => b && b.section && out.add(mixSig(b.section)));
  return out;
}

/* ---------- what the window asks for ---------- */
export const WORDS = {
  flowIn: { rise: 'items rise', fade: 'items fade in', scale: 'items scale up', blur: 'items blur in', slideLeft: 'items slide in', slideRight: 'items slide in', flip: 'items flip', pop: 'items pop' },
  in: { fade: 'fades in', rise: 'rises', scale: 'scales up', zoom: 'zooms in', skew: 'skews up', stagger: 'each part in turn', wipe: 'wipes up', blur: 'blurs into focus', curtain: 'opens from the centre', iris: 'opens as a circle', tilt: 'tilts up' },
  head: { gradient: 'gradient title', marker: 'marker title', cmyk: 'CMYK title', outline: 'outline title', shimmer: 'shimmering title', glow: 'glowing title', underline: 'underlined title' },
  bg: { constellation: 'constellation', halftone: 'halftone dots', rays: 'sunburst rays', spiral: 'spiral', bubbles: 'bubbles', streaks: 'light streaks', hexagons: 'honeycomb', tiles: 'tile wave',
    aurora: 'aurora', ink: 'ink in water', registration: 'print registration marks', zigzag: 'zigzag chevrons', ripples: 'ripples', starfield: 'starfield', dotwave: 'dot wave', beams: 'light beams',
    morph: 'morphing blob', shapes: 'floating shapes', waves: 'waves', orbits: 'orbits', contours: 'contour lines', grid: 'spotlight grid', stripes: 'CMYK stripes', goo: 'liquid colour', reveal: 'circle reveal', type: 'outline word' },
  moving: { blob: 'a soft blob drifts behind', cmyk: 'CMYK blobs drift behind', geo: 'shapes turn into each other behind', drop: 'an ink drop behind' },
  line: { wave: 'a wave line draws', loop: 'a looping line draws', zigzag: 'a zigzag line draws', cmyk: 'CMYK lines draw' },
  mask: { word: 'picture inside a word', halftone: 'halftone print mask', stripes: 'striped mask', soft: 'soft oval mask', wave: 'wave mask', blob: 'blob mask', arch: 'arch mask', hexagon: 'hexagon mask', frame: 'frame mask' },
  ihover: { zoom: 'pictures zoom on hover', tilt: 'pictures tilt with the pointer', spot: 'light follows the pointer', color: 'colour comes in on hover', lift: 'pictures lift' },
  edge: { wave: 'wave edge', curve: 'curved edge', curveIn: 'scooped edge', slant: 'slanted edge', zigzag: 'zigzag edge', torn: 'torn paper edge', cmyk: 'CMYK edge' },
};
const S3_WORDS = Object.fromEntries(SLIDER_EFFECTS.map(([k, t]) => [k, t.replace(/\s*\(.*\)\s*$/, '')]));
/** A short line of what the mix uses, for the picker: "rises · gradient title · wave edge". */
export function mixWords(s) {
  if (!s) return '';
  const w = [];
  if (s.anim && WORDS.in[s.anim.in]) w.push(WORDS.in[s.anim.in]);
  if (WORDS.head[s.headStyle]) w.push(WORDS.head[s.headStyle]);
  if (s.imgfx && s.imgfx.shape && s.imgfx.shape !== 'none') w.push(s.imgfx.shape + ' pictures');
  else if (s.imgfx && s.imgfx.feather && s.imgfx.feather !== 'none') w.push('soft picture edges');
  if (s.bgfx && WORDS.bg[s.bgfx.type]) w.push(WORDS.bg[s.bgfx.type]);
  if (s.type === 'photo' && WORDS.mask[s.mask]) w.push(WORDS.mask[s.mask] + (s.overlay && s.overlay.mode && s.overlay.mode !== 'default' ? ' with a colour filter' : ''));
  if (s.imgfx && WORDS.ihover[s.imgfx.hover]) w.push(WORDS.ihover[s.imgfx.hover]);
  if (WORDS.moving[s.shape]) w.push(WORDS.moving[s.shape]);
  if (WORDS.line[s.line]) w.push(WORDS.line[s.line]);
  const e = WORDS.edge[s.edgeTop] || WORDS.edge[s.edgeBottom]; if (e) w.push(e);
  if (s.cardLook && s.cardLook !== 'none') w.push(s.cardLook + ' cards');
  if (s.arrange && s.arrange !== 'grid') w.push(s.arrange + ' card layout');
  if (s.style && s.style.custom && s.style.accent) w.push('colour variation');
  if (s.flowUnder && s.flowUnder.flowId) w.push('a flow to explore under it');
  if (s.ctaBlock && s.ctaBlock.show) w.push('glowing button');
  return w.join(' · ');
}

/**
 * One surprise: { kind, label, sub, sig, section?, page?, flows: [] }.
 * ask: { kind ('section'|'block'|'carousel'|'flow'|'page'), type (section kind, '' = any), from ({ category } | { page } | {}) }
 * o: { rng, types (data.js SECTION_TYPES), uid, avoid (Set of fingerprints to stay away from: the site's and ones shown) }
 */
/** @param {any} cfg @param {any} ask @param {any} [o] @returns {any} */
export function surprise(cfg, ask, { rng = Math.random, types = null, uid, avoid = new Set() } = {}) {
  setLean(ask.lean || null);
  try { return surpriseOnce(cfg, ask, { rng, types, uid, avoid }); } finally { setLean(null); }
}
const TAG = { tidy: ' · Tidy', bold: '', wow: ' · Wow', wild: ' · Wild' };
function surpriseOnce(cfg, ask, { rng, types, uid, avoid }) {
  const U = uid || ((p) => p + '-' + Math.random().toString(36).slice(2, 8));
  const M = gather(cfg, ask.from || {}), kind = ask.kind || 'section', lv = levelOf(ask.level || (ask.lean && ask.lean.level));
  const okKinds = kindsFor(M);
  for (let tries = 0; tries < 14; tries++) {
    if (kind === 'page') {
      const pg = makePage(M, { rng, types, uid: U, level: lv });
      const sig = 'page|' + pg.sections.map(mixSig).join('/');
      if (avoid.has(sig) && tries < 13) continue;
      const title = M.from === 'sample' ? T2('New page', 'صفحة جديدة') : clone(M.title || T2('New page', 'صفحة جديدة'));
      return { kind, level: lv, label: pg.mood.label + ' page' + TAG[lv], sub: pg.sections.map((s) => s.type === 'heroCarousel' ? 'Carousel' : s.type === 'flowStrip' ? 'Flow' : NAME[s.type] || s.type).map((x) => x.replace(/ \(Wow\)$/, '')).join(' › '), sig, mood: pg.mood.id,
        page: { title, nav: false, layout: 'cinematic', category: M.from === 'category' ? M.catId : '', sections: pg.sections }, flows: pg.flows };
    }
    if (kind === 'carousel') {
      const c = makeCarousel(M, { rng, types, uid: U, level: lv });
      const sig = mixSig(c.section) + '|' + (c.flows[0] ? c.flows[0].design + c.flows[0].anim.preset : '');
      if (avoid.has(sig) && tries < 13) continue;
      if (c.section.type === 'slider3d') return { kind, level: lv, label: '3D slider' + TAG[lv], sub: [S3_WORDS[c.section.effect] || c.section.effect, mixWords(c.section)].filter(Boolean).join(' · '), sig, section: c.section, flows: c.flows };
      return { kind, level: lv, label: 'Carousel' + (c.section.source === 'tree' ? ' (follows the services tree)' : '') + TAG[lv], sub: [c.section.controls === 'bar' ? 'bar under the text' : 'arrows over the picture', c.flows.length ? 'with a flow' : '', WORDS.head[c.section.headStyle] || '', c.section.ctaBlock ? 'glowing button' : ''].filter(Boolean).join(' · '), sig, section: c.section, flows: c.flows };
    }
    if (kind === 'flow') {
      const f = makeFlow(M, { rng, uid: U, level: lv });
      const sig = 'flow|' + f.design + '|' + f.size + '|' + f.separator + '|' + f.anim.preset + '|' + (f.display || '') + '|' + f.items.map((x) => x.kind).join(',');
      if (avoid.has(sig) && tries < 13) continue;
      const D = { row: 'Row', orbit: 'Circle', timeline: 'Timeline', path: 'Step path' };
      return { kind, level: lv, label: (D[f.design] || 'Row') + ' flow' + TAG[lv], sub: [{ s: 'small', m: 'medium', l: 'large' }[f.size], (WORDS.flowIn[f.anim.preset] || f.anim.preset), f.pattern].filter(Boolean).join(' · '), sig, flow: f, flows: [f] };
    }
    /* "any kind": kinds that show items or pictures come up more often than a lone heading; the Wow kinds only at the Wow level */
    const pool = okKinds.filter((k) => isBig(lv) || !WOW_KINDS.has(k));
    const rich = pool.flatMap((k) => (WITH_ITEMS.has(k) || k === 'gallery' || k === 'services' || WOW_KINDS.has(k) ? [k, k, k] : [k]));
    const type = ask.type || choose('kind', rich.length ? rich : ['cta'], rng), md = moodFor(lv, rng), flows = [];
    const s = makeSection(M, type, { rng, types, uid: U, mood: md, level: lv, flows });
    const sig = mixSig(s);
    if (avoid.has(sig) && tries < 13) continue;
    return { kind, level: lv, label: (NAME[s.type] || NAME[type] || type).replace(/ \(Wow\)$/, '') + ' · ' + md.label + TAG[lv], sub: mixWords(s), sig, mood: md.id, section: s, flows };
  }
  return null;
}
/** Up to n different surprises, none like the site's sections or the ones in `seen`. */
/** @param {any} cfg @param {any} ask @param {any} [o] @returns {any[]} */
export function surprises(cfg, ask, { n = 3, rng = Math.random, types = null, uid, seen = new Set() } = {}) {
  const avoid = new Set([...siteSigs(cfg), ...seen]), out = [];
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    const s = surprise(cfg, ask, { rng, types, uid, avoid });
    if (!s || avoid.has(s.sig)) continue;
    avoid.add(s.sig); out.push(s);
  }
  return out;
}

/* ---------- putting it on the site ---------- */
const slug = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
/** The page id used for the preview (never saved). */
export const SURPRISE_PAGE = 'design-preview';
/** A copy of the draft that shows one surprise alone on the preview page. */
export function surpriseScene(draft, s) {
  const cfg = clone(draft || {});
  cfg.flows = [...(cfg.flows || []), ...clone(s.flows || [])];
  const secs = s.kind === 'page' ? clone(s.page.sections) : s.kind === 'flow' ? [{ num: '', eyebrow: '', title: '', ...clone(s.strip || {}), id: 'sp-flow', type: 'flowStrip', flowId: s.flow.id }] : [clone(s.section)];
  cfg.pages = (cfg.pages || []).filter((p) => p && p.id !== SURPRISE_PAGE);
  cfg.pages.push({ ...(s.kind === 'page' ? clone(s.page) : {}), id: SURPRISE_PAGE, title: T2('Design preview', 'معاينة التصميم'), nav: false, layout: 'cinematic', hideCrumbs: true, category: s.kind === 'page' ? s.page.category : '', sections: secs });
  return { cfg, page: SURPRISE_PAGE, modal: '' };
}
/**
 * Adds the chosen surprise to the draft. where: { pageId } for a section, carousel or flow (a flow also gets a flow strip
 * there; a carousel goes at the top). Returns { ok, panel, sel, section?, msg }.
 */
export function useSurprise(cfg, s, where = {}, uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8)) {
  if (!s) return { ok: false, msg: 'Nothing to add.' };
  cfg.flows = cfg.flows || [];
  (s.flows || []).forEach((f) => cfg.flows.push(clone(f)));
  if (s.kind === 'page') {
    let id = slug(P(s.page.title)) || 'page', n = 2; const base = id;
    while ((cfg.pages || []).some((p) => p && p.id === id)) id = base + '-' + n++;
    (cfg.pages = cfg.pages || []).push({ id, ...clone(s.page) });
    return { ok: true, panel: 'pages', sel: id, msg: 'Made the page "' + P(s.page.title) + '". It is not in the menu yet: add it there, or link a button to it.' };
  }
  if (s.kind === 'block' || (where.asBlock && s.section && (s.kind === 'section' || s.kind === 'carousel'))) {
    const id = 'b-' + Math.random().toString(36).slice(2, 8), sec = clone(s.section);
    (cfg.blocks = cfg.blocks || []).push({ id, name: s.label, group: 'mine', note: s.sub || '', section: sec, savedAt: new Date().toISOString() });
    return { ok: true, panel: 'blockLib', sel: id, msg: 'Saved to use later. Place it on any page from Saved sections.' };
  }
  const pg = (cfg.pages || []).find((p) => p && p.id === where.pageId);
  if (!pg) return { ok: false, msg: 'Pick the page it goes on.' };
  pg.sections = pg.sections || [];
  if (s.kind === 'flow') {
    const sec = { num: '', eyebrow: '', title: '', ...clone(s.strip || {}), id: uid('s'), type: 'flowStrip', flowId: s.flow.id };
    pg.sections.push(sec);
    return { ok: true, panel: 'pages', sel: pg.id, section: sec.id, msg: 'Added the flow at the end of "' + (P(pg.title) || pg.id) + '". Edit its items under Step buttons (flows).' };
  }
  const sec = clone(s.section);
  if (s.kind === 'carousel') pg.sections.unshift(sec); else pg.sections.push(sec);
  return { ok: true, panel: 'pages', sel: pg.id, section: sec.id, msg: (s.kind === 'carousel' ? 'Added the carousel at the top of "' : 'Added the section at the end of "') + (P(pg.title) || pg.id) + '". Move it with the Move menu.' };
}
