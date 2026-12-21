/* ================= SERVICE TEXTS (pure) =================
   Writing help → Missing texts → Services (svctextspanel.js): the texts of each service, in the order they are
   edited there, which Write every service part writes each one (svcrefs.js WRITE_PARTS), and the word counts. */

import { textLengths } from './ailengths.js';

/** key: where it lives on the service (cfg.categories entry). write: the serviceWrite part. long: a paragraph box. */
export const PARTS = [
  { key: 'label', write: 'nameAr', label: 'Name', long: false, hint: 'The AI writes only a missing Arabic name; the English name is yours.' },
  { key: 'short', write: 'short', label: 'Short name', long: false, optional: true, hint: 'Optional: for tight spaces (menus, tabs, small cards), shown where a Services section has "Use short names" on.' },
  { key: 'text', write: 'brief', label: 'Short description', long: true, hint: 'The line on its cards, pop-up and page banner.' },
  { key: 'desc', write: 'desc', label: 'Detailed description', long: true, hint: 'Its pop-up, "Opens right here" panels and pages made from it.' },
];

/** Words in a text (Arabic or English), ignoring formatting marks. */
export function wordCount(s) {
  const t = String(s == null ? '' : s).replace(/[*#>_`\-]+/g, ' ').trim();
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
}

/** The word range asked for a part in one language ([min, max]) from Writing help → AI writer → Lengths and style, or null. */
export function partWords(key, ai = {}, lang = 'en') {
  const part = key === 'text' ? 'brief' : key === 'desc' ? 'desc' : '';
  return part ? textLengths(ai)[part][lang === 'ar' ? 'ar' : 'en'] : null;
}
