/* ================= "ON THE TABLE" STYLE · RULES (pure) =================
   A friendly, hands-on look for agency and client-need pages: big round titles, solid colour parts, photos you can move.
   Drawn by tablesite.js, switched on for a page by its page theme (pagethemes.js → page.skin = 'table').
   - TONES: the four solid colours a part can sit on. They come from the site's own colours; cfg.theme.table can
     replace any of them (Pages → a page → Page theme → On the table: colours and titles).
   - fillTable(): sections that fill themselves from Solution finder and the services tree (called by servicesfill.js).
   - POP_KINDS / popKindSection(): a service's own kind of pop-up (c.popKind, c.pop): compare, pick one, your name on it, steps.
   Tested in tests/tablestyle.test.ts. No DOM. */

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const has = (v) => (typeof v === 'string' ? !!v.trim() : isObj(v) && !!(String(v.en || '').trim() || String(v.ar || '').trim()));
const T2 = (en, ar) => ({ en, ar });
const NONE = () => ({ type: 'none', target: '' });
const act = (a) => isObj(a) && !!a.type && a.type !== 'none';

export const TONES = [['', 'Automatic'], ['pop', 'Pop colour'], ['paper', 'White'], ['deep', 'Dark colour'], ['ground', 'Section colour'], ['none', 'No colour (the page shows through)']];
export const TABLE_FONTS = [['', 'Big and round (Unbounded, Alexandria for Arabic)'], ['site', 'The site\'s own title font']];
export const HERO_SHAPES = [['blob', 'Soft moving shape'], ['circle', 'Circle'], ['arch', 'Arch'], ['round', 'Rounded picture']];

/** The four colours in use: the site's own, or the ones chosen for this style. */
export function tableColours(theme) {
  const t = theme || {}, own = isObj(t.table) ? t.table : {}, sec = isObj(t.sections) ? t.sections : {};
  return {
    pop: hex(own.pop) ? own.pop : hex(t.accent) ? t.accent : '#ffcb08',
    paper: hex(own.paper) ? own.paper : '#ffffff',
    deep: hex(own.deep) ? own.deep : hex(t.ink) ? t.ink : '#002a52',
    ground: hex(own.ground) ? own.ground : hex(sec.bg) ? sec.bg : hex(t.panel) ? t.panel : '#2a47b0',
  };
}
/** What each section stands on when its colour is left on Automatic. */
const AUTO = { tableAsk: 'ground', tableDesk: 'deep', tableTalk: 'ground', tableStack: 'paper', tableHero: 'ground', tableContact: 'pop', tableTry: 'ground', tablePick: 'pop', tableLine: 'paper', stats: 'paper' };
/** The tone a section stands on ('' = none). */
export function toneOf(sec) {
  const v = sec && sec.tone;
  if (v === 'none') return '';
  return ['pop', 'paper', 'deep', 'ground'].includes(v) ? v : AUTO[(sec || {}).type] || '';
}
const TURN = ['pop', 'ground', 'deep'];
/** The colour of part n in a row of parts (cards, doors, numbers), never the colour it stands on. */
export function turnTone(n, on = '', own = '') {
  if (['pop', 'paper', 'deep', 'ground'].includes(own)) return own;
  const list = TURN.filter((x) => x !== on);
  return list[n % list.length];
}

/** Where a photo lies on the table before anyone moves it: { x, y, r } (x, y are parts of the free space, 0 to 1). */
const WIDE = [[0, .04, -6], [.36, .1, 4], [.72, 0, -3], [1, .34, 7], [.05, .56, 5], [.42, .6, -5], [.7, .48, 3], [.95, .86, -4], [.2, .32, -2], [.55, .28, 6], [.28, .92, 4], [.68, .95, -6]];
const PHONE = [[0, 0, -6], [1, .07, 5], [.1, .26, 4], [.95, .33, -5], [0, .52, -3], [1, .6, 6], [.12, .78, 3], [.9, .86, -4], [.5, .18, 2], [.45, .45, -4], [.55, .7, 5], [.4, .97, -2]];
export function spot(i, { phone = false } = {}) {
  const S = phone ? PHONE : WIDE, p = S[i % S.length], turn = Math.floor(i / S.length);
  return { x: Math.max(0, Math.min(1, p[0] + turn * .07)), y: Math.max(0, Math.min(1, p[1] + turn * .05)), r: p[2] };
}
/** Tidied up: rows of equal photos. */
export const tidyCols = (n, phone) => (phone ? 2 : n <= 3 ? n : n <= 6 ? 3 : 4);

/* ---------- sections that fill themselves ---------- */
export const TABLE_FILLED = new Set(['tableAsk', 'tableDoors', 'tableStack']);
/**
 * One section filled from the studio's own lists.
 * @param {any} cfg @param {any} sec
 * @param {{ ownerCat:string, popups:Set<string>, needCards:()=>any[], item:(c:any)=>any, kids:(id:string)=>any[], companies:()=>any[], byId:(id:string)=>any, needPics:(id:string,n:number)=>string[] }} H from servicesfill.js
 */
export function fillTable(cfg, sec, H) {
  if (sec.type === 'tableAsk') {
    const only = Array.isArray(sec.only) ? sec.only : [], lim = Math.max(1, Math.min(12, +sec.limit || 8));
    const cards = H.needCards().filter((n) => !only.length || only.includes(n.id)).slice(0, lim);
    return { ...sec, askCards: cards.map((n) => ({ ...n, pics: H.needPics(n.id, 3) })) };
  }
  if (sec.type === 'tableDoors') {
    const typed = (Array.isArray(sec.items) ? sec.items : []).filter((d) => isObj(d) && !d.hidden);
    const list = typed.length ? typed : H.companies().map((c) => ({ title: c.label, category: c.id }));
    return { ...sec, doorCards: list.map((d) => { const c = H.byId(d.category), k = c ? H.kids(c.id) : [];
      return { title: has(d.title) ? d.title : (c && c.label) || '', text: d.text || '', tone: d.tone || '', items: k.map((x) => H.item(x)) }; }).filter((d) => has(d.title) || d.items.length) };
  }
  if (sec.type === 'tableStack') {
    if (sec.source !== 'tree') return sec;
    const c = H.byId(sec.category || H.ownerCat), k = c ? H.kids(c.id) : H.companies().flatMap((x) => H.kids(x.id));
    return { ...sec, stackCards: k.slice(0, Math.max(1, Math.min(12, +sec.limit || 6))).map((x) => H.item(x)) };
  }
  return sec;
}
/** What a stack shows: its typed cards, or the services it was filled with. */
export const stackItems = (sec) => (sec.source === 'tree' ? sec.stackCards || [] : (sec.items || []).filter((x) => isObj(x) && !x.hidden));

/* ---------- a service's own kind of pop-up ---------- */
export const POP_KINDS = [['', 'Pictures and services (as before)'], ['compare', 'Compare: slide from before to after'], ['pick', 'Pick one: the picture follows the choice'], ['name', 'Your name on it: visitors type a name'], ['steps', 'Steps: photos in order, one after the other']];
/** Its settings, with every key there for the editor to fill. */
export const popBlank = () => ({ before: '', after: '', beforeLabel: T2('', ''), afterLabel: T2('', ''), media: '', plate: T2('', ''), ask: T2('', ''), items: [] });
const picOk = (cfg, id) => !!id && (cfg.media || []).some((m) => m && m.id === id && !m.hidden);

/**
 * The section that makes a service's pop-up different, or null when it is not chosen or not ready (then the pop-up stays as before).
 * @param {{ cover:(c:any)=>string, kids:(id:string)=>any[], item:(c:any)=>any }} H
 */
export function popKindSection(cfg, c, H) {
  const p = isObj(c && c.pop) ? c.pop : {}, id = '_svck-' + (c && c.id), base = { id, eyebrow: '', title: '', text: '', autoPics: { off: true } };
  if (!c) return null;
  if (c.popKind === 'compare') {
    if (!picOk(cfg, p.before) || !picOk(cfg, p.after)) return null;
    return { ...base, type: 'beforeAfter', media: p.before, image: p.after, kicker: p.beforeLabel || '', sub: p.afterLabel || '', labels: true, dir: 'x', start: 50, handle: 'circle', hover: false, nudge: true, ratio: '16/9', width: 'page', align: 'center', round: true, phoneFull: false, caption: [] };
  }
  if (c.popKind === 'pick') {
    const typed = (Array.isArray(p.items) ? p.items : []).filter((x) => isObj(x) && !x.hidden && has(x.title) && picOk(cfg, x.media));
    const items = typed.length > 1 ? typed.map((x) => ({ title: x.title, text: x.text || '', media: x.media, action: NONE() }))
      : H.kids(c.id).map((k) => H.item(k)).filter((x) => x.media);
    return items.length > 1 ? { ...base, type: 'tablePick', tone: 'none', items } : null;
  }
  if (c.popKind === 'name') {
    const media = picOk(cfg, p.media) ? p.media : H.cover(c);
    return media ? { ...base, type: 'tableTry', tone: 'none', media, plate: p.plate || '', ask: p.ask || '', place: 'bottom', button: { label: '', action: NONE() } } : null;
  }
  if (c.popKind === 'steps') {
    const items = (Array.isArray(p.items) ? p.items : []).filter((x) => isObj(x) && !x.hidden && has(x.title));
    return items.length > 1 ? { ...base, type: 'tableLine', tone: 'none', items } : null;
  }
  return null;
}
/** Why a chosen kind does not show yet, in plain words ('' = it shows). */
export function popKindNote(cfg, c, H) {
  if (!c || !c.popKind || popKindSection(cfg, c, H)) return '';
  return { compare: 'Add a before and an after picture. Until then the pop-up stays as before.', pick: 'Add at least two choices with a name and a picture. Until then the pop-up stays as before.',
    name: 'Add a picture to write the name on. Until then the pop-up stays as before.', steps: 'Add at least two steps. Until then the pop-up stays as before.' }[c.popKind] || '';
}
/** Empty settings leave nothing behind on the service. */
export function tidyPop(c) {
  if (!c.popKind) delete c.popKind;
  const p = c.pop; if (!isObj(p)) return;
  if (!p.before && !p.after && !p.media && !['beforeLabel', 'afterLabel', 'plate', 'ask'].some((k) => has(p[k])) && !(p.items || []).length) delete c.pop;
}
export { act as isAction };
