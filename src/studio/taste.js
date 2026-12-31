/* ================= DA VINCI · LIKES AND DISLIKES (pure) =================
   Every design Da Vinci shows is made of ingredients: its layout, frames, background, edge, title look, motion, mood…
   partsOf(d) lists them as "key:value". The first one is the design's main idea and counts most.
   - Thumbs down keeps the ingredients (cfg.davinci.no). From then on nothing alike is offered: alike = the same main idea
     and half of the rest, or, when the editor pointed at what they did not like, anything with that ingredient, anywhere.
   - Thumbs up keeps the design as a template (davincikeep.js); it is never blocked by a later rule of its own.
   tasteOf(cfg).ok(kind, parts) is asked by every maker before a design is offered; avoidLines() says the same to the AI.
   Free: plain rules, no AI. No DOM. Tested in tests/taste.test.ts. */
import { NAME, WORDS, MOODS } from './surprise';
import { tokenWords } from './davinci';
import { styleOf, styleOfType } from './stylekit';
import { styleKind } from './secstyle';
import { WILD_ALL_MOODS } from './surprisewild';
import { BACKDROPS } from './backdrops';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => JSON.parse(JSON.stringify(v));
const line = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const plain = (v) => String(v).replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/[-_]+/g, ' ').toLowerCase();
/** What a design can be. restyle = another look for a part that is already on a page. */
export const TASTE_KINDS = ['section', 'carousel', 'flow', 'page', 'style', 'home', 'restyle', 'popup', 'video'];
export const KIND_WORDS = { section: 'Section', carousel: 'Carousel', flow: 'Flow', page: 'Whole page', style: 'Page style', home: 'Website home page', restyle: 'Look of a part', popup: 'Pop-up look', video: 'Video look', any: 'Everywhere' };
/** Dislikes kept at most (the oldest go first). */
export const MOST_NO = 200;

/* ---------- ingredients ---------- */
const NOTHING = new Set(['', 'none', 'default', 'undefined', 'null', 'false', 'site']);
const list = (pairs) => [...new Set(pairs.filter(([, v]) => v !== undefined && v !== null && !NOTHING.has(String(v))).map(([k, v]) => k + ':' + v))];

/** How a new layout is arranged, read from the places of its boxes, so it works for the rules and for the AI. */
export function layoutOf(spec) {
  const B = spec.boxes || [], of = (s) => B.filter((b) => b.slot === s), T = of('title')[0], names = of('itemTitle'), ip = of('itemPic'), pics = of('pic');
  if (names.length > 1) {
    if (of('card').length) return 'row-cards';
    if (!ip.length) return of('itemNo').length ? 'row-numbers' : 'row-words';
    const cols = new Set(names.map((b) => b.d[0])), tops = new Set(ip.map((b) => b.d[1])), wide = Math.max(...ip.map((b) => b.d[2])), slim = Math.min(...ip.map((b) => b.d[2]));
    if (wide > slim * 2 || ip.length < names.length) return 'row-lead';
    if (cols.size === 1) return 'row-list';
    if (tops.size === ip.length && cols.size === 2) return 'row-zigzag';
    if (names.some((b) => b.chip)) return 'row-tags';
    return tops.size > Math.ceil(ip.length / cols.size) ? 'row-stairs' : 'row-plain';
  }
  if (!pics.length) return 'words';
  if (spec.job === 'pictures') return 'wall-' + pics.length;
  if (of('panel').length) return 'over';
  if (T && T.d[2] >= 10 && pics.length > 1 && pics.every((b) => b.d[1] >= T.d[1] + T.d[3])) return 'under';
  if (pics.length === 2 && pics.some((b) => b.d[0] < 4) && pics.some((b) => b.d[0] > 7)) return 'corners';
  if (pics.length === 1) return 'one';
  if (pics.length === 3 && new Set(pics.map((b) => b.d[1])).size === 3) return 'climb';
  return 'group-' + pics.length;
}
const LAYOUTS = { 'row-cards': 'cards with the picture standing out', 'row-numbers': 'big numbers in place of pictures', 'row-words': 'only names and words', 'row-lead': 'one large, the rest small', 'row-list': 'a list, one per row', 'row-zigzag': 'pictures that change sides', 'row-tags': 'names on tags over the pictures', 'row-stairs': 'pictures that step up and down', 'row-plain': 'pictures in a plain row',
  words: 'words without pictures', over: 'a card of words over a picture', under: 'huge words with pictures under them', corners: 'pictures in opposite corners', one: 'words beside one picture', climb: 'three pictures climbing', 'group-2': 'words beside two pictures', 'group-3': 'words beside three pictures', 'group-4': 'words beside four pictures' };

const topFrame = (boxes, slots) => { const n = {}; boxes.forEach((b) => { if (slots.includes(b.slot) && b.frame) n[b.frame] = (n[b.frame] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ''; };
const specParts = (s) => list([['layout', layoutOf(s)], ['frame', topFrame(s.boxes, ['pic', 'itemPic'])], ['ground', s.ground], ['edge', s.edge], ['in', s.anim], ...s.boxes.filter((b) => b.slot === 'shape').map((b) => ['shape', b.shape])]);
const styleParts = (s) => list([['grounds', s.grounds.join('+')], ...s.grounds.map((g) => ['ground', g]), ['edge', s.edge], ['cardlook', s.card], ['round', s.round], ['btn', s.button], ['head', s.head], ['backdrop', s.backdrop && s.backdrop.kind], ['in', s.anim], ['hover', s.hover], ['motion', s.motion === 'cinematic' ? s.motion : ''], ['rhythm', s.rhythm]]);

/** The look settings of a section. */
const LAYS = ['layout', 'look', 'split', 'controls', 'effect', 'mask', 'change', 'fresh', 'object'];
/** A section's own looks. base: the part it was made from, whose looks are not the design's. */
export function sectionParts(s, { base = null, mood = '' } = {}) {
  if (!isObj(s)) return [];
  const A = isObj(s.anim) ? s.anim : {}, F = isObj(s.imgfx) ? s.imgfx : {}, L = isObj(s.style) ? s.style : {};
  const all = list([['kind', s.type], ...LAYS.map((k) => [k === 'look' ? 'layout' : k, typeof s[k] === 'string' ? s[k] : '']), ['layout', styleKind(s)], ['arrange', s.arrange === 'grid' ? '' : s.arrange], ['mood', mood], ['head', s.headStyle], ['bg', s.bgfx && s.bgfx.type], ['edge', s.edgeTop], ['edge', s.edgeBottom],
    ['cardlook', s.cardLook], ['round', s.cardRound], ['btn', s.btnLook], ['imgshape', F.shape], ['feather', F.feather], ['frame', F.frame], ['in', A.in], ['hover', s.cardHover], ['moving', s.type === 'freeLayout' ? '' : s.shape], ['line', s.line], ['paint', L.custom && L.accent ? 'varied' : '']]);
  if (!base) return all;
  const was = new Set(sectionParts(base)); return all.filter((p) => !was.has(p));
}
const flowParts = (f) => list([['flow', f.design || 'row'], ['flowlook', f.look === 'show' || f.look === 'plain' ? f.look : ''], ['size', f.size], ['sep', f.design && f.design !== 'row' ? '' : f.separator], ['flowin', isObj(f.anim) ? f.anim.preset : ''], ['display', f.display === 'row' ? '' : f.display]]);
function pageParts(m) {
  const S = (m.page && m.page.sections) || [], heads = S.flatMap((s) => sectionParts(s)).filter((p) => /^(bg|edge|head|cardlook|arrange):/.test(p));
  return [...new Set([...list([['mood', m.mood], ['site', m.page && m.page.skin], ['opening', S[0] && S[0].type]]), ...S.slice(1).map((s) => 'kind:' + s.type), ...heads])];
}
/** The ingredients of a design of Design → Da Vinci: { spec } | { style } | { mix }. The first is its main idea. */
export function partsOf(d) {
  if (d.video) { const s = d.video.set; return ['vlayout:' + s.layout, 'vchange:' + s.anim, 'vtext:' + s.textAnim, 'vpic:' + s.motion, 'vcolour:' + s.style]; }
  if (d.spec) return specParts(d.spec); if (d.style) return styleParts(d.style);
  const m = d.mix; if (!m) return [];
  if (m.kind === 'page') return pageParts(m);
  if (m.kind === 'flow') return [...flowParts(m.flow), ...list([['mood', m.mood]])];
  return [...sectionParts(m.section, { mood: m.mood }), ...(m.kind === 'carousel' ? (m.flows || []).slice(0, 1).map((f) => 'flow:' + (f.design || 'row')) : [])];
}
export const kindOf = (d) => (d.video ? 'video' : d.style ? 'style' : d.mix ? (d.mix.kind === 'block' ? 'section' : d.mix.kind) : 'section');
/** A home page of the website maker. */
export const homeParts = (o) => list([['site', o.style], ['opening', o.open], ['part', o.style + '-' + o.services], ['steps', o.steps]]);
/** Another look for a part on a page (o = a design of designsAt, magicDesigns): which design it is, then what it changes. */
export function restyleParts(base, o, made) {
  const key = String(o.base && !o.key ? o.base : o.key || o.sig || o.label).replace(/^(n:[^:]+:[^:]*):.*$/, '$1'), st = styleOfType(made && made.type);
  return [...new Set(['design:' + key, ...list([['site', st]]), ...sectionParts(made, { base })])];
}
export const flowLookParts = (o) => [...flowParts(o.flow || o.look || {})];
export const popupParts = (o) => { const L = o.look || {}, A = isObj(L.anim) ? L.anim : {}; return ['design:' + o.key, ...list([['opens', A.open]])]; };

/* ---------- the words for them ---------- */
const MOOD = Object.fromEntries([...WILD_ALL_MOODS, ...MOODS].map((m) => [m.id, m.label]));
const OPENING = { change: 'one object that changes as you scroll', dots: 'dots that gather into a word', room: 'a showroom you can turn', giant: 'giant words behind a 3D object', cube: 'a turning cube', poster: 'a poster that breaks up', magazine: 'a magazine cover' };
const FRAME = { square: 'sharp square', pill: 'tall pill', arch: 'arch', circle: 'round', blob: 'soft blob', leaf: 'leaf' };
const IN = { slideLeft: 'slides in', slideRight: 'slides in', flip: 'flips', ...WORDS.in };
const typeWords = (v) => { const st = styleOfType(v), n = NAME[v]; return n ? n.replace(/ \(Wow\)$/, '').toLowerCase() : v === 'heroCarousel' ? 'big carousel' : v === 'freeLayout' ? 'free layout' : st ? styleOf(st).label + ' ' + plain(v.slice(st.length)) : plain(v); };
/** An ingredient in plain words, or '' for one that only the studio needs. */
export function partWords(p) {
  const i = String(p).indexOf(':'), k = p.slice(0, i), v = p.slice(i + 1);
  switch (k) {
    case 'layout': return LAYOUTS[v] || (/^wall-/.test(v) ? 'a wall of ' + v.slice(5) + ' pictures' : plain(v) + ' layout');
    case 'frame': return (FRAME[v] || plain(v)) + ' pictures';
    case 'ground': return tokenWords(v) + ' behind it';
    case 'edge': return WORDS.edge[v] || plain(v) + ' edge';
    case 'shape': return ({ dots: 'dot pattern', ring: 'ring', half: 'half circle', line: 'thin lines', round: 'rounded box' }[v] || plain(v)) + (v === 'line' ? '' : ' as decoration');
    case 'in': return 'motion: ' + (IN[v] || plain(v));
    case 'flowin': return WORDS.flowIn[v] || plain(v);
    case 'cardlook': return plain(v) + ' cards';
    case 'round': return { sharp: 'sharp corners', soft: 'soft corners', round: 'round corners', pill: 'very round corners' }[v] || plain(v) + ' corners';
    case 'btn': return plain(v) + ' buttons';
    case 'head': return WORDS.head[v] || plain(v) + ' title';
    case 'bg': return (WORDS.bg[v] || plain(v)) + ' in the background';
    case 'backdrop': { const b = BACKDROPS.find((x) => x[0] === v); return (b ? b[1] : plain(v)).toLowerCase().replace('cmyk', 'CMYK') + ' pattern'; }
    case 'motion': return 'cinematic motion';
    case 'rhythm': return plain(v) + ' rhythm';
    case 'kind': return typeWords(v);
    case 'opening': return 'opening: ' + (OPENING[v] || typeWords(v));
    case 'site': return styleOf(v) ? 'the style “' + styleOf(v).label + '”' : '';
    case 'mood': return MOOD[v] ? 'the mood “' + MOOD[v] + '”' : '';
    case 'imgshape': return plain(v) + ' picture shape';
    case 'feather': return 'soft picture edges';
    case 'arrange': return plain(v) + ' cards layout';
    case 'effect': return plain(v) + ' effect';
    case 'mask': return WORDS.mask[v] || plain(v) + ' mask';
    case 'moving': return WORDS.moving[v] || '';
    case 'line': return WORDS.line[v] || '';
    case 'paint': return 'a varied colour';
    case 'fresh': return 'modern “' + plain(v) + '” design';
    case 'change': return ({ walk: 'walking through a hall of pictures', dots: 'printed dots between slides' })[v] || plain(v) + ' slide change';
    case 'object': return { one: 'one 3D object for all slides', slide: 'a 3D object on every slide', step: 'a 3D object for each service' }[v] || '';
    case 'controls': return { sides: 'arrows at the sides', bottom: 'arrows at the bottom', bar: 'a bar under the text' }[v] || '';
    case 'split': return 'heading beside the cards';
    case 'flow': return { row: 'flow in a row', orbit: 'flow in a circle', timeline: 'flow as a timeline', path: 'flow as a step path', comb: 'flow as a honeycomb', gears: 'flow as a gearbox' }[v] || '';
    case 'flowlook': return v === 'show' ? 'big and moving flow' : 'simple flow';
    case 'sep': return { dots3: 'three dots between', dot: 'a dot between', line: 'lines between', chevron: 'arrows between' }[v] || '';
    case 'size': return { s: 'small', m: 'medium', l: 'large' }[v] + ' size';
    case 'opens': return 'opens with ' + plain(v);
    case 'vlayout': return ({ full: 'full screen pictures', band: 'a colour band', split: 'picture and words side by side', frame: 'a framed picture', stripe: 'a slanted panel', poster: 'a poster layout', spotlight: 'a picture that grows in a frame', duo: 'two pictures side by side', pip: 'a small picture over a big one' }[v] || plain(v) + ' layout') + ' (video)';
    case 'vchange': return plain(v) + ' between slides';
    case 'vtext': return v === 'none' ? '' : 'words: ' + plain(v);
    case 'vcolour': return plain(v) + ' colours (video)';
    default: return ''; // grounds, hover, design, part, steps, display: they help to compare, not to choose
  }
}
/** The ingredients an editor can point at: [{ p, words }], the main idea first, at most n. */
export function choicesOf(parts, n = 8) {
  const seen = new Set(), out = [];
  (parts || []).forEach((p) => { const words = partWords(p); if (!words || seen.has(words)) return; seen.add(words); out.push({ p, words }); });
  return out.slice(0, n);
}

/* ---------- alike or not ---------- */
const WEIGHT = { frame: 2, layout: 2, fresh: 2, effect: 2, change: 2, object: 2, opening: 3, edge: 1.5, arrange: 1.5, bg: 1.5, sep: 1, ground: 0.5, size: 0.5, in: 0.5, hover: 0.5, flowin: 0.5, motion: 0.5, round: 0.5, rhythm: 0.5, steps: 0.25, part: 1, vchange: 2, vtext: 1, vcolour: 1, vpic: 0.5 };
/** How much of two designs must be the same. Few-part kinds need more, or one dislike would hide them all. */
const ALIKE = { section: 0.55, carousel: 0.7, flow: 0.75, page: 0.6, style: 0.5, home: 0.6, restyle: 0.5, popup: 0.5, video: 0.65 };
const FREE_MAIN = new Set(['style', 'page']); // their main idea may differ: the rest says more
const mainWeight = (kind) => (kind === 'restyle' || kind === 'popup' ? 6 : 3);
const weigh = (kind, parts, main) => parts.reduce((n, p) => n + (p === main ? mainWeight(kind) : WEIGHT[p.slice(0, p.indexOf(':'))] || 1), 0);
/** 0 (nothing alike) to 1 (the same). a, b: ingredients, the main one first. */
export function likeness(kind, a, b) {
  if (!a.length || !b.length || (a[0] !== b[0] && !FREE_MAIN.has(kind))) return 0;
  const B = new Set(b), both = a.filter((p) => B.has(p));
  return weigh(kind, both, a[0]) / Math.max(weigh(kind, a, a[0]), weigh(kind, b, b[0]));
}

/* ---------- what the site keeps ---------- */
const cleanParts = (v) => (Array.isArray(v) ? [...new Set(v.filter((p) => typeof p === 'string' && /^[a-z]+:/i.test(p)).map((p) => p.slice(0, 120)))].slice(0, 40) : []);
/** The dislikes, checked: [{ id, kind, name, at, parts, never }]. never = what the editor pointed at ([] = the whole idea). */
export function dislikes(cfg) {
  const L = cfg && isObj(cfg.davinci) && Array.isArray(cfg.davinci.no) ? cfg.davinci.no : [];
  return L.filter((x) => isObj(x) && x.id).map((x) => { const parts = cleanParts(x.parts); return { id: x.id, kind: TASTE_KINDS.includes(x.kind) ? x.kind : 'any', name: line(x.name, 80) || 'A design', at: x.at || '', parts, never: cleanParts(x.never).filter((p) => parts.includes(p)) }; }).filter((x) => x.parts.length);
}
const raw = (cfg) => { const o = isObj(cfg.davinci) ? cfg.davinci : (cfg.davinci = {}); if (!Array.isArray(o.no)) o.no = []; return o.no; };
/** Thumbs down. d: { kind, name, parts }. Returns the entry (the same design twice is one entry). */
export function dislike(cfg, d, uid) {
  const L = raw(cfg), parts = cleanParts(d.parts); if (!parts.length) return null;
  const same = L.find((x) => isObj(x) && x.kind === d.kind && JSON.stringify(x.parts) === JSON.stringify(parts)); if (same) return same;
  const e = { id: uid('no'), kind: d.kind, name: line(d.name, 80), at: new Date().toISOString(), parts, never: cleanParts(d.never).filter((p) => parts.includes(p)) };
  L.push(e); if (L.length > MOST_NO) L.splice(0, L.length - MOST_NO); return e;
}
export function undislike(cfg, id) { const L = raw(cfg), n = L.length; cfg.davinci.no = L.filter((x) => !x || x.id !== id); return cfg.davinci.no.length < n; }
/** Points at one ingredient of a dislike, or takes the finger off it. With none left it is the whole idea again. */
export function pointAt(cfg, id, part, on) {
  const e = raw(cfg).find((x) => x && x.id === id); if (!e || !(e.parts || []).includes(part)) return false;
  e.never = [...new Set([...(e.never || []).filter((p) => p !== part), ...(on ? [part] : [])])]; return true;
}
/** Never offer one ingredient, whatever it is in. */
export const neverPart = (cfg, part, uid) => dislike(cfg, { kind: 'any', name: partWords(part) || part, parts: [part], never: [part] }, uid);

/**
 * What the makers ask. ok(kind, parts) is false for a design like a disliked one. near(kind, parts) is the second try, when
 * too few designs are left: only a design that is nearly the same, or has something the editor pointed at, is refused.
 */
export function tasteOf(cfg) {
  const L = dislikes(cfg), never = new Set(L.flatMap((x) => x.never));
  const test = (most) => (kind, parts) => {
    if (!L.length) return true; if (parts.some((p) => never.has(p))) return false;
    return !L.some((x) => x.kind === kind && likeness(kind, x.parts, parts) >= (x.never.length ? 0.95 : most || ALIKE[kind] || 0.5));
  };
  return { empty: !L.length, never, ok: test(0), near: test(0.9) };
}
/** n things from a maker that takes (n, test, the ones it made already): first nothing like a dislike, then, when too few are left, nothing nearly the same.
 * @param {any} cfg @param {number} n @param {(n: number, ok: (kind: string, parts: string[]) => boolean, have: any[]) => any[]} make @returns {any[]} */
export function withTaste(cfg, n, make) {
  const T = tasteOf(cfg), out = make(n, T.ok, []); if (T.empty || out.length >= n) return out;
  return [...out, ...make(n - out.length, T.near, out)].slice(0, n);
}
/** Ingredients in three or more dislikes and in nothing kept: worth a question. [{ p, words, n }] liked: ingredient lists. */
export function patterns(cfg, liked = []) {
  const n = new Map(), L = dislikes(cfg), { never } = tasteOf(cfg), good = new Set(liked.flat());
  L.filter((x) => !x.never.length).forEach((x) => x.parts.forEach((p) => n.set(p, (n.get(p) || 0) + 1)));
  return [...n].filter(([p, k]) => k >= 3 && !never.has(p) && !good.has(p) && partWords(p)).map(([p, k]) => ({ p, words: partWords(p), n: k })).sort((a, b) => b.n - a.n).slice(0, 3);
}

/* ---------- the same for the AI ---------- */
/** Short lines for a request: what is never wanted, then the last disliked ideas of this kind. Few words, so few tokens. */
export function avoidLines(cfg, kind, most = 10) {
  const L = dislikes(cfg), out = [...tasteOf(cfg).never].map(partWords).filter(Boolean).slice(0, most);
  L.filter((x) => x.kind === kind && !x.never.length).reverse().forEach((x) => { const w = choicesOf(x.parts, 4).map((c) => c.words).join(', '); if (w && out.length < most && !out.includes(w)) out.push(w); });
  return out.map((w) => w.slice(0, 160));
}
/** The studio's option lists for the AI use these names for the same ingredients. */
const SAME = { ground: ['ground'], edge: ['edge'], frame: ['frame'], shape: ['shape', 'imgshape'], anim: ['in'], in: ['in'], head: ['head'], hover: ['hover'], card: ['cardlook'], cardLook: ['cardlook'], round: ['round'], button: ['btn'], btnLook: ['btn'], backdrop: ['backdrop'], kind: ['kind'], mood: ['mood'], bgfx: ['bg'], feather: ['feather'], moving: ['moving'], line: ['line'], flowDesign: ['flow'], slider: ['effect'], cardStyle: ['layout'] };
/** Those lists without what is never wanted: the AI can't choose it, and the request is shorter. No list is ever emptied. */
export function trimChoices(cfg, choices) {
  const { never } = tasteOf(cfg); if (!never.size) return choices; const out = copy(choices);
  Object.keys(out).forEach((k) => { const l = (out[k] || []).filter((v) => !(SAME[k] || []).some((n) => never.has(n + ':' + v))); if (l.some(Boolean)) out[k] = l; });
  return out;
}
