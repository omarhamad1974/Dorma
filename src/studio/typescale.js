/* ================= TYPE SCALE =================
   One body text size and one ratio give every title and text size on the site, so titles everywhere sit in a clear order:
   carousel and banner titles › section titles › service titles › card titles › sub-service titles › short paragraphs ›
   body text › text in cards and under services › captions and labels.
   - Design → Text and icons → Text → Title and text scale: cfg.theme.type.scale { preset, base, top, phone }.
     preset '' = off (the site keeps its designed sizes), else gentle 1.2 · balanced 1.25 · strong 1.33 · dramatic 1.5.
     base = body text size on computers (px). top = steps from body text to the biggest titles (Advanced).
     phone 'gentle' (default) = phones use a softer ratio so big titles don't overwhelm small screens; 'same' = same ratio.
   - Each level is a number of steps above (or below) body text: size = base × ratio^steps, fluid between phone and computer.
   - The site sets one CSS variable per level (--sc-<level>) and the class tsc on <html>; styles.css (TYPE SCALE) uses them.
     A page, modal, section, carousel or slide with its own size keeps working: its size multiplies the scale there.
     Those places are listed (customSizePlaces) with a Custom badge and "Back to scale" (backToScale).
   Pure: no DOM. Tested in tests/typescale.test.ts. */

export const PRESETS = [
  { id: 'gentle', label: 'Gentle', ratio: 1.2, hint: 'Calm, close sizes' },
  { id: 'balanced', label: 'Balanced', ratio: 1.25, hint: 'Clear order, nothing shouts' },
  { id: 'strong', label: 'Strong', ratio: 1.333, hint: 'Big titles, clear steps' },
  { id: 'dramatic', label: 'Dramatic', ratio: 1.5, hint: 'Very big titles, poster feel' },
];

/* steps above body text; the biggest titles use `top` (default 6) and the others follow from it */
export const LEVELS = [
  { id: 'hero', label: 'Carousel and banner titles', ar: 'عناوين الشرائح واللافتات', steps: null, max: 144, sample: { en: 'We print your brand', ar: 'نطبع علامتك التجارية' } },
  { id: 'section', label: 'Section titles', ar: 'عناوين الأقسام', steps: 4, max: 96, sample: { en: 'Our services', ar: 'خدماتنا' } },
  { id: 'service', label: 'Service titles', ar: 'عناوين الخدمات', steps: 2.5, max: 64, sample: { en: 'Print & Production', ar: 'الطباعة والإنتاج' } },
  { id: 'card', label: 'Card titles', ar: 'عناوين البطاقات', steps: 2, max: 56, sample: { en: 'Signage and display', ar: 'اللافتات والعرض' } },
  { id: 'subservice', label: 'Sub-service titles', ar: 'عناوين الخدمات الفرعية', steps: 1.25, max: 40, sample: { en: 'Roll-up banners', ar: 'لافتات رول أب' } },
  { id: 'lede', label: 'Short paragraphs under titles', ar: 'الفقرات القصيرة تحت العناوين', steps: 0.5, max: 28, sample: { en: 'From the first idea to the finished piece.', ar: 'من الفكرة الأولى إلى القطعة النهائية.' } },
  { id: 'body', label: 'Body text', ar: 'نص الصفحة', steps: 0, max: 24, sample: { en: 'Page text reads at this size.', ar: 'يُقرأ نص الصفحة بهذا الحجم.' } },
  { id: 'small', label: 'Text in cards and under services', ar: 'نص البطاقات وتحت الخدمات', steps: -0.5, max: 22, sample: { en: 'A short line under a card title.', ar: 'سطر قصير تحت عنوان البطاقة.' } },
  { id: 'caption', label: 'Captions and labels', ar: 'التسميات والتعليقات', steps: -1.25, max: 18, sample: { en: 'CAPTION · LABEL', ar: 'تسمية · تعليق' } },
];

export const SCALE_DEFAULTS = { preset: '', base: 17, top: 6, phone: 'gentle' };
const PHONE_BASE_MAX = 16, PHONE_SOFT = 0.6, MIN_PX = 10;
/* fluid between these screen widths (px): phone size at PHONE_W and below, computer size at DESK_W and above */
export const PHONE_W = 400, DESK_W = 1280;

const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

/** The scale settings with defaults filled in (never throws). */
export function scaleOf(cfg) {
  const ty = (cfg && cfg.theme && cfg.theme.type) || {};
  const s = ty.scale && typeof ty.scale === 'object' ? ty.scale : {};
  const preset = PRESETS.some((p) => p.id === s.preset) ? s.preset : '';
  return {
    preset,
    base: clampN(num(s.base, SCALE_DEFAULTS.base), 13, 22),
    top: clampN(num(s.top, SCALE_DEFAULTS.top), 4, 8),
    phone: s.phone === 'same' ? 'same' : 'gentle',
  };
}
/** Is the scale switched on? */
export const scaleOn = (cfg) => !!scaleOf(cfg).preset;
export const ratioOf = (preset) => (PRESETS.find((p) => p.id === preset) || {}).ratio || 1;
/** Phones: a softer ratio (part of the way back to 1) unless "same" is chosen. */
export const phoneRatio = (r, phone = 'gentle') => (phone === 'same' ? r : 1 + (r - 1) * PHONE_SOFT);
const stepsOf = (lv, top) => (lv.steps == null ? top : lv.steps);

/**
 * Sizes in px for every level.
 * @returns {{ id: string, label: string, desk: number, phone: number }[]}  in order, biggest first
 */
export function scaleSizes(scale) {
  const s = { ...SCALE_DEFAULTS, ...(scale || {}) };
  const r = ratioOf(s.preset) === 1 ? ratioOf('balanced') : ratioOf(s.preset);
  const pr = phoneRatio(r, s.phone), pb = Math.min(s.base, PHONE_BASE_MAX);
  return LEVELS.map((lv) => {
    const st = stepsOf(lv, s.top);
    const desk = clampN(s.base * r ** st, MIN_PX, lv.max);
    const phone = clampN(pb * pr ** st, MIN_PX, Math.min(lv.max, desk));
    return { id: lv.id, label: lv.label, desk: round(desk, 1), phone: round(phone, 1) };
  });
}

/** A CSS size that is `phone` px on small screens, `desk` px on wide ones, and grows evenly between. */
export function fluid(phone, desk) {
  if (Math.abs(desk - phone) < 0.05) return round(desk / 16, 4) + 'rem';
  const slope = (desk - phone) / (DESK_W - PHONE_W); // px per px of screen width
  const icept = phone - slope * PHONE_W;
  const lo = Math.min(phone, desk), hi = Math.max(phone, desk);
  return `clamp(${round(lo / 16, 4)}rem, ${round(icept / 16, 4)}rem + ${round(slope * 100, 4)}vw, ${round(hi / 16, 4)}rem)`;
}

/** CSS variables for the site root: one per level, or null values when the scale is off (the designed sizes stay). */
export function scaleVars(cfg) {
  const s = scaleOf(cfg), out = {};
  if (!s.preset) { LEVELS.forEach((lv) => { out['--sc-' + lv.id] = null; }); return out; }
  scaleSizes(s).forEach((x) => { out['--sc-' + x.id] = fluid(x.phone, x.desk); });
  return out;
}

/* ---------- places with their own size ----------
   [holder key, size key, label] — the holder box must be switched to Custom (custom: true) for the size to count. */
const SECTION_SIZES = [['style', 'titleSize', 'Title size'], ['style', 'subSize', 'Short paragraph size'], ['style', 'bodySize', 'Body text size'],
  ['', 'groupTitleSize', 'Services group title size'], ['', 'itemTitleSize', 'Item title size'], ['', 'itemTextSize', 'Item description size']];
const CAROUSEL_SIZES = [['look', 'titleSize', 'Slide title size']];
const PAGE_SIZES = [['text', 'headingSize', 'Heading size'], ['text', 'subSize', 'Short paragraph size'], ['text', 'bodySize', 'Body text size'], ['text', 'labelSize', 'Small line and label size']];
const MODAL_SIZES = [['look', 'titleSize', 'Heading size'], ['look', 'subSize', 'Short paragraph size'], ['look', 'bodySize', 'Body text size'], ['look', 'labelSize', 'Small line and label size'],
  ['', 'groupTitleSize', 'Services group title size'], ['', 'itemTitleSize', 'Item title size'], ['', 'itemTextSize', 'Item description size']];
/* Design-wide size multipliers that the scale takes the place of while it is on */
export const GLOBAL_SIZES = [
  ['theme.type.titleSize', 'Carousel and hero title size'], ['theme.type.headingSize', 'Section title size'], ['theme.modals.titleSize', 'Pop-up title size'],
  ['theme.type.subSize', 'Short paragraph size'], ['theme.type.bodySize', 'Body text size'], ['theme.type.labelSize', 'Small line and label size'],
  ['motion.deco.groupTitleSize', 'Services group title size'], ['motion.deco.itemTitleSize', 'Item title size'], ['motion.deco.itemTextSize', 'Item description size'],
];
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const setNum = (v) => v !== '' && v != null && !isNaN(+v);
const P = (v) => (isObj(v) ? v.en || v.ar || '' : v == null ? '' : String(v)).replace(/<[^>]*>/g, '').trim();

function ownSizes(o, rules) {
  if (!isObj(o)) return [];
  return rules.filter(([box, key]) => {
    if (!box) return setNum(o[key]);
    const b = o[box];
    return isObj(b) && b.custom && setNum(b[key]);
  }).map(([box, key, label]) => ({ key: box ? box + '.' + key : key, label, value: +(box ? o[box][key] : o[key]) }));
}
const sectionRules = (s) => (s && s.type === 'heroCarousel' ? [...CAROUSEL_SIZES, ...SECTION_SIZES.filter(([b]) => !b)] : SECTION_SIZES);
const secName = (s, i) => P(s && s.name) || P(s && s.title) || (s && s.type ? s.type + ' section' : 'Section ' + (i + 1));

/**
 * Every place with its own title or text size.
 * @returns {{ kind: 'page'|'modal'|'section'|'slide', id: string, where: string, label: string, sizes: {key,label,value}[], ref: object }[]}
 *   where: the page or pop-up it is on (for sections and slides); ref: the object holding the sizes.
 */
export function customSizePlaces(cfg) {
  const out = [];
  const scanSections = (list, where, holderKind, holderId) => (list || []).forEach((s, i) => {
    if (!isObj(s) || s.type === 'block') return;
    const sizes = ownSizes(s, sectionRules(s));
    if (sizes.length) out.push({ kind: 'section', id: s.id || String(i), where, holderKind, holderId, label: secName(s, i), sizes, ref: s });
    if (s.type === 'heroCarousel') (s.slides || []).forEach((sl, k) => {
      const sz = ownSizes(sl, CAROUSEL_SIZES);
      if (sz.length) out.push({ kind: 'slide', id: (s.id || String(i)) + ':' + k, where, holderKind, holderId, label: secName(s, i) + ' · slide ' + (k + 1) + (P(sl.title) ? ' (' + P(sl.title).slice(0, 40) + ')' : ''), sizes: sz, ref: sl });
    });
  });
  ((cfg && cfg.pages) || []).forEach((p) => {
    if (!isObj(p)) return;
    const name = P(p.title) || P(p.label) || p.id || 'Page';
    const sizes = ownSizes(p, PAGE_SIZES);
    if (sizes.length) out.push({ kind: 'page', id: p.id, where: '', label: name, sizes, ref: p });
    scanSections(p.sections, name, 'page', p.id);
  });
  ((cfg && cfg.modals) || []).forEach((m) => {
    if (!isObj(m)) return;
    const name = (P(m.title) || P(m.name) || m.id || 'Pop-up');
    const sizes = ownSizes(m, MODAL_SIZES);
    if (sizes.length) out.push({ kind: 'modal', id: m.id, where: '', label: name, sizes, ref: m });
    scanSections(m.sections, name + ' (pop-up)', 'modal', m.id);
  });
  return out;
}

/** Design-wide size multipliers that are not 1 (the scale replaces them while it is on). */
export function globalSizesSet(cfg) {
  const get = (path) => path.split('.').reduce((a, k) => (a && typeof a === 'object' ? a[k] : undefined), cfg || {});
  return GLOBAL_SIZES.filter(([path]) => { const v = get(path); return setNum(v) && +v !== 1; }).map(([path, label]) => ({ path, label, value: +get(path) }));
}

/** "Back to scale": clears the own sizes of one place (from customSizePlaces). A Custom box left empty follows the site again. Returns how many sizes were cleared. */
export function backToScale(place) {
  const o = place && place.ref;
  if (!isObj(o)) return 0;
  let n = 0;
  (place.sizes || []).forEach(({ key }) => {
    const [box, k] = key.includes('.') ? key.split('.') : ['', key];
    if (!box) { if (key in o) { o[key] = ''; n++; } return; }
    const b = o[box]; if (!isObj(b)) return;
    delete b[k]; n++;
    const left = Object.keys(b).some((x) => x !== 'custom' && b[x] !== '' && b[x] != null && b[x] !== false && !(isObj(b[x]) && !Object.keys(b[x]).length));
    if (!left) b.custom = false;
  });
  return n;
}
/** Every place back on the scale. Returns { places, sizes }. */
export function allBackToScale(cfg) {
  const list = customSizePlaces(cfg);
  let sizes = 0;
  list.forEach((p) => { sizes += backToScale(p); });
  return { places: list.length, sizes };
}

/** Item look (itemlook.js itemTextLook) reads Design's item sizes; while the scale is on those give way to it. */
export function decoForScale(cfg, deco) {
  if (!scaleOn(cfg) || !isObj(deco)) return deco;
  return { ...deco, groupTitleSize: '', itemTitleSize: '', itemTextSize: '' };
}
/** The own sizes of one page, pop-up, section or slide, shaped like a customSizePlaces entry (for a badge beside its fields). */
export function placeFor(o, kind) {
  const rules = kind === 'page' ? PAGE_SIZES : kind === 'modal' ? MODAL_SIZES : kind === 'slide' ? CAROUSEL_SIZES : sectionRules(o);
  return { kind, id: (o && o.id) || '', label: '', sizes: ownSizes(o, rules), ref: o };
}
