/* ================= ONE STYLE ON EVERY PAGE · RULES (pure) =================
   Puts one of the site styles (stylekit.js) on many pages in one press, and turns the main standard parts of a page
   into that style's own:
   - the opening: the first shown part, when it is a Hero or a Hero carousel;
   - the services: Services sections that fill from the services tree, and the Solution finder;
   - the contact: a Contact form, else the Call to action that closes the page.
   Words, picture, button, name and link target move along. The standard part is kept whole in sec.std, and the page's own
   look in page.stdLook, so backToStandard() brings them back with any words changed since. Hidden parts, linked saved sections and
   every other section stay as they are and only take the style's look. Tested in tests/styleall.test.ts. No DOM. */
import { snapshot, restore, applyPageTheme, clearPageTheme } from './pagethemes';
import { JOB_STYLES, matchType, styleOf, styleOfType, pageStyle, switchStyle } from './stylekit';
import { quoteButton } from './needs';
import { isSpot } from './spotlight';
import { isTest } from './testpage';
import { plainAgain } from './davinci';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (v) => (typeof v === 'string' ? !!v.trim() : isObj(v) && !!(String(v.en || '').trim() || String(v.ar || '').trim()));
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const hasBtn = (b) => isObj(b) && has(b.label) && isObj(b.action) && !!b.action.type && b.action.type !== 'none';

export const PARTS = [['open', 'Openings', 'A Hero or Hero carousel at the top becomes the style\'s own opening. A carousel becomes one strong opening from its first slide.'],
  ['services', 'Services', 'Services from your services list, and the Solution finder, become the style\'s own list. It fills itself.'],
  ['contact', 'Contact', 'The contact form, or the call to action that closes a page, becomes WhatsApp, call and a short form.']];
/** Which key of the style's part holds which key of the standard one. */
const WORDS = { hero: { eyebrow: 'eyebrow', title: 'title', text: 'lede', media: 'media' }, slide: { eyebrow: 'eyebrow', title: 'title', text: 'lede', media: 'media' } };
const PLAIN = { eyebrow: 'eyebrow', title: 'title', text: 'text' };
const KEEP = ['id', 'name', 'hidden', 'anchor'];
/** How many services each list can show. */
const MOST = { tableStack: 12, pressFollow: 12, pressFan: 12, streetPanels: 8, streetList: 16, showServices: 14, ...Object.fromEntries(JOB_STYLES.flatMap((id) => [[id + 'Detail', 12], ...(id === 'show' ? [] : [[id + 'Services', id === 'wall' ? 14 : 16]])])) };

const shown = (s) => isObj(s) && !s.hidden && !s.previewOnly;
const slideOf = (sec) => (Array.isArray(sec.slides) ? sec.slides : []).find((s) => isObj(s) && !s.hidden) || null;
const kidsOf = (cfg, id) => (cfg.categories || []).filter((c) => isObj(c) && !c.off && (id ? c.parent === id : c.kind === 'service' && !c.parent));
/** How many services a section covers: those under its category, else every group of every company. */
export function countServices(cfg, id) {
  if (id) return kidsOf(cfg, id).length;
  return kidsOf(cfg, '').reduce((n, c) => n + Math.max(1, kidsOf(cfg, c.id).length), 0);
}

/** The word to walk through: a long brand name's first word when that can stand alone, else empty (= the whole name). */
export function gateWord(brand) {
  const cut = (v) => { const t = String(v || '').trim(), w = t.split(/\s+/)[0] || ''; return t.length > 10 && w.length > 3 && w.length < t.length ? w : ''; };
  const en = cut(isObj(brand) ? brand.en : brand), ar = cut(isObj(brand) ? brand.ar : '');
  if (!en && !ar) return ''; return isObj(brand) ? { en: en || brand.en || '', ar: ar || brand.ar || '' } : en;
}

/** The standard parts of a page that can change: [{ i, part }]. */
export function standardParts(cfg, page) {
  const list = Array.isArray(page && page.sections) ? page.sections : [], out = [];
  const first = list.findIndex(shown); if (first < 0) return out;
  if (list[first].type === 'hero' || (list[first].type === 'heroCarousel' && (slideOf(list[first]) || list[first].source === 'tree'))) out.push({ i: first, part: 'open' });
  list.forEach((s, i) => {
    if (!shown(s)) return;
    if (s.type === 'finder' || (s.type === 'services' && s.source === 'tree')) { const n = countServices(cfg, s.type === 'finder' ? '' : s.category || page.category); if (n > 0 && n <= 16) out.push({ i, part: 'services' }); }
  });
  if (!list.some((s) => shown(s) && ((styleOfType(s.type) && /Contact$/.test(s.type)) || ['brief', 'printForms'].includes(s.type)))) {
    let c = list.findIndex((s) => shown(s) && s.type === 'contact');
    if (c < 0) { const last = list.map((s, i) => (shown(s) ? i : -1)).filter((i) => i >= 0).pop(); if (last > first && list[last].type === 'cta' && !list[last].bare) c = last; }
    if (c >= 0) out.push({ i: c, part: 'contact' });
  }
  return out.sort((a, b) => a.i - b.i);
}

/** Which section of the style a standard part becomes. */
export function typeFor(cfg, page, sec, part, id) {
  if (part === 'contact') return matchType('tableContact', id);
  if (part === 'open') { const home = page.id === ((cfg.site || {}).homePage || 'home') || sec.type === 'heroCarousel'; return matchType(home && (id !== 'table' || (cfg.needs || []).some((n) => isObj(n) && !n.hidden)) ? 'tableAsk' : 'tableHero', id); }
  if (sec.type === 'finder') return matchType('tableDoors', id);
  const n = countServices(cfg, sec.category || page.category), t = matchType('tableStack', id);
  return n > MOST[t] ? { street: 'streetList', press: 'pressFan', table: 'tableStack' }[id] || matchType('tableDoors', id) : t;
}

/**
 * One standard section as the style's own. make(type) gives an empty one of that type.
 */
export function convertPart(cfg, page, sec, part, id, make) {
  const type = typeFor(cfg, page, sec, part, id); if (!type) return sec;
  const n = part === 'services' ? countServices(cfg, sec.type === 'finder' ? '' : sec.category || page.category) : 0;
  if (n > (MOST[type] || 99)) return sec; // never drop a service: this one stays as it is
  const out = { ...make(type), type }, std = copy(sec); delete std.id;
  KEEP.forEach((k) => { if (sec[k] !== undefined) out[k] = sec[k]; });
  const src = sec.type === 'heroCarousel' ? slideOf(sec) || {} : sec, map = part === 'open' ? WORDS.hero : PLAIN;
  Object.entries(map).forEach(([to, from]) => { if (to === 'media' ? src[from] : has(src[from])) out[to] = copy(src[from]); else if (to !== 'media' && out[to] !== undefined) out[to] = ''; });
  if (sec.type === 'heroCarousel') { if (sec.hideSlideText || src.hideText) out.text = ''; if (sec.hideSlideSub) out.eyebrow = ''; }
  if (part === 'open') {
    if (type === 'streetGate') out.word = gateWord((cfg.site || {}).brand);
    if (!has(out.title)) out.title = copy(page.title) || '';
    const q = quoteButton(cfg, page.category ? [page.category] : []);
    if (hasBtn(src.button)) out.button = copy(src.button); else if (q) out.button = q;
  }
  if (part === 'services') { if (type !== 'tableDoors') { out.source = 'tree'; out.limit = Math.max(1, n); } if (sec.type === 'services' && sec.category) out.category = sec.category; }
  if (part === 'contact') { if (sec.type === 'contact') { out.formOpen = true; if (has(sec.hint)) out.hint = copy(sec.hint); } else if (page.category || (hasBtn(sec.button) && ((cfg.site || {}).quoteAsk || {}).page === sec.button.action.target)) out.form = 'quote'; }
  out.std = std; return out;
}

/** The standard part again, with the words as they are now. */
export function standardAgain(sec) {
  if (!isObj(sec) || !isObj(sec.std)) return sec;
  if (sec.type === 'freeLayout') { const p = plainAgain(sec); sec = p ? { ...sec, ...p } : { id: sec.id, name: sec.name, hidden: sec.hidden, std: sec.std }; } // a Da Vinci design (davinci.js): its words and pictures go back too
  const out = { ...copy(sec.std), id: sec.id };
  ['name', 'hidden', 'anchor'].forEach((k) => { if (sec[k] !== undefined && (k !== 'anchor' || out.anchor !== undefined)) out[k] = sec[k]; });
  /* cards, pictures and slides that moved along one by one (magicstyles.js) go back the same way */
  const merge = (now, old, map) => now.filter(isObj).map((x, i) => { const o = { ...(old[i] || {}) }; Object.entries(map).forEach(([from, to]) => { if (x[from] !== undefined && (has(x[from]) || o[to] !== undefined || isObj(x[from]))) o[to] = copy(x[from]); }); if (x.hidden) o.hidden = true; else delete o.hidden; return o; });
  if (sec.source !== 'tree' && Array.isArray(sec.items) && ['cards', 'features'].includes(out.type)) out.items = merge(sec.items, sec.std.items || [], out.type === 'cards' ? { title: 'title', text: 'text', media: 'media', button: 'button' } : { title: 'title', text: 'text' });
  if (out.type === 'gallery' && Array.isArray(sec.photos)) { out.photos = merge(sec.photos, sec.std.photos || [], { media: 'media', caption: 'caption' }); if (sec.source) out.source = sec.source; }
  if (out.type === 'heroCarousel' && sec.source === 'pick' && Array.isArray(sec.items)) { out.slides = merge(sec.items, sec.std.slides || [], { title: 'title', text: 'lede', media: 'media', button: 'button' }); return out; }
  const car = out.type === 'heroCarousel', dst = car ? slideOf(out) : out;
  if (dst) Object.entries(car || out.type === 'hero' ? WORDS.hero : PLAIN).forEach(([from, to]) => { if (from === 'media' ? sec[from] : has(sec[from])) dst[to] = copy(sec[from]); });
  return out;
}

/** Puts a style on one page: its look, its standard parts (those ticked in `parts`) and the parts of another style. Returns how many parts changed. */
export function stylePage(cfg, page, id, { parts = ['open', 'services', 'contact'], make, blank = make }) {
  if (!isObj(page) || !styleOf(id)) return 0;
  if (!pageStyle(page) && !page.stdLook) page.stdLook = snapshot(page);
  applyPageTheme(page, id);
  let n = 0; const was = page.sections || [];
  /* moved from another style: its converted parts are worked out again, so a long list of services never loses one */
  page.sections = was.map((s) => {
    if (!isObj(s) || !isObj(s.std) || styleOfType(s.type) === id) return s;
    const part = /Contact$/.test(s.type) ? 'contact' : ['services', 'finder'].includes(s.std.type) ? 'services' : ''; if (part !== 'services') return s;
    const r = convertPart(cfg, page, standardAgain(s), part, id, blank); if (r.type !== s.type) n++; return r;
  });
  n += switchStyle(page, id, make);
  standardParts(cfg, page).filter((x) => parts.includes(x.part)).forEach(({ i, part }) => { const r = convertPart(cfg, page, page.sections[i], part, id, blank); if (r !== page.sections[i]) { page.sections[i] = r; n++; } });
  return n;
}

/** Takes the style off a page: its look, and every part that was a standard one. Parts made in the style stay. */
export function backToStandard(page) {
  if (!isObj(page)) return 0;
  if (isObj(page.stdLook)) restore(page, page.stdLook); else if (pageStyle(page)) clearPageTheme(page); // one part changed by the magic word: the page's own theme stays
  delete page.stdLook;
  let n = 0; page.sections = (page.sections || []).map((s) => { const r = standardAgain(s); if (r !== s) n++; return r; });
  return n;
}
/** Can a page go back to a standard look? Pages made in a style have no standard one to go back to. */
export const canGoBack = (page) => isObj(page) && (isObj(page.stdLook) || (page.sections || []).some((s) => isObj(s) && isObj(s.std)));

/** What the list of pages says: [{ id, title, now, parts:[…], has }]. */
export function planPages(cfg, id) {
  return (cfg.pages || []).filter((p) => isObj(p) && !isSpot(p) && !isTest(p)).map((p) => ({ id: p.id, title: p.title, now: pageStyle(p), has: pageStyle(p) === id,
    parts: [...new Set(standardParts(cfg, p).map((x) => x.part))], home: p.id === (cfg.site || {}).homePage }));
}
/** Puts the style on the ticked pages. Returns { pages, parts }. */
export function styleMany(cfg, ids, id, opts) {
  let pages = 0, parts = 0; const on = new Set(ids);
  (cfg.pages || []).forEach((p) => { if (isObj(p) && on.has(p.id) && !isSpot(p)) { parts += stylePage(cfg, p, id, opts); pages++; } });
  return { pages, parts };
}
