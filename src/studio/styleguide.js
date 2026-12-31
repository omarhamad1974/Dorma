/* ================= "HOW YOUR SITE LOOKS" · STYLE PREVIEW (model) =================
   Pure helpers (no DOM; tested in tests/styleguide.test.ts).

   A page that exists only in the studio's live preview (#_style). It is never saved in the draft, never published and
   never pre-rendered: site.js builds it on the fly, and only while the site runs as the draft preview (Site.preview).
   It shows sample content, in English and Arabic, with nothing set to Custom, so every part follows the site's
   current defaults (Design, Colours and type, Animation, Site basics):
   "All your carousels will look like this", "All your sections…", flows, buttons, modals, blocks, colours and type.
   Each group starts with a label band (sec._sg) saying what it shows and where its defaults are changed.

   Sample words say what goes where: no invented clients, numbers or results (the same rule as the block templates). */
import { widthLabel } from './sectionwidth';
import { sectionFromTemplate, blankSection } from './blocks';
import { siteEdges, edgeWords } from './edges';

export const STYLE_PAGE = '_style';
export const isStylePage = (id) => String(id || '').split('/')[0] === STYLE_PAGE;
/** Ids of the sample flows and modals added to the copy of the draft (never saved). */
export const SG = { row: '_sg-flow-row', tabs: '_sg-flow-tabs', reveal: '_sg-flow-reveal', orbit: '_sg-flow-orbit', timeline: '_sg-flow-timeline', path: '_sg-flow-path', media: '_sg-modal-media', sections: '_sg-modal-sections' };

const T2 = (en, ar) => ({ en, ar });
const A = (type = 'none', target = '') => ({ type, target });
const clone = (o) => JSON.parse(JSON.stringify(o));

/** The groups on the page, in order. panel = the studio tab where these defaults are changed. */
export const SG_GROUPS = [
  { key: 'colours', title: 'All your colours and text will look like this', note: 'Site colours, My colours, fonts and text sizes.', panel: 'theme', change: 'Colours' },
  { key: 'carousels', title: 'All your carousels will look like this', note: 'Slide colours, title reveal, slide change, timing and the flow under the text.', panel: 'carousels', change: 'Every carousel' },
  { key: 'pages', title: 'All your page openings will look like this', note: 'The page banner and the page header with a picture, with the header and breadcrumbs above them.', panel: 'headerMenu', change: 'Header and menu' },
  { key: 'titles', title: 'All your titles and text will look like this', note: 'Small lines, headings, highlighted words, paragraphs, lists and quotes.', panel: 'text', change: 'Text' },
  { key: 'sections', title: 'All your sections will look like this', note: 'Section spacing, width and background, heading style, icons, pictures and their entrance.', panel: 'layout', change: 'Sections' },
  { key: 'blocks', title: 'All your saved sections will look like this', note: 'Cards, picture and text, photo grids, questions and steps, as made from the templates.', panel: 'cards', change: 'Cards and buttons' },
  { key: 'flows', title: 'All your flows will look like this', note: 'The same flow shown as a row, as tabs and as parts to reveal. Flow colours come from Step buttons (flows) → Every flow, their animation too.', panel: 'flows', change: 'Every flow' },
  { key: 'buttons', title: 'All your buttons will look like this', note: 'Big, solid and text-link buttons with the glow that invites a click.', panel: 'buttons', change: 'Buttons' },
  { key: 'modals', title: 'All your pop-ups will look like this', note: 'Tap a button to open a sample modal: its width, background, corners and opening animation.', panel: 'modals', change: 'Every pop-up' },
  { key: 'settings', title: 'Your defaults at a glance', note: 'Every default this page follows, in one list. Change any of them and this page updates.', panel: 'style', change: 'Styles' }
];

/** Pictures for the samples: Library images first (so filters and overlays show), then the built-in scenes. */
export function samplePics(cfg) {
  const m = ((cfg && cfg.media) || []).filter((x) => x && x.id);
  const img = m.filter((x) => x.kind === 'image' || (!x.kind && x.url)).map((x) => x.id);
  const scenes = m.filter((x) => x.kind === 'scene').map((x) => x.id);
  const all = [...img, ...scenes];
  return all.length ? all : ['m-nebula', 'm-ridges', 'm-city', 'm-ocean'];
}

const ITEM = (id, en, ar, icon, extra = {}) => ({ id, kind: 'text', label: T2(en, ar), icon, svg: '', showIndex: false, detail: '', action: A(), anim: null, ...extra });
/** Sample flows, with no colours or animation of their own: they follow Global style. */
export function sampleFlows(pics) {
  const P = (i) => pics[i % pics.length];
  const items = (pre, withDetail) => [
    ITEM(pre + '1', 'Brief', 'الموجز', 'i-ear', withDetail ? { detail: T2('What the first step is about, in a line or two.', 'ما تدور حوله الخطوة الأولى، في سطر أو سطرين.'), media: P(0) } : {}),
    ITEM(pre + '2', 'Design', 'التصميم', 'i-idea', withDetail ? { detail: T2('What happens in the second step.', 'ما يحدث في الخطوة الثانية.'), media: P(1) } : {}),
    ITEM(pre + '3', 'Print', 'الطباعة', '', withDetail ? { detail: T2('What happens in the third step.', 'ما يحدث في الخطوة الثالثة.'), media: P(2) } : {}),
    { ...ITEM(pre + '4', 'Deliver', 'التسليم', '', withDetail ? { detail: T2('How the work reaches the client.', 'كيف يصل العمل إلى العميل.'), media: P(3) } : {}), kind: 'button', action: withDetail ? A() : A('modal', SG.media) }
  ];
  const base = (id, name, display, its) => ({ id, name, separator: 'dots3', size: 'm', progress: false, display, custom: { anim: false, colors: false }, colors: {}, items: its });
  const design = (id, name, d, pre) => ({ ...base(id, name, 'row', items(pre, true).map((x) => ({ ...x, kind: 'button', media: '', action: A() }))), design: d, details: true });
  return [base(SG.row, 'Sample flow (row)', 'row', items('r', false)), base(SG.tabs, 'Sample flow (tabs)', 'tabs', items('t', true)), base(SG.reveal, 'Sample flow (reveal)', 'reveal', items('v', true).slice(0, 3)),
    design(SG.orbit, 'Sample flow (circle)', 'orbit', 'o'), design(SG.timeline, 'Sample flow (vertical timeline)', 'timeline', 'l'), design(SG.path, 'Sample flow (step path)', 'path', 'p')];
}

/** Sample modals, with no look of their own: they follow Global style → Modals. */
export function sampleModals(pics) {
  const media = { id: SG.media, name: 'Sample pop-up (picture)', type: 1, kicker: T2('Sample pop-up', 'نافذة تجريبية'), title: T2('A title for this pop-up', 'عنوان لهذه النافذة'),
    text: T2('A short paragraph about the service or project. The picture, caption and button sit where they will on every pop-up of this kind.', 'فقرة قصيرة عن الخدمة أو المشروع. الصورة والتعليق والزر في أماكنها كما ستظهر في كل نافذة من هذا النوع.'),
    media: [pics[0]], caption: [T2('Caption', 'تعليق')], flowId: SG.row, more: { label: T2('More', 'المزيد'), action: A() } };
  const parts = ['service-detail', 'steps', 'cta-talk'].map((t) => sectionFromTemplate(t)).filter(Boolean);
  parts.forEach((s, i) => { s.id = '_sgm' + i; fillPics(s, pics, i); sampleLinks(s); });
  if (parts[0]) parts[0].anchor = 'start';
  const sections = { id: SG.sections, name: 'Sample pop-up (sections)', type: 5, kicker: T2('Sample pop-up', 'نافذة تجريبية'), title: T2('A pop-up made of sections', 'نافذة مكوّنة من أقسام'), text: T2('', ''), media: [], caption: [], flowId: '', sections: parts, more: { label: T2('', ''), action: A() } };
  return [media, sections];
}

/** Gives every empty picture in a sample section (and its items) one of the sample pictures. */
export function fillPics(sec, pics, start = 0) {
  let n = start;
  const next = () => pics[n++ % pics.length];
  if (sec && Object.prototype.hasOwnProperty.call(sec, 'media') && !sec.media) sec.media = next();
  ((sec && sec.items) || []).forEach((it) => { if (it && typeof it === 'object' && Object.prototype.hasOwnProperty.call(it, 'media') && !it.media) it.media = next(); });
  return sec;
}

/** Links in the samples open the sample modals, never a real page or modal of the site. */
export function sampleLinks(v) {
  if (Array.isArray(v)) { v.forEach(sampleLinks); return v; }
  if (!v || typeof v !== 'object') return v;
  const a = v.action;
  if (a && typeof a === 'object' && a.type && a.type !== 'none' && !(a.type === 'modal' && String(a.target || '').startsWith('_sg'))) v.action = A('modal', a.type === 'modal' ? SG.sections : SG.media);
  Object.keys(v).forEach((k) => { if (k !== 'action' && v[k] && typeof v[k] === 'object') sampleLinks(v[k]); });
  return v;
}

let seq = 0;
const make = (tid, patch = {}) => { const s = sectionFromTemplate(tid); if (!s) return null; s.id = '_sg' + (++seq); return Object.assign(s, patch); };
/** A label band goes before the section that starts each group. */
const tag = (s, key) => { const g = SG_GROUPS.find((x) => x.key === key); if (s && g) s._sg = { key: g.key, title: g.title, note: g.note, panel: g.panel, change: g.change }; return s; };

/** The sections of the style preview page, in order, each group starting with its label (sec._sg). */
export function styleSections(cfg) {
  seq = 0;
  const pics = samplePics(cfg), P = (i) => pics[i % pics.length];
  const own = (type, o) => ({ id: '_sg' + (++seq), type, ...blankSection(type), ...o });
  const out = [];
  const add = (key, list) => { const l = list.filter(Boolean); if (!l.length) return; tag(l[0], key); out.push(...l); };

  add('colours', [own('_sgColours', {}), own('_sgType', {})]);
  add('carousels', [own('heroCarousel', { flowId: SG.row, autoplay: true, hud: true, timing: {}, replayFlow: false, slides: [
    { eyebrow: T2('Sample slide 1', 'شريحة تجريبية 1'), title: T2('A big title for your slide', 'عنوان كبير لشريحتك'), lede: T2('One line about what this slide shows. The flow of buttons follows it.', 'سطر واحد عمّا تعرضه هذه الشريحة، يليه مسار الأزرار.'), media: P(0) },
    { eyebrow: T2('Sample slide 2', 'شريحة تجريبية 2'), title: T2('The next slide comes in like this', 'هكذا تدخل الشريحة التالية'), lede: T2('Slide changes, title reveal and timing are the defaults.', 'تغيّر الشرائح وظهور العنوان والتوقيت كلها من الإعدادات الافتراضية.'), media: P(1) },
    { eyebrow: T2('Sample slide 3', 'شريحة تجريبية 3'), title: T2('And a third one', 'وشريحة ثالثة'), lede: T2('', ''), media: P(2) }
  ] })]);
  add('pages', [
    own('pageBanner', { title: T2('A page title', 'عنوان الصفحة'), lede: T2('A short line under the page title.', 'سطر قصير تحت عنوان الصفحة.'), media: P(3) }),
    make('hero-page', { media: P(1), button: { label: T2('Request a quote', 'اطلب عرض سعر'), action: A('modal', SG.sections) } })
  ]);
  add('titles', [make('about-statement'), make('article', { eyebrow: T2('Article text', 'نص مقال'), title: T2('A heading for a longer text', 'عنوان لنص أطول'),
    body: T2('A first paragraph sets the scene. Words can be **bold** or *in italics*. Each paragraph is separated by an empty line.\n\n## A heading inside the text\n\n- A first point in a list\n- A second point\n- A third point\n\n> A short quote stands out from the text like this.\n\nA closing paragraph ends the part.',
      'فقرة أولى تمهّد للموضوع. يمكن أن تكون الكلمات **عريضة** أو *مائلة*. ويفصل سطر فارغ بين الفقرات.\n\n## عنوان داخل النص\n\n- نقطة أولى في قائمة\n- نقطة ثانية\n- نقطة ثالثة\n\n> هكذا يبرز اقتباس قصير من النص.\n\nفقرة ختامية تُنهي الجزء.') })]);
  const div = make('division-intro', { button: { label: T2('More', 'المزيد'), action: A('modal', SG.media) } });
  if (div) fillPics(div, pics, 2);
  add('sections', [div, make('service-features'), own('accordion', { items: [1, 2, 3].map((n) => ({ title: T2('Row ' + n, 'الصف ' + n), tags: [], text: T2('A line inside the row.', 'سطر داخل الصف.'), media: P(n), more: { label: '', action: A() } })) })]);
  add('blocks', [fillPics(make('cards-3') || {}, pics, 0), fillPics(make('image-left') || {}, pics, 3), make('gallery-masonry', { limit: 8, photos: pics.slice(0, 6).map((m, i) => ({ media: m, caption: T2('Caption ' + (i + 1), 'تعليق ' + (i + 1)), tag: '' })) }), make('steps'), make('faq'),
    make('tabs-pills', { items: (make('tabs-pills') || { items: [] }).items.map((x, i) => ({ ...x, media: P(i) })) }), make('compare', { media: P(0), image: P(1) }), make('strip-words'),
    make('bento-work', { items: (make('bento-work') || { items: [] }).items.slice(0, 5).map((x, i) => ({ ...x, media: P(i) })) })]);
  add('flows', [
    own('flowStrip', { eyebrow: T2('Flow as a row', 'مسار في صف'), title: T2('', ''), flowId: SG.row, display: 'row' }),
    own('flowStrip', { eyebrow: T2('Flow as tabs', 'مسار كتبويبات'), title: T2('', ''), flowId: SG.tabs, display: 'tabs' }),
    own('flowStrip', { eyebrow: T2('Flow that reveals parts', 'مسار يكشف الأجزاء'), title: T2('', ''), flowId: SG.reveal, display: 'reveal' }),
    own('flowStrip', { eyebrow: T2('Flow in a circle', 'مسار في دائرة'), title: T2('', ''), flowId: SG.orbit }),
    own('flowStrip', { eyebrow: T2('Flow as a vertical timeline', 'مسار كخط زمني عمودي'), title: T2('', ''), flowId: SG.timeline }),
    own('flowStrip', { eyebrow: T2('Flow as a step path', 'مسار كخطوات متصلة'), title: T2('', ''), flowId: SG.path })
  ]);
  add('buttons', [make('cta', { button: { label: T2('Get in touch', 'تواصل معنا'), action: A('modal', SG.media) } }), make('cta-quote', { button: { label: T2('Request a quote', 'اطلب عرض سعر'), action: A('modal', SG.sections) } }), make('cta-talk', { button: { label: T2('Talk to us', 'تحدّث معنا'), action: A('modal', SG.media) } })]);
  add('modals', [make('image-right', {
    title: T2('Open a sample pop-up', 'افتح نافذة تجريبية'), text: T2('Each button opens a pop-up with sample content, so you can see how every pop-up opens and looks.', 'كل زر يفتح نافذة بمحتوى تجريبي، لترى كيف تُفتح كل نافذة وكيف تبدو.'),
    media: P(2), bullets: [], button: { label: T2('Pop-up with a picture', 'نافذة مع صورة'), action: A('modal', SG.media) }, button2: { label: T2('Pop-up with sections', 'نافذة من أقسام'), action: A('modal', SG.sections) } })]);
  add('settings', [own('_sgSettings', {})]);
  out.forEach(sampleLinks);
  return out;
}

/** A copy of the draft with the style preview page, its sample flows and its sample modals added. The draft is not changed. */
export function styleGuideCfg(cfg) {
  if (!cfg) return cfg;
  const pics = samplePics(cfg);
  const page = { id: STYLE_PAGE, title: T2('How your site looks', 'كيف يبدو موقعك'), nav: false, layout: 'cinematic', sections: styleSections(cfg) };
  return { ...cfg, pages: [...(cfg.pages || []).filter((p) => p && p.id !== STYLE_PAGE), page], flows: [...(cfg.flows || []), ...sampleFlows(pics)], modals: [...(cfg.modals || []), ...sampleModals(pics)] };
}

/* ---------- the defaults at a glance ---------- */
const num = (v, d) => (v === undefined || v === null || v === '' ? d : v);
const times = (v) => '×' + (+num(v, 1)).toFixed(2).replace(/\.?0+$/, '');
const sec = (v) => (+v || 0) + ' s';
const col = (v, follows) => (v ? String(v) : 'follows ' + follows);
const on = (v) => (v ? 'on' : 'off');
/** Every default the preview follows: [{ group, rows: [[label, value, colour?]] }]. colour = a swatch to show. */
export function defaultsSummary(cfg) {
  const T = (cfg && cfg.theme) || {}, M = (cfg && cfg.motion) || {}, ty = T.type || {}, S = T.sections || {}, MD = T.modals || {}, F = M.flow || {}, ST = M.slideTiming || {};
  const IF = M.imageFx || {}, SF = M.sectionFx || {}, DE = M.deco || {}, MN = T.menu || {}, L = T.light || {}, CM = (cfg && cfg.colorMode) || {};
  const C = (label, v, follows) => [label, col(v, follows), v || ''];
  return [
    { group: 'Colours', panel: 'theme', rows: [C('Background (dark mode)', T.ink), C('Panels (dark mode)', T.panel), C('Text (dark mode)', T.fg), C('Accent (dark mode)', T.accent), C('Headings', T.heading, 'Text'), C('Small lines above titles', ty.subColor, 'Text'), C('Body text', ty.textColor, 'Text'), C('Icons', T.iconColor, 'Accent'),
      ['Visitors start in', CM.default === 'light' ? 'light mode' : CM.default === 'dark' ? 'dark mode' : 'their device\'s mode'], C('Light mode background', L.ink), C('Light mode accent', L.accent)] },
    { group: 'Type', panel: 'text', rows: [['Headings font', ty.titleFont || T.display || 'Sora'], ['Body font', T.body || 'Sora'], ['Arabic font', ty.arabic || 'IBM Plex Sans Arabic'], ['Page title size', times(ty.titleSize)], ['Heading size', times(ty.headingSize)], ['Subtitle size', times(ty.subSize)], ['Body size', times(ty.bodySize)], ['Label size', times(ty.labelSize)]] },
    { group: 'Sections', panel: 'layout', rows: [['Spacing', times(S.pad)], ['Spacing on phones', S.padPhone === '' || S.padPhone == null ? 'same' : times(S.padPhone)], ['Width on computers', widthLabel(S.width, 'Wide (1320 px, normal)')], C('Background', S.bg, 'page'), ['Background effect', (S.bgfx && S.bgfx.type) || 'none'], ['Edge shapes', edgeWords(siteEdges(cfg))], ['Heading style', DE.headStyle || 'none'], ['Card hover', DE.cardHover || 'none'], ['Icon animation', DE.iconAnim || 'pop'], ['Entrance', SF.in || 'none'], ['Exit', SF.out || 'none']] },
    { group: 'Pictures', panel: 'pictures', rows: [['Reveal', IF.reveal || 'none'], ['Shape', IF.shape || 'none'], ['Hover', IF.hover || 'none'], ['Colour overlay', (T.imageOverlay && T.imageOverlay.mode) || 'none'], ['Brightness', times(num(T.imageBrightness, 0.8))], ['Captions', T.captions === 'hide' ? 'hidden' : 'shown']] },
    { group: 'Carousels', panel: 'carousels', rows: [['Slide on screen', sec(num(M.slideDuration, 7))], ['Slide change', M.transition || 'wipe'], ['Title reveal', M.titleReveal || 'chars'], ['Slow zoom on pictures', on(M.kenBurns !== false)], ['Title starts at', sec(num(ST.title, 0))], ['Text starts at', sec(num(ST.text, 0.5))], ['Flow starts at', sec(num(ST.flow, 1.5))], C('Slide title colour', (T.slide || {}).title, 'Text')] },
    { group: 'Flows', panel: 'flows', rows: [['Animation', (F.mode || 'items') + ', ' + (F.preset || 'rise')], ['Length', sec(num(F.duration, 0.8))], ['Gap between items', sec(num(F.stagger, 0.06))], C('Text', (T.flow || {}).text, 'Text'), C('Accent', (T.flow || {}).accent, 'Accent')] },
    { group: 'Pop-ups', panel: 'modals', rows: [['Width', num(MD.width, 980) + ' px'], C('Background', MD.bg, 'Panels'), ['Corners', on(MD.corners !== false)], ['Blur behind', num(MD.blur, 4) + ' px'], ['Opens with', M.modalOpen || 'line'], ['Closes with', M.modalClose || 'auto']] },
    { group: 'Buttons and menu', panel: 'headerMenu', rows: [['Button glow', times(num(M.buttonGlow, 0.45))], ['Menu links', MN.linkStyle || 'underline'], ['Menu opens with', MN.open || 'fade'], ['Animation speed', times(num(M.speed, 1))], ['Scroll reveal', M.scrollReveal || 'rise']] }
  ];
}
