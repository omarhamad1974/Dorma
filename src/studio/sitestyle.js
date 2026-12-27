/* ================= SITE STYLE OR CUSTOM =================
   For a section, a page, a modal or one item in a section:
   - lookStatus(): does it follow the site style (Design), or does it use its own look, and how much of it?
   - ownLook(): every own look setting it has, each with the Design setting it takes the place of.
   - makeDefault(): "Make this the site default": copies the picked own settings into Design, so every place that
     follows the site style gets them, then this place follows Design again (its own copies are cleared).
   - resetLook(): "Reset to site style": clears every own look setting (colours, sizes, fonts, icons, heading style,
     animation, picture effects, background effect, edge shapes). Words, pictures, buttons, labels and timing are never touched.
   - resetAll(): the same for every page, modal and section on the site.
   Target: { kind: 'section', sec } | { kind: 'page', page } | { kind: 'modal', modal } | { kind: 'item', sec, item }.
   Pure: no DOM, no studio imports. Tested in tests/sitestyle.test.ts. */

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const set = (v) => v !== undefined && v !== null && v !== '' && v !== 'default';
const hexOk = (v) => typeof v === 'string' && /^#[\da-f]{3,8}$/i.test(v);
const P = (v) => (isObj(v) ? v.en || v.ar || '' : v == null ? '' : String(v)).replace(/<[^>]*>/g, '').trim();
const copy = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);

/** Reads "a.b.c" from an object. */
export function getPath(o, path) { return path.split('.').reduce((a, k) => (a && typeof a === 'object' ? a[k] : undefined), o); }
function putPath(o, path, v) {
  const ks = path.split('.'), last = ks.pop();
  let a = o; ks.forEach((k) => { if (!isObj(a[k])) a[k] = {}; a = a[k]; });
  a[last] = v;
}

/* Each rule: [own key (path on the holder), Design setting it replaces, label, how to show it, option list name].
   how: color · num · text · bool · opt (a choice; the panel turns it into words with the option list) · obj */
const TEXT_RULES = (box) => [
  [box + '.heading', 'theme.heading', 'Headings and titles colour', 'color'],
  [box + '.sub', 'theme.type.subColor', 'Small line colour', 'color'],
  [box + '.text', 'theme.type.textColor', 'Paragraph text colour', 'color'],
  [box + '.icon', 'theme.iconColor', 'Icon colour', 'color'],
];
const SECTION_STYLE = [
  ['style.title', 'theme.heading', 'Title colour', 'color'],
  ['style.sub', 'theme.type.subColor', 'Small line colour', 'color'],
  ['style.text', 'theme.type.textColor', 'Text colour', 'color'],
  ['style.icon', 'theme.iconColor', 'Icon colour', 'color'],
  ['style.accent', 'theme.accent', 'Accent colour', 'color'],
  ['style.bg', 'theme.sections.bg', 'Section background colour', 'color'],
  ['style.bgAlpha', 'theme.sections.bgAlpha', 'Section background strength', 'num'],
  ['style.titleSize', 'theme.type.headingSize', 'Title size', 'num'],
  ['style.subSize', 'theme.type.subSize', 'Short paragraph size', 'num'],
  ['style.bodySize', 'theme.type.bodySize', 'Body text size', 'num'],
  ['style.titleFont', 'theme.type.headingFont', 'Title font', 'text'],
  ['style.titleWeight', 'theme.type.headingWeight', 'Title weight', 'opt', 'weights'],
  ['style.pad', 'theme.sections.pad', 'Spacing above and below', 'opt', 'pads'],
  ['style.padPhone', 'theme.sections.padPhone', 'Spacing on phones', 'opt', 'padsPhone'],
  ['style.padTop', 'theme.sections.padTop', 'Space above', 'opt', 'padSides'],
  ['style.padBottom', 'theme.sections.padBottom', 'Space below', 'opt', 'padSides'],
  ['style.width', 'theme.sections.width', 'Width on computers', 'opt', 'secWidths'],
];
const CAROUSEL_LOOK = [
  ['look.title', 'theme.slide.title', 'Slide title colour', 'color'],
  ['look.text', 'theme.slide.text', 'Slide text colour', 'color'],
  ['look.accent', 'theme.slide.accent', 'Slide accent', 'color'],
  ['look.headerText', 'theme.slide.headerText', 'Header text over slides', 'color'],
  ['look.intensity', 'theme.slide.intensity', 'Slide colour filter strength', 'num'],
  ['look.titleFont', 'theme.type.titleFont', 'Slide title font', 'text'],
  ['look.titleSize', 'theme.type.titleSize', 'Slide title size', 'num'],
  ['look.titleWeight', 'theme.type.titleWeight', 'Slide title weight', 'opt', 'weights'],
  ['look.overlay', 'theme.slide.overlay', 'Slide colour filter', 'obj'],
];
const DECO = 'motion.deco.';
const SECTION_DECO = [
  ['headIconColor', 'theme.iconColor', 'Icon colour (title, items and flows)', 'color'],
  ['headIconPos', DECO + 'iconPos', 'Icon place by the title', 'opt', 'iconPos'],
  ['headIconSize', DECO + 'iconSize', 'Icon size by the title', 'num'],
  ['headIconPhone', DECO + 'iconPhone', 'Icon size on phones', 'num'],
  ['headIconAnim', DECO + 'iconAnim', 'Icon animation', 'opt', 'iconAnim'],
  ['itemIconColor', DECO + 'itemIconColor', 'Item icon colour', 'color'],
  ['itemIconSize', DECO + 'itemIconSize', 'Item icon size', 'num'],
  ['itemIconPhone', DECO + 'itemIconPhone', 'Item icon size on phones', 'num'],
  ['itemIconPos', DECO + 'itemIconPos', 'Item icon place', 'opt', 'itemIconPos'],
  ['itemTitleColor', DECO + 'itemTitleColor', 'Item title colour', 'color'],
  ['itemTitleSize', DECO + 'itemTitleSize', 'Item title size', 'num'],
  ['itemTextSize', DECO + 'itemTextSize', 'Item description size', 'num'],
  ['itemImagePos', DECO + 'itemImagePos', 'Item picture place', 'opt', 'itemImagePos'],
  ['itemImageSize', DECO + 'itemImageSize', 'Item picture size (px)', 'num'],
  ['itemImagePhone', DECO + 'itemImagePhone', 'Item picture size on phones (px)', 'num'],
  ['itemImageShade', DECO + 'itemImageShade', 'Shade over item background pictures', 'num'],
  ['headStyle', DECO + 'headStyle', 'Heading style', 'opt', 'headStyles'],
  ['headIn', DECO + 'headIn', 'Heading entrance', 'opt', 'headIn'],
  ['cardHover', DECO + 'cardHover', 'Card hover', 'opt', 'cardHover'],
  ['cardDesc', DECO + 'cardDesc', 'Short descriptions on cards', 'opt', 'cardDesc'],
  ['cardLook', DECO + 'cardLook', 'Card look', 'opt', 'cardLook'],
  ['btnLook', DECO + 'btnLook', 'Button look', 'opt', 'btnLook'],
  ['cardRound', DECO + 'cardRound', 'Card corners', 'opt', 'cardRound'],
  ['cardSpace', DECO + 'cardSpace', 'Card padding', 'opt', 'cardSpace'],
  ['cardSpacePhone', DECO + 'cardSpacePhone', 'Card padding on phones', 'opt', 'cardSpacePhone'],
  ['anim.in', 'motion.sectionFx.in', 'Entrance as it scrolls in', 'opt', 'sectionIn'],
  ['anim.out', 'motion.sectionFx.out', 'Exit as it leaves', 'opt', 'sectionOut'],
  ['anim.duration', 'motion.sectionFx.duration', 'Entrance and exit duration (s)', 'num'],
  ['imgfx.reveal', 'motion.imageFx.reveal', 'Picture reveal', 'opt', 'imageReveal'],
  ['imgfx.dir', 'motion.imageFx.dir', 'Picture reveal direction', 'text'],
  ['imgfx.duration', 'motion.imageFx.duration', 'Picture reveal duration (s)', 'num'],
  ['imgfx.color', 'motion.imageFx.color', 'Picture reveal colour', 'color'],
  ['imgfx.shape', 'motion.imageFx.shape', 'Picture shape', 'opt', 'imageShape'],
  ['imgfx.hover', 'motion.imageFx.hover', 'Picture hover', 'opt', 'imageHover'],
  ['imgfx.feather', 'motion.imageFx.feather', 'Picture soft edges', 'opt', 'featherStyles'],
  ['imgfx.featherSize', 'motion.imageFx.featherSize', 'Picture soft edges amount', 'num'],
  ['bgfx', 'theme.sections.bgfx', 'Background effect', 'obj'],
  ['edgeTop', 'theme.sections.edgeTop', 'Top edge shape', 'opt', 'edgeShapes'],
  ['edgeBottom', 'theme.sections.edgeBottom', 'Bottom edge shape', 'opt', 'edgeShapes'],
  ['edgeSize', 'theme.sections.edgeSize', 'Edge shape height (px)', 'num'],
  ['edgeFlip', 'theme.sections.edgeFlip', 'Edge shape mirrored', 'bool'],
];
const PAGE_RULES = [
  ...TEXT_RULES('text'),
  ['text.headingSize', 'theme.type.headingSize', 'Heading size', 'num'],
  ['text.subSize', 'theme.type.subSize', 'Short paragraph size', 'num'],
  ['text.bodySize', 'theme.type.bodySize', 'Body text size', 'num'],
  ['text.labelSize', 'theme.type.labelSize', 'Small line and label size', 'num'],
  ['text.headingFont', 'theme.type.headingFont', 'Heading font', 'text'],
  ['text.bodyFont', 'theme.body', 'Body font', 'text'],
  ['header.bg', 'theme.header.bg', 'Header background', 'color'],
  ['header.bgAlpha', 'theme.header.bgAlpha', 'Header background strength', 'num'],
  ['header.text', 'theme.header.text', 'Header logo and text', 'color'],
  ['header.link', 'theme.header.link', 'Header menu links', 'color'],
  ['header.accent', 'theme.header.accent', 'Header current page underline', 'color'],
];
const MODAL_RULES = [
  ...TEXT_RULES('look'),
  ['look.titleSize', 'theme.modals.titleSize', 'Heading size', 'num'],
  ['look.subSize', 'theme.type.subSize', 'Short paragraph size', 'num'],
  ['look.bodySize', 'theme.type.bodySize', 'Body text size', 'num'],
  ['look.labelSize', 'theme.type.labelSize', 'Small line and label size', 'num'],
  ['look.titleFont', 'theme.type.headingFont', 'Heading font', 'text'],
  ['look.bodyFont', 'theme.body', 'Body font', 'text'],
  ['look.width', 'theme.modals.width', 'Pop-up width (px)', 'num'],
  ['look.bg', 'theme.modals.bg', 'Pop-up panel colour', 'color'],
  ['look.bgAlpha', 'theme.modals.bgAlpha', 'Pop-up panel strength', 'num'],
  ['look.blur', 'theme.modals.blur', 'Blur behind (px)', 'num'],
  ['look.dim', 'theme.modals.dim', 'Page brightness behind', 'num'],
  ['look.corners', 'theme.modals.corners', 'Corner marks', 'bool'],
  ['look.scan', 'theme.modals.scan', 'Scan lines', 'bool'],
  ['anim.open', 'motion.modalOpen', 'How it opens', 'opt', 'modalOpen'],
  ['anim.close', 'motion.modalClose', 'How it closes', 'opt', 'modalClose'],
];
/** An item's own icon and picture look (cards, rows, chapters, linked items). */
const ITEM_RULES = [
  ['headIconColor', DECO + 'itemIconColor', 'Icon colour', 'color'],
  ['iconColor', DECO + 'itemIconColor', 'Icon colour', 'color'],
  ['headIconSize', DECO + 'itemIconSize', 'Icon size', 'num'],
  ['headIconPhone', DECO + 'itemIconPhone', 'Icon size on phones', 'num'],
  ['imagePos', DECO + 'itemImagePos', 'Picture place', 'opt', 'itemImagePos'],
  ['imageSize', DECO + 'itemImageSize', 'Picture size (px)', 'num'],
  ['imagePhone', DECO + 'itemImagePhone', 'Picture size on phones (px)', 'num'],
  ['imageShade', DECO + 'itemImageShade', 'Shade over its background picture', 'num'],
];

/* Which part of a holder is "switched on" as Custom: values under it count only then. */
const GATES = { style: 'custom', look: 'custom', text: 'custom', header: 'custom' };
function gateOpen(holder, path, kind) {
  const top = path.split('.')[0];
  if (kind === 'modal' && top === 'anim') return true;
  if (!(top in GATES) || path.indexOf('.') < 0) return true;
  const box = holder[top];
  return isObj(box) && !!box[GATES[top]];
}
/** Is this own value really set (a choice, not "follow global")? */
function ownSet(holder, path, how) {
  const v = getPath(holder, path);
  if (how === 'obj') {
    if (path === 'bgfx') return isObj(v) && set(v.type);
    return isObj(v) && set(v.mode);
  }
  if (how === 'bool') return v === true || v === false || v === 'true' || v === 'false';
  if (how === 'color') return hexOk(v);
  if (path === 'headIn' && v === 'keep') return true;
  if (path.endsWith('bgAlpha')) { const bg = getPath(holder, path.replace(/bgAlpha$/, 'bg')); return set(v) && hexOk(bg); }
  return set(v);
}
/** An own value on a page, pop-up, section or item, or undefined when it follows the next level (its Custom switch off, or empty). */
export function ownValue(holder, path, how, kind = 'section') {
  if (!isObj(holder) || !gateOpen(holder, path, kind) || !ownSet(holder, path, how)) return undefined;
  return getPath(holder, path);
}
/** Clears one own value (exported for settingsource.js "Use the inherited value"). */
export function clearOwnValue(holder, path) { if (isObj(holder)) clearOwn(holder, path); }
const rulesFor = (t) => {
  if (t.kind === 'page') return PAGE_RULES;
  if (t.kind === 'modal') return MODAL_RULES;
  if (t.kind === 'item') return ITEM_RULES;
  const s = t.sec || {};
  return s.type === 'heroCarousel' ? [...CAROUSEL_LOOK, ...SECTION_DECO] : [...SECTION_STYLE, ...SECTION_DECO];
};
const holderOf = (t) => (t.kind === 'page' ? t.page : t.kind === 'modal' ? t.modal : t.kind === 'item' ? t.item : t.sec);
/** Turns an own value into the value Design keeps. */
function forGlobal(v, how) {
  if (how === 'bool') return v === true || v === 'true';
  if (how === 'num' && typeof v === 'string' && v.trim() !== '' && !isNaN(+v)) return +v;
  if (v === 'keep') return '';
  return copy(v);
}

/**
 * Every own look setting on the target.
 * @returns {{ id: string, label: string, how: string, opts?: string, value: any, global: string, now: any, same: boolean }[]}
 *   id: the own key; global: the Design setting it replaces; now: what Design has now; same: it already matches.
 */
export function ownLook(cfg, t) {
  const o = t && holderOf(t);
  if (!isObj(o)) return [];
  const seen = new Set(), out = [];
  rulesFor(t).forEach(([id, global, label, how, opts]) => {
    if (!gateOpen(o, id, t.kind) || !ownSet(o, id, how)) return;
    if (t.kind === 'item' && seen.has(global)) return; // headIconColor and iconColor are the same thing on different item types
    seen.add(global);
    const value = getPath(o, id), now = getPath(cfg || {}, global), mine = forGlobal(value, how);
    out.push({ id, label, how, opts: opts || '', value, global, now, same: JSON.stringify(mine) === JSON.stringify(now ?? '') });
  });
  return out;
}

/** The items of a section that have their own icon or picture look. */
export function itemsWithOwnLook(sec) {
  if (!isObj(sec)) return [];
  const out = [];
  const each = (it) => { if (isObj(it) && (ownLook(null, { kind: 'item', sec, item: it }).length || isObj(it.imageOverlay) && set(it.imageOverlay.mode))) out.push(it); };
  (sec.items || []).forEach(each);
  (sec.groups || []).forEach((g) => isObj(g) && (g.items || []).forEach(each));
  return out;
}
/** Slides of a carousel set to their own look. */
const ownSlides = (sec) => (isObj(sec) && sec.type === 'heroCarousel' ? (sec.slides || []).filter((x) => isObj(x) && isObj(x.look) && x.look.custom) : []);
/** Sections (not linked saved sections) on a page or in a modal that use their own look. */
export function sectionsWithOwnLook(list) {
  return (list || []).filter((s) => isObj(s) && s.type !== 'block' && lookStatus(null, { kind: 'section', sec: s }).custom);
}

/** Words for what a list of own settings covers ("colours, icons, heading style"). */
function areas(rows) {
  const out = new Set();
  rows.forEach((r) => {
    const id = r.id;
    if (/^edge/.test(id)) out.add('edge shape');
    else if (/^header\./.test(id)) out.add('header');
    else if (/^(anim|imgfx)\./.test(id)) out.add('animation');
    else if (id === 'bgfx') out.add('background effect');
    else if (/^item|^image/.test(id) || r.label.startsWith('Item')) out.add('item look');
    else if (/^headIcon|Icon/.test(id) || r.label.includes('Icon')) out.add('icons');
    else if (/headStyle|headIn|cardHover|cardDesc|cardLook|cardRound|cardSpace|cardSpacePhone|btnLook/.test(id)) out.add('heading style');
    else if (r.how === 'color' || id.endsWith('overlay')) out.add('colours');
    else if (/Size|Font|Weight/i.test(id)) out.add('text sizes and fonts');
    else out.add('spacing and panel');
  });
  return [...out];
}

/**
 * Site style or custom, for a badge.
 * @returns {{ custom: boolean, own: number, items: number, slides: number, sections: number, words: string[] }}
 *   own: own settings on the target itself; items: items in a section with their own look; slides: carousel slides with their own;
 *   sections: (page or modal) sections in it with their own look. custom: any of those.
 */
export function lookStatus(cfg, t) {
  const rows = ownLook(cfg, t), words = areas(rows);
  let items = 0, slides = 0, sections = 0;
  if (t.kind === 'section') { items = itemsWithOwnLook(t.sec).length; slides = ownSlides(t.sec).length; }
  if (t.kind === 'page' || t.kind === 'modal') sections = sectionsWithOwnLook((holderOf(t) || {}).sections).length;
  if (items) words.push(items + (items === 1 ? ' item' : ' items'));
  if (slides) words.push(slides + (slides === 1 ? ' slide' : ' slides'));
  if (sections) words.push(sections + (sections === 1 ? ' section' : ' sections'));
  return { custom: !!(rows.length || items || slides || sections), own: rows.length, items, slides, sections, words };
}

/** Clears one own value; a Custom box with nothing left in it goes back to following Design. */
function clearOwn(o, id) {
  const ks = id.split('.');
  if (ks.length === 1) { delete o[id]; return; }
  const box = o[ks[0]];
  if (!isObj(box)) return;
  delete box[ks[1]];
  const gate = GATES[ks[0]];
  if (gate && !Object.keys(box).some((k) => k !== gate && set(box[k]) && !(k === 'bgAlpha' && !hexOk(box.bg)))) box[gate] = false;
}

/**
 * "Make this the site default": the picked own settings go into Design, and the target follows Design again for them.
 * @param {string[]=} ids own keys to copy (default: all of them)
 * @returns {{ changed: number, rows: object[] }} changed: Design settings that got a new value
 */
export function makeDefault(cfg, t, ids) {
  const o = t && holderOf(t);
  const rows = ownLook(cfg, t).filter((r) => !ids || ids.includes(r.id));
  let changed = 0;
  rows.forEach((r) => {
    const v = forGlobal(r.value, r.how);
    if (JSON.stringify(getPath(cfg, r.global) ?? '') !== JSON.stringify(v)) { putPath(cfg, r.global, v); changed++; }
    clearOwn(o, r.id);
    if (t.kind === 'item' && r.id === 'headIconColor') delete o.iconColor;
    if (t.kind === 'item' && r.id === 'iconColor') delete o.headIconColor;
  });
  return { changed, rows };
}

/** Clears every own look setting of one section (and its items' and slides'). Returns how many settings were cleared. */
function resetSection(sec) {
  let n = 0;
  const rows = ownLook(null, { kind: 'section', sec });
  rows.forEach((r) => { clearOwn(sec, r.id); n++; });
  if (isObj(sec.style) && sec.style.custom) sec.style.custom = false;
  if (sec.type === 'heroCarousel' && isObj(sec.look) && sec.look.custom) sec.look.custom = false;
  ownSlides(sec).forEach((x) => { x.look.custom = false; n++; });
  itemsWithOwnLook(sec).forEach((it) => {
    ownLook(null, { kind: 'item', sec, item: it }).forEach((r) => { clearOwn(it, r.id); n++; });
    delete it.iconColor; delete it.headIconColor;
    if (isObj(it.imageOverlay) && set(it.imageOverlay.mode)) { it.imageOverlay = { mode: 'default' }; n++; }
  });
  return n;
}

/**
 * "Reset to site style": the target uses Design for everything again.
 * @param {{ sections?: boolean }} o for a page or modal: also every section in it (default true)
 * @returns {number} how many own settings were cleared
 */
export function resetLook(cfg, t, { sections = true } = {}) {
  const o = t && holderOf(t);
  if (!isObj(o)) return 0;
  if (t.kind === 'section') return resetSection(o);
  let n = 0;
  if (t.kind === 'item') {
    ownLook(cfg, t).forEach((r) => { clearOwn(o, r.id); n++; });
    delete o.iconColor; delete o.headIconColor;
    if (isObj(o.imageOverlay) && set(o.imageOverlay.mode)) { o.imageOverlay = { mode: 'default' }; n++; }
    return n;
  }
  ownLook(cfg, t).forEach((r) => { clearOwn(o, r.id); n++; });
  ['text', 'header', 'look'].forEach((k) => { if (isObj(o[k]) && o[k].custom) { o[k].custom = false; } });
  if (t.kind === 'modal' && isObj(o.anim)) o.anim = { open: '', close: '' };
  if (sections) (o.sections || []).forEach((s) => { if (isObj(s) && s.type !== 'block') n += resetSection(s); });
  return n;
}

/** Every page, modal and section with its own look, for "Reset every place". */
export function customPlaces(cfg) {
  const out = [];
  ((cfg && cfg.pages) || []).forEach((p) => {
    if (!isObj(p)) return;
    if (ownLook(cfg, { kind: 'page', page: p }).length) out.push({ kind: 'page', label: 'Page · ' + (P(p.title) || p.id), page: p });
    sectionsWithOwnLook(p.sections).forEach((s) => out.push({ kind: 'section', label: (P(p.title) || p.id) + ' · ' + (s.name || P(s.title) || s.type), sec: s, host: 'page', hostId: p.id }));
  });
  ((cfg && cfg.modals) || []).forEach((m) => {
    if (!isObj(m)) return;
    if (ownLook(cfg, { kind: 'modal', modal: m }).length) out.push({ kind: 'modal', label: 'Pop-up · ' + (m.name || P(m.title) || m.id), modal: m });
    sectionsWithOwnLook(m.sections).forEach((s) => out.push({ kind: 'section', label: (m.name || P(m.title) || m.id) + ' · ' + (s.name || P(s.title) || s.type), sec: s, host: 'modal', hostId: m.id }));
  });
  return out;
}
/** "Reset every place to site style". Returns how many places changed. */
export function resetAll(cfg) {
  const list = customPlaces(cfg);
  list.forEach((x) => { resetLook(cfg, x, { sections: false }); });
  return list.length;
}
