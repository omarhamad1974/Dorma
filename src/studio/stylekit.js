/* ================= SITE STYLES · RULES (pure) =================
   Seven whole looks a page can take: On press, On the street, On the table, On screen, On show, On the wall, On the cover.
   Each is a page theme (pagethemes.js → page.skin) with its own sections, titles, header and pop-ups, drawn by presssite.js,
   streetsite.js, tablesite.js, screensite.js, showsite.js, wallsite.js and coversite.js. This file holds what they share:
   - STYLES: name, one line, what each is good for, its ready pages, its fonts, its place in the settings (cfg.theme.<id>),
     the colour its pages stand on (base) and the colours it brings itself (own; the site's colours for the rest).
   - JOBS: the seven parts of the four newer styles are named <style><job>, for example screenServices.
   - styleColours() / styleTone(): the four colours of a style and the one a section stands on.
   - fillStyle(): On press and On the street sections that fill themselves from the services tree (called by servicesfill.js).
   - switchStyle(): moves a page from one style to another: every part becomes the matching part of the other style and
     keeps its words, pictures, buttons and lists. Going back brings the first style's own settings back.
   Tested in tests/sitestyles.test.ts. No DOM. */
import { OPENING_KINDS } from './openings';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const has = (v) => (typeof v === 'string' ? !!v.trim() : isObj(v) && !!(String(v.en || '').trim() || String(v.ar || '').trim()));
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

export const STYLES = [
  { id: 'press', label: 'On press', say: 'White paper, ink colours and big bold titles. Pictures print in layer by layer, services open like a colour swatch book.', best: 'Good for print and production pages.',
    pages: [['presshome', 'Home or landing'], ['pressabout', 'About'], ['pressservice', 'Service']], fonts: ['Sora 800', 'Almarai 800'], fontLabel: 'Bold and tight (Sora, Almarai for Arabic)', base: 'paper' },
  { id: 'street', label: 'On the street', say: 'Dark, huge and wide. Visitors walk in through your name, past your pictures along a road, to giant service names.', best: 'Good for signage, outdoor, events and a home page that surprises.',
    pages: [['streethome', 'Home or landing'], ['streetabout', 'About'], ['streetservice', 'Service']], fonts: ['Archivo 80', 'Cairo 900'], fontLabel: 'Huge and narrow (Archivo, Cairo for Arabic)', base: 'deep' },
  { id: 'table', label: 'On the table', say: 'Friendly and hands-on. Visitors pick what they need, move photos around and read answers like a chat.', best: 'Good for the agency side and client needs.',
    pages: [['tablehome', 'Home or landing'], ['tableabout', 'About'], ['tableservice', 'Service']], fonts: ['Alexandria', 'Unbounded'], fontLabel: 'Big and round (Unbounded, Alexandria for Arabic)' },
  { id: 'screen', label: 'On screen', say: 'Dark and cinematic. Your pictures turn on a cube, a frame opens into a full scene, services play like scenes of a film.', best: 'Good for the agency, film, photography and design.',
    pages: [['screenhome', 'Home or landing'], ['screenabout', 'About'], ['screenservice', 'Service']], fonts: ['Syne 800', 'Readex Pro 600'], fontLabel: 'Wide and modern (Syne, Readex Pro for Arabic)', base: 'deep', own: { deep: '#121413', paper: '#f3efe6' } },
  { id: 'show', label: 'On show', say: 'Light, soft and spacious, like a product launch. Your 3D models stand in front of a giant title and beside your services.', best: 'Good for exhibitions, displays, packaging and giveaways.',
    pages: [['showhome', 'Home or landing'], ['showabout', 'About'], ['showservice', 'Service']], fonts: ['Outfit 700', 'Tajawal 800'], fontLabel: 'Clean and round (Outfit, Tajawal for Arabic)', base: 'paper', own: { paper: '#f5f6f8' } },
  { id: 'wall', label: 'On the wall', say: 'Loud print colours and simple shapes. One poster breaks into your services, blocks fall into place, posters slide past.', best: 'Good for campaigns, offers, events and a young audience.',
    pages: [['wallhome', 'Home or landing'], ['wallabout', 'About'], ['wallservice', 'Service']], fonts: ['Rubik 900', 'Lalezar'], fontLabel: 'Poster letters (Rubik, Lalezar for Arabic)', base: 'paper', own: { extra: '#ed0677' } },
  { id: 'cover', label: 'On the cover', say: 'Calm and elegant, like a printed magazine: a cover, a contents page, wide pictures with captions, a postcard to write to you.', best: 'Good for corporate clients, reports, case studies and news.',
    pages: [['coverhome', 'Home or landing'], ['coverabout', 'About'], ['coverservice', 'Service']], fonts: ['Fraunces 500', 'Amiri'], fontLabel: 'Magazine letters (Fraunces, Amiri for Arabic)', base: 'paper', own: { paper: '#f7f2e8', deep: '#211c17' } },
];
export const JOBS = ['Open', 'Services', 'Work', 'Cards', 'Intro', 'Detail', 'Contact'];
/** The four styles whose parts are named <style><job>. */
export const JOB_STYLES = ['screen', 'show', 'wall', 'cover'];
const jobs = (...names) => names.flatMap((n) => JOB_STYLES.map((id) => id + n));
export const styleOf = (id) => STYLES.find((s) => s.id === id) || null;
export const styleFonts = (id) => [['', (styleOf(id) || STYLES[2]).fontLabel], ['site', "The site's own title font"]];
/** Parts that open a page with their own picture: the header sits over them and no shape moves behind them. */
export const STYLE_OPENERS = new Set(['pressHero', 'pressIntro', 'pressFollow', 'streetGate', 'streetHero', 'streetFull', 'streetPanels', ...jobs('Open', 'Intro'), 'screenDetail']);
/** Which style a section type belongs to ('' = an ordinary section). */
export const styleOfType = (type) => (/^(press|street|table|screen|show|wall|cover)[A-Z]/.exec(String(type || '')) || [])[1] || '';

/** "Site default": the style takes the site's own colours and title font (theme.<id>.site + font 'site'); its own colour choices are cleared. Returns the object. Pure. */
export function siteDefaultFor(theme, id) {
  const T = theme || {}, t = isObj(T[id]) ? T[id] : (T[id] = {});
  ['pop', 'paper', 'deep', 'ground', 'extra'].forEach((k) => { delete t[k]; });
  t.site = true; t.font = 'site'; return t;
}
/** Is the style on the site default for both colours and title font? */
export const isSiteDefault = (theme, id) => !!(theme && isObj(theme[id]) && theme[id].site && theme[id].font === 'site');
/** The four colours of a style: the site's own, or the ones chosen for that style. */
export function styleColours(theme, id = 'table') {
  const t = theme || {}, st = STYLES.find((x) => x.id === id), mine = isObj(t[id]) ? t[id] : {}, sec = isObj(t.sections) ? t.sections : {}, L = isObj(t.light) ? t.light : {};
  /* "My site's colours only" (theme.<style>.site): neither the style's own colours nor the ones chosen for it */
  const own = mine.site ? (st && st.own && st.own.extra ? { extra: [L.heading, L.accent].find(hex) || '#0072bc' } : {}) : { ...((st && st.own) || {}) };
  if (!mine.site) Object.entries(mine).forEach(([k, v]) => { if (hex(v)) own[k] = v; });
  return {
    ...(own.extra ? { extra: own.extra } : {}),
    pop: hex(own.pop) ? own.pop : hex(t.accent) ? t.accent : '#ffcb08',
    paper: hex(own.paper) ? own.paper : '#ffffff',
    deep: hex(own.deep) ? own.deep : hex(t.ink) ? t.ink : '#002a52',
    ground: hex(own.ground) ? own.ground : hex(sec.bg) ? sec.bg : hex(t.panel) ? t.panel : '#2a47b0',
  };
}
const lum = (h) => [1, 3, 5].reduce((n, i, k) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return n + [0.2126, 0.7152, 0.0722][k] * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
/**
 * The style's colours for the mode on the screen. `surface` is what each tone is painted as, and `base` what the page
 * stands on. In light mode dark grounds become the site's light colour; `deep` itself stays dark, it is also the colour
 * of words and buttons. A style on "My site's colours" takes the site's dark colour as its paper in dark mode.
 */
export function modeColours(theme, id, light) {
  const t = theme || {}, L = isObj(t.light) ? t.light : {}, c = { ...styleColours(t, id) }, st = styleOf(id);
  const day = hex(L.ink) ? L.ink : '#f4f6fb', site = !!(isObj(t[id]) && t[id].site);
  if (light && lum(c.paper) < 0.4) c.paper = day;
  if (!light && site) c.paper = c.deep;
  const surface = { ...c, ...(light ? { deep: day } : {}) };
  return { colours: c, surface, base: st && st.base ? surface[st.base] : '' };
}
/** Which footer logo reads on a page: a page style with its own ground stands its foot on the dark colour in both modes (tablesite.js applySkin). */
export function footTone(theme, id, light) {
  const st = styleOf(id);
  if (!st || !st.base) return light ? 'light' : 'dark';
  return lum(styleColours(theme || {}, id).deep) < 0.4 ? 'dark' : 'light';
}
/** Does this style paint with colours that are not the site's? */
export const ownStyleColours = (theme, id) => { const st = STYLES.find((x) => x.id === id), t = (isObj(theme) && isObj(theme[id])) ? theme[id] : {}; return !!st && !t.site && (!!st.own || ['pop', 'paper', 'deep', 'ground', 'extra'].some((k) => hex(t[k]))); };
const AUTO = { pressHero: 'paper', pressIntro: 'paper', pressState: 'paper', pressFan: 'pop', pressSheets: 'paper', pressCards: 'pop', pressFollow: 'paper', pressContact: 'deep',
  streetGate: 'pop', streetHero: 'deep', streetRoad: 'pop', streetList: 'deep', streetFull: 'deep', streetPanels: 'deep', streetContact: 'pop',
  screenOpen: 'deep', screenIntro: 'deep', screenServices: 'deep', screenDetail: 'deep', screenWork: 'paper', screenCards: 'deep', screenContact: 'deep',
  showOpen: 'paper', showIntro: 'paper', showServices: 'paper', showDetail: 'paper', showWork: 'paper', showCards: 'paper', showContact: 'paper',
  wallOpen: 'paper', wallIntro: 'paper', wallServices: 'pop', wallDetail: 'paper', wallWork: 'deep', wallCards: 'paper', wallContact: 'paper',
  coverOpen: 'paper', coverIntro: 'paper', coverServices: 'paper', coverDetail: 'paper', coverWork: 'paper', coverCards: 'deep', coverContact: 'paper' };
/** The colours of the wall's blocks, one after the other, never the one they stand on. */
export const blockTone = (n, on = '') => { const L = ['ground', 'extra', 'pop', 'deep'].filter((x) => x !== on); return L[((n % L.length) + L.length) % L.length]; };
/** The colour a section stands on ('' = none). */
export function styleTone(sec) {
  const v = sec && sec.tone; if (v === 'none') return '';
  return ['pop', 'paper', 'deep', 'ground'].includes(v) ? v : AUTO[(sec || {}).type] || '';
}

/* ---------- sections that fill themselves ---------- */
const CARDS = new Set(['pressFan', 'pressFollow', 'streetList', 'streetPanels', ...jobs('Services', 'Detail'), 'screenOpen', 'wallOpen', 'coverOpen', 'styleSlides', 'styleReveal', ...OPENING_KINDS]);
const LEAD = new Set(['bigType', 'pressHero', 'pressIntro', 'pressFollow', 'streetGate', 'streetHero', 'screenIntro', 'wallIntro', 'coverOpen', 'coverIntro']);
const TURNS = new Set(['pressCards', 'streetFull']);
export const STYLE_FILLED = new Set([...CARDS, ...LEAD, ...TURNS]);
/** The services a list section shows: those under its category, else under the page's, else every group of every company. */
export function styleServices(sec, H) {
  const c = H.byId(sec.category || H.ownerCat), own = c ? H.kids(c.id) : [];
  if (own.length) return own; if (c && sec.category) return [c];
  const L = H.companies().map((x) => { const k = H.kids(x.id); return k.length ? k : [x]; });
  return sec.mix ? L.flatMap((l, i) => l.map((x, n) => ({ x, n, i }))).sort((a, b) => a.n - b.n || a.i - b.i).map((o) => o.x) : L.flat(); // mix = one of each company in turn
}
/**
 * One section with its services and, where no picture was chosen, a picture of your services.
 * @param {any} sec @param {{ ownerCat:string, byId:(id:string)=>any, kids:(id:string)=>any[], companies:()=>any[], cover:(c:any)=>string, item:(c:any)=>any }} H from servicesfill.js
 * @param {(id:string)=>string} [model] the 3D model of a service (modelsections.js serviceModel)
 */
export function fillStyle(sec, H, model) {
  if (!STYLE_FILLED.has(sec.type)) return sec;
  const out = { ...sec };
  if (CARDS.has(sec.type) && sec.source === 'tree') out.stackCards = styleServices(sec, H).slice(0, Math.max(1, Math.min(16, +sec.limit || 8))).map((c) => (model && /^show/.test(sec.type) ? { ...H.item(c), model: model(c.id) } : H.item(c)));
  if ((LEAD.has(sec.type) && !sec.media) || TURNS.has(sec.type)) {
    const c = H.byId(H.ownerCat), pics = [...new Set([c ? H.cover(c) : '', ...styleServices({}, H).map(H.cover)].filter(Boolean))];
    if (LEAD.has(sec.type)) { if (pics[0]) out.media = pics[0]; }
    else { let n = 0; out.items = (sec.items || []).map((it) => (isObj(it) && !it.media && !it.noPic && pics.length ? { ...it, media: pics[(n++) % pics.length] } : it)); }
  }
  return out;
}

/* ---------- from one style to another ---------- */
/** The same job in each style: [table, press, street, screen, show, wall, cover]. */
export const MATCHES = [
  ['tableAsk', 'pressHero', 'streetGate'], ['tableDoors', 'pressFan', 'streetList'], ['tableDesk', 'pressSheets', 'streetRoad'], ['tableTalk', 'pressCards', 'streetFull'],
  ['tableHero', 'pressIntro', 'streetHero'], ['tableStack', 'pressFollow', 'streetPanels'], ['tableContact', 'pressContact', 'streetContact']].map((row, i) => [...row, ...JOB_STYLES.map((id) => id + JOBS[i])]);
const COL = { table: 0, press: 1, street: 2, screen: 3, show: 4, wall: 5, cover: 6 };
/** The matching section type in another style, or '' when that style has none. */
export function matchType(type, id) { const row = MATCHES.find((r) => r.includes(type)); return row ? row[COL[id]] || '' : ''; }
/** The Numbers style each look uses. */
export const numbersStyle = (id) => (id === 'table' ? 'shapes' : 'giant');

/**
 * One section as the matching one of another style. make(type) gives a fresh one with its ready words.
 * What only the old style knows is kept in sec.was, so switching back brings it back.
 */
export function restyleSection(sec, id, make) {
  if (!isObj(sec)) return sec;
  if (sec.type === 'stats' && ['shapes', 'giant'].includes(sec.style)) return { ...sec, style: numbersStyle(id) };
  const to = styleOfType(sec.type) && styleOfType(sec.type) !== id ? matchType(sec.type, id) : ''; if (!to) return sec;
  const was = isObj(sec.was) ? sec.was : {}, fresh = make(to), out = { ...sec, type: to }, back = isObj(was[to]) ? was[to] : null, kept = {};
  delete out.was;
  /* lists that mean something else in the other style: two doors, each with a category, are not a list of services */
  if (sec.type === 'tableDoors' || to === 'tableDoors') { kept.items = sec.items; out.items = back && Array.isArray(back.items) ? back.items : []; if (to !== 'tableDoors' && !back) out.source = 'tree'; }
  if (back && back.tone !== undefined) out.tone = back.tone; else delete out.tone;
  kept.tone = sec.tone || '';
  Object.entries(fresh).forEach(([k, v]) => { const cur = out[k]; if (cur === undefined || (!has(cur) && has(v) && !['eyebrow', 'text', 'media'].includes(k)) || (typeof v !== typeof cur && !(typeof v === 'string' && isObj(cur)) && !(isObj(v) && typeof cur === 'string'))) out[k] = copy(v); });
  out.was = { ...copy(was), [sec.type]: copy(kept) }; delete out.was[to];
  return out;
}
/** Every part of a page in another style. Returns how many changed. The page theme itself is set by applyPageTheme. */
export function switchStyle(page, id, make) {
  if (!isObj(page) || !styleOf(id)) return 0;
  let n = 0;
  page.sections = (page.sections || []).map((s) => { const r = restyleSection(s, id, make); if (r !== s) n++; return r; });
  return n;
}
/** The style a page is in: its look, else the style of its own parts, else ''. */
export function pageStyle(page) {
  if (!isObj(page)) return ''; if (styleOf(page.skin)) return page.skin;
  return '';
}
