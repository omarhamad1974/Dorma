/* ================= DA VINCI · LEVELS, WOW AND REFERENCES =================
   Pure helpers (no DOM; tested in tests/surprisewow.test.ts) for the "How bold" choice of Da Vinci:
   - Tidy: calm moods, at most one eye-catching effect per section.
   - Bold: the mixes Da Vinci has always made (at most two eye-catching effects).
   - Wow: uses much more of what the studio can do, to present services and capabilities in fresh ways:
     the 3D slider, the moving-picture 3D hero, moving strips, a picture inside a word or a halftone mask, flows you can
     explore (tabs or reveal panels with pictures), flows under a section, a timeline, tile grids with big and wide tiles,
     card styles, every picture reveal, shape, soft edge and hover, background effects, moving shapes and lines,
     animated item icons and a glowing button block. The site's colours and fonts always stay as they are (colour fields
     are left empty so they follow the site, or take the site's own accent).
   Wow rules (so it stays beautiful, not busy):
   - At most four eye-catching effects on one section.
   - Behind the words, one moving thing at most (a background effect or a moving shape), plus at most one line.
   - A picture shape and soft picture edges never together; heroes never get picture effects or moving things behind.
   - A picture hover is skipped when the card hover already moves the picture (zoom, tilt).
   - On a page, two neighbours never both have a moving thing behind, and at most three sections have one.

   A "reference" (a site or screenshot the editor likes, read once by the free AI in ai-write "designRef") becomes a
   lean: lists of the studio's own option ids to prefer (moods, section kinds, page order, effects). Picks lean towards
   them more often than not; nothing from the reference site is ever copied, only the direction. */
import { OPT } from './data';
import { SHAPE_KINDS, LINE_KINDS, SLIDER_EFFECTS, HERO3D_EFFECTS } from './motionlibs';

const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const T2 = (en, ar) => ({ en, ar });
const A = (type = 'none', target = '') => ({ type, target });
const P = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v.en || v.ar || '' : String(v ?? ''));
export const any = (list, rng) => list[Math.floor(rng() * list.length) % list.length];
const ids = (list) => list.map((o) => o[0]).filter((v) => v !== '' && v !== 'none');

/** The choice in the window. */
export const LEVELS = [['tidy', 'Tidy: calm and simple'], ['bold', 'Bold: livelier mixes'], ['wow', 'Wow: uses everything the studio can do'],
  ['wild', 'Wild: no limits, new looks and colour variations (fonts stay)']];
export const levelOf = (v) => (v === 'tidy' || v === 'wow' || v === 'wild' ? v : 'bold');
/** Wow and Wild both use the Wow kinds and touches. */
export const isBig = (v) => v === 'wow' || v === 'wild';

/* ---------- every option a reference may lean towards (the studio's own ids) ---------- */
export const CHOICES = {
  mood: ['calm', 'bold', 'print', 'cinema', 'soft', 'gallery', 'kinetic', 'lightshow', 'dreamy', 'printshow'],
  kind: ['cards', 'features', 'steps', 'tabs', 'bento', 'division', 'imageText', 'hero', 'pageBanner', 'about', 'cta', 'gallery', 'services',
    'slider3d', 'hero3d', 'marquee', 'photo', 'flowStrip', 'timeline', 'carousel'],
  in: ids(OPT.sectionIn),
  head: ids(OPT.headStyles),
  headIn: ids(OPT.headIn),
  hover: ids(OPT.cardHover),
  reveal: ids(OPT.imageReveal),
  shape: ids(OPT.imageShape),
  feather: ['edges', 'oval', 'circle', 'bottom', 'top', 'topBottom', 'sides', 'corner', 'blob', 'brush', 'spray'],
  imgHover: ids(OPT.imageHover),
  /* every background effect in fx.js (the studio swaps OPT.bgfx for fx.js's full list at start; fx.js needs the page, so the ids are listed here) */
  bgfx: ['contours', 'orbits', 'grid', 'goo', 'stripes', 'waves', 'reveal', 'type', 'constellation', 'halftone', 'rays', 'spiral', 'bubbles', 'streaks', 'hexagons', 'tiles',
    'aurora', 'ink', 'registration', 'zigzag', 'ripples', 'starfield', 'dotwave', 'beams', 'morph', 'shapes'],
  edge: ['wave', 'curve', 'curveIn', 'slant', 'zigzag', 'torn', 'cmyk'],
  moving: ids(SHAPE_KINDS),
  line: ids(LINE_KINDS),
  cardStyle: ids(OPT.cardStyles),
  cardLook: ids(OPT.cardLook).filter(Boolean),
  btnLook: ids(OPT.btnLook).filter(Boolean),
  slider: ids(SLIDER_EFFECTS),
  hero3d: ids(HERO3D_EFFECTS),
  flowDesign: ['row', 'orbit', 'timeline', 'path'],
  density: ['airy', 'balanced', 'dense'],
};

/* ---------- the lean from a reference ---------- */
let LEAN = null;
/** Sets the lean for the next picks (null = none). Called by surprise() around one round of mixing. */
export function setLean(lean) { LEAN = lean && typeof lean === 'object' ? lean : null; }
/** Keeps only known ids, in order, without repeats; at most 8 per list. */
export function cleanLean(raw) {
  const o = raw && typeof raw === 'object' ? raw : {}, out = {};
  Object.keys(CHOICES).forEach((k) => {
    const v = Array.isArray(o[k]) ? o[k] : typeof o[k] === 'string' ? [o[k]] : [];
    const ok = [...new Set(v.map(String).filter((x) => CHOICES[k].includes(x)))].slice(0, k === 'kind' ? 10 : 8);
    if (ok.length) out[k] = ok;
  });
  const order = (Array.isArray(o.order) ? o.order : []).map(String).filter((x) => CHOICES.kind.includes(x)).slice(0, 8);
  if (order.length >= 3) out.order = order;
  if (o.level === 'tidy' || o.level === 'bold' || o.level === 'wow' || o.level === 'wild') out.level = o.level;
  return out;
}
/** Picks from pool, leaning towards the reference: about 6 in 10 picks come from what the reference prefers. */
export function choose(key, pool, rng, { open = false } = {}) {
  const pref = LEAN && LEAN[key];
  if (pref && pref.length) {
    const both = pref.filter((x) => pool.includes(x));
    const from = both.length ? both : open ? pref : [];
    if (from.length && rng() < 0.6) return any(from, rng);
  }
  return any(pool, rng);
}
export const leanOrder = () => (LEAN && LEAN.order) || null;
export const leanDensity = () => (LEAN && LEAN.density && LEAN.density[0]) || '';

/* ---------- wow moods: wider families, still one per section ---------- */
export const WOW_MOODS = [
  { id: 'printshow', label: 'Print showcase', in: ['wipe', 'stagger', 'iris'], head: ['cmyk', 'outline', 'marker'], headIn: ['type', 'chars', 'lines'], hover: ['shine', 'tilt', 'border'],
    reveal: ['cmyk', 'tiles', 'blinds', 'shutters', 'bars'], shape: ['notch', 'slant', 'none'], feather: ['spray', 'none'], imgHover: ['color', 'spot', 'none'],
    bgfx: ['halftone', 'registration', 'stripes', 'goo'], moving: ['cmyk', 'drop'], line: ['cmyk', 'zigzag'], edge: ['cmyk', 'torn', 'zigzag'], icon: ['draw', 'pop', 'spin'], flow: ['pop', 'slideLeft'], cta: ['shine', 'nudge'] },
  { id: 'lightshow', label: 'Light show', in: ['blur', 'iris', 'zoom'], head: ['shimmer', 'glow', 'gradient'], headIn: ['blur', 'words', 'lines'], hover: ['glow', 'tilt', 'shine'],
    reveal: ['spot', 'iris', 'zoom', 'blur'], shape: ['none', 'circle', 'arch'], feather: ['oval', 'circle', 'none'], imgHover: ['spot', 'lift', 'tilt'],
    bgfx: ['beams', 'aurora', 'starfield', 'streaks', 'rays', 'constellation'], moving: ['blob', 'geo'], line: ['loop', 'wave'], edge: ['wave', 'curve'], icon: ['glow', 'pulse'], flow: ['blur', 'scale'], cta: ['glow', 'breathe'] },
  { id: 'kinetic', label: 'Kinetic', in: ['skew', 'stagger', 'scale', 'slideLeft'], head: ['gradient', 'outline', 'marker'], headIn: ['chars', 'words'], hover: ['tilt', 'zoom', 'lift'],
    reveal: ['diagonal', 'split', 'shutters', 'wipe', 'diamond'], shape: ['hexagon', 'diamond', 'slant', 'notch'], feather: ['none'], imgHover: ['tilt', 'zoom', 'lift'],
    bgfx: ['zigzag', 'tiles', 'dotwave', 'grid', 'contours', 'spiral'], moving: ['geo', 'drop'], line: ['zigzag', 'loop'], edge: ['slant', 'zigzag'], icon: ['spin', 'swing', 'pop'], flow: ['pop', 'flip', 'scale'], cta: ['nudge', 'pulse'] },
  { id: 'gallery', label: 'Gallery', in: ['fade', 'rise', 'curtain'], head: ['none', 'underline', 'gradient'], headIn: ['lines', 'fade', 'words'], hover: ['zoom', 'lift', 'border'],
    reveal: ['curtain', 'wipe', 'zoom', 'split', 'blur'], shape: ['rounded', 'arch', 'pill', 'none'], feather: ['bottom', 'edges', 'topBottom', 'none'], imgHover: ['zoom', 'color', 'spot'],
    bgfx: ['reveal', 'type', 'ripples', 'waves'], moving: ['blob'], line: ['wave', 'loop'], edge: ['curve', 'curveIn', 'wave'], icon: ['rise', 'float'], flow: ['fade', 'rise'], cta: ['shine', 'breathe'] },
  { id: 'dreamy', label: 'Dreamy', in: ['blur', 'rise', 'tilt'], head: ['glow', 'gradient', 'shimmer'], headIn: ['blur', 'words', 'fade'], hover: ['lift', 'glow', 'shine'],
    reveal: ['blur', 'spot', 'iris'], shape: ['blob', 'leaf', 'pill', 'none'], feather: ['oval', 'brush', 'blob', 'sides'], imgHover: ['lift', 'spot', 'zoom'],
    bgfx: ['aurora', 'ink', 'bubbles', 'morph', 'goo', 'orbits'], moving: ['blob', 'cmyk'], line: ['wave', 'loop'], edge: ['wave', 'curveIn'], icon: ['float', 'glow'], flow: ['blur', 'rise'], cta: ['breathe', 'glow'] },
];
const LOUD_HEAD = new Set(['gradient', 'shimmer', 'glow', 'cmyk', 'outline', 'marker']);
const HEROES = new Set(['hero', 'pageBanner', 'heroCarousel', 'hero3d', 'modelHero']);
const ITEM_KINDS = new Set(['cards', 'features', 'steps', 'tabs', 'bento', 'division']);
const CARD_KINDS = new Set(['cards', 'features', 'bento', 'tabs', 'services', 'steps']);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * Dresses a section the Wow way (rules at the top). o: { pics, edges, noBg (a background effect to avoid), button (material's button),
 * cut (false: no picture shape or soft edges, e.g. a 3D slider) }.
 * Leaves colour fields empty so everything follows the site's colours.
 */
/** @param {any} s @param {any} md @param {() => number} rng @param {any} [o] */
export function wowDress(s, md, rng, { pics = true, edges = true, noBg = '', button = null, cut = true } = {}) {
  const hero = HEROES.has(s.type);
  let loud = 0;
  const inPool = md.in.filter((x) => x !== 'stagger' || ITEM_KINDS.has(s.type));
  s.anim = { ...(isObj(s.anim) ? s.anim : {}), in: hero ? '' : choose('in', inPool.length ? inPool : ['rise'], rng) };
  s.headStyle = choose('head', md.head, rng); if (LOUD_HEAD.has(s.headStyle)) loud++;
  s.headIn = choose('headIn', md.headIn, rng);
  if (CARD_KINDS.has(s.type)) s.cardHover = choose('hover', md.hover, rng);
  if (ITEM_KINDS.has(s.type) || s.type === 'services') s.headIconAnim = any(md.icon, rng);
  if (pics && !hero) {
    const fx = { reveal: choose('reveal', md.reveal, rng), dir: any(['left', 'right', 'up', 'down'], rng), duration: Math.round((1 + rng() * 0.8) * 10) / 10 };
    const shape = cut ? choose('shape', md.shape, rng) : 'none'; // a 3D slider keeps its own picture shape
    fx.shape = shape;
    if (shape !== 'none') loud++;
    else if (cut) { const f = choose('feather', md.feather, rng); if (f !== 'none') { fx.feather = f; fx.featherSize = 25 + Math.round(rng() * 25); } }
    const moves = s.cardHover === 'zoom' || s.cardHover === 'tilt';
    const ih = choose('imgHover', md.imgHover, rng);
    if (!moves && ih !== 'none') fx.hover = ih;
    s.imgfx = { ...(isObj(s.imgfx) ? s.imgfx : {}), ...fx };
  }
  if (!hero) {
    /* behind the words: one moving thing (a background effect or a moving shape), maybe a line */
    const r = rng();
    if (r < 0.5) { const b = choose('bgfx', md.bgfx.filter((x) => x !== noBg), rng); if (b) { s.bgfx = { type: b }; loud++; } }
    else if (r < 0.85) { s.shape = choose('moving', md.moving, rng); s.shapeSide = any(['end', 'start', 'center'], rng); s.shapeSize = 320 + Math.round(rng() * 6) * 40; s.shapeAlpha = 0.16 + Math.round(rng() * 4) * 0.03; loud++; }
    if (loud < 4 && rng() < 0.45) { s.line = choose('line', md.line, rng); s.lineSide = s.shapeSide === 'start' ? 'end' : 'start'; loud++; }
  }
  if (edges && loud < 4 && rng() < 0.6) { const e = choose('edge', md.edge, rng); if (rng() < 0.5) s.edgeBottom = e; else s.edgeTop = e; s.edgeSize = 50 + Math.round(rng() * 5) * 10; s.edgeFlip = rng() < 0.5; loud++; }
  /* a glowing button block when the section has no button of its own and the material has one */
  const hasBtn = s.button && P(s.button.label);
  if (button && !hasBtn && !hero && s.type !== 'cta' && rng() < 0.5) {
    s.ctaBlock = { show: true, button: clone(button), text: '', size: any(['m', 'l'], rng), style: any(['site', 'ring', 'solid'], rng), align: s.type === 'about' || s.type === 'photo' ? 'center' : 'start', pos: 'bottom', in: any(['pop', 'rise', 'blur'], rng), loop: any(md.cta, rng), delay: 0.4 };
  }
  return s;
}

/* ---------- wow section kinds ---------- */
/** Pictures to show: the items' own pictures first, then the material's. */
export const picsFor = (M) => [...new Set([...M.items.map((it) => it.media).filter((m) => typeof m === 'string' && m && !m.startsWith('m-')), ...M.media])];
/** Which wow kinds suit the material. */
export function wowKindsFor(M) {
  const pics = picsFor(M), out = [];
  if (pics.length >= 3) out.push('slider3d');
  if (pics.length >= 1) out.push('hero3d', 'photo');
  if (M.items.length >= 3 || (M.from === 'category' && M.media.length >= 4)) out.push('marquee');
  if (M.items.length >= 3) out.push('flowStrip', 'timeline');
  return out;
}
/** A short word for "a picture inside a word": the first word of the title, in capitals. */
export function wordOf(M) {
  const w = String(P(M.title) || '').trim().split(/\s+/)[0] || '';
  return w.length >= 3 && w.length <= 12 ? w.toUpperCase() : 'DORMA';
}
/** A colour filter in the site's own colours (accent), never new colours. */
export function siteFilter(M, rng) {
  const c = (M.colors && M.colors.accent) || '';
  if (!/^#[0-9a-f]{6}$/i.test(c)) return { mode: 'default' };
  const ink = (M.colors && M.colors.ink) || '#000000';
  return any([
    { mode: 'solid', c1: c, a1: 1, c2: c, a2: 1, angle: 180, blend: 'color' },
    { mode: 'linear', c1: c, a1: 0.75, c2: ink, a2: 0.1, angle: 135, blend: 'multiply' },
    { mode: 'linear', c1: ink, a1: 0.85, c2: ink, a2: 0, angle: 0, blend: 'normal' },
    { mode: 'radial', c1: ink, a1: 0, c2: ink, a2: 0.8, angle: 0, blend: 'normal' },
  ], rng);
}
/** Flow items from the material, with pictures (for flows you can explore). */
function flowItems(M, uid, n = 5) {
  const pics = picsFor(M);
  return M.items.slice(0, n).map((it, i) => ({ id: uid('x'), kind: 'text', label: clone(it.title), icon: it.icon || '', svg: '', showIndex: false,
    detail: clone(it.text || ''), media: it.media || pics[i] || '', action: clone(it.action || A()), anim: null }));
}
/** A flow made for Wow: circle, step path or timeline more often, items with pictures; display tabs or reveal for exploring. */
/** @param {any} M @param {any} md @param {() => number} rng @param {(p: string) => string} uid @param {any} [o] */
export function wowFlow(M, md, rng, uid, { display = null, name = '' } = {}) {
  const design = choose('flowDesign', ['orbit', 'path', 'timeline', 'row', 'orbit', 'path'], rng);
  const disp = display !== null ? display : any(['tabs', 'reveal', 'row', 'tabs'], rng);
  return { id: uid('f'), name: name || (P(M.title) ? P(M.title) + ' flow' : 'Wow flow'), separator: any(['dots3', 'chevron', 'line', 'none'], rng), size: any(['m', 'l'], rng), design, look: M.items.length >= 3 && picsFor(M).length >= 3 ? 'show' : '', // big and moving (flowshow.js) where a flow has the room
    progress: design === 'path' || design === 'timeline', display: disp, details: true,
    anim: { mode: 'items', preset: any(md.flow, rng), duration: 0.8, stagger: 0.12, delay: 0 }, custom: { anim: true, colors: false }, colors: {},
    items: flowItems(M, uid) };
}
const TILE_PATTERNS = [['l', 's', 's', 'w', 's', 's'], ['w', 't', 's', 's', 'w', 's'], ['t', 'l', 's', 's', 'w'], ['l', 'w', 's', 's', 't', 's'], ['f', 's', 's', 's', 'w', 's']];

/**
 * A Wow section of one of the new kinds, or extra Wow touches on an ordinary one. flows: where new flows go.
 * Returns the section, or null when the kind can't be made from the material.
 */
/** @param {any} M @param {string} type @param {any} md @param {() => number} rng @param {(p: string) => string} uid @param {any[]} flows */
export function wowSection(M, type, md, rng, uid, flows) {
  const pics = picsFor(M), title = clone(M.title || ''), text = clone(M.text || '');
  if (type === 'slider3d') {
    if (pics.length < 3) return null;
    const fromItems = M.items.filter((it) => it.media).length >= 3;
    const items = fromItems ? M.items.filter((it) => it.media).slice(0, 8).map((it) => ({ media: it.media, title: clone(it.title), text: clone(it.text || ''), action: clone(it.action || A()) }))
      : pics.slice(0, 8).map((m) => ({ media: m, title: '', text: '', action: A() }));
    return { id: uid('s'), type: 'slider3d', eyebrow: clone(M.eyebrow || ''), title, text, source: 'pick', categories: [], limit: 8, items,
      effect: choose('slider', ids(SLIDER_EFFECTS), rng), ratio: any(['4/3', '3/2', '1/1', '4/5'], rng), perView: 3, auto: any([0, 4, 5], rng), loop: true, arrows: true, dots: rng() < 0.6,
      captions: fromItems, enlarge: true, round: rng() < 0.7, height: 0 };
  }
  if (type === 'hero3d') {
    if (!pics.length) return null;
    return { id: uid('s'), type: 'hero3d', eyebrow: clone(M.eyebrow || ''), title, text, media: pics[0], effect: choose('hero3d', ids(HERO3D_EFFECTS), rng),
      strength: Math.round((0.8 + rng() * 1.2) * 10) / 10, speed: Math.round((0.6 + rng() * 0.8) * 10) / 10, height: any(['tall', 'full'], rng), align: any(['start', 'center'], rng), shade: 0.7,
      button: M.button ? clone(M.button) : { label: '', action: A() }, button2: { label: '', action: A() } };
  }
  if (type === 'photo') {
    if (!pics.length) return null;
    const mask = any(['word', 'word', 'halftone', 'stripes', 'soft', 'wave', 'blob', 'arch', 'hexagon', 'frame'], rng);
    return { id: uid('s'), type: 'photo', media: any(pics, rng), mask, maskWord: wordOf(M), opacity: 1, ratio: mask === 'word' ? '21/9' : any(['16/9', '21/9', '3/2'], rng),
      width: mask === 'word' ? 'full' : any(['page', 'narrow', 'full'], rng), phoneFull: true, align: 'center', fit: 'cover', bg: '', blur: 0, gray: rng() < 0.3,
      zoom: rng() < 0.6, parallax: rng() < 0.5 ? 10 + Math.round(rng() * 10) : 0, overlay: rng() < 0.55 ? siteFilter(M, rng) : { mode: 'default' }, caption: [], action: M.button ? clone(M.button.action) : A() };
  }
  if (type === 'marquee') {
    const lib = M.from === 'category' && M.media.length >= 4 && (M.items.length < 3 || rng() < 0.4);
    if (!lib && M.items.length < 3) return null;
    return { id: uid('s'), type: 'marquee', eyebrow: clone(M.eyebrow || ''), title: lib ? title : '', text: '', source: lib ? 'library' : 'pick', categories: lib && M.catId ? [M.catId] : [], order: 'shuffle', limit: 12,
      items: lib ? [] : M.items.slice(0, 8).map((it) => ({ media: '', text: clone(it.title), icon: it.icon || '', action: clone(it.action || A()) })),
      speed: any(['slow', 'normal'], rng), dir: any(['start', 'end'], rng), rows: lib ? 1 : any([1, 2], rng), look: lib ? 'plain' : any(['outline', 'pills', 'plain'], rng), sep: lib ? 'none' : any(['dot', 'star', 'slash', 'plus'], rng),
      height: lib ? 120 : any([48, 64, 80], rng), phone: '', gap: 48, gray: false, fade: true, pause: true, scrollBoost: rng() < 0.6, tilt: any([0, -3, 2, -2], rng), bleed: true, bg: '', color: '' };
  }
  if (type === 'flowStrip') {
    if (M.items.length < 3) return null;
    const f = wowFlow(M, md, rng, uid, { display: any(['tabs', 'tabs', 'reveal'], rng) }); flows.push(f);
    return { id: uid('s'), type: 'flowStrip', num: '', eyebrow: clone(M.eyebrow || ''), title, flowId: f.id, display: '' };
  }
  if (type === 'timeline') {
    if (M.items.length < 3) return null;
    const f = wowFlow(M, md, rng, uid, { display: 'row' }); f.design = any(['timeline', 'path', 'row'], rng); flows.push(f);
    return { id: uid('s'), type: 'timeline', num: '', eyebrow: title, text: filled(text) ? text : clone(M.title || ''), flowId: f.id };
  }
  return null;
}
const filled = (v) => (isObj(v) ? !!(String(v.en || '').trim() || String(v.ar || '').trim()) : String(v ?? '').trim() !== '');

/** Wow touches on an ordinary section kind: card styles, tile sizes, and a flow to explore under a short section. */
/** @param {any} s @param {any} M @param {any} md @param {() => number} rng @param {(p: string) => string} uid @param {any[]} flows */
export function wowTouches(s, M, md, rng, uid, flows) {
  if (s.type === 'cards') { s.style = choose('cardStyle', ['overlay', 'boxed', 'outline', 'overlay'], rng); if (s.style === 'overlay') s.ratio = any(['4/5', '1/1', '3/2'], rng); }
  if (s.type === 'bento' && Array.isArray(s.items)) {
    const pat = any(TILE_PATTERNS, rng); s.items.forEach((it, i) => { it.size = pat[i % pat.length]; });
    s.look = any(['overlay', 'panel'], rng); s.hover = any(['zoom', 'lift', 'glow'], rng); s.rowH = any([200, 220, 260], rng);
  }
  if (s.type === 'steps') s.style = 'cards';
  if (s.type === 'tabs') s.style = any(['cards', 'side', 'pills'], rng);
  const short = s.type === 'about' || s.type === 'imageText' || s.type === 'cta' || s.type === 'photo'; // never on heroes: they stay one clean screen
  if (short && M.items.length >= 3 && rng() < 0.55) {
    const f = wowFlow(M, md, rng, uid, { display: any(['tabs', 'row'], rng) }); flows.push(f); // a flow under a section: tabs or a plain row (reveal panels start empty)
    s.flowUnder = { flowId: f.id, display: '', align: s.type === 'about' || s.type === 'photo' ? 'center' : 'start' };
  }
  return s;
}

/* ---------- wow pages ---------- */
export const WOW_PAGE_PLANS = [
  ['hero3d', 'marquee', 'bento', 'flowStrip', 'slider3d', 'cta'],
  ['carousel', 'about', 'cards', 'photo', 'timeline', 'cta'],
  ['pageBanner', 'imageText', 'flowStrip', 'gallery', 'marquee', 'cta'],
  ['hero', 'features', 'slider3d', 'photo', 'cta'],
  ['hero3d', 'tabs', 'bento', 'marquee', 'cta'],
  ['carousel', 'services', 'photo', 'flowStrip', 'cta'],
  ['photo', 'steps', 'slider3d', 'about', 'cta'],
];
/** Neighbour rules for a Wow page: no two moving things behind in a row, at most three on the page. */
export function wowNeighbours(sections) {
  let n = 0;
  const moving = (s) => !!((s.bgfx && s.bgfx.type) || (s.shape && s.shape !== 'none'));
  sections.forEach((s, i) => {
    const prev = sections[i - 1];
    if (prev && prev.edgeBottom && prev.edgeBottom !== 'none' && s.edgeTop && s.edgeTop !== 'none') delete s.edgeTop;
    if (moving(s)) {
      if ((prev && moving(prev)) || n >= 3) { delete s.bgfx; delete s.shape; delete s.shapeSide; delete s.shapeSize; delete s.shapeAlpha; } else n++;
    }
  });
  return sections;
}
