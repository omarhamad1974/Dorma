/* Settings for c24.cjs (news slider, News page, article page): the starter site with Dorma's published posts
   (titles, summaries and categories as on the live site, starter pictures standing in for the covers),
   a news slider on Home and the News page layout. Run: npx vite-node c24cfg.mjs, then CFG=news-demo.json node c24.cjs */
import { STARTER, normalize, SECTION_BLANK } from '../../../src/studio/data.js';
import { TEMPLATES } from '../../../src/studio/blocks.js';
import { writeFileSync } from 'node:fs';
const c = normalize(STARTER);
const T = (id, extra = {}) => { const t = TEMPLATES.find((x) => x.id === id); return { id: 's-' + id, type: t.type, ...SECTION_BLANK[t.type](), ...t.make(), ...extra }; };
c.site.languages = 'both';
c.categories = [{ id: 'brand', label: { en: 'Brand & Identity', ar: 'العلامة والهوية' } }, { id: 'events', label: { en: 'Events & Activations', ar: 'المعارض والفعاليات' } }, { id: 'print', label: { en: 'Print & Packaging', ar: 'الطباعة والتغليف' } }, { id: 'gifts', label: { en: 'Giveaways', ar: 'الهدايا الدعائية' } }, { id: 'marketing-and-strategy', label: { en: 'Marketing & Strategy', ar: 'التسويق والاستراتيجية' } }, ...c.categories.filter((x) => !['brand', 'events', 'print', 'gifts'].includes(x.id))];
const scenes = ['m-city', 'm-ocean', 'm-nebula', 'm-ridges', 'm-city-2', 'm-ocean-2', 'm-nebula-2', 'm-ridges-2'];
const body = (en) => ({ en: en + ' is a subject that deserves attention well before a business commits to a campaign or production brief. The decisions involved can influence cost, customer experience and the consistency of the brand.\n\n## Start with the purpose\n\n' + 'The first decision is not about appearance or the number of deliverables. It is about the outcome the business expects. Discuss this with the people who will use the result, not only the people approving the purchase. '.repeat(6) + '\n\n## Compare the options\n\n' + 'Ask suppliers or colleagues to explain the trade-offs in terms of the actual project rather than presenting a generic list of advantages. '.repeat(6), ar: '' });
const P = (id, slug, en, ar, category, date, tags, featured = false) => ({ id, slug, kind: 'article', title: { en, ar }, excerpt: { en: 'Five practical considerations for ' + en.charAt(0).toLowerCase() + en.slice(1).replace(/\?$/, '') + ', with guidance for business decision makers.', ar: 'خمسة اعتبارات عملية مع إرشادات لمتخذي القرار في قطاع الأعمال.' }, category, date, tags, author: 'Dorma Advertising', cover: '', body: body(en), published: true, featured, publishAt: '', hideAt: '' });
c.posts = [
  P('p-8e4hne', 'booth-design', 'Technical principles of effective exhibition booth design', 'المعايير الفنية لتصميم أجنحة المعارض', 'events', '2026-12-02', ['visitor circulation', 'lighting and power'], true),
  P('p-s5cj6e', 'digital-offset', 'Digital versus offset printing: choosing the right process', 'الفرق بين الطباعة الرقمية والأوفست', 'print', '2026-12-02', ['run length', 'colour consistency']),
  P('p-uvj0qz', 'giveaways-value', 'Do promotional giveaways really matter?', 'هل الهدايا الدعائية مهمة بالفعل؟', 'gifts', '2026-12-02', ['branding quality']),
  P('p-jnzx1b', 'colour-meaning', 'How colour influences brand communication', 'معاني الألوان وتأثيرها في التواصل البصري', 'brand', '2026-12-02', ['colour consistency']),
  P('p-3cxsfu', 'print-finishing', 'Print finishing techniques and when to use them', 'أنواع تشطيبات الطباعة ومتى نستخدمها', 'print', '2026-12-01', ['lamination', 'spot UV']),
  P('p-44clim', 'creative-inspiration', 'Creative ideas that can inspire your next campaign', 'أفكار إبداعية قد تلهم حملتك القادمة', 'brand', '2026-12-01', ['interactive displays']),
  P('p-w61rwp', 'advertising-budget', 'How to build a realistic advertising budget', 'كيف تضع ميزانية واقعية للدعاية؟', 'marketing-and-strategy', '2026-11-30', ['production costs']),
  P('p-a8myob', 'agency-selection', 'How to choose the right advertising agency', 'كيف تختار وكالة الدعاية المناسبة لك؟', 'marketing-and-strategy', '2026-11-29', ['production capability']),
  P('p-ftrzp9', 'internal-branding', 'Corporate internal branding: bringing identity into the workplace', 'الهوية المؤسسية الداخلية في بيئة العمل', 'brand', '2026-11-28', ['wayfinding']),
  P('p-exhibition', 'make-your-exhibition-space-count', 'From an allocated space to a considered presence', 'من مساحة مخصصة إلى حضور مدروس', 'events', '2026-11-24', ['Exhibitions', 'Booths']),
  P('p-process', 'understand-shape-deliver', 'Understand, shape, deliver: how we bring a brief together', 'افهم، شكّل، سلّم: كيف نجمع عناصر الموجز', 'brand', '2026-11-20', ['Process']),
];
c.posts.forEach((p, i) => { p.cover = scenes[i % scenes.length]; });
const home = c.pages.find((p) => p.id === c.site.homePage) || c.pages[0];
home.sections.splice(1, 0, T('news-slider', { id: 's-news-slider', title: { en: 'News & Insights', ar: 'الأخبار والمقالات' }, effect: process.env.FX || 'fade' }));
const news = c.pages.find((p) => p.id === 'news');
const s = news.sections.find((x) => x.type === 'blog'); Object.assign(s, { style: 'magazine', limit: 0, title: { en: 'News & Insights', ar: 'الأخبار والمقالات' } });
writeFileSync(process.env.CFG || 'news-demo.json', JSON.stringify(c));
console.log(home.id, home.sections.map((x) => x.type).join(','), '| news:', news.sections.map((x) => x.type + ':' + x.style).join(','));
