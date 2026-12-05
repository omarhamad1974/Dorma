/* Settings for c45.cjs (Sites and kits, the New site wizard): the starter site with sample pictures in three categories
   (put them first in public/library/events|content|brand/zz-sample-*.jpg, any pictures; delete them afterwards).
   Run: npx vite-node c45cfg.mjs, then node c45.cjs */
import { STARTER, normalize } from '../../../src/studio/data.js';
import { writeFileSync, readdirSync } from 'node:fs';
const c = normalize(STARTER);
c.site.languages = 'both';
['events', 'content', 'brand'].forEach((cat) => readdirSync('../../../public/library/' + cat).filter((f) => f.startsWith('zz-')).forEach((f, i) =>
  c.media.push({ id: 'm-' + cat + '-' + i, label: 'Sample ' + cat + ' ' + (i + 1), kind: 'image', path: cat + '/' + f, category: cat, tags: [], alt: '', added: '2026-11-' + (10 + i) + 'T10:00:00Z' })));
writeFileSync(process.env.CFG || 'sites-demo.json', JSON.stringify(c));
console.log('media', c.media.filter((m) => m.path).length);
