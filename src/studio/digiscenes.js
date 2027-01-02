/* ================= DIGITAL SCENES · RULES (pure) =================
   Small stories about connected content for the Agency: drawings with the visitor's own words and pictures in them, on the base of the print effects
   (effectbase.js). They show how the work flows, never a link that exists: every scene carries a line that calls it a concept. Drawn by digiscenesite.js.
   Content factory: one idea goes into a machine, is written, photographed and checked, and comes out in the shape of every place it is needed. */
import { clamp01, effectBlank, effectFields } from './effectbase';
import { seg } from './cmykreveal';

export const has = (v) => (typeof v === 'string' ? !!v.trim() : !!v && typeof v === 'object' && !!(String(v.en || '').trim() || String(v.ar || '').trim()));

/** The places an idea goes to: [key, name on the site, name in the studio, width ÷ height]. */
export const PIECES = [['web', 'Website', 'Website', 1.5], ['post', 'Post', 'Social media post', .9], ['story', 'Story', 'Story or reel', .57], ['mail', 'Email', 'Email', .95], ['leaflet', 'Leaflet', 'Printed leaflet', .7], ['banner', 'Banner', 'Banner or billboard', 1.9]];
export const FACTORY_STEPS = ['Idea', 'Create', 'Adapt', 'You approve'];
export const CONCEPT_LINE = 'A concept, to show how the work flows. Nothing is posted by itself.';
/** What every scene has at the end of its settings. */
const conceptFields = [['concept', 'toggle', 'Line that calls it a concept', { hint: 'Keep it on as long as no real connection to these places exists.' }], ['note', 'text', 'Words of that line (empty = ready words)', { wide: true, when: (o) => o.concept !== false }]];

export const FACTORY_FIELDS = ({ words, tone }) => [...words,
  ['ideas', 'list', 'Ideas (visitors can try each one)', { itemName: 'idea', title: 'title', hideable: true, max: 4, fields: [['title', 'text', 'The idea in a few words', { wide: true }], ['media', 'media', 'Picture', { wide: true, allowNone: true }]], blank: () => ({ title: 'New idea', media: '' }) }],
  ...PIECES.map(([k, , name]) => [k, 'toggle', name]),
  ['tools', 'select', 'Objects in the machine', { options: [['', 'In their own colours'], ['mono', 'In one colour'], ['none', 'None, only words']], preview: false }],
  ['size', 'select', 'Use it as', { options: [['', 'A part of the page'], ['opening', 'The opening of the page (larger title)']], preview: false }], ['flip', 'toggle', 'Drawing on the other side'],
  ...effectFields('It plays'), ['steps', 'toggle', 'Names of the steps under it'], ...conceptFields, tone];
export const FACTORY_BLANK = () => ({ ideas: [{ title: { en: 'New collection', ar: 'مجموعة جديدة' }, media: '' }, { title: { en: 'Join our event', ar: 'انضم إلى فعاليتنا' }, media: '' }], ...Object.fromEntries(PIECES.map(([k]) => [k, true])), tools: '', size: '', flip: false, ...effectBlank(), seconds: 6, steps: true, concept: true, note: '', tone: '' });

export const ideasOf = (sec) => (Array.isArray(sec && sec.ideas) ? sec.ideas : []).filter((x) => x && !x.hidden && (has(x.title) || x.media)).slice(0, 4);
export const piecesOf = (sec) => PIECES.filter(([k]) => !sec || sec[k] !== false);

/** Where the pieces stand under the machine: rows of three at most, every row as wide as the drawing. All numbers are parts of its width (100). → { height, pieces: [{ key, x, y, w, h }] } */
export const MACHINE = { x: 8, y: 23, w: 84, h: 26 };
export function layPieces(list, { top = MACHINE.y + MACHINE.h + 6, gap = 3, label = 7.5, most = 36 } = {}) {
  const n = list.length, first = n > 3 ? Math.ceil(n / 2) : n, rows = [list.slice(0, first), list.slice(first)].filter((r) => r.length), pieces = []; let y = top;
  rows.forEach((r) => { const sum = r.reduce((a, p) => a + p[3], 0), room = 100 - gap * (r.length - 1), h = Math.min(most, room / sum); let x = (room - h * sum) / 2; r.forEach((p) => { const w = h * p[3]; pieces.push({ key: p[0], x, y, w, h }); x += w + gap; }); y += h + label; });
  return { height: rows.length ? y : top - 3, pieces };
}

/** Size of the words on a piece `room` wide: as designed, or smaller when its longest word would not fit. In hundredths of the drawing's width. */
export const wordSize = (words, room, most) => Math.min(most, room / (.64 * Math.max(1, ...String(words || '').split(/\s+/).map((x) => x.length))));

/** Moment p of the factory with n pieces. idea = { on, up } (up 1 = above the machine, 0 = in it); tools = the three objects, each 0 to 1 while and after it works; busy = the machine runs;
    out = per piece how far it has come (0 = in the machine, 1 = in its place); ok = per piece the tick of approval; step = the name to light up (4 = done). */
export function factoryAt(p, n = 6) {
  const x = clamp01(p), gap = n > 1 ? .3 / (n - 1) : 0;
  return { idea: { on: seg(x, 0, .06), up: 1 - seg(x, .09, .2) }, tools: [0, 1, 2].map((i) => seg(x, .2 + i * .065, .28 + i * .065)), busy: x > .18 && x < .84,
    out: Array.from({ length: n }, (_, i) => seg(x, .42 + i * gap, .57 + i * gap)), ok: Array.from({ length: n }, (_, i) => seg(x, .88 + (i / Math.max(1, n)) * .07, .94 + (i / Math.max(1, n)) * .06)), step: x < .19 ? 0 : x < .42 ? 1 : x < .88 ? 2 : x < 1 ? 3 : 4 };
}

/* ---------- The other four scenes ---------- */
const T2 = (en, ar) => ({ en, ar }), W = { wide: true };
const file = (f) => `3d-models/${f}.webp`;
/** Ready pictures of the 3D models a scene may show: value → [name in the studio, file]. */
export const THINGS = { laptop: ['Laptop', 'agency-laptop'], phone: ['Phone', 'agency-phone'], bubble: ['Speech bubbles', 'agency-speech-bubble'], megaphone: ['Megaphone', 'agency-megaphone'], camera: ['Camera', 'agency-camera'], film: ['Clapperboard', 'agency-clapperboard'], pencil: ['Pencil', 'agency-pencil'], chart: ['Magnifier and chart', 'agency-magnifier'], ringlight: ['Ring light and phone', 'agency-ring-light'], editor: ['Video editing screen', 'agency-video-editor'], calendar: ['Post calendar', 'agency-post-calendar'], posts: ['Social posts', 'agency-post-cards'], mic: ['Microphone', 'agency-microphone'], idea: ['Light bulb', 'agency-light-bulb'], leaflet: ['Leaflet', 'trifold-leaflet'] };
export const PRODUCTS = { brochure: ['Brochure', 'open-brochure'], bag: ['Paper bag', 'branded-paper-bag'], box: ['Packaging box', 'folding-carton'], mug: ['Mug', 'branded-ceramic-mug'], leaflet: ['Leaflet', 'trifold-leaflet'], cards: ['Business cards', 'business-card-stack'], banner: ['Roll-up banner', 'roll-up-banner'] };
/** The ready picture of an item, or '' (its own picture wins; see digistories.js). */
export const thingFile = (set, v) => (set[v] ? file(set[v][1]) : '');
const thingField = (key, set, name) => [key, 'select', name, { options: Object.entries(set).map(([k, [l]]) => [k, l]).concat([['', 'None']]), preview: false }];
const ownPic = ['media', 'media', 'Or your own picture', { wide: true, allowNone: true }];
/** The shown entries of a list, `most` at most. */
export const shown = (list, most, ok = (x) => has(x.title)) => (Array.isArray(list) ? list : []).filter((x) => x && !x.hidden && ok(x)).slice(0, most);

const look = ['tools', 'select', 'Objects', { options: [['', 'In their own colours'], ['mono', 'In one colour']], preview: false }];
const ending = (it) => [look, ['size', 'select', 'Use it as', { options: [['', 'A part of the page'], ['opening', 'The opening of the page (larger title)']], preview: false }], ['flip', 'toggle', 'Drawing on the other side'], ...effectFields(it), ['steps', 'toggle', 'Names of the steps under it'], ...conceptFields];
const endBlank = (seconds) => ({ tools: '', size: '', flip: false, ...effectBlank(), seconds, steps: true, concept: true, note: '', tone: '' });

/* Knowledge hub: layers of what a business knows about itself stack up, and every place reads from the stack. */
export const HUB_STEPS = ['Gather', 'Arrange', 'Share'];
export const HUB_FIELDS = ({ words, tone }) => [...words,
  ['layers', 'list', 'Layers (visitors can press each one)', { itemName: 'layer', title: 'title', hideable: true, max: 5, fields: [['title', 'text', 'Name', W], ['text', 'text', 'A line about it', W]], blank: () => ({ title: 'New layer', text: '' }) }],
  ['places', 'list', 'Places that use it', { itemName: 'place', title: 'title', hideable: true, max: 4, fields: [['title', 'text', 'Name', W], thingField('thing', THINGS, 'Object'), ownPic], blank: () => ({ title: 'New place', thing: 'laptop', media: '' }) }], ...ending('It plays'), tone];
export const HUB_BLANK = () => ({ layers: [
  { title: T2('Your brand', 'علامتك'), text: T2('Logo, colours and the way you look.', 'الشعار والألوان وشكل حضورك.') }, { title: T2('Your services', 'خدماتك'), text: T2('What you offer, described once and well.', 'ما تقدمه، موصوفاً مرة واحدة وبإتقان.') },
  { title: T2('Your clients', 'عملاؤك'), text: T2('Who you talk to and what they ask for.', 'من تخاطبهم وما الذي يطلبونه.') }, { title: T2('Your voice', 'أسلوبك'), text: T2('The words and the tone, in Arabic and English.', 'الكلمات والنبرة، بالعربية والإنجليزية.') }],
  places: [{ title: T2('Website', 'الموقع'), thing: 'laptop', media: '' }, { title: T2('Social media', 'التواصل الاجتماعي'), thing: 'phone', media: '' }, { title: T2('Print', 'المطبوعات'), thing: 'leaflet', media: '' }], ...endBlank(5) });
/** Moment p. layers = each one's way down to its place (0 above and unseen, 1 = there; the lowest, the last of the list, comes first); beam = the line to the places; places = each lit 0 to 1. */
export function hubAt(p, n = 4, m = 3) {
  const x = clamp01(p), a = .58 / (Math.max(1, n) + .3); return { layers: Array.from({ length: n }, (_, i) => { const at = .04 + (n - 1 - i) * a; return seg(x, at, at + a * 1.3); }), beam: seg(x, .64, .76), places: Array.from({ length: m }, (_, i) => seg(x, .72 + i * (.18 / Math.max(1, m)), .82 + i * (.18 / Math.max(1, m)))), step: x < .32 ? 0 : x < .64 ? 1 : x < 1 ? 2 : 3 };
}
/** Places of the stack in a drawing 100 wide: d = half the width of a layer seen from the corner, gap = the height between layers. */
export const HUB = { mid: 30, d: 29, flat: .56, gap: 13, top: 3 };
export const hubHeight = (n, places) => HUB.top + HUB.d * 2 * HUB.flat + HUB.gap * (n - 1) + (places ? 45 : 4);

/* Connected ecosystem: the places a business is seen in, on one ring around it. */
export const ECO_STEPS = ['Your business', 'Your channels', 'Connected'];
export const ECO_FIELDS = ({ words, tone }) => [...words, ['core', 'text', 'Words in the middle (empty = your brand name)', W],
  ['nodes', 'list', 'Around it (visitors can press each one)', { itemName: 'channel', title: 'title', hideable: true, max: 6, fields: [['title', 'text', 'Name', W], ['text', 'text', 'A line about it', W], thingField('thing', THINGS, 'Object'), ownPic], blank: () => ({ title: 'New channel', text: '', thing: 'bubble', media: '' }) }], ...ending('It plays'), tone];
export const ECO_BLANK = () => ({ core: '', nodes: [
  { title: T2('Website', 'الموقع'), text: T2('The full story, and where people ask for a price.', 'القصة كاملة، ومنه يُطلب عرض السعر.'), thing: 'laptop', media: '' }, { title: T2('Social media', 'التواصل الاجتماعي'), text: T2('Short pieces of the same story, week after week.', 'أجزاء قصيرة من القصة نفسها، أسبوعاً بعد أسبوع.'), thing: 'phone', media: '' },
  { title: T2('Campaigns', 'الحملات'), text: T2('One message at a time, on every channel you use.', 'رسالة واحدة في كل مرة، على كل قناة تستخدمها.'), thing: 'megaphone', media: '' }, { title: T2('Photo and video', 'الصور والفيديو'), text: T2('Filmed once, cut for every place.', 'تصوير واحد، ومونتاج يناسب كل مكان.'), thing: 'camera', media: '' },
  { title: T2('Print', 'المطبوعات'), text: T2('The same words and pictures, in the hand.', 'الكلمات والصور نفسها، بين يديك.'), thing: 'leaflet', media: '' }, { title: T2('Messages', 'الرسائل'), text: T2('Answers that match what the website says.', 'ردود تتطابق مع ما يقوله الموقع.'), thing: 'bubble', media: '' }], ...endBlank(5) });
/** Middles of n channels on the ring, clockwise from the top. In hundredths of the drawing's width. */
export const ECO = { x: 50, y: 49, rx: 36.5, ry: 36 };
export const ecoPlaces = (n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2 + (n % 2 || n === 2 ? 0 : Math.PI / n); return { x: ECO.x + ECO.rx * Math.cos(a), y: ECO.y + ECO.ry * Math.sin(a) }; });
/** Moment p. core and nodes = how far each has come (0 to 1), lines = how far its line to the middle is drawn, ring = the line that joins them all. */
export function ecoAt(p, n = 6) {
  const x = clamp01(p), g = .42 / Math.max(1, n); return { core: seg(x, 0, .14), lines: Array.from({ length: n }, (_, i) => seg(x, .14 + i * g, .14 + i * g + g * 1.2)), nodes: Array.from({ length: n }, (_, i) => seg(x, .17 + i * g, .17 + i * g + g * 1.7)), ring: seg(x, .72, .98), step: x < .15 ? 0 : x < .72 ? 1 : x < 1 ? 2 : 3 };
}

/* Physical to digital: a printed thing carries a code, a phone reads it, a page opens and a question comes in. */
export const PHYS_STEPS = ['Print', 'Scan', 'See', 'Ask'];
export const PHYS_FIELDS = ({ words, tone }) => [...words,
  ['items', 'list', 'Printed things (visitors can try each one)', { itemName: 'thing', title: 'title', hideable: true, max: 4, fields: [['title', 'text', 'Name', W], thingField('thing', PRODUCTS, 'Object'), ownPic, ['page', 'text', 'Title of the page that opens', W], ['pic', 'media', 'Picture on that page', { wide: true, allowNone: true }], ['ask', 'text', 'What the client then writes', W]], blank: () => ({ title: 'New thing', thing: 'brochure', media: '', page: '', pic: '', ask: '' }) }],
  ...ending('It plays'), tone];
export const PHYS_BLANK = () => ({ items: [
  { title: T2('Brochure', 'كتيب'), thing: 'brochure', media: '', page: T2('See it in detail', 'شاهد التفاصيل'), pic: '', ask: T2('Can I have a price for this?', 'هل يمكنني معرفة السعر؟') }, { title: T2('Packaging', 'تغليف'), thing: 'box', media: '', page: T2('How it is made', 'كيف يُصنع'), pic: '', ask: T2('I would like to order again', 'أريد أن أطلب مرة أخرى') },
  { title: T2('Shopping bag', 'حقيبة تسوق'), thing: 'bag', media: '', page: T2('New this week', 'جديد هذا الأسبوع'), pic: '', ask: T2('Do you have it in blue?', 'هل يتوفر باللون الأزرق؟') }], ...endBlank(6) });
/** Moment p. thing, tag = come in; near = the phone is over the code (0 = in its place, 1 = over it); scan = the line over the code; open = the page rises on the screen; ask = the message. */
export function physAt(p) {
  const x = clamp01(p); return { thing: seg(x, 0, .14), tag: seg(x, .12, .22), phone: seg(x, .2, .32), near: seg(x, .2, .36) * (1 - seg(x, .56, .7)), scan: clamp01((x - .38) / .16), open: seg(x, .58, .72), ask: seg(x, .8, .92), step: x < .2 ? 0 : x < .56 ? 1 : x < .79 ? 2 : x < 1 ? 3 : 4 };
}

/* Update once: one fact changes, is approved, and is new everywhere. */
export const UPDATE_STEPS = ['Change', 'You approve', 'Everywhere'];
export const SCREENS = [['web', 'Website', 1.45], ['profile', 'Phone', .72], ['post', 'Post', 1.15], ['leaflet', 'Next print', .85]];
export const UPDATE_FIELDS = ({ words, tone }) => [...words,
  ['facts', 'list', 'Changes (visitors can try each one)', { itemName: 'change', title: 'title', hideable: true, max: 4, fields: [['title', 'text', 'What it is', W], ['before', 'text', 'Before'], ['after', 'text', 'After']], blank: () => ({ title: 'New change', before: 'Before', after: 'After' }) }], ...ending('It plays').filter((f) => f !== look), tone];
export const UPDATE_BLANK = () => { const b = endBlank(5); delete b.tools; return { facts: [
  { title: T2('Opening hours', 'ساعات العمل'), before: T2('9 am to 5 pm', '9 ص إلى 5 م'), after: T2('10 am to 6 pm', '10 ص إلى 6 م') }, { title: T2('This season', 'هذا الموسم'), before: T2('Spring collection', 'مجموعة الربيع'), after: T2('Summer collection', 'مجموعة الصيف') }], ...b }; };
/** Moment p. edit = the old words are crossed out and the new ones written (0 to 1); ok = the tick; wave = the change on its way down; screens = each turned from old (0) to new (1). */
export function updateAt(p, n = 4) {
  const x = clamp01(p); return { edit: seg(x, .08, .3), ok: seg(x, .36, .46), wave: seg(x, .46, .62), screens: Array.from({ length: n }, (_, i) => seg(x, .56 + i * .08, .7 + i * .08)), step: x < .34 ? 0 : x < .47 ? 1 : x < 1 ? 2 : 3 };
}
