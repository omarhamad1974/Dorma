/* ================= READY 3D MODELS (pure) =================
   Ten products Dorma makes and eight objects for the agency's services (made by scripts/agency-models.mjs), as .glb files in public/library/3d-models/ (each with a .webp picture of itself beside it).
   They reach a Library in the category "3D models": by themselves on Dorma's own site (syncLibrary), or with one press of
   "Add the ready 3D models" on any site. Sizes are approximate: the models are for showing, not production drawings.
   parts: what turn3d.js modelParts() reads from each file (tests/models3d.test.ts checks they still agree). */
export const MODELS_CATEGORY = '3d-models';
export const MODELS_LABEL = '3D models';
const P = (name, label, ratio) => ({ name: 'ARTWORK_' + name, label, ratio });
const M = (file, bytes, en, ar, capEn, capAr, parts, stands = '') => ({ path: MODELS_CATEGORY + '/' + file + '.glb', bytes, title: { en, ar }, caption: { en: capEn, ar: capAr }, parts, stands });
export const READY_MODELS = [
  M('roll-up-banner', 274188, 'Roll-up banner', 'رول أب', 'About 85 × 200 cm', 'حوالي 85 × 200 سم', [P('Rollup_front', 'Banner', 0.425)]),
  M('curved-popup-backdrop', 686728, 'Curved pop-up backdrop', 'خلفية بوب أب منحنية', 'About 300 × 225 cm', 'حوالي 300 × 225 سم', [P('Backdrop_graphic', 'Backdrop', 1.354)]),
  M('promotional-counter', 197928, 'Promotional counter', 'كاونتر دعائي', 'About 100 × 45 × 97 cm', 'حوالي 100 × 45 × 97 سم', [P('Counter_wrap', 'Counter front', 1.112)]),
  M('modular-exhibition-booth', 552784, 'Exhibition booth', 'جناح معرض', 'About 3 × 3 m', 'حوالي 3 × 3 م', [P('Booth_backwall', 'Back wall', 1.131), P('Booth_returnwall', 'Side wall', 0.498), P('Booth_counter', 'Counter', 0.916)]),
  M('acrylic-counter-display', 129696, 'Acrylic counter display', 'ستاند أكريليك مكتبي', 'About A5', 'حوالي مقاس A5', [P('Acrylic_insert', 'Printed sheet', 0.667)]),
  M('illuminated-lightbox-sign', 148272, 'Illuminated lightbox sign', 'لافتة مضيئة', 'About 125 × 47 cm', 'حوالي 125 × 47 سم', [P('Illuminated_sign', 'Sign face', 2.919)]),
  M('retail-floor-display', 293372, 'Retail floor display', 'ستاند عرض أرضي', 'About 67 × 47 × 160 cm', 'حوالي 67 × 47 × 160 سم', [P('Retail_side', 'Sides', 0.348), P('Display_sample_carton', 'Product boxes', 0.455), P('Retail_header', 'Header', 2.604)]),
  M('branded-paper-bag', 265936, 'Paper shopping bag', 'شنطة ورقية', 'About 32 × 12.5 × 36.5 cm', 'حوالي 32 × 12.5 × 36.5 سم', [P('Bag_print', 'Front and back', 0.901)]),
  M('premium-rigid-gift-box', 171992, 'Rigid gift box', 'علبة هدايا صلبة', 'About 31 × 23 × 9.5 cm', 'حوالي 31 × 23 × 9.5 سم', [P('GiftBox_lid', 'Lid', 1.333)], 'table'),
  M('hardcover-notebook', 202812, 'Hardcover notebook', 'نوت بوك بغلاف صلب', 'About A5', 'حوالي مقاس A5', [P('Notebook_cover', 'Cover', 0.7)]),
  /* the agency's services */
  M('agency-pencil', 92152, 'Pencil', 'قلم رصاص', 'Design and identity', 'التصميم والهوية', []),
  M('agency-speech-bubble', 82468, 'Speech bubbles', 'فقاعات حوار', 'Copy and script writing', 'كتابة المحتوى والنصوص', [P('Bubble_face', 'Bubble', 1.581)]),
  M('agency-camera', 240704, 'Camera', 'كاميرا', 'Photography and videography', 'التصوير الفوتوغرافي والفيديو', [P('Camera_screen', 'Screen on the back', 1.5)]),
  M('agency-megaphone', 245524, 'Megaphone', 'مكبّر صوت', 'Digital marketing and campaigns', 'التسويق الرقمي والحملات', []),
  M('agency-laptop', 215700, 'Laptop', 'لابتوب', 'Websites and apps', 'المواقع والتطبيقات', [P('Laptop_screen', 'Screen', 1.647)]),
  M('agency-phone', 275676, 'Phone', 'هاتف', 'Social media', 'التواصل الاجتماعي', [P('Phone_screen', 'Screen', 0.465)]),
  M('agency-clapperboard', 115780, 'Clapperboard', 'كلاكيت', 'Video editing and motion graphics', 'المونتاج والموشن جرافيك', [P('Clapper_board', 'Board', 1.678)]),
  M('agency-magnifier', 108984, 'Magnifier and results', 'عدسة مكبّرة ونتائج', 'Search engines (SEO)', 'محركات البحث', []),
];
export const readyModel = (path) => READY_MODELS.find((m) => m.path === path) || null;
/** The Library item for a ready model. */
export const readyItem = (r, id, category = MODELS_CATEGORY, added = '') => ({ id, label: r.title.en, title: { ...r.title }, caption: { ...r.caption }, kind: 'model', path: r.path, category, tags: [], bytes: r.bytes, parts: r.parts.map((p) => ({ ...p })), thumb: r.path.replace(/\.glb$/, '.webp'), ...(r.stands ? { stands: r.stands } : {}), ...(added ? { added } : {}) });
/** The ready models this Library doesn't have yet. */
export const missingReady = (cfg) => READY_MODELS.filter((r) => !((cfg && cfg.media) || []).some((m) => m && m.path === r.path));
/** Adds them, with their category. Returns the new items. Ones the editor deleted come back: they asked for them. */
export function addReadyModels(cfg, uid, added = '') {
  const list = missingReady(cfg); if (!list.length) return [];
  cfg.categories = Array.isArray(cfg.categories) ? cfg.categories : []; cfg.media = Array.isArray(cfg.media) ? cfg.media : [];
  if (!cfg.categories.some((c) => c && c.id === MODELS_CATEGORY)) cfg.categories.push({ id: MODELS_CATEGORY, label: MODELS_LABEL });
  if (Array.isArray(cfg.libIgnore)) cfg.libIgnore = cfg.libIgnore.filter((p) => !list.some((r) => r.path === p));
  const made = list.map((r) => readyItem(r, uid(), MODELS_CATEGORY, added)); cfg.media.push(...made); return made;
}
