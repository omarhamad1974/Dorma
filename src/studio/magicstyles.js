/* ================= MAGIC WORD · THE NEWER DESIGNS (pure) =================
   What the magic word (magicword.js) picks from besides the older templates and saved sections:
   - modern: the Modern designs of ordinary sections (fresh.js);
   - style:  the seven site styles (stylekit.js, styleall.js): an opening, the services, the closing contact, cards and a
     picture grid become the style's own part;
   - motion: the carousel that follows the page's style, printed cards that reveal, moving dots, the 3D opening and the 3D
     service menu. One showpiece per page: a second heavy one is never offered.
   Rules: every word, picture, button and card the section shows moves along, or that design is not offered. An opening is
   the one exception (as in Use one style on all pages): a carousel becomes one opening from its first slide and step
   buttons are not shown; `loses` says so. The ordinary section is kept whole in sec.std (styleall.js), so it can go back.
   Saved sections and pop-ups only get the modern designs: the other parts are made for a page.
   A design here is { key, label, from, type, sig, make() → section }; restyleAt (lookslevel.js) uses make().
   Tested in tests/magicstyles.test.ts. No DOM. */
import { FRESH, freshOf } from './fresh';
import { sectionDesigns, designSettings, restyle } from './restyle';
import { PAGE_THEMES, applyPageTheme } from './pagethemes';
import { STYLES, styleOf, styleOfType, matchType, restyleSection, pageStyle } from './stylekit';
import { standardParts, convertPart, standardAgain, stylePage, backToStandard, countServices } from './styleall';
import { serviceModel } from './modelsections';
import { rulePool } from './smartfill';
import { isSpot } from './spotlight';
import { davinciDesigns } from './davincigallery';
import { atLevel, lookLevel, restyleAt } from './lookslevel';
import { myStyles, wearStyle } from './davincistyle';
import { tasteOf, withTaste, restyleParts } from './taste';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (v) => (typeof v === 'string' ? !!v.trim() : isObj(v) && !!(String(v.en || '').trim() || String(v.ar || '').trim()));
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const pick = (list, rng) => (list.length ? list[Math.floor(rng() * list.length) % list.length] : null);
function shuffle(list, rng) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const shownItems = (sec) => (Array.isArray(sec.items) ? sec.items : []).filter((x) => isObj(x) && !x.hidden);

/** Where the newer designs come from (`from` of a design). */
export const NEWER = new Set(['modern', 'style', 'motion', 'davinci']);
/** Heavy parts: a page has one of these at most. */
export const SHOWPIECES = new Set(['modelHero', 'modelGallery', 'modelTour', 'modelMenu', 'turn3d', 'hero3d', 'styleDots', 'styleDotsVideo', 'showOpen', 'showIntro', 'showServices']);
const MOST_CARDS = 6, MOST_PICS = 16, MOST_SLIDES = 12;

/** Plain cards the style's own cards can show in full: no icons, small labels, tags or filter buttons. */
export function plainCards(sec) {
  if (!isObj(sec) || !['cards', 'features'].includes(sec.type) || sec.filters === true || has(sec.num)) return false;
  const it = shownItems(sec); return it.length > 0 && it.length <= MOST_CARDS && it.every((x) => !has(x.icon) && !has(x.kicker) && !has(x.tag) && !x.whole);
}
/** A picture grid the style's own gallery can show in full (it shows up to 16). */
export function smallGallery(cfg, sec, page) {
  if (!isObj(sec) || sec.type !== 'gallery' || sec.autoPics && sec.autoPics.on) return 0;
  if (sec.source !== 'library') { const n = (sec.photos || []).filter((x) => isObj(x) && x.media && !x.hidden).length; return n <= MOST_PICS ? n : 0; }
  if (sec.kinds === 'video') return 0;
  const cats = (sec.categories || []).length ? sec.categories : [sec.category || (page && page.category)].filter(Boolean);
  const all = rulePool(cfg, { cats, tag: sec.onlyTag || '' }).length, n = +sec.limit > 0 ? Math.min(+sec.limit, all) : all;
  return n <= MOST_PICS ? n : 0;
}
const KEEP = ['id', 'name', 'anchor', 'hidden', 'autoPics'], HEAD = ['eyebrow', 'title', 'text'];
/** A section of another type with this one's name and heading; the old one is kept in std. */
function swap(sec, type, blank, set) {
  const out = { ...blank(type), type }, std = copy(sec); delete std.id;
  KEEP.forEach((k) => { if (sec[k] !== undefined) out[k] = copy(sec[k]); });
  HEAD.forEach((k) => { out[k] = has(sec[k]) ? copy(sec[k]) : ''; });
  return Object.assign(out, set, { std });
}
const items = (sec) => (sec.items || []).filter(isObj).map((x) => ({ title: copy(x.title) || '', text: copy(x.text) || '', media: x.media || '', button: copy(x.button) || { label: '', action: { type: 'none', target: '' } }, ...(x.hidden ? { hidden: true } : {}) }));

/** Cards or a small picture grid as a style's own part, or null when that style can't show it all, or would
    leave one card alone on a last row (these stand in rows of three). */
export function styleCards(cfg, page, sec, id, blank) {
  const count = shownItems(sec).length;
  if (plainCards(sec)) return !['table', 'street'].includes(id) && count > 1 && count % 3 === 1 ? null : swap(sec, matchType('tableTalk', id), blank, { items: items(sec) });
  const n = smallGallery(cfg, sec, page); if (n < 3) return null;
  const cats = (sec.categories || []).length ? copy(sec.categories) : [sec.category || page.category].filter(Boolean);
  return swap(sec, matchType('tableDesk', id), blank, { source: sec.source === 'library' ? 'library' : 'pick', categories: cats, onlyTag: copy(sec.onlyTag) || '', limit: n, photos: (sec.photos || []).filter(isObj).map((x) => ({ media: x.media || '', caption: copy(x.caption) || '', ...(x.hidden ? { hidden: true } : {}) })) });
}

/** The modern designs of an ordinary section, other than the one it has. */
export function modernDesigns(sec) {
  const now = freshOf(sec), own = sec.freshPaint === 'own' || sec.freshPaint === 'orange' ? [sec.freshPaint] : ['', 'calm'], out = [];
  (FRESH[sec.type] || []).forEach(([v, label]) => own.forEach((paint) => {
    if (v === now && (sec.freshPaint || '') === paint) return;
    const key = 'n:' + sec.type + ':' + v + ':' + paint;
    out.push({ key, sig: key, from: 'modern', type: sec.type, label: 'Modern: ' + label + (paint === 'calm' ? ', calm colours' : ''),
      make: () => { const x = { ...copy(sec), fresh: v, freshPaint: paint }; if (!freshOf(x) && x.type === 'services') x.layout = 'columns'; else if (!freshOf(x) && x.type === 'materials') x.look = ''; return x; } });
  }));
  return out;
}
const LOSES = 'The carousel is now one opening from its first slide';
/** What an opening can't show: the other slides, and step buttons. */
function losesOf(sec) {
  if (sec.type === 'heroCarousel') { const n = (sec.slides || []).filter((x) => isObj(x) && !x.hidden).length; if (n > 1 || sec.source === 'tree') return LOSES; }
  return sec.flowId || (sec.slides || []).some((x) => x && x.flowId) ? 'Its step buttons are not shown in this design' : '';
}

/** The site styles' own parts for this section (page = the page it is on). */
export function styleDesigns(cfg, page, sec, { make, blank, now = '' }) {
  const out = [], i = page.sections.findIndex((s) => s === sec || (s && s.id === sec.id)), P = standardParts(cfg, page).find((x) => x.i === i);
  STYLES.forEach((st) => {
    let x = null;
    if (styleOfType(sec.type)) { x = sec.type === matchType(sec.type, st.id) ? null : restyleSection(sec, st.id, make); if (x === sec) x = null; }
    else if (P) { x = convertPart(cfg, page, sec, P.part, st.id, blank); if (x === sec) x = null; }
    else x = styleCards(cfg, page, sec, st.id, blank);
    if (!x || !x.type || x.type === now) return;
    const key = 'n:' + x.type; out.push({ key, sig: key, from: 'style', type: x.type, label: st.label, loses: P && P.part === 'open' ? losesOf(sec) : '', make: () => copy(x) });
  });
  return out;
}

/** The moving and 3D parts for this section. */
export function motionDesigns(cfg, page, sec, { blank, now = '' }) {
  const out = [], i = page.sections.findIndex((s) => s && s.id === sec.id), P = standardParts(cfg, page).find((x) => x.i === i);
  const add = (type, label, x, loses = '') => { if (type !== now) out.push({ key: 'n:' + type, sig: 'n:' + type, from: 'motion', type, label, loses, make: () => copy(x) }); };
  const alone = !page.sections.some((s, j) => s && j !== i && !s.hidden && SHOWPIECES.has(s.type));
  if (P && P.part === 'open' && alone) {
    const o = convertPart(cfg, page, sec, 'open', 'press', blank), words = { eyebrow: o.eyebrow, title: o.title, text: o.text, button: o.button }, loses = losesOf(sec);
    if (has((cfg.site || {}).brand)) add('styleDots', 'Opening made of moving dots', swap(sec, 'styleDots', blank, { ...copy(words), media: o.media || '' }), loses);
    add('modelHero', '3D opening', swap(sec, 'modelHero', blank, { ...copy(words), ...(page.category && serviceModel(cfg, page.category) ? { model: serviceModel(cfg, page.category) } : {}) }), loses);
  }
  if (sec.type === 'services' && sec.source === 'tree') {
    const cat = sec.category || page.category || '', n = countServices(cfg, cat), set = { source: 'tree', category: sec.category || '', limit: n };
    if (n > 1 && n <= MOST_SLIDES) {
      add('styleSlides', 'Carousel in the page’s style', swap(sec, 'styleSlides', blank, set));
      add('styleReveal', 'Printed cards that reveal', swap(sec, 'styleReveal', blank, set));
      const kids = (cfg.categories || []).filter((c) => isObj(c) && !c.off && c.parent === cat);
      if (alone && kids.length && kids.filter((c) => serviceModel(cfg, c.id)).length * 2 >= kids.length) add('modelMenu', '3D service menu', swap(sec, 'modelMenu', blank, set));
    }
  }
  if (sec.type === 'heroCarousel' && sec.source !== 'tree') {
    const list = (sec.slides || []).filter(isObj), shown = list.filter((x) => !x.hidden);
    if (shown.length > 1 && shown.length <= MOST_SLIDES && !sec.flowId && !shown.some((x) => x.flowId || has(x.eyebrow)))
      add('styleSlides', 'Carousel in the page’s style', swap(sec, 'styleSlides', blank, { source: 'pick', items: items({ items: list.map((x) => ({ ...x, text: sec.hideSlideText || x.hideText ? '' : x.lede })) }) }));
  }
  if (plainCards(sec) && shownItems(sec).length > 1) {
    add('styleSlides', 'Carousel in the page’s style', swap(sec, 'styleSlides', blank, { source: 'pick', items: items(sec) }));
    if (shownItems(sec).every((x) => x.media)) add('styleReveal', 'Printed cards that reveal', swap(sec, 'styleReveal', blank, { source: 'pick', items: items(sec) }));
  }
  return out;
}

/** The section a design starts from: the ordinary one behind a converted part, with the words as they are now. */
export const baseOf = (sec) => (isObj(sec) && isObj(sec.std) ? standardAgain(sec) : sec);

/** Every newer design this section can take. page: null in a saved section or a pop-up.
 * @param {any} cfg @param {any} page @param {any} sec @param {any} o @returns {any[]} */
export function newDesigns(cfg, page, sec, { make, blank, rng = Math.random, ok = null }) {
  if (!isObj(sec) || sec.type === 'block') return [];
  const base = baseOf(sec), fine = (l) => (ok ? l.filter((o) => ok(o, o.make())) : l), modern = fine(modernDesigns(base));
  if (!page || !Array.isArray(page.sections) || isSpot(page) || !designSettings(cfg).mix) return modern;
  const on = { ...page, sections: page.sections.map((s) => (s && s.id === sec.id ? base : s)) }, o = { make, blank, now: sec.type };
  return [...modern, ...fine([...styleDesigns(cfg, on, base, o), ...motionDesigns(cfg, on, base, o), ...davinciDesigns(cfg, base, { rng, now: sec.dvKey || '' })])];
}

/** The thumbs down of a section's designs, as one question: is this design fine? null when there are no dislikes. */
const fineFor = (cfg, base, ok) => (tasteOf(cfg).empty ? null : (o, made) => ok('restyle', restyleParts(base, o, made || restyleAt(base, o))));
/** n designs with nothing like a dislike; when too few are left, only the nearly same ones stay out (taste.js). */
function tasted(cfg, sec, n, make) {
  if (!isObj(sec) || sec.type === 'block') return []; const base = baseOf(sec);
  return withTaste(cfg, n, (k, ok, have) => { const got = new Set(have.map((x) => x.base || x.sig)); return make(fineFor(cfg, base, ok)).filter((x) => !got.has(x.base || x.sig)).slice(0, k); });
}

/**
 * Three designs for the magic word: two of the newer ones and one of the older, unused ones first.
 * @param {any} cfg @param {any} page @param {any} sec
 * @param {{ make: (t: string) => any, blank: (t: string) => any, seen?: Set<string>, rng?: () => number, types?: any, n?: number }} o
 * @returns {any[]}
 */
export function magicDesigns(cfg, page, sec, o) { return tasted(cfg, sec, o.n || 3, (ok) => magicOnce(cfg, page, sec, { ...o, ok })); }
function magicOnce(cfg, page, sec, { make, blank, seen = new Set(), rng = Math.random, types = null, n = 3, ok = null }) {
  const base = copy(baseOf(sec)), all = newDesigns(cfg, page, sec, { make, blank, rng, ok }), fresh = all.filter((x) => !seen.has(x.sig));
  /* a mix of kinds: one of each kind in turn, so seven styles don't crowd out the rest */
  const kinds = shuffle(['modern', 'style', 'motion', 'davinci'], rng).map((k) => shuffle((fresh.length ? fresh : all).filter((x) => x.from === k), rng)), news = [];
  while (kinds.some((k) => k.length)) kinds.forEach((k) => { if (k.length) news.push(k.shift()); });
  /* the older ones are tied to the section as it was before the change, so "See the other 2" still fits them */
  const older = sectionDesigns(cfg, base, { n, seen, rng, types, ok }).map((o) => ({ ...o, make: () => restyle(base, o.type, o.look) }));
  const unused = older.filter((o) => !seen.has(o.sig)), first = news.slice(0, unused.length || !fresh.length ? n - 1 : n);
  return [...first, ...unused, ...news.slice(first.length), ...older.filter((o) => seen.has(o.sig))].slice(0, n);
}

/**
 * Three designs for the Da Vinci button on the page (and Site map), at a level:
 *   close  the section's own modern designs, the older templates and saved sections, as they are
 *   fresh  the mix the magic word picks from: two of the newer designs and one older one, livelier
 *   wild   one of the newer designs and two older ones dressed boldly
 * Every design has make() → the section, so the preview and the one used are the same. `base` is the fingerprint without
 * the dress: put it in `seen` beside `sig`, so "Three more" brings other designs and not the same one in another dress.
 * @param {any} cfg @param {any} page null in a saved section or a pop-up @param {any} sec @param {any} level @param {any} o as in magicDesigns
 * @returns {any[]}
 */
export function designsAt(cfg, page, sec, level, o) { return tasted(cfg, sec, o.n || 3, (ok) => designsOnce(cfg, page, sec, level, { ...o, ok })); }
function designsOnce(cfg, page, sec, level, { make, blank, seen = new Set(), rng = Math.random, types = null, n = 3, ok = null }) {
  const lv = lookLevel(level), base = copy(baseOf(sec));
  /* the modern designs have their own list: a setting of theirs is not a design of its own */
  const older = sectionDesigns(cfg, base, { n: n + 9, seen, rng, types, ok }).filter((o) => !/^v:fresh/.test(o.key)).slice(0, n).map((o) => ({ ...o, base: o.sig }));
  const dressed = (list) => atLevel(list, lv, rng, ok).map((o) => ({ ...o, make: () => restyleAt(base, o) }));
  const firstNew = (list) => [...shuffle(list.filter((x) => !seen.has(x.sig)), rng), ...shuffle(list.filter((x) => seen.has(x.sig)), rng)];
  if (lv === 'close') {
    const modern = firstNew(modernDesigns(base).filter((x) => !ok || ok(x, x.make()))), fresh = modern.filter((x) => !seen.has(x.sig)), unused = older.filter((x) => !seen.has(x.sig));
    const lead = fresh.slice(0, unused.length ? 1 : n);
    return [...lead, ...dressed(unused), ...fresh.slice(lead.length), ...modern.filter((x) => seen.has(x.sig)), ...dressed(older.filter((x) => seen.has(x.sig)))].slice(0, n);
  }
  const mix = magicOnce(cfg, page, sec, { make, blank, seen, rng, types, n, ok }), news = mix.filter((x) => NEWER.has(x.from));
  const lead = lv === 'wild' ? news.slice(0, 1) : news.slice(0, n - 1);
  const rest = dressed(older).slice(0, n - lead.length);
  return [...lead, ...rest, ...news.slice(lead.length)].slice(0, n);
}

/* ---------- the whole page ---------- */
/** Which look a page gets next: a site style about two times in three, never the one it has, unused ones first. */
export function nextLook(page, { rng = Math.random, seen = new Set(), mine = [], never = new Set() } = {}) {
  const now = page.pageTheme || pageStyle(page), own = (page.sections || []).some((s) => isObj(s) && styleOfType(s.type) && !isObj(s.std));
  const pool = PAGE_THEMES.filter((t) => !never.has('site:' + t.id) && t.id !== now && t.id !== pageStyle(page)), styles = pool.filter((t) => styleOf(t.id)), plain = [...pool.filter((t) => !styleOf(t.id)), ...mine.filter((t) => 'dv:' + t.id !== now).map((t) => ({ id: 'dv:' + t.id, label: t.name + ' (Da Vinci)', kept: t }))];
  const from = (l) => { const f = l.filter((t) => !seen.has(t.id)); return pick(f.length ? f : l, rng); };
  if (isSpot(page)) return from(plain);
  return own || rng() < 0.67 ? from(styles) : from(plain); // a page made in a style has no ordinary parts to go back to
}
/**
 * Redesigns a page in place: a site style with its own parts, or an ordinary page theme, and a design for the other
 * sections. Hidden sections and saved sections stay as they are. Returns { look, changed, loses }.
 * @param {any} cfg @param {any} page @param {any} o as in magicDesigns
 */
export function magicPage(cfg, page, { make, blank, seen = new Set(), rng = Math.random, types = null }) {
  const T = tasteOf(cfg), look = nextLook(page, { rng, seen, mine: myStyles(cfg), never: T.never }), modernOf = (s) => { const ok = fineFor(cfg, s, T.ok); return modernDesigns(s).filter((x) => !ok || ok(x, x.make())); }, before = new Map((page.sections || []).map((s) => [s && s.id, JSON.stringify(s)])); let loses = '';
  if (!look) return { look: null, changed: 0, loses };
  const each = (fn) => { page.sections = (page.sections || []).map((s) => (isObj(s) && !s.hidden && s.type !== 'block' ? fn(s) || s : s)); };
  const st = styleOf(look.id);
  if (st) {
    const open = standardParts(cfg, page).find((x) => x.part === 'open'); if (open) loses = losesOf(page.sections[open.i]);
    stylePage(cfg, page, st.id, { make, blank });
    each((s) => { if (styleOfType(s.type) || isObj(s.std)) return s; const c = styleCards(cfg, page, s, st.id, blank); if (c) return c; const d = pick(modernOf(s).filter((x) => !/:calm$/.test(x.key)), rng); return d ? d.make() : s; });
  } else {
    if (!isSpot(page) && (page.stdLook || (page.sections || []).some((s) => isObj(s) && isObj(s.std)))) backToStandard(page);
    if (look.kept) wearStyle(page, look.kept); else applyPageTheme(page, look.id);
    const first = (page.sections || []).find((s) => isObj(s) && !s.hidden); // the opening stays an opening, so a later style can still take it
    each((s) => { const m = modernOf(s), old = sectionDesigns(cfg, s, { n: 3, rng, types, ok: fineFor(cfg, s, T.ok), ...(s === first ? { mix: false } : {}) }), d = m.length && (rng() < 0.6 || !old.length) ? pick(m, rng) : null, o = d ? null : pick(old, rng); return d ? d.make() : o ? restyle(s, o.type, o.look) : s; });
  }
  return { look, changed: page.sections.filter((s) => s && before.get(s.id) !== JSON.stringify(s)).length, loses };
}
