/* ================= DA VINCI · THE COLLECTION (pure) =================
   Designs made once by hand, beside the ones the rules mix: closings, offers, carousels, flows, whole pages.
   Sections are specs (davinci.js), so they fill themselves from a service like every new layout. The rest is built from
   the studio's own parts. Each entry has a leading idea (IDEAS in davinciwide.js), so three together still differ.
   davinciwide.js puts the entries in its pool. Tested in tests/davincishelf.test.ts. */
const S = (slot, d, more = {}) => ({ slot, d, ...more });
const W = (en, ar) => ({ en, ar });
const mid = { align: 'center' };

/* ---------- sections: { job, idea, name, say, pics, items, spec } ; pics/items = the least it needs ---------- */
export const SHELF_SECTIONS = [
  { id: 'card', job: 'contact', idea: 'layout', name: 'Calling card', say: 'A picture and your words on one white card, like a business card on a coloured desk', pics: 1,
    spec: { words: { small: '@title', title: W('Let’s talk about your project', 'لنتحدث عن مشروعك'), text: W('Tell us what you need and when you need it.', 'أخبرنا بما تحتاجه وموعد احتياجك له.'), close: true }, ground: 'pop', anim: 'rise', boxes: [S('pic', [2, 2, 4, 10], { i: 0, frame: 'square' }), S('panel', [6, 2, 6, 10], { opacity: 1 }), S('small', [7, 3, 4, 1]), S('title', [7, 4, 4, 2], { size: 'l' }), S('text', [7, 6, 4, 2]), S('button', [7, 9, 3, 1]), S('button2', [7, 10, 3, 1])] } },
  { id: 'sunrise', job: 'contact', idea: 'words', name: 'Sunrise', say: 'A half sun rises over a line, the closing words stand under it', pics: 0,
    spec: { words: { small: '@title', title: W('Start something new', 'ابدأ شيئاً جديداً'), text: W('Send us your idea. We will take it from there.', 'أرسل لنا فكرتك، ونحن نكمل الباقي.'), close: true }, ground: 'deep', anim: 'fade', boxes: [S('shape', [4, 1, 6, 6], { shape: 'half', color: 'pop', opacity: 1, keep: true }), S('shape', [1, 7, 12, 1], { shape: 'line', color: 'pop', opacity: 1, keep: true }), S('small', [3, 9, 8, 1], mid), S('title', [2, 10, 10, 2], { size: 'xl', ...mid }), S('text', [3, 12, 8, 1], mid), S('button', [4, 14, 3, 1], { align: 'end' }), S('button2', [7, 14, 3, 1])] } },
  { id: 'lastline', job: 'contact', idea: 'words', name: 'Last line', say: 'One huge line across the page, a rule under it, the buttons at the end', pics: 0,
    spec: { words: { small: '@title', title: W('What are we making next?', 'ماذا نصنع معاً؟'), text: W('One message is enough to begin.', 'رسالة واحدة تكفي للبداية.'), close: true }, ground: 'paper', anim: 'wipe', boxes: [S('small', [1, 1, 6, 1]), S('title', [1, 2, 12, 5], { size: 'xl' }), S('shape', [1, 7, 12, 1], { shape: 'line', color: 'second', opacity: 1, keep: true }), S('text', [1, 9, 5, 2]), S('button', [7, 9, 3, 1]), S('button2', [10, 9, 3, 1])] } },
  { id: 'frieze', job: 'contact', idea: 'picture', name: 'Picture frieze', say: 'Six slim pictures hang from the top edge, the closing words stand under them', pics: 5,
    spec: { words: { small: '@title', title: W('Yours could hang here', 'عملك قد يكون هنا'), text: W('Show us what you have in mind.', 'شاركنا ما تفكر فيه.'), close: true }, ground: 'tint', anim: 'stagger', boxes: [...[6, 8, 5, 9, 7, 6].map((h, i) => S('pic', [1 + i * 2, 1, 2, h], { i, frame: 'pill', decor: true })), S('small', [3, 11, 8, 1], mid), S('title', [2, 12, 10, 2], { size: 'l', ...mid }), S('text', [3, 14, 8, 1], mid), S('button', [4, 16, 3, 1], { align: 'end' }), S('button2', [7, 16, 3, 1])] } },
  { id: 'stub', job: 'offer', idea: 'colour', name: 'Ticket stub', say: 'A tall picture and a coloured stub, with a small tag on the edge between them', pics: 1,
    spec: { words: { small: W('Offer', 'عرض'), close: true }, ground: 'deep', anim: 'slideLeft', boxes: [S('pic', [1, 1, 5, 12], { i: 0, frame: 'square' }), S('panel', [6, 1, 7, 12], { opacity: 1 }), S('small', [5, 2, 2, 1], { chip: 'pop', valign: 'center', align: 'center' }), S('title', [7, 5, 5, 2], { size: 'l' }), S('text', [7, 7, 5, 2]), S('button', [7, 10, 4, 1])] } },
  { id: 'badge', job: 'offer', idea: 'picture', name: 'Badge on the picture', say: 'One large round picture with a tag on its edge, the message in very big words', pics: 1,
    spec: { words: { small: W('New', 'جديد'), close: true }, ground: 'pop', anim: 'scale', edge: 'curve', boxes: [S('pic', [7, 1, 6, 13], { i: 0, frame: 'circle' }), S('small', [7, 3, 2, 1], { chip: 'panel', valign: 'center', align: 'center' }), S('title', [1, 4, 6, 4], { size: 'xl' }), S('text', [1, 8, 5, 2]), S('button', [1, 11, 4, 1])] } },
  { id: 'halves', job: 'offer', idea: 'layout', name: 'Half and half', say: 'Two pictures fill one half, the message fills the other', pics: 2,
    spec: { words: { small: W('This month', 'هذا الشهر'), close: true }, ground: 'panel', anim: 'wipe', gap: 8, boxes: [S('pic', [1, 1, 6, 8], { i: 0, frame: 'square' }), S('pic', [1, 9, 6, 6], { i: 1, frame: 'square' }), S('shape', [11, 1, 2, 4], { shape: 'star', color: 'pop', opacity: 1 }), S('small', [8, 4, 2, 1], { chip: 'pop', valign: 'center', align: 'center' }), S('title', [8, 6, 5, 3], { size: 'xl' }), S('text', [8, 9, 5, 2]), S('button', [8, 12, 4, 1])] } },
  { id: 'ladder', job: 'services', idea: 'list', name: 'Ladder', say: 'Each service steps further in, with its picture beside it', pics: 0, items: 2,
    spec: { ground: 'paper', anim: 'slideLeft', boxes: [S('small', [1, 1, 8, 1]), S('title', [1, 2, 9, 2], { size: 'l' }), S('text', [1, 4, 7, 1]), ...[0, 1, 2].flatMap((i) => { const r = 7 + i * 6, c = 1 + i * 2; return [S('itemPic', [c, r, 3, 5], { i }), S('itemNo', [c + 3, r, 4, 1], { i, size: 'm' }), S('itemTitle', [c + 3, r + 1, 5, 2], { i, size: 'l' }), S('itemText', [c + 3, r + 3, 5, 2], { i })]; })] } },
  { id: 'moons', job: 'services', idea: 'picture', name: 'Moons', say: 'Round pictures, large and small in turn, each with its name under it', pics: 0, items: 3,
    spec: { ground: 'deep', anim: 'scale', edge: 'curveIn', boxes: [S('small', [3, 1, 8, 1], mid), S('title', [2, 2, 10, 2], { size: 'l', ...mid }), S('text', [3, 4, 8, 1], mid), S('itemPic', [1, 7, 4, 9], { i: 0, frame: 'circle' }), S('itemPic', [6, 9, 2, 5], { i: 1, frame: 'circle' }), S('itemPic', [9, 7, 4, 9], { i: 2, frame: 'circle' }), ...[[1, 0], [5, 1], [9, 2]].flatMap(([c, i]) => [S('itemTitle', [c, 16, 4, 1], { i, ...mid }), S('itemText', [c, 17, 4, 2], { i, ...mid })])] } },
  { id: 'proofs', job: 'pictures', idea: 'layout', name: 'Contact sheet', say: 'Eight small pictures in two rows, like a photographer’s proof sheet, the words beside them', pics: 6,
    spec: { ground: 'panel', anim: 'stagger', gap: 8, boxes: [S('small', [1, 1, 4, 1]), S('title', [1, 2, 4, 4], { size: 'l' }), S('text', [1, 6, 4, 2]), ...Array.from({ length: 8 }, (_, i) => S('pic', [5 + (i % 4) * 2, 1 + Math.floor(i / 4) * 6, 2, 6], { i, frame: 'square' }))] } },
];

/* ---------- carousels: { id, idea, name, say, need, base (ready template) , set, slides? } ; need: photos | objects ---------- */
export const SHELF_CAROUSELS = [
  { id: 'cinema', idea: 'words', name: 'Cinema titles', say: 'words in the middle of the picture, very large dots, nothing else on screen', need: 'photos', base: 'hero-steps-dots', set: { steps: '', dotSize: 2.2, wordsAlign: 'center', wordsHeight: 'middle', controls: 'none', counter: 'bars', hud: false, levels: '1' } },
  { id: 'whitehall', idea: 'space', name: 'White gallery', say: 'a walk through a white hall, the pictures mirrored in the floor', need: 'photos', base: 'hero-walk', set: { hallBg: '#f3f4f6', hallGates: false, hallDots: false, hallMirror: true } },
  { id: 'centre', idea: 'object', name: 'Object in the middle', say: 'one 3D object turns in the middle of your darkened pictures, the words under it', need: 'objects', base: 'hero-object-guide', set: { objModel: 'own', objSide: 'center', objBehind: 'dim', objSize: 0.7, wordsAlign: 'center', wordsHeight: 'bottom', steps: '', levels: '1', controls: 'sides' } },
  { id: 'stage', idea: 'object', name: 'Object on your colour', say: 'a 3D object in the light of your pop colour', need: 'objects', base: 'hero-object-each', set: { objBehind: 'colour', objBg: 'pop', objSize: 1, steps: '', levels: '1' } },
  { id: 'column', idea: 'picture', name: 'Menu beside the words', say: 'the words on one side and the steps in their own column on the other', need: 'photos', base: 'hero-steps-dots', set: { change: '', flowPlace: 'after', wordsHeight: 'middle', controls: 'bottom' } },
  { id: 'papers', idea: 'colour', name: 'Posters on colour', say: 'large posters that slide past on your pop colour', need: 'photos', slides: { look: 'posters', tone: 'pop', auto: 5 } },
];

/* ---------- flows: { id, idea, name, say, fam (davinciwide.js FLOWS), flow, strip } ; strip = the section it stands in ---------- */
export const SHELF_FLOWS = [
  { id: 'yellowroad', idea: 'colour', name: 'Road on your colour', say: 'the steps along a road, on your pop colour', big: true, flow: { design: 'path', display: 'row', look: 'show', auto: 4 }, strip: { ground: 'pop' } },
  { id: 'whitewheel', idea: 'motion', name: 'Wheel on white', say: 'the wheel turns by itself on a clean white page', big: true, flow: { design: 'orbit', display: 'row', look: 'show', auto: 5, picSide: '' }, strip: { ground: 'paper', edgeBottom: 'curve' } },
  { id: 'nightstory', idea: 'picture', name: 'Night story', say: 'the steps come forward one by one, the pictures on the first side', big: true, flow: { design: 'timeline', display: 'row', look: 'show', picSide: 'end' }, strip: { ground: 'deep', backdrop: { kind: 'cross' } } },
  { id: 'doors', idea: 'words', name: 'Doors with a big title', say: 'a very big title over picture panels that open', big: true, flow: { design: 'row', display: 'tabs', look: 'show', auto: 0 }, strip: { ground: 'tint', title: true, big: true } },
  { id: 'inkwheel', idea: 'motion', name: 'Wheel over dots', say: 'the wheel on your second colour, with printed dots behind it', big: true, flow: { design: 'orbit', display: 'row', look: 'show', auto: 3, picSide: 'end' }, strip: { ground: 'second', backdrop: { kind: 'htcorner' }, edgeTop: 'slant' } },
];

/* ---------- whole pages: parts = 'job:id' of this file, 'carousel:id', 'flow:id', or a ready template's id ---------- */
export const SHELF_PAGES = [
  { id: 'passport', idea: 'motion', name: 'From press to hand', say: 'the page prints itself, the services as moons, the four inks, the road, a calling card', parts: ['print-opening', 'services:moons', 'cmyk-part', 'flow:yellowroad', 'contact:card'] },
  { id: 'gallery', idea: 'space', name: 'White gallery visit', say: 'a walk through a white hall, a ladder of services, a proof sheet, one last line', parts: ['carousel:whitehall', 'services:ladder', 'pictures:proofs', 'contact:lastline'] },
  { id: 'launch', idea: 'colour', name: 'Launch page', say: 'a loud opening, what is in it, the picture wheel, the ticket and a sunrise', parts: ['offer:badge', 'flow:whitewheel', 'offer:stub', 'contact:sunrise'] },
  { id: 'cinema', idea: 'words', name: 'Cinema page', say: 'film titles, picture doors, posters on colour, the frieze at the end', parts: ['carousel:cinema', 'flow:doors', 'carousel:papers', 'contact:frieze'] },
];
/** Headings of a page's later parts: only the opening carries the name of the service. */
export const PART_TITLES = { services: W('What we do', 'ماذا نقدم'), pictures: W('A closer look', 'نظرة أقرب'), flow: W('Everything in one place', 'كل شيء في مكان واحد'), carousel: W('Take a look around', 'ألقِ نظرة'), part: W('Made with care', 'نصنعها بعناية') };

/* ---------- video looks (videotemplates.js reads them after its own) ---------- */
const T = (en, ar) => ({ en, ar }), QUOTE = T('Request a quote', 'اطلب عرض سعر');
const V = (id, name, hint, scope, set, o = {}) => ({ id, name, hint, scope, ...(o.pair ? { pair: true } : {}), set: { showText: true, logoSpot: 'tr', logoAnim: 'grow', ...set, intro: { on: true, seconds: 2 }, outro: { on: true, seconds: 3.5, title: o.end, line: QUOTE } }, ad: o.ad || {} });
export const SHELF_VIDEOS = [
  V('dv-press', 'Hot off the press', 'A slanted colour panel over each picture, the CMYK stripes between them.', 'general', { layout: 'stripe', anim: 'stripes', motion: 'pan', textAnim: 'kinetic', style: 'yellow', logoAnim: 'stripes', perSlide: 3 }, { end: T('What are we making next?', 'ماذا نصنع معاً؟') }),
  V('dv-pages', 'Turning pages', 'Poster pages on a light ground that turn like a brochure.', 'general', { layout: 'poster', anim: 'page', motion: 'zoomout', textAnim: 'mask', style: 'light', logoSpot: 'bc', perSlide: 3.5 }, { end: T('Let’s talk about your project', 'لنتحدث عن مشروعك') }),
  V('dv-marker', 'Marker', 'Words and picture side by side, a marker sweeps behind each name.', 'several', { layout: 'split', anim: 'push', motion: 'shine', textAnim: 'highlight', style: 'cmyk', logoAnim: 'wipe', logoSpot: 'tl', perSlide: 3.5 }, { end: T('Start something new', 'ابدأ شيئاً جديداً') }),
  V('dv-shutter', 'Shutter', 'Two pictures of each service, blinds open from one service to the next.', 'several', { layout: 'duo', anim: 'blinds', motion: 'zoomout', textAnim: 'cascade', style: 'night', logoAnim: 'drop', logoSpot: 'bc', perSlide: 3.5 }, { pair: true, end: T('Yours could be next', 'عملك قد يكون التالي') }),
];
