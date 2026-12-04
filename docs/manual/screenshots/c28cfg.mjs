/* Settings for c28.cjs (breadcrumbs, banner, name labels): the starter site with Printing & Finishing under
   Print & Production in the breadcrumbs, and two pages that start with a banner (one picture, one colour).
   Run: npx vite-node c28cfg.mjs, then node c28.cjs */
import { STARTER, normalize, SECTION_BLANK } from '../../../src/studio/data.js';
import { switchTop } from '../../../src/studio/banner.js';
import { writeFileSync } from 'node:fs';
const c = normalize(STARTER);
c.site.languages = 'both';
const pg = (id) => c.pages.find((p) => p.id === id);
let n = 0; const make = (type) => ({ id: 's-bn' + (++n), type, ...SECTION_BLANK[type]() });
pg('printing-finishing').parent = 'print';
pg('packaging').parent = 'print';
switchTop(pg('agency'), 'banner', make);
switchTop(pg('packaging'), 'banner', make);
Object.assign(pg('packaging').sections[0], { media: '', bg: '#0072bc', height: 's', lede: { en: 'Boxes, bags and labels that carry the brand.', ar: 'علب وأكياس وملصقات تحمل علامتك.' } });
Object.assign(pg('agency').sections[0], { height: 'm', button: { label: { en: 'Talk to us', ar: 'تواصل معنا' }, action: { type: 'modal', target: 'md-quote' } } });
writeFileSync(process.env.CFG || 'crumbs-demo.json', JSON.stringify(c));
console.log('ok', pg('agency').sections.map((s) => s.type + (s.hidden ? '(hidden)' : '')).join(','));
