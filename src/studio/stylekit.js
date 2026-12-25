/* ================= THREE SITE STYLES · RULES (pure) =================
   On the table (tablemodel.js), On press and On the street: three whole looks a page can take. Each is a page theme
   (pagethemes.js → page.skin) with its own sections, titles, header and pop-ups, drawn by tablesite.js, pressite.js and
   streetsite.js. This file holds what they share:
   - STYLES: name, one line, what each is good for, its ready pages, its fonts and its place in the settings (cfg.theme.<id>).
   - styleColours() / styleTone(): the four colours of a style and the one a section stands on.
   - fillStyle(): On press and On the street sections that fill themselves from the services tree (called by servicesfill.js).
   - switchStyle(): moves a page from one style to another: every part becomes the matching part of the other style and
     keeps its words, pictures, buttons and lists. Going back brings the first style's own settings back.
   Tested in tests/sitestyles.test.ts. No DOM. */

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const has = (v) => (typeof v === 'string' ? !!v.trim() : isObj(v) && !!(String(v.en || '').trim() || String(v.ar || '').trim()));
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

export const STYLES = [
  { id: 'press', label: 'On press', say: 'White paper, ink colours and big bold titles. Pictures print in layer by layer, services open like a colour swatch book.', best: 'Good for print and production pages.',
    pages: [['presshome', 'Home or landing'], ['pressabout', 'About'], ['pressservice', 'Service']], fonts: ['Sora 800', 'Almarai 800'], fontLabel: 'Bold and tight (Sora, Almarai for Arabic)' },
  { id: 'street', label: 'On the street', say: 'Dark, huge and wide. Visitors walk in through your name, past your pictures along a road, to giant service names.', best: 'Good for signage, outdoor, events and a home page that surprises.',
    pages: [['streethome', 'Home or landing'], ['streetabout', 'About'], ['streetservice', 'Service']], fonts: ['Archivo 80', 'Cairo 900'], fontLabel: 'Huge and narrow (Archivo, Cairo for Arabic)' },
  { id: 'table', label: 'On the table', say: 'Friendly and hands-on. Visitors pick what they need, move photos around and read answers like a chat.', best: 'Good for the agency side and client needs.',
    pages: [['tablehome', 'Home or landing'], ['tableabout', 'About'], ['tableservice', 'Service']], fonts: ['Alexandria', 'Unbounded'], fontLabel: 'Big and round (Unbounded, Alexandria for Arabic)' },
];
export const styleOf = (id) => STYLES.find((s) => s.id === id) || null;
export const styleFonts = (id) => [['', (styleOf(id) || STYLES[2]).fontLabel], ['site', "The site's own title font"]];
/** Parts that open a page with their own picture: the header sits over them and no shape moves behind them. */
export const STYLE_OPENERS = new Set(['pressHero', 'pressIntro', 'pressFollow', 'streetGate', 'streetHero', 'streetFull', 'streetPanels']);
/** Which style a section type belongs to ('' = an ordinary section). */
export const styleOfType = (type) => (/^(press|street|table)[A-Z]/.exec(String(type || '')) || [])[1] || '';

/** The four colours of a style: the site's own, or the ones chosen for that style. */
export function styleColours(theme, id = 'table') {
  const t = theme || {}, own = isObj(t[id]) ? t[id] : {}, sec = isObj(t.sections) ? t.sections : {};
  return {
    pop: hex(own.pop) ? own.pop : hex(t.accent) ? t.accent : '#ffcb08',
    paper: hex(own.paper) ? own.paper : '#ffffff',
    deep: hex(own.deep) ? own.deep : hex(t.ink) ? t.ink : '#002a52',
    ground: hex(own.ground) ? own.ground : hex(sec.bg) ? sec.bg : hex(t.panel) ? t.panel : '#2a47b0',
  };
}
const AUTO = { pressHero: 'paper', pressIntro: 'paper', pressState: 'paper', pressFan: 'pop', pressSheets: 'paper', pressCards: 'pop', pressFollow: 'paper', pressContact: 'deep',
  streetGate: 'pop', streetHero: 'deep', streetRoad: 'pop', streetList: 'deep', streetFull: 'deep', streetPanels: 'deep', streetContact: 'pop' };
/** The colour a section stands on ('' = none). */
export function styleTone(sec) {
  const v = sec && sec.tone; if (v === 'none') return '';
  return ['pop', 'paper', 'deep', 'ground'].includes(v) ? v : AUTO[(sec || {}).type] || '';
}

/* ---------- sections that fill themselves ---------- */
const CARDS = new Set(['pressFan', 'pressFollow', 'streetList', 'streetPanels']);
const LEAD = new Set(['pressHero', 'pressIntro', 'pressFollow', 'streetGate', 'streetHero']);
const TURNS = new Set(['pressCards', 'streetFull']);
export const STYLE_FILLED = new Set([...CARDS, ...LEAD, ...TURNS]);
/** The services a list section shows: those under its category, else under the page's, else every group of every company. */
export function styleServices(sec, H) {
  const c = H.byId(sec.category || H.ownerCat), own = c ? H.kids(c.id) : [];
  return own.length ? own : c && sec.category ? [c] : H.companies().flatMap((x) => { const k = H.kids(x.id); return k.length ? k : [x]; });
}
/**
 * One section with its services and, where no picture was chosen, a picture of your services.
 * @param {any} sec @param {{ ownerCat:string, byId:(id:string)=>any, kids:(id:string)=>any[], companies:()=>any[], cover:(c:any)=>string, item:(c:any)=>any }} H from servicesfill.js
 */
export function fillStyle(sec, H) {
  if (!STYLE_FILLED.has(sec.type)) return sec;
  const out = { ...sec };
  if (CARDS.has(sec.type) && sec.source === 'tree') out.stackCards = styleServices(sec, H).slice(0, Math.max(1, Math.min(16, +sec.limit || 8))).map((c) => H.item(c));
  if ((LEAD.has(sec.type) && !sec.media) || TURNS.has(sec.type)) {
    const c = H.byId(H.ownerCat), pics = [...new Set([c ? H.cover(c) : '', ...styleServices({}, H).map(H.cover)].filter(Boolean))];
    if (LEAD.has(sec.type)) { if (pics[0]) out.media = pics[0]; }
    else { let n = 0; out.items = (sec.items || []).map((it) => (isObj(it) && !it.media && !it.noPic && pics.length ? { ...it, media: pics[(n++) % pics.length] } : it)); }
  }
  return out;
}

/* ---------- from one style to another ---------- */
/** The same job in each style: [table, press, street]. */
export const MATCHES = [
  ['tableAsk', 'pressHero', 'streetGate'], ['tableDoors', 'pressFan', 'streetList'], ['tableDesk', 'pressSheets', 'streetRoad'], ['tableTalk', 'pressCards', 'streetFull'],
  ['tableHero', 'pressIntro', 'streetHero'], ['tableStack', 'pressFollow', 'streetPanels'], ['tableContact', 'pressContact', 'streetContact']];
const COL = { table: 0, press: 1, street: 2 };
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
