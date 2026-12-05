/* Settings for c42.cjs (Tabs, Before and after, Moving strip, Tile grid sections and the Circle, Vertical timeline and
   Step path flow designs): the starter site plus a hidden "new-sections" page. Run: npx vite-node c42cfg.mjs, then CFG=new-sections.json node c42.cjs */
import { STARTER, normalize, SECTION_BLANK } from '../../../src/studio/data.js';
import { TEMPLATES } from '../../../src/studio/blocks.js';
import { writeFileSync } from 'node:fs';
const c = normalize(STARTER);
c.site.languages = 'both';
const T = (id, extra = {}) => { const t = TEMPLATES.find((x) => x.id === id); return { id: 's-' + id, type: t.type, ...SECTION_BLANK[t.type](), ...t.make(), ...extra }; };
const pics = ['m-ridges', 'm-ocean', 'm-nebula', 'm-city', 'm-ridges-2', 'm-city-2'].filter((id) => c.media.some((m) => m.id === id));
const P = (i) => pics[i % pics.length];
const T2 = (en, ar) => ({ en, ar });
const it = (en, ar, den, dar) => ({ id: 'x' + en.length + en[0], kind: 'button', label: T2(en, ar), icon: '', svg: '', showIndex: false, detail: T2(den, dar), action: { type: 'none', target: '' }, anim: null });
const steps = [it('Brief', 'الموجز', 'Tell us what you need.', 'أخبرنا بما تحتاجه.'), it('Design', 'التصميم', 'We share ideas and samples.', 'نشاركك الأفكار والنماذج.'),
  it('Print', 'الطباعة', 'On the agreed material.', 'على الخامة المتفق عليها.'), it('Finish', 'التشطيب', 'Cutting, binding, lamination.', 'القص والتجليد والتغليف.'), it('Deliver', 'التسليم', 'Packed and delivered.', 'تغليف وتوصيل.')];
const flow = (id, name, design, extra = {}) => ({ id, name, separator: 'dots3', size: 'm', progress: false, display: 'row', design, center: '', spin: false, details: true, numbers: false,
  anim: { mode: 'items', preset: 'pop', duration: 0.8, stagger: 0.12, delay: 0 }, custom: { anim: true, colors: false }, colors: {}, items: JSON.parse(JSON.stringify(steps)), ...extra });
c.flows.push(flow('f-orbit', 'Circle demo', 'orbit', { center: T2('How a print job runs', 'كيف تسير مهمة الطباعة') }), flow('f-timeline', 'Timeline demo', 'timeline'), flow('f-path', 'Step path demo', 'path', { numbers: true }));
const fs = (id, flowId, title) => ({ id, type: 'flowStrip', ...SECTION_BLANK.flowStrip(), eyebrow: T2('Flow design', 'تصميم المسار'), title, flowId });
c.pages.push({ id: 'new-sections', title: T2('New sections', 'أقسام جديدة'), nav: false, layout: (c.pages[0] || {}).layout, sections: [
  T('tabs-services', { items: T('tabs-services').items.map((x, i) => ({ ...x, media: P(i) })) }),
  T('tabs-cards', { items: T('tabs-cards').items.map((x, i) => ({ ...x, media: P(i + 2) })) }),
  T('compare', { media: P(1), image: P(0) }),
  T('strip-words'),
  T('strip-logos', { items: pics.slice(0, 5).map((m, i) => ({ media: m, text: 'Sample ' + (i + 1), icon: '', action: { type: 'none', target: '' } })), height: 70 }),
  T('bento-services', { items: T('bento-services').items.map((x, i) => (i === 1 || i === 2 || i === 5 ? { ...x, media: P(i) } : x)) }),
  T('bento-work', { items: T('bento-work').items.map((x, i) => ({ ...x, media: P(i) })) }),
  fs('s-orbit', 'f-orbit', T2('Circle', 'دائرة')), fs('s-timeline', 'f-timeline', T2('Vertical timeline', 'خط زمني عمودي')), fs('s-path', 'f-path', T2('Step path', 'مسار الخطوات')),
  T('strip-band'),
] });
writeFileSync(process.env.CFG || 'new-sections.json', JSON.stringify(c));
console.log('media', pics.join(','));
