/* ================= CHOOSE PRINT IN 3D · RULES (pure) =================
   Turns the answers of a print order form (printforms.js) into a thing to draw: a booklet of that size, with that many
   pages, that paper, that binding and finishing. The questions stay the editor's own: this file only recognises them.
   Used by printbuilder.js (the form), papersizesite.js (sizes) and relatedsite.js (materials); drawn by print3d.js.
   Tested in tests/printvisual.test.ts.

   product.v3 = { kind, cover, inside, color, name }   kind '' = worked out from its questions, 'off' = tick boxes only
   group.shows / option.shows = what a question or a choice changes on the 3D object ('' = worked out, 'none' = nothing)
   A look = { kind, w, h (cm), pages, paper, cover, bind, fold, finish:[], shape, sides, pockets, slot, window, supply, qty } */
import { A_SIZES, B_SIZES, ENVELOPE_SIZES } from './papersizes';
import { ASK, OWN, shownGroups } from './printforms';

const T2 = (en, ar) => ({ en, ar });
const words = (v) => (v && typeof v === 'object' ? (v.en || '') + ' ' + (v.ar || '') : String(v ?? '')).toLowerCase();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const V_KINDS = [['', 'Automatic (from its questions)'], ['booklet', 'Booklet or book'], ['fold', 'Folded sheet'], ['card', 'Card, flyer or single sheet'], ['folder', 'Presentation folder'], ['envelope', 'Envelope'],
  ['sticker', 'Sticker'], ['sign', 'Poster or large print (beside a person)'], ['off', 'No 3D for this product']];
/** What a question can change on the object. */
export const V_ROLES = [['', 'Automatic'], ['size', 'Its size'], ['pages', 'Number of pages'], ['paper', 'Paper or material'], ['cover', 'Its cover'], ['bind', 'Binding'], ['fold', 'Fold'], ['finish', 'Finishing'], ['sides', 'Printed sides'],
  ['colour', 'Colour or black and white'], ['shape', 'Shape'], ['pockets', 'Pockets'], ['slot', 'Card slot'], ['window', 'Envelope window'], ['supply', 'How it is supplied'], ['none', 'Nothing']];

/* What each choice can look like: [value, studio name, words that give it away (English and Arabic), a line for visitors]. The first match wins. */
const V = {
  paper: [
    ['sticker', 'Sticker paper', /sticker|استيكر/, T2('Sticks to clean, smooth surfaces.', 'يلتصق بالأسطح النظيفة الملساء.')],
    ['vinyl', 'Sticker vinyl', /vinyl|فينيل/, T2('A strong, plastic sticker.', 'لاصق بلاستيكي قوي.')],
    ['mesh', 'Mesh', /mesh|شبك|ميش/, T2('Small holes let the wind through.', 'ثقوب صغيرة تسمح بمرور الهواء.')],
    ['banner', 'Banner', /banner|flex|بانر|فليكس/, T2('Flexible, rolls up, hangs easily.', 'مرن وسهل اللف والتعليق.')],
    ['canvas', 'Canvas', /canvas|كانفاس|قماش/, T2('Woven, like a painting.', 'منسوج مثل اللوحات الفنية.')],
    ['foam', 'Foam board', /foam|فوم/, T2('Light and stiff, stands flat.', 'خفيف وصلب ومستوٍ.')],
    ['acrylic', 'Acrylic', /acrylic|plexi|أكريليك|اكريليك/, T2('Clear and shiny, like glass.', 'شفاف ولامع مثل الزجاج.')],
    ['kraft', 'Kraft (brown)', /kraft|كرافت/, T2('Brown and natural. Dark inks look best.', 'بني وطبيعي. الأحبار الداكنة أجمل عليه.')],
    ['duplex', 'Duplex (grey back)', /duplex|دوبلكس/, T2('White front, grey back.', 'وجه أبيض وظهر رمادي.')],
    ['news', 'Newsprint', /news|جرائد|صحف/, T2('Light and slightly grey, like a newspaper.', 'خفيف ومائل للرمادي مثل الجريدة.')],
    ['ivory', 'White card', /ivory|bristol|\bcard\b|آيفوري|ايفوري|بريستول/, T2('Stiff, thick card.', 'كرتون سميك ومتماسك.')],
    ['board', 'Thick board', /board|كرتون/, T2('Thick and rigid.', 'سميك وصلب.')],
    ['offset', 'Uncoated', /offset|uncoated|writing|أوفست|اوفست|ورق طبع/, T2('Like office paper. Easy to write on.', 'مثل ورق المكاتب. تسهل الكتابة عليه.')],
    ['gloss', 'Gloss', /gloss|لامع/, T2('Shiny. Colours look strong.', 'لامع. الألوان تبدو قوية.')],
    ['matte', 'Matte', /matt?e?\b|silk|مط/, T2('Smooth, without glare. Easy to read.', 'ناعم دون انعكاس. مريح للقراءة.')]],
  cover: [['same', 'Same paper as inside', /same|نفس/, T2('Light and bends easily.', 'خفيف وسهل الثني.')], ['thick', 'Thicker cover', /thick|heav|أسمك|سميك/, T2('A stiffer cover that protects the pages.', 'غلاف أقوى يحمي الصفحات.')]],
  bind: [
    ['staple', 'Stapled', /stapl|stitch|تدبيس|دبوس/, T2('Two staples in the fold.', 'دبوسان عند الطية.')],
    ['hard', 'Hard cover', /hard|صلب|مقوى/, T2('A stiff cover, like a real book.', 'غلاف صلب مثل الكتب.')],
    ['wire', 'Wire', /wire|spiral|coil|سلك|سبيرال/, T2('Opens all the way and lies flat.', 'يُفتح بالكامل ويبقى مستوياً.')],
    ['glue', 'Glued spine', /glu|perfect|غراء|لصق/, T2('A flat spine, like a paperback.', 'كعب مستوٍ مثل الكتب الورقية.')]],
  fold: [
    ['z', 'Z fold', /\bz\b|zig|زجزاج|طية z/, T2('Opens like a zigzag.', 'يُفتح بشكل متعرج.')],
    ['gate', 'Gate fold', /gate|door|بوابة|باب/, T2('Opens in the middle, like two doors.', 'يُفتح من المنتصف مثل بابين.')],
    ['tri', 'Folded in three', /three|tri|ثلاث/, T2('Six narrow panels, fits an envelope.', 'ستة أوجه ضيقة تناسب الظرف.')],
    ['half', 'Folded once', /once|half|واحدة|نصف/, T2('Four pages, opens like a card.', 'أربعة أوجه، يُفتح مثل البطاقة.')]],
  finish: [
    ['eyelets', 'Metal eyelets', /eyelet|grommet|عيون|حلقات/, T2('Metal rings to hang or tie it.', 'حلقات معدنية للتعليق أو الربط.')],
    ['round', 'Rounded corners', /round|دائري|مدور/, T2('Soft corners that don\'t bend.', 'زوايا ناعمة لا تنثني.')],
    ['uv', 'Spot UV', /\buv\b|يو في/, T2('Shiny only where you choose.', 'لمعان في الأجزاء التي تختارها فقط.')],
    ['silver', 'Silver foil', /silver|فضي/, T2('Real metal shine, in silver.', 'لمعان معدني حقيقي باللون الفضي.')],
    ['foil', 'Foil', /foil|gold|فويل|ذهبي|بصمة/, T2('Real metal shine, such as gold.', 'لمعان معدني حقيقي مثل الذهبي.')],
    ['emboss', 'Embossing', /emboss|بارز/, T2('Raised, so you can feel it.', 'بارزة يمكنك لمسها.')],
    ['glam', 'Gloss lamination', /gloss|لامع/, T2('A clear, shiny film over the print.', 'طبقة شفافة لامعة فوق الطباعة.')],
    ['mlam', 'Matte lamination', /matt?e?\b|soft|مط/, T2('A soft film without shine.', 'طبقة ناعمة دون لمعان.')]],
  sides: [['s2', 'Two sides', /two|both|وجهان|وجهين/, null], ['s1', 'One side', /one|single|واحد/, null]],
  colour: [['bw', 'Black and white', /black|أسود/, null], ['colour', 'Full colour', /colou?r|ألوان/, null]],
  shape: [['cut', 'Cut to shape', /cut|custom|قص|حسب الشكل/, T2('Follows the outline of your design.', 'يتبع حدود تصميمك.')], ['round', 'Round', /round|circle|دائر/, null], ['square', 'Square', /square|مربع/, null], ['rect', 'Rectangle', /rect|مستطيل/, null]],
  pockets: [['two', 'Two pockets', /two|جيبان|جيبين/, null], ['one', 'One pocket', /one|واحد/, null]],
  slot: [['card', 'Business card slot', /card|بطاقة/, null]],
  window: [['no', 'Without window', /without|\bno\b|بدون/, null], ['yes', 'With window', /with|window|بنافذة/, null]],
  supply: [['pads', 'Glued pads', /pad|دفاتر/, null], ['rolls', 'On rolls', /roll|رول/, null], ['sheets', 'On sheets', /sheet|أفرخ/, null], ['single', 'One by one', /one by one|loose|single|قطعة|منفصلة/, null]],
};
/** The looks a choice of this kind can have, for the studio: [[value, name]]. */
export const looksOf = (role) => (V[role] ? [['', 'Automatic'], ...V[role].map(([v, n]) => [v, n]), ['none', 'Nothing']] : []);

const BY_ID = { size: 'size', sides: 'sides', paper: 'paper', finish: 'finish', fold: 'fold', pages: 'pages', cover: 'cover', bind: 'bind', colour: 'colour', pockets: 'pockets', slot: 'slot', window: 'window', shape: 'shape', supply: 'supply' };
const BY_WORD = [['bind', /bind|تجليد/], ['pages', /number of pages|^pages|عدد الصفحات/], ['cover', /^cover$|^الغلاف$/], ['finish', /finish|laminat|تشطيب|سلوفان/], ['fold', /\bfold|طي/], ['size', /size|dimension|مقاس/], ['paper', /paper|material|stock|ورق|خامة/], ['sides', /sides?\b|أوجه/], ['shape', /shape|الشكل/], ['window', /window|نافذة/]];
/** Which part of the object a question is about ('' = none). */
export function roleOf(g) {
  if (!g) return ''; if (g.shows) return g.shows === 'none' ? '' : g.shows;
  const w = words(g.label), all = (g.options || []).map((o) => words(o.label)).join(' ');
  if (g.id === 'finish' && !(g.options || []).some((o) => valueOf('finish', o))) return /pad|دفاتر/.test(all) ? 'supply' : ''; // "Supplied as", "Closing"
  return BY_ID[g.id] || (BY_WORD.find(([, re]) => re.test(w.trim())) || [''])[0];
}
/** What one choice looks like, inside its question ('' = nothing to show). A size gives { w, h }, pages a number. */
export function valueOf(role, o) {
  if (!o) return ''; if (o.shows && o.shows !== 'none') return o.shows; if (o.shows === 'none') return '';
  if (role === 'size') return parseSize(o.label) || '';
  if (role === 'pages') { const m = words(o.label).match(/\d+/); return m ? clamp(+m[0] + (/more|أكثر|\+/.test(words(o.label)) ? 16 : 0), 1, 400) : ''; }
  const list = V[role]; if (!list) return '';
  if (role === 'cover') { const c = list.find((x) => x[0] === o.id || x[2].test(words(o.label))); return c ? c[0] : valueOf('paper', o); }
  const own = list.find((x) => x[0] === o.id); if (own) return own[0];
  const w = words(o.label), hit = list.find((x) => x[2].test(w)); return hit ? hit[0] : '';
}
/** The line under a choice: the editor's own, else a plain one for that look. */
export function helpOf(role, o) { if (o && words(o.help).trim()) return o.help; const v = valueOf(role, o), r = role === 'cover' && !['same', 'thick'].includes(v) ? 'paper' : role; return ((V[r] || []).find((x) => x[0] === v) || [])[3] || ''; }

const NAMED = [...A_SIZES, ...B_SIZES, ...ENVELOPE_SIZES];
/** "A4 (21 × 29.7 cm)", "9 x 5 سم", "3 × 2 m" or just "A5" → { w, h } in cm, or null. */
export function parseSize(label) {
  const t = words(label).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/(\d)[,٫](\d)/g, '$1.$2');
  const m = t.match(/(\d+(?:\.\d+)?)\s*(?:cm|mm|m|سم|مم|متر|م)?\s*[×x*]\s*(\d+(?:\.\d+)?)\s*(cm|mm|m\b|سم|مم|متر|م(?![ء-ي]))?/);
  if (m) { const k = /^(mm|مم)$/.test(m[3] || '') ? 0.1 : /^(m|متر|م)$/.test(m[3] || '') ? 100 : 1, w = +m[1] * k, h = +m[2] * k; return w > 0 && h > 0 ? { w: Math.round(w * 100) / 100, h: Math.round(h * 100) / 100 } : null; }
  const n = t.match(/\b([abc]\d|dl)\b/); const s = n && NAMED.find((x) => x.name.toLowerCase() === n[1]); return s ? { w: s.w, h: s.h } : null;
}
/** A typed size as it is written in the request. */
export const sizeWords = (w, h, cm = 'cm') => w + ' × ' + h + ' ' + cm;
/** The lengths a visitor can set for a print made to measure: [smallest, largest, step, first width, first height]. */
export const RANGE = { sign: [30, 1200, 5, 300, 150], sticker: [2, 60, 0.5, 10, 10] };

/** What a product is, worked out from its questions. '' = nothing to draw. */
export function kindOf(p) {
  const own = p && p.v3 && p.v3.kind; if (own) return own === 'off' ? '' : own;
  const gs = shownGroups(p || {}), roles = gs.map(roleOf), name = String((p && p.id) || '') + ' ' + words(p && p.title);
  if (roles.includes('bind')) return 'booklet';
  if (roles.includes('fold')) return 'fold';
  if (roles.includes('pockets') || /folder|ملفات/.test(name)) return 'folder';
  if (roles.includes('window') || /envelope|ظرف|أظرف/.test(name)) return 'envelope';
  if (roles.includes('shape') || /sticker|استيكر/.test(name)) return 'sticker';
  if (/poster|banner|large|sign|بوستر|بانر|لافت|لوحات/.test(name)) return 'sign';
  if (roles.includes('pages')) return 'booklet';
  const size = gs.find((g) => roleOf(g) === 'size'); return size && (size.options || []).some((o) => valueOf('size', o)) ? 'card' : '';
}

const DEF = { booklet: [21, 29.7], fold: [29.7, 21], card: [9, 5], folder: [22, 31], envelope: [22, 11], sticker: [10, 10], sign: [300, 150] };
/** Which way round the size lies on the object. */
export function turnSize(kind, s) { const a = Math.min(s.w, s.h), b = Math.max(s.w, s.h); return kind === 'fold' || kind === 'envelope' ? { w: b, h: a } : { w: s.w, h: s.h }; }
/** What stands there for these answers; what isn't answered yet shows as the first choice of its question (finishing: none). */
export function lookOf(p, job) {
  const kind = kindOf(p), picks = (job && job.picks) || {}, L = { kind, w: 0, h: 0, pages: 16, paper: '', cover: 'thick', bind: '', fold: '', finish: [], shape: '', sides: '', pockets: '', slot: '', window: '', supply: '', colour: '', qty: job && +job.qty > 0 ? Math.round(+job.qty) : (job && parseInt(String(job.other || '').replace(/[^\d]/g, ''), 10)) || 0 };
  shownGroups(p || {}).forEach((g) => {
    const role = roleOf(g), v = picks[g.id]; if (!role) return;
    if (g.kind === 'number') { if (role === 'pages' && +v > 0) L.pages = clamp(Math.round(+v), 1, 400); return; }
    if (g.kind === 'text') { if (role === 'size') { const s = parseSize(v); if (s) Object.assign(L, s); } return; }
    if (role === 'size' && Array.isArray(v) && v.includes(OWN)) { const s = parseSize((job.own || {})[g.id]); if (s) { Object.assign(L, s); return; } }
    const got = (Array.isArray(v) ? v : []).filter((id) => id !== ASK).map((id) => valueOf(role, (g.options || []).find((o) => o.id === id))).filter(Boolean);
    if (role === 'finish') { L.finish = [...new Set([...L.finish, ...got])]; return; }
    const x = got[0] || (role === 'slot' ? '' : (g.options || []).map((o) => valueOf(role, o)).find(Boolean)); if (!x) return;
    if (role === 'size') { const o = got[0] && (g.options || []).find((y) => (v || []).includes(y.id)), f = kind === 'folder' && /hold|يتسع/.test(words((o || (g.options || [])[0] || {}).label)); Object.assign(L, turnSize(kind, x)); if (f) { L.w += 1; L.h += 1.3; L.loose = true; } } // a folder that holds A4 is a little larger, by how much is not known: no measures on it
    else L[role] = x;
  });
  if (!(L.w > 0)) { const d = RANGE[kind] || [0, 0, 0, ...(DEF[kind] || [21, 29.7])]; L.w = d[3]; L.h = d[4]; }
  if (kind === 'booklet' && !L.bind) L.bind = 'staple'; if (kind === 'fold' && !L.fold) L.fold = 'half';
  if (!L.paper) L.paper = kind === 'sign' ? 'banner' : kind === 'sticker' ? 'sticker' : 'matte';
  return L;
}
/** The largest size a visitor can pick, so a smaller one really looks smaller. */
export function biggest(p) {
  const kind = kindOf(p), g = shownGroups(p || {}).find((x) => roleOf(x) === 'size'), all = ((g && g.options) || []).map((o) => valueOf('size', o)).filter((s) => s && s.w).map((s) => turnSize(kind, s));
  return all.length ? { w: Math.max(...all.map((s) => s.w)), h: Math.max(...all.map((s) => s.h)) } : null;
}

/* ---------- real measures of the drawing (cm; paper is drawn a little thicker than it is, or it would not be seen) ---------- */
export const leaves = (L) => Math.max(2, Math.ceil(L.pages / 2));
/** Thickness of the pages and of one cover. */
export function thick(L) {
  const each = L.paper === 'offset' ? 0.024 : 0.019;
  return { pages: clamp(leaves(L) * each, 0.08, 4), cover: L.bind === 'hard' ? 0.26 : L.cover === 'same' ? 0.03 : 0.06 };
}
const SHEET = { ivory: 0.07, board: 0.16, duplex: 0.07, kraft: 0.06, foam: 0.6, acrylic: 0.4, news: 0.012, vinyl: 0.02, sticker: 0.02 };
export const sheetThick = (paper) => SHEET[paper] || 0.03;
/** One finished piece, closed: { w, h, t } in cm. */
export function closed(L) {
  if (L.kind === 'booklet') { const t = thick(L); return { w: L.w, h: L.h, t: t.pages + 2 * t.cover }; }
  if (L.kind === 'fold') { const n = L.fold === 'half' || L.fold === 'gate' ? 2 : 3; return { w: L.w / n, h: L.h, t: 0.03 * n + 0.04 }; }
  if (L.kind === 'folder') return { w: L.w, h: L.h, t: 0.22 };
  return { w: L.w, h: L.h, t: L.kind === 'envelope' ? 0.06 : Math.max(0.03, sheetThick(L.paper)) };
}
/** A sheet of a material or a finish for the materials section: item.paper, else worked out from its name; null = nothing to draw. */
export function sampleOf(it) {
  const fin = V.finish.map((x) => x[0]), k = (it && it.paper) || valueOf('paper', { label: it && it.title }) || valueOf('finish', { label: it && it.title }); if (!k || !(STUFF[k] || fin.includes(k))) return null;
  const metal = fin.includes(k); const near = (STUFF[k] || {}).weave; return { kind: 'card', w: near ? 6 : 10.5, h: near ? 8.5 : 14.8, pages: 0, paper: metal ? 'matte' : k, finish: metal ? [k] : [], sides: 's1', shape: '', supply: '' };
}
/** Piles for a quantity: { piles, each (pieces in a full pile), last, high (cm), cols, rows }. Never more than 30 piles: they grow taller instead. */
export function pilesFor(L, qty) {
  const c = closed(L), n = Math.max(1, Math.round(qty) || 1), tall = Math.max(c.w, c.h) * 0.45; let each = Math.max(1, Math.floor(tall / c.t)); each = each >= 100 ? Math.floor(each / 50) * 50 : each >= 20 ? Math.floor(each / 10) * 10 : each;
  if (n / each > 30) each = Math.ceil(n / 30);
  const piles = Math.ceil(n / each), cols = Math.min(piles, Math.max(1, Math.ceil(Math.sqrt((piles * c.h) / c.w)))), rows = Math.ceil(piles / cols);
  return { piles, each, last: n - each * (piles - 1), high: Math.min(tall * 1.6, each * c.t), cols, rows };
}

/** How the object stands for each question: turn, roll and lean (degrees), open 0 to 1, fan (loose pages) 0 to 1, near (1 = all of it), at [x, y] = the part to look at (-1 to 1 of its size), big = keep the scale of the largest size. */
export function viewFor(kind, role, look = {}) {
  const base = { turn: -24, lean: 12, open: 0, fan: 0, near: 1, at: [0, 0], big: false, piles: false, back: false, roll: 0 };
  if (role === '_qty') return { ...base, turn: 0, roll: 24, lean: 56, piles: true };
  if (role === 'size') return kind === 'sign' ? { ...base, turn: -16, lean: 0, big: false } : { ...base, big: true, open: kind === 'fold' ? 1 : 0, turn: -18 };
  if (kind === 'booklet') {
    if (role === 'pages') return { ...base, turn: -34, lean: 38, open: 0.5, fan: 1, near: 0.7 };
    if (role === 'paper') return { ...base, turn: -14, lean: 46, open: 0.95 };
    if (role === 'colour') return { ...base, turn: -8, lean: 34, open: 0.95 };
    if (role === 'cover') return { ...base, turn: -30, lean: 24, open: 0.2 };
    if (role === 'bind' && look.bind === 'staple') return { ...base, turn: -20, lean: 42, near: 1.4, open: 0.93 };
    if (role === 'bind') return { ...base, turn: look.bind === 'wire' ? 38 : 62, lean: 22, near: 1.5, at: [-0.7, 0.2], open: look.bind === 'wire' ? 0.12 : 0.05 };
  }
  if (kind === 'fold') { if (role === 'fold') return { ...base, turn: -20, lean: 36, open: 0.6, near: 0.82 }; if (role === 'paper') return { ...base, turn: -14, lean: 40, open: 0.9 }; if (role === 'finish') return { ...base, open: 0.12, turn: -20, near: 1.1 }; return { ...base, open: 0.7, lean: 24 }; }
  if (kind === 'folder') { if (['pockets', 'slot', 'size'].includes(role)) return { ...base, open: 0.88, turn: -8, lean: 34 }; if (role === 'paper') return { ...base, open: 0.25 }; }
  if (kind === 'envelope') { if (role === 'window') return { ...base, turn: -14 }; if (role === 'supply' || role === 'finish') return { ...base, turn: 160 }; }
  if (kind === 'sign') return role === 'finish' || role === 'paper' ? { ...base, turn: -30, lean: 4, near: 1.12 } : { ...base, turn: -16, lean: 0 };
  if (role === 'sides') return { ...base, turn: -24, back: true };
  if (role === 'finish') return { ...base, turn: -20, lean: 26, near: 1.12 };
  if (role === 'paper') return { ...base, turn: -34, lean: 36, near: 1.2 };
  return base;
}
/** Paper as light sees it: base colour, how blurred its reflections are (0 mirror, 1 none), how strong they are, and its grain. */
export const STUFF = {
  gloss: { base: '#fbfbfa', rough: 0.07, shine: 0.42, grain: 0 }, matte: { base: '#f7f6f2', rough: 0.62, shine: 0.1, grain: 0.15 }, offset: { base: '#f6f3ea', rough: 1, shine: 0.02, grain: 0.7 },
  ivory: { base: '#fffdf6', rough: 0.5, shine: 0.1, grain: 0.2 }, board: { base: '#efe7d6', rough: 0.9, shine: 0.03, grain: 0.6 }, duplex: { base: '#fbfaf6', back: '#a19e97', rough: 0.35, shine: 0.16, grain: 0.2 },
  kraft: { base: '#bd9160', rough: 1, shine: 0.02, grain: 1 }, news: { base: '#d9d4c7', rough: 1, shine: 0, grain: 0.9 }, sticker: { base: '#ffffff', back: '#f3e3b0', rough: 0.2, shine: 0.28, grain: 0 }, vinyl: { base: '#ffffff', back: '#e9eef3', rough: 0.12, shine: 0.38, grain: 0 },
  banner: { base: '#fafafa', rough: 0.3, shine: 0.2, grain: 0, weave: 1 }, mesh: { base: '#f4f4f4', rough: 0.5, shine: 0.12, grain: 0, weave: 3 }, canvas: { base: '#f5f1e6', rough: 1, shine: 0.03, grain: 0.3, weave: 2 }, foam: { base: '#ffffff', rough: 0.6, shine: 0.08, grain: 0 }, acrylic: { base: '#ffffff', rough: 0.02, shine: 0.6, grain: 0 },
};
/** Paper with its lamination, if any. */
export function stuffOf(paper, finish = []) { const s = STUFF[paper] || STUFF.matte; return finish.includes('glam') ? { ...s, rough: 0.05, shine: 0.5, grain: 0 } : finish.includes('mlam') ? { ...s, rough: 0.7, shine: 0.13, grain: 0 } : s; }
