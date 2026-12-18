/* ================= FREE LAYOUT · READY-MADE DESIGNS =================
   Heroes and sections built from Free layout boxes (freelayout.js): cut-out people over soft circles, tall pill and arch
   photo frames, round avatars, colour circles, sparkles and small badges. Each has its own phone places (at.phone), so
   phones get a made-for-phone version instead of the automatic stack. Words are samples in English and Arabic; pictures
   are left empty for the editor's own photos. Facts used: Dorma Advertising, since 2000, its services. Nothing invented.
   Used by the template gallery (blocks.js TEMPLATES, type freeLayout) and by a Free layout's "Start from" row.
   Pure: no DOM (tests/layoutstarts.test.ts). */

const T = (en, ar) => ({ en, ar });
const BLUE = '#0072bc', YELLOW = '#ffcb08', MAGENTA = '#ed0677', WHITE = '#ffffff';
const QUOTE = (en = 'Request a quote', ar = 'اطلب عرض سعر') => ({ label: T(en, ar), action: { type: 'modal', target: 'md-quote' } });
const at = (d, p) => (p ? { desk: d, phone: p } : { desk: d });
const P = (c, r, w, h) => ({ c, r, w, h });

/** Box makers. d = computer place, p = phone place (optional), more = the box's own settings. */
function maker(uid) {
  const box = (kind, d, p, more) => ({ id: uid('fb'), kind, at: at(d, p), ...more });
  return {
    words: (d, p, text, size = 's', more = {}) => box('text', d, p, { text, size, align: 'start', valign: 'center', ...more }),
    button: (d, p, button, more = {}) => box('button', d, p, { button, align: 'start', valign: 'center', ...more }),
    pic: (d, p, frame = '', more = {}) => box('picture', d, p, { media: '', fit: 'cover', round: true, frame, outline: false, cut: false, ...more }),
    cut: (d, p, more = {}) => box('picture', d, p, { media: '', fit: 'contain', round: false, frame: '', outline: false, cut: true, ...more }),
    shape: (d, p, shape, color = '', opacity = 0.25, more = {}) => box('shape', d, p, { shape, color, opacity, decor: true, ...more }),
    sparkle: (d, color = '', opacity = 0.7) => box('shape', d, null, { shape: 'sparkle', color, opacity, decor: true }),
  };
}

/* ---------- the designs ---------- */
const DESIGNS = {
  /* Light hero: words on the start side, a cut-out person over a soft circle on the other, a small badge. */
  'hero-cutout': (B) => [
    B.shape(P(7, 1, 6, 8), P(1, 6, 4, 6), 'circle', '', 0.16, { phoneHide: false }),
    B.shape(P(8, 2, 5, 7), null, 'ring', '', 0.35),
    B.shape(P(11, 6, 2, 2), null, 'circle', YELLOW, 0.7),
    B.cut(P(7, 1, 6, 8), P(1, 6, 4, 6)),
    B.words(P(7, 3, 2, 2), P(1, 11, 2, 1), T('Since *2000*', 'منذ *2000*'), 'm', { chip: 'soft', align: 'center' }),
    B.sparkle(P(12, 1, 1, 1)),
    B.words(P(1, 2, 6, 1), P(1, 1, 4, 1), T('Dorma Advertising', 'دورما للدعاية'), 'xs'),
    B.words(P(1, 3, 6, 3), P(1, 2, 4, 2), T('Ideas that *print* beautifully', 'أفكار *تُطبع* بإتقان'), 'xl', { valign: 'end' }),
    B.words(P(1, 6, 5, 1), P(1, 4, 4, 1), T('Creative design, printing and production under one roof.', 'التصميم الإبداعي والطباعة والإنتاج تحت سقف واحد.')),
    B.button(P(1, 7, 3, 1), P(1, 5, 4, 1), QUOTE()),
  ],
  /* Hero with three tall pill photos, small round photos, colour circles and sparkles. */
  'hero-pills': (B) => [
    B.shape(P(6, 2, 3, 3), P(1, 5, 2, 2), 'circle', YELLOW, 0.9, { phoneHide: false }),
    B.shape(P(10, 5, 3, 3), P(3, 9, 2, 2), 'circle', BLUE, 0.85, { phoneHide: false }),
    B.shape(P(9, 1, 2, 2), null, 'circle', MAGENTA, 0.45),
    B.pic(P(6, 2, 2, 5), P(1, 6, 1, 4), 'pill', { outline: true }),
    B.pic(P(8, 1, 2, 7), P(2, 5, 2, 5), 'pill', { outline: true }),
    B.pic(P(10, 2, 2, 5), P(4, 6, 1, 4), 'pill', { outline: true }),
    B.pic(P(6, 6, 1, 1), null, 'circle', { outline: true, decor: true }),
    B.pic(P(11, 1, 1, 1), null, 'circle', { outline: true, decor: true }),
    B.sparkle(P(9, 8, 1, 1)), B.sparkle(P(12, 2, 1, 1), BLUE, 0.6), B.sparkle(P(7, 1, 1, 1), '', 0.5),
    B.shape(P(12, 7, 1, 2), null, 'dots', BLUE, 0.5),
    B.words(P(1, 2, 5, 1), P(1, 1, 4, 1), T('Creative · Print · Production', 'إبداع · طباعة · إنتاج'), 'xs', { color: BLUE }),
    B.words(P(1, 3, 5, 2), P(1, 2, 4, 1), T('Big ideas, *made real*', 'أفكار كبيرة *تتحقق*'), 'l', { valign: 'end' }),
    B.words(P(1, 5, 5, 1), P(1, 3, 4, 1), T('From the first sketch to the finished piece, one team takes care of it.', 'من الفكرة الأولى حتى القطعة النهائية، فريق واحد يتولى كل شيء.')),
    B.button(P(1, 6, 3, 1), P(1, 4, 4, 1), QUOTE()),
  ],
  /* Hero with a photo in a soft blob, a dot grid and a small label. */
  'hero-blob': (B) => [
    B.shape(P(5, 6, 2, 3), null, 'dots', '', 0.5),
    B.shape(P(11, 1, 2, 2), null, 'circle', MAGENTA, 0.6),
    B.pic(P(6, 1, 7, 8), P(1, 6, 4, 5), 'blob'),
    B.sparkle(P(6, 1, 1, 1), YELLOW, 0.9),
    B.words(P(6, 7, 3, 1), P(1, 11, 3, 1), T('Design · Print · Production', 'تصميم · طباعة · إنتاج'), 'xs', { chip: 'panel', align: 'center' }),
    B.words(P(1, 2, 5, 1), P(1, 1, 4, 1), T('Dorma Advertising', 'دورما للدعاية'), 'xs'),
    B.words(P(1, 3, 5, 3), P(1, 2, 4, 2), T('Brands that *stand out* in print', 'علامات *تتميّز* في الطباعة'), 'l', { valign: 'end' }),
    B.words(P(1, 6, 4, 1), P(1, 4, 4, 1), T('Write one or two lines about what you do best.', 'اكتب سطرًا أو سطرين عن أفضل ما تقدّمه.')),
    B.button(P(1, 7, 3, 1), P(1, 5, 4, 1), QUOTE()),
  ],
  /* About: two overlapping arch photos, a colour circle and a sparkle beside the words. */
  'about-arches': (B) => [
    B.shape(P(1, 6, 2, 3), null, 'circle', YELLOW, 0.8),
    B.pic(P(1, 1, 4, 7), P(1, 1, 3, 5), 'arch'),
    B.pic(P(4, 3, 3, 6), P(3, 3, 2, 4), 'arch', { outline: true }),
    B.sparkle(P(6, 1, 1, 1)),
    B.words(P(8, 2, 5, 1), P(1, 7, 4, 1), T('About us', 'من نحن'), 'xs'),
    B.words(P(8, 3, 5, 2), P(1, 8, 4, 1), T('Creative work and print, *together*', 'العمل الإبداعي والطباعة *معًا*'), 'l', { valign: 'end' }),
    B.words(P(8, 5, 5, 2), P(1, 9, 4, 1), T('Since 2000, Dorma Advertising brings ideas, design, printing and production under one roof.', 'منذ عام 2000، تجمع دورما للدعاية الأفكار والتصميم والطباعة والإنتاج تحت سقف واحد.'), 's', { valign: 'start' }),
    B.words(P(8, 7, 2, 1), P(1, 10, 2, 1), T('Since *2000*', 'منذ *2000*'), 'm', { chip: 'soft', align: 'center' }),
  ],
  /* Call to action band (blue section): words and a button, a cut-out person over a light circle. */
  'cta-cutout': (B) => [
    B.shape(P(8, 2, 4, 5), P(1, 6, 4, 4), 'circle', WHITE, 0.16, { phoneHide: false }),
    B.shape(P(7, 1, 1, 1), null, 'sparkle', YELLOW, 0.9),
    B.cut(P(8, 1, 4, 6), P(1, 5, 4, 5)),
    B.words(P(2, 2, 6, 2), P(1, 1, 4, 2), T('Have a project in mind?', 'لديك مشروع في بالك؟'), 'l', { color: WHITE, valign: 'end' }),
    B.words(P(2, 4, 5, 1), P(1, 3, 4, 1), T("Tell us what you need and we'll reply with a quote.", 'أخبرنا بما تحتاجه وسنرسل لك عرض سعر.'), 's', { color: WHITE }),
    B.button(P(2, 5, 3, 1), P(1, 4, 4, 1), QUOTE()),
  ],
  /* Services around one round photo, as small cards. */
  'services-orbit': (B) => [
    B.shape(P(4, 3, 6, 6), null, 'ring', '', 0.35),
    B.shape(P(5, 3, 4, 6), null, 'circle', '', 0.14),
    B.pic(P(5, 3, 4, 6), P(1, 3, 4, 5), 'circle'),
    B.sparkle(P(9, 3, 1, 1), YELLOW, 0.9),
    B.words(P(3, 1, 8, 2), P(1, 1, 4, 2), T('Everything under *one roof*', 'كل شيء تحت *سقف واحد*'), 'l', { align: 'center' }),
    ...[[1, 4, 'Creative & Design', 'الإبداع والتصميم'], [10, 4, 'Digital Marketing', 'التسويق الرقمي'], [1, 7, 'Printing & Finishing', 'الطباعة والتشطيبات'], [10, 7, 'Production', 'الإنتاج']]
      .map(([c, r, en, ar], i) => B.words(P(c, r, 3, 1), P(i % 2 ? 3 : 1, 8 + Math.floor(i / 2), 2, 1), T(en, ar), 'm', { chip: 'panel', align: 'center' })),
  ],
  /* Photo collage in mixed frames: pill, arch, circle, blob and leaf. */
  'gallery-collage': (B) => [
    B.shape(P(5, 6, 1, 2), null, 'dots', '', 0.5),
    B.pic(P(6, 1, 2, 6), P(1, 4, 2, 5), 'pill'),
    B.pic(P(8, 2, 3, 5), P(3, 4, 2, 4), 'arch'),
    B.pic(P(11, 1, 2, 3), P(3, 8, 2, 2), 'circle'),
    B.pic(P(11, 4, 2, 3), null, 'blob', { decor: true }),
    B.pic(P(1, 5, 4, 3), P(1, 9, 2, 2), 'leaf'),
    B.sparkle(P(10, 7, 1, 1), YELLOW, 0.9), B.sparkle(P(5, 1, 1, 1)),
    B.words(P(1, 1, 5, 2), P(1, 1, 4, 2), T('Our work, *up close*', 'أعمالنا *عن قرب*'), 'l', { valign: 'end' }),
    B.words(P(1, 3, 4, 2), P(1, 3, 4, 1), T('A few pieces from the studio and the press.', 'بعض القطع من الاستوديو والمطبعة.'), 's', { valign: 'start' }),
  ],
  /* A client's words with a round photo, a ring and a sparkle. */
  'quote-avatar': (B) => [
    B.shape(P(9, 2, 4, 4), null, 'ring', '', 0.35),
    B.shape(P(10, 3, 3, 3), null, 'circle', YELLOW, 0.5),
    B.sparkle(P(12, 1, 1, 1)),
    B.words(P(2, 1, 1, 2), P(1, 1, 1, 1), T('“', '”'), 'xl', { color: '', valign: 'end' }),
    B.words(P(2, 3, 8, 2), P(1, 2, 4, 2), T("Paste the client's own words here, with their permission.", 'ضع كلمات العميل هنا كما قالها، بعد إذنه.'), 'm', { valign: 'start' }),
    B.pic(P(2, 5, 1, 1), P(1, 4, 1, 1), 'circle', { outline: true }),
    B.words(P(3, 5, 5, 1), P(2, 4, 3, 1), T('Client name · Company', 'اسم العميل · الشركة'), 's'),
  ],
  /* Three arch photos with a name and a role under each. */
  'team-arches': (B) => [
    B.sparkle(P(12, 1, 1, 1), YELLOW, 0.9),
    B.words(P(1, 1, 8, 2), P(1, 1, 4, 2), T('The people behind *the work*', 'الفريق وراء *العمل*'), 'l', { valign: 'end' }),
    ...[1, 5, 9].flatMap((c, i) => {
      const pc = i === 1 ? 3 : i === 2 ? 2 : 1, pr = i === 2 ? 10 : 3;
      return [
        B.pic(P(c, 3, 4, 5), P(pc, pr, 2, 4), 'arch'),
        B.words(P(c, 8, 4, 1), P(pc, pr + 4, 2, 1), T('Team member name', 'اسم عضو الفريق'), 'm'),
        B.words(P(c, 9, 4, 1), P(pc, pr + 5, 2, 1), T('Role', 'الدور'), 'xs'),
      ];
    }),
  ],
};

/** The ready-made designs: [id, label, hint, group, section settings]. group = the template gallery group (blocks.js). */
export const LAYOUT_DESIGNS = [
  ['hero-cutout', 'Hero: cut-out person over a soft circle', 'Words on one side; on the other a cut-out person over a soft circle, a ring and a small "Since 2000" badge. Pick a photo and cut it out (Library → the picture → Cut out the subject).', 'intro', { rowH: 72 }],
  ['hero-pills', 'Hero: three tall pill photos', 'Three tall pill-shaped photos with thin outlines, two small round photos, colour circles and sparkles beside your words.', 'intro', { rowH: 64 }],
  ['hero-blob', 'Hero: photo in a soft blob', 'A big photo in a soft rounded blob, a dot grid, a colour circle and a small label beside your words.', 'intro', { rowH: 72 }],
  ['about-arches', 'About: two arch photos', 'Two overlapping arch-shaped photos with a colour circle and a sparkle, words and a "Since 2000" badge beside them.', 'text', { rowH: 64 }],
  ['cta-cutout', 'Call to action: cut-out person on a blue band', 'A blue band with a question, a line and a button; a cut-out person steps out over a light circle.', 'action', { rowH: 64, style: { custom: true, bg: BLUE, bgAlpha: 1, accent: YELLOW } }],
  ['services-orbit', 'Services around a round photo', 'One round photo in the middle with a ring, and your four main services as small cards around it.', 'services', { rowH: 64 }],
  ['gallery-collage', 'Photo collage in mixed frames', 'Your photos in a pill, an arch, a circle, a blob and a leaf, with sparkles and a dot grid.', 'photos', { rowH: 64 }],
  ['quote-avatar', 'Client quote with a round photo', "A client's own words, their round photo and name, with a ring and a colour circle.", 'people', { rowH: 64 }],
  ['team-arches', 'Team in arch photos', 'Three arch-shaped photos with a name and a role under each.', 'people', { rowH: 64 }],
];
export const DESIGN_IDS = LAYOUT_DESIGNS.map((d) => d[0]);

/** The boxes of a ready-made design (fresh ids), or [] for an unknown id. */
export function designBoxes(id, uid) {
  const f = DESIGNS[id]; return f ? f(maker(uid)) : [];
}
/** A Free layout section's own settings for a design (boxes and any settings it brings, e.g. row height or colour). */
export function designSection(id, uid) {
  const d = LAYOUT_DESIGNS.find((x) => x[0] === id); if (!d) return null;
  return { eyebrow: '', title: '', rowH: 64, rowPhone: 56, gap: 16, ...JSON.parse(JSON.stringify(d[4] || {})), boxes: designBoxes(id, uid) };
}
