/* Which groups of a tab start folded on a phone (shortphone.js, comfort.js). Pure, so tests/shortphone.test.ts can check it.
   A list names the groups that fold; { all, but } folds every group except the named ones. Names match the start of a title.
   What is used most on a tab stays open; the rest is one tap away, and the browser remembers what the editor opened. */
export const PHONE_FOLDS = {
  categories: ['your services tree at a glance', 'service texts', 'library folders'],
  health: { all: true, but: ['site connection'] },
  langcheck: { all: true, but: ['fill everything', 'services to check', 'articles to check', 'texts with an older'] },
  missing: { all: true, but: [] },
  style: ['site styles', 'site at a glance', 'styles', 'palettes', 'site style or custom'],
  theme: ['fine-tune', 'matching extra', 'my colours', 'text colours', 'carousels and heroes'],
  iconLook: ['your services'],
  layout: ['section backgrounds', 'section edges', 'how sections arrive', 'carousels, pop-ups'],
  pictures: { all: true, but: ['pictures for the website', 'image filter'] },
  motion: { all: true, but: ['motion level', 'preview', 'overall'] },
  headerMenu: ['header colours', 'header links', 'full-screen menu'],
  logo: { all: true, but: ['white on dark', 'header'] },
  waButton: ['words and greeting'],
  modals: ['service pop-ups', 'fill missing', 'small lines', 'services on this', 'category and auto'],
  pages: ['small lines', 'fill missing', 'services on this'],
  blog: ['create an article', 'articles without'],
  shop: ['logo on the products', 'product categories', 'photo backdrop', 'wish list', 'price and minimum', 'service page', 'showing'],
  site: { all: true, but: ['brand and home page'] },
  seo: ['pages in search'],
  sites: ['kits'],
  stock: ['set up'],
  ai: { all: true, but: ['status', 'settings', 'try it'] },
  svcRefs: ['your references file', 'house rules'],
  glossary: ['words to avoid', 'closing lines', 'tone and wording', 'check a text', 'add names'],
  social: ['colours and logo', 'video', 'what make everything'],
  socialSet: { all: true, but: ['connections'] },
  socialTemplates: ['3. timing', 'slides', 'music', 'voiceover'],
  socialVideo: ['ad templates', '2. look', 'ad words', '3. logo', '4. length', '5. closing', '6. music', 'voiceover'],
};

const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
/** Does this group of this tab start folded on a phone? */
export function startsFolded(panel, title) {
  const r = Object.prototype.hasOwnProperty.call(PHONE_FOLDS, panel) ? PHONE_FOLDS[panel] : null; if (!r) return false;
  const t = norm(title), hit = (list) => list.some((x) => t.startsWith(x));
  return Array.isArray(r) ? hit(r) : r.all && !hit(r.but);
}
