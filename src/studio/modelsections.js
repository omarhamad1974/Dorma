/* ================= SECTIONS WITH 3D MODELS · RULES (pure) =================
   Four sections built on the Library's 3D models (readymodels.js, turn3d.js):
   modelHero     an opening with one large model, turning slowly, that visitors can turn themselves
   modelGallery  several models: pick one and it comes to the front
   modelTour     one model with points to tap: it turns to each point and tells about it
   modelMenu     your services as a list; the 3D model of the service under the pointer stands beside it
   Each can let visitors see their own logo on the models (it stays in their browser: logopreviewsite.js).
   This file: the studio's fields, what a new one starts with, which model goes with a service, and the angles of a tour.
   The stage is modelstage.js, the sections modelsite.js. No DOM. Tested in tests/modelsections.test.ts. */
import { MODELS_CATEGORY, READY_MODELS, readyItem, readyModel } from './readymodels';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const T2 = (en, ar) => ({ en, ar });
const has = (v) => (isObj(v) ? !!((v.en || '').trim() || (v.ar || '').trim()) : !!String(v ?? '').trim());
const NONE = () => ({ type: 'none', target: '' });
const num = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);

export const MODEL_SECTIONS = ['modelHero', 'modelGallery', 'modelTour', 'modelMenu'];
export const MODEL_LAYOUTS = [['side', 'Words on one side, the model on the other'], ['behind', 'A very large title behind the model']];
export const MODEL_DECOR = [['ribbons', 'Three ribbons in your colours'], ['rings', 'Rings of light'], ['none', 'Nothing']];
export const GALLERY_LAYOUTS = [['under', 'Small pictures under it'], ['beside', 'A list of names beside it']];
/** The ribbons when no colour is chosen: the blue, magenta and yellow of the print. */
export const RIBBONS = ['#0072bc', '#ed0677', '#ffcb08'];
export const ribbonColours = (sec) => ['c1', 'c2', 'c3'].map((k, i) => (hex(sec[k]) ? sec[k] : RIBBONS[i]));

/* ---------- which model ---------- */
/**
 * The Library item a section points at. A ready design names a ready model by its file (it is made before anyone picks one):
 * the Library's own copy of that file when it has one, else the ready model itself.
 */
export function modelOf(cfg, ref) {
  if (!ref) return null; const list = (cfg && cfg.media) || [];
  const own = list.find((m) => m && m.id === ref && m.kind === 'model') || list.find((m) => m && m.path === ref && m.kind === 'model'); if (own) return own;
  const r = readyModel(ref); return r ? readyItem(r, ref) : null;
}
export const isReadyRef = (ref) => !!readyModel(ref);
/** In the studio: turns such a file name into the Library's item, adding the item when it isn't there. Returns its id. */
export function settleModel(cfg, ref, uid) {
  const r = readyModel(ref); if (!r) return ref;
  cfg.media = Array.isArray(cfg.media) ? cfg.media : []; const own = cfg.media.find((m) => m && m.path === ref); if (own) return own.id;
  const it = readyItem(r, uid()); cfg.media.push(it); return it.id;
}
const file = (n) => MODELS_CATEGORY + '/' + n + '.glb';
/** Words in a service's name that say which ready model shows it. The first line that fits wins. */
const FITS = [
  /* the agency's services first: "design" also contains "sign" */
  [/\bseo\b|search engine/i, 'agency-magnifier'], [/social media (manag|plan|calendar)/i, 'agency-post-calendar'], [/social media/i, 'agency-phone'], [/video edit|montage/i, 'agency-video-editor'], [/motion graphic|animation/i, 'agency-clapperboard'], [/photograph|videograph|\bfilming\b|photo shoot/i, 'agency-camera'],
  [/copy\s?writ|script|content writ/i, 'agency-speech-bubble'], [/website|web design|\bapps?\b|e-?commerce/i, 'agency-laptop'], [/digital marketing|media buying|advertising campaign/i, 'agency-megaphone'], [/graphic design|visual identity|design & identity|logo design|brand identity|creative/i, 'agency-pencil'],
  [/content creat|\breels?\b|influencer|\bugc\b/i, 'agency-ring-light'], [/content (calendar|plan)|community manag/i, 'agency-post-calendar'], [/podcast|voice[\s-]?over/i, 'agency-microphone'], [/(brand|marketing|content) strategy|brainstorm/i, 'agency-light-bulb'],
  [/roll[\s-]?up|pull[\s-]?up|banner/i, 'roll-up-banner'], [/backdrop|pop[\s-]?up|event|conference|stage|media wall/i, 'curved-popup-backdrop'], [/booth|exhibition|expo|trade show/i, 'modular-exhibition-booth'],
  [/counter|promot(er|ion)|activation|sampling/i, 'promotional-counter'], [/plaque|name\s?plate/i, 'acrylic-wall-plaque'], [/acrylic|plexi|menu stand|table[\s-]?top/i, 'acrylic-counter-display'], [/sign|light\s?box|letters|totem|illuminat/i, 'illuminated-lightbox-sign'],
  [/retail|point of sale|\bpos\b|gondola|display|shelf|stand/i, 'retail-floor-display'], [/bag/i, 'branded-paper-bag'], [/box|packag|carton|gift|giveaway/i, 'premium-rigid-gift-box'], [/note\s?book|diary|agenda|book|brochure|catalogue|print|stationery|offset|digital printing/i, 'hardcover-notebook'],
];
export const modelForWords = (words) => { const f = FITS.find(([re]) => re.test(String(words || ''))); return f ? file(f[1]) : ''; };
/** The model of a service: its own, else that of the services above it, else one its name suggests ("" = none). */
export function serviceModel(cfg, id) {
  const by = new Map(((cfg && cfg.categories) || []).filter(Boolean).map((c) => [c.id, c])), en = (c) => (isObj(c.label) ? c.label.en || c.label.ar : c.label) || '';
  let c = by.get(id), first = c; for (let i = 0; c && i < 6; i++, c = by.get(c.parent)) { if (c.model === 'none') return ''; if (c.model && modelOf(cfg, c.model)) return c.model; }
  return first ? modelForWords(en(first)) : '';
}

/* ---------- what a section shows ---------- */
/** The models of a gallery: [{ m, title, text, button, service, skins }]. */
export function galleryModels(cfg, sec) {
  const lim = num(sec.limit, 1, 24, 10);
  if (sec.source === 'pick') return (Array.isArray(sec.items) ? sec.items : []).filter((x) => isObj(x) && !x.hidden).map((x) => { const m = modelOf(cfg, x.model); return m && { m, title: has(x.title) ? x.title : nameOf(m), text: has(x.text) ? x.text : m.caption || '', button: x.button || null, service: x.service || '', skins: x.skins || null }; }).filter(Boolean).slice(0, 24);
  const cat = sec.category || MODELS_CATEGORY, mine = ((cfg && cfg.media) || []).filter((m) => m && m.kind === 'model' && !m.hidden && m.category === cat);
  const list = mine.length || sec.category ? mine : READY_MODELS.map((r) => readyItem(r, r.path));
  return list.slice(0, lim).map((m) => ({ m, title: nameOf(m), text: m.caption || '', button: null, service: '', skins: null }));
}
const nameOf = (m) => (has(m.title) ? m.title : m.label || '');
/** The section filled from the services tree (servicesfill.js): menuCards = [{ title, text, media, icon, action, model, _cat }]. H: see tablemodel.js fillTable. */
export function fillMenu(cfg, sec, H) {
  if (sec.source === 'pick') return sec;
  const c = H.byId(sec.category || H.ownerCat), list = c ? H.kids(c.id) : H.companies().flatMap((x) => H.kids(x.id));
  return { ...sec, menuCards: list.slice(0, num(sec.limit, 2, 14, 8)).map((x) => ({ ...H.item(x), model: serviceModel(cfg, x.id) })) };
}
export const menuItems = (sec) => (sec.source === 'pick' ? (Array.isArray(sec.items) ? sec.items : []).filter((x) => isObj(x) && !x.hidden && has(x.title)) : sec.menuCards || []);

/* ---------- the tour ---------- */
/** A point's place on the model, or null when it hasn't been put on it yet. */
export const pointAt = (p) => { const a = p && p.at; return Array.isArray(a) && a.length === 6 && a.every((v) => Number.isFinite(v)) ? a : null; };
export const tourPoints = (sec) => (Array.isArray(sec.points) ? sec.points : []).filter((p) => isObj(p) && !p.hidden && (has(p.title) || has(p.text)));
/** The angle that brings a point to the front, seen a little from the side; the nearest one to the angle now. A point on the floor or the top keeps the angle. */
export function angleFor(at, now = 0, aside = 16) {
  if (!at || Math.hypot(at[3], at[5]) < 0.35) return now;
  const a = (-Math.atan2(at[3], at[5]) * 180) / Math.PI - aside; return a + 360 * Math.round((now - a) / 360);
}
/** Where a point stands, from the middle of the object, when it is turned (degrees) and tilted: [right, up]. */
export function offsetOf(at, turn, tilt = 0) {
  const r = (turn * Math.PI) / 180, t = (tilt * Math.PI) / 180, x = at[0] * Math.cos(r) + at[2] * Math.sin(r), z = -at[0] * Math.sin(r) + at[2] * Math.cos(r);
  return [x, at[1] * Math.cos(t) - z * Math.sin(t)];
}

/* ---------- a visitor's logo ---------- */
/** Where a logo sits on a surface: a canvas w × h with the logo x, y, lw, lh, kept whole with air around it. */
export function logoPlace(ratio, logoRatio, side = 1024) {
  const r = num(ratio, 0.15, 6, 1), w = Math.round(r >= 1 ? side : side * r), h = Math.round(r >= 1 ? side / r : side), k = logoRatio > 0 ? logoRatio : 1;
  let lw = w * 0.66, lh = lw / k; if (lh > h * 0.5) { lh = h * 0.5; lw = lh * k; }
  return { w, h, x: (w - lw) / 2, y: (h - lh) * (r < 0.6 ? 0.24 : 0.5), lw, lh };
}

/* ---------- the studio's fields ---------- */
const W = { wide: true }, EB = ['eyebrow', 'text', 'Small line above the title (optional)'], HEAD = [EB, ['title', 'text', 'Heading', W], ['text', 'area', 'Short paragraph (optional)', W]];
const MODEL = (label = '3D model') => ['model', 'media', label, { wide: true, allowNone: true, noAuto: true, kinds: ['model'], noun: '3D models' }];
const SKINS = ['skins', 'modelArt', 'Artwork on the model (here only)', { wide: true, from: 'model', when: (o) => !!o.model }];
const PHONE_SIZE = ['sizePhone', 'range', 'Size on phones', { min: .5, max: 1.6, step: .05, same: 'size' }];
const MOVE = [['spin', 'toggle', 'Turns slowly by itself'], ['sway', 'toggle', 'Only from side to side (its front stays in view)', { when: (o) => o.spin !== false }], ['size', 'range', 'Size of the model', { min: .5, max: 1.6, step: .05 }], PHONE_SIZE, ['tilt', 'range', 'Seen from above (degrees)', { min: -10, max: 40, step: 1, adv: true }], ['shadow', 'toggle', 'Shadow under it', { adv: true }]];
const LOGO = [['tryLogo', 'toggle', 'Visitors can see their own logo on it', { hint: 'They choose a file and see it on the model. It stays in their browser: nothing is sent to you.' }],
  ['tryTitle', 'text', 'Words over the logo button (empty = “See your logo on it”)', { wide: true, when: (o) => !!o.tryLogo }],
  ['quote', 'toggle', 'Request a quote button beside it (to your Project brief form)', { when: (o) => !!o.tryLogo }]];
const START = ['start', 'range', 'Angle at the start (degrees)', { min: -180, max: 180, step: 5, adv: true }];

/** The settings of a 3D model box in a Free layout (freelayoutpanel.js). */
export const MODEL_BOX_FIELDS = [MODEL(), SKINS, ...MOVE, START];

export const MODEL_TYPES = {
  modelHero: { label: '3D opening (one large model)', aka: ['3D opening', 'Model hero', 'Product hero', '3D product', 'GLB hero', '3D model'], fields: [EB, ['title', 'text', 'Title', W], ['text', 'area', 'Short paragraph', W],
    ['layout', 'select', 'Layout', { options: MODEL_LAYOUTS, preview: false }], ['flip', 'toggle', 'Model on the other side', { when: (o) => o.layout !== 'behind' }], MODEL(), SKINS, ...MOVE, START,
    ['decor', 'select', 'Behind the model', { options: MODEL_DECOR, preview: false }], ...['First', 'Second', 'Third'].map((n, i) => ['c' + (i + 1), 'color', n + ' ribbon colour (empty = the print colour)', { adv: true, when: (o) => (o.decor || 'ribbons') === 'ribbons' }]),
    ['button', 'button', 'Button (empty label hides it)'], ['button2', 'button', 'Second link (empty label hides it)', { adv: true }], ...LOGO] },
  modelGallery: { label: '3D model gallery (pick one to turn it)', aka: ['3D gallery', 'Model gallery', 'Product gallery 3D', 'Showroom', '3D products', '3D model'], fields: [...HEAD, ['layout', 'select', 'The others stand as', { options: GALLERY_LAYOUTS, preview: false }],
    ['source', 'select', 'Models', { options: [['library', 'From a Library category (fills itself)'], ['pick', 'Ones I add below']], preview: false }], ['category', 'category', 'Library category (empty = 3D models)', { emptyLabel: '3D models', when: (o) => o.source !== 'pick' }], ['limit', 'number', 'How many at most', { min: 1, max: 24, step: 1, when: (o) => o.source !== 'pick' }],
    ['items', 'list', 'Models (for “Ones I add below”)', { itemName: 'model', title: 'title', hideable: true, when: (o) => o.source === 'pick', fields: [MODEL(), ['title', 'text', 'Name (empty = its name in the Library)', W], ['text', 'area', 'A line about it (empty = its caption in the Library)', W], ['service', 'category', 'Service it belongs to (for Request a quote)', { services: true, emptyLabel: 'None' }], ['button', 'button', 'Button (empty label hides it)'], SKINS],
      blank: () => ({ model: '', title: '', text: '', service: '', button: { label: '', action: NONE() } }) }], ...MOVE, ...LOGO] },
  modelTour: { label: '3D tour (points to tap on a model)', aka: ['Booth tour', 'Hotspots', '3D tour', 'Points on a model', 'Explore', '3D model'], fields: [...HEAD, MODEL(), SKINS,
    ['places', 'modelPlaces', 'Where the points stand', { wide: true, from: 'model', list: 'points' }], ['points', 'list', 'Points', { itemName: 'point', title: 'title', hideable: true, fields: [['title', 'text', 'Name', W], ['text', 'area', 'What it says', W], ['button', 'button', 'Button (empty label hides it)']], blank: () => ({ title: 'New point', text: '', at: null, button: { label: '', action: NONE() } }) }],
    ['zoom', 'range', 'How close it comes to a point', { min: 1, max: 2.4, step: .1 }], ...MOVE, START, ...LOGO] },
  modelMenu: { label: '3D service menu (your services, each with a model)', aka: ['3D menu', '3D services', 'Service menu', 'Big list with models', '3D model'], fields: [...HEAD, ['source', 'select', 'Services', { options: [['tree', 'From Services and categories (fills itself)'], ['pick', 'Ones I add below']], preview: false }],
    ['category', 'category', "Services under (empty = the page's category, or all of them)", { services: true, emptyLabel: "The page's category, or all", when: (o) => o.source !== 'pick', hint: 'Each service has a 3D model setting in Services and categories. Without one, a model that fits its name is used, else its picture.' }], ['limit', 'number', 'How many at most', { min: 2, max: 14, step: 1, when: (o) => o.source !== 'pick' }],
    ['items', 'list', 'Services (for “Ones I add below”)', { itemName: 'service', title: 'title', hideable: true, when: (o) => o.source === 'pick', fields: [['title', 'text', 'Name', W], ['text', 'area', 'A line about it', W], MODEL('3D model (none = the picture)'), ['media', 'media', 'Picture (when there is no model)', { wide: true, allowNone: true }], ['action', 'action', 'It opens']],
      blank: () => ({ title: 'New service', text: '', model: '', media: '', action: NONE() }) }],
    ['moreLabel', 'text', 'Button text (empty = “See more”)'], ['flip', 'toggle', 'Model on the other side'], ['sway', 'toggle', 'Models only turn from side to side (their front stays in view)'], ['size', 'range', 'Size of the model', { min: .5, max: 1.6, step: .05 }], PHONE_SIZE, ['shadow', 'toggle', 'Shadow under it', { adv: true }]] },
};
const BASE = () => ({ eyebrow: '', title: '', text: '', spin: true, sway: false, size: 1, sizePhone: '', tilt: 10, shadow: true, tryLogo: false, tryTitle: '', quote: true });
const BTN = (label = '') => ({ label, action: NONE() });
export const MODEL_BLANK = {
  modelHero: () => ({ ...BASE(), title: 'Your title here', layout: 'side', flip: false, model: file('roll-up-banner'), start: -28, decor: 'ribbons', c1: '', c2: '', c3: '', button: BTN(), button2: BTN() }),
  modelGallery: () => ({ ...BASE(), layout: 'under', source: 'library', category: '', limit: 10, items: [] }),
  modelTour: () => ({ ...BASE(), spin: false, model: file('modular-exhibition-booth'), start: -28, zoom: 1.5, points: [] }),
  modelMenu: () => ({ eyebrow: '', title: '', text: '', source: 'tree', category: '', limit: 8, items: [], moreLabel: '', flip: false, sway: true, size: 1, sizePhone: '', shadow: true }),
};
/** How many degrees a model that turns from side to side moves between two moments (seconds): 34 to each side of where it started. */
export const swayStep = (from, to) => 34 * (Math.sin(to * 0.6) - Math.sin(from * 0.6));
/** The settings of the stage for one section (see turn3d.js turn3dSettings for the drawing's own). */
export const stageSettings = (sec) => ({ start: num(sec.start, -180, 180, -28), tilt: num(sec.tilt, -10, 40, 10), size: num(sec.size, 0.5, 1.6, 1), sizePhone: num(sec.sizePhone, 0.5, 1.6, 0), shadow: sec.shadow !== false, spin: sec.spin !== false, sway: !!sec.sway, zoom: num(sec.zoom, 1, 2.4, 1.5) });
export { T2 as words };
