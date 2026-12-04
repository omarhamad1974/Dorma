/* Settings for c31.cjs (one category list and auto pictures): the starter site grouped under the two divisions, sample
   pictures (put them first in public/library/print|gifts|brand/zz-sample-*.jpg, any pictures; delete them afterwards),
   the Print page set to Print with a cards section whose pictures fill themselves and a Photo grid that follows the page.
   Run: npx vite-node c40cfg.mjs, then node c40.cjs */
import { STARTER, normalize, SECTION_BLANK } from '../../../src/studio/data.js';
import { groupByDivision } from '../../../src/studio/libcats.js';
import { writeFileSync, readdirSync } from 'node:fs';
const c = normalize(STARTER);
c.site.languages = 'both';
groupByDivision(c);
c.categories.push({ id: 'packaging', label: { en: 'Packaging', ar: 'التغليف' }, parent: 'print-production', page: 'packaging' });
['print', 'gifts', 'brand'].forEach((cat) => readdirSync('../../../public/library/' + cat).filter((f) => f.startsWith('zz-')).forEach((f, i) =>
  c.media.push({ id: 'm-' + cat + '-' + i, label: 'Sample ' + cat + ' ' + (i + 1), kind: 'image', path: cat + '/' + f, category: cat, tags: [], alt: '', added: '2026-11-' + (10 + i) + 'T10:00:00Z' })));
const print = c.pages.find((p) => p.id === 'print');
print.category = 'print';
print.sections.splice(2, 0,
  { id: 's-auto-cards', type: 'cards', ...SECTION_BLANK.cards(), eyebrow: { en: 'Print', ar: 'الطباعة' }, title: { en: 'What we print', ar: 'ما نطبعه' },
    items: ['Brochures', 'Packaging', 'Signage'].map((t, i) => ({ id: 'c' + i, title: { en: t, ar: ['كتيبات', 'تغليف', 'لافتات'][i] }, text: { en: 'A short line about it.', ar: 'سطر قصير عنها.' }, media: '' })),
    autoPics: { on: true, category: '', order: 'newest', unusedFirst: true, kinds: 'image', every: false } },
  { id: 's-auto-grid', type: 'gallery', ...SECTION_BLANK.gallery(), title: { en: 'Recent print work', ar: 'أحدث أعمال الطباعة' }, source: 'library', categories: [], kinds: 'image', limit: 6 });
writeFileSync(process.env.CFG || 'cats-demo.json', JSON.stringify(c));
console.log('media', c.media.filter((m) => m.path).length);
