/* ================= READY 3D MODELS (pure) =================
   Products Dorma makes, 14 objects for the agency's services (made by scripts/agency-models.mjs, like the acrylic wall plaque), shapes and machines, as .glb files in public/library/3d-models/ (each with a .webp picture of itself beside it).
   They reach a Library in the category "3D models": by themselves on Dorma's own site (syncLibrary), or with one press of
   "Add the ready 3D models" on any site. Sizes are approximate: the models are for showing, not production drawings.
   parts: what turn3d.js modelParts() reads from each file (tests/models3d.test.ts checks they still agree). On the surfaces in CURVED the shape is measured along the curve, so a picture is not squeezed there. */
export const CURVED = ['Mug_Wrap', 'Cap_Front', 'Refined_Cap', 'Large_Format_Vinyl', 'FeatherFlag'].map((x) => 'ARTWORK_' + x);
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
  /* without any artwork, for sites of other companies (scripts/plain-models.py) */
  M('plain-paper-bag', 207896, 'Plain paper bag', 'شنطة ورقية سادة', 'Put your logo on it', 'ضع شعارك عليها', [P('Bag_print', 'Front and back', 0.901)]),
  M('plain-gift-box', 93532, 'Plain gift box', 'علبة هدايا سادة', 'Put your logo on it', 'ضع شعارك عليها', [P('GiftBox_lid', 'Lid', 1.333)], 'table'),
  /* the agency's services */
  M('agency-pencil', 92152, 'Pencil', 'قلم رصاص', 'Design and identity', 'التصميم والهوية', []),
  M('agency-speech-bubble', 82468, 'Speech bubbles', 'فقاعات حوار', 'Copy and script writing', 'كتابة المحتوى والنصوص', [P('Bubble_face', 'Bubble', 1.581)]),
  M('agency-camera', 240704, 'Camera', 'كاميرا', 'Photography and videography', 'التصوير الفوتوغرافي والفيديو', [P('Camera_screen', 'Screen on the back', 1.5)]),
  M('agency-megaphone', 245524, 'Megaphone', 'مكبّر صوت', 'Digital marketing and campaigns', 'التسويق الرقمي والحملات', []),
  M('agency-laptop', 215700, 'Laptop', 'لابتوب', 'Websites and apps', 'المواقع والتطبيقات', [P('Laptop_screen', 'Screen', 1.647)]),
  M('agency-phone', 275676, 'Phone', 'هاتف', 'Social media', 'التواصل الاجتماعي', [P('Phone_screen', 'Screen', 0.465)]),
  M('agency-clapperboard', 115780, 'Clapperboard', 'كلاكيت', 'Video editing and motion graphics', 'المونتاج والموشن جرافيك', [P('Clapper_board', 'Board', 1.678)]),
  M('agency-magnifier', 108984, 'Magnifier and results', 'عدسة مكبّرة ونتائج', 'Search engines (SEO)', 'محركات البحث', []),
  M('agency-ring-light', 284916, 'Ring light and phone', 'إضاءة حلقية وهاتف', 'Content creation', 'صناعة المحتوى', [P('Light_phone', 'Phone screen', 0.481)]),
  M('agency-video-editor', 229276, 'Video editing screen', 'شاشة مونتاج', 'Video editing', 'المونتاج وتحرير الفيديو', [P('Editing_screen', 'Screen', 1.667)]),
  M('agency-post-calendar', 332752, 'Post calendar', 'تقويم المنشورات', 'Social media management', 'إدارة التواصل الاجتماعي', [P('Calendar_top', 'Top of the calendar', 5.829)]),
  M('agency-post-cards', 145200, 'Social posts', 'منشورات', 'Social media posts', 'منشورات التواصل الاجتماعي', [P('Post_picture', 'Picture on the post', 1)]),
  M('agency-microphone', 403936, 'Microphone', 'ميكروفون', 'Voice-over and podcasts', 'التعليق الصوتي والبودكاست', []),
  M('agency-light-bulb', 296884, 'Light bulb', 'لمبة أفكار', 'Ideas and strategy', 'الأفكار والاستراتيجية', []),
  /* more products */
  M('open-brochure', 268704, 'Open brochure', 'بروشور مفتوح', 'About A4 pages', 'صفحات حوالي مقاس A4', [P('Brochure_Left', 'Left page', 0.7), P('Brochure_Right', 'Right page', 0.7)]),
  M('trifold-leaflet', 161984, 'Tri-fold leaflet', 'مطوية ثلاثية', 'About A4, opened', 'حوالي مقاس A4 وهي مفتوحة', [P('Leaflet_Left', 'Left panel', 0.474), P('Leaflet_Centre', 'Middle panel', 0.474), P('Leaflet_Right', 'Right panel', 0.474)]),
  M('business-card-stack', 246928, 'Business cards', 'كروت شخصية', 'About 9 × 5 cm', 'حوالي 9 × 5 سم', [P('Business_Card', 'Card', 1.745)], 'table'),
  M('feather-flag', 247308, 'Feather flag', 'علم ريشة', 'About 3 m high', 'ارتفاع حوالي 3 م', [P('FeatherFlag', 'Flag', 0.283)]),
  M('channel-letter-sign', 703888, 'Raised letter sign', 'لافتة حروف بارزة', 'About 200 × 82 cm', 'حوالي 200 × 82 سم', []),
  M('branded-van', 568996, 'Branded van', 'سيارة نقل بهوية الشركة', 'Vehicle graphics', 'جرافيك السيارات', [P('Van_Left', 'Left side', 2.454), P('Van_Right', 'Right side', 2.454)]),
  M('canvas-tote-bag', 182416, 'Canvas tote bag', 'شنطة قماش', 'About 34 × 37 cm, without the handles', 'حوالي 34 × 37 سم من غير اليد', [P('Tote_Front', 'Front', 0.936)]),
  M('branded-tshirt', 136732, 'T-shirt', 'تيشيرت', 'Flat, front print', 'مفرود، طباعة أمامية', [P('Tshirt_Front', 'Front print', 1.303)]),
  M('branded-cap', 390312, 'Cap', 'كاب', 'Front print', 'طباعة أمامية', [P('Cap_Front', 'Front', 1.174)]),
  M('branded-ceramic-mug', 140780, 'Ceramic mug', 'مج سيراميك', 'About 10 cm high', 'ارتفاع حوالي 10 سم', [P('Mug_Wrap', 'Around the mug', 1.551)]),
  M('acrylic-award', 82728, 'Acrylic award', 'درع أكريليك', 'About 16 × 27 cm', 'حوالي 16 × 27 سم', [P('Award_Plate', 'Plate', 2.067)]),
  M('acrylic-wall-plaque', 163388, 'Acrylic wall plaque', 'لوحة أكريليك حائطية', 'About 60 × 40 cm', 'حوالي 60 × 40 سم', [P('Plaque_face', 'Plaque', 1.627)]),
  M('premium-pos-display', 232020, 'Counter product display', 'ستاند منتجات للكاونتر', 'About 47 × 27 × 45 cm', 'حوالي 47 × 27 × 45 سم', [P('POS_Header', 'Header', 1.457)]),
  M('folding-carton', 184772, 'Folding carton', 'علبة كرتون قابلة للطي', 'Product packaging', 'تغليف المنتجات', [P('Carton_Front', 'Front and back', 0.635), P('Carton_Sides', 'Sides', 0.414)]),
  M('hanging-signage', 133904, 'Hanging sign', 'لافتة معلقة', 'About 90 × 90 cm', 'حوالي 90 × 90 سم', [P('Hanging_Sign', 'All four sides', 1.956)]),
  M('draped-tshirt', 1802004, 'T-shirt, draped', 'تيشيرت بثنيات القماش', 'Soft folds, front print', 'ثنيات ناعمة وطباعة أمامية', [P('Draped_Shirt', 'Front print', 0.825)]),
  M('curved-cap', 2524820, 'Cap, curved peak', 'كاب بحافة منحنية', 'Stitched, front print', 'بخياطة ظاهرة وطباعة أمامية', [P('Refined_Cap', 'Front', 1.194)]),
  /* shapes for openings and stories */
  M('cmyk-ribbons', 361440, 'Colour ribbons', 'شرائط ألوان', 'Cyan, magenta and yellow', 'سماوي وماجنتا وأصفر', []),
  M('dorma-logo-sculpture', 643528, 'Dorma logo in 3D', 'شعار دورما ثلاثي الأبعاد', 'Dorma Advertising', 'دورما للإعلان', []),
  M('floating-paper-sculpture', 413224, 'Floating pages', 'صفحات طائرة', 'Seven printed pages', 'سبع صفحات مطبوعة', [1, 2, 3, 4, 5, 6, 7].map((n) => P('Floating_Page_' + n, 'Page ' + n, 0.729))),
  M('translucent-acrylic-layers', 27104, 'Clear colour layers', 'طبقات ألوان شفافة', 'Three tinted sheets', 'ثلاث شرائح ملونة', []),
  M('modular-geometric-sculpture', 125272, 'Geometric shapes', 'أشكال هندسية', 'Cube, cylinder, ring and ball', 'مكعب وأسطوانة وحلقة وكرة', []),
  M('creative-portal', 743900, 'Creative gate', 'بوابة الإبداع', 'Four arches and a ball', 'أربعة أقواس وكرة', []),
  /* machines: drawings of the kind of machine, never a real make or one Dorma says it has */
  M('offset-press', 1120312, 'Offset press', 'ماكينة طباعة أوفست', 'Illustration', 'رسم توضيحي', [P('Offset_Print', 'Printed sheet', 0.901)]),
  M('large-format-printer', 323416, 'Large format printer', 'طابعة مقاسات كبيرة', 'Illustration', 'رسم توضيحي', [P('Large_Format_Vinyl', 'Printed roll', 2.708)]),
  M('digital-press', 367260, 'Digital press', 'ماكينة طباعة ديجيتال', 'Illustration', 'رسم توضيحي', [P('Digital_Output', 'Printed sheet', 1.324)]),
  M('laser-cutter', 345172, 'Laser cutter', 'ماكينة قص بالليزر', 'Illustration', 'رسم توضيحي', []),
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
