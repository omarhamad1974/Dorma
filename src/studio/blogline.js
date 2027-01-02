/* ================= BLOG LINE (pure) =================
   From an approved topic to an article on the site, with the fewest AI requests (Social → Content plan → Articles; Dorma X phase 6):
   1. approved topics without an article are written in one run: one request for the English, one for the Arabic;
   2. the drafts are read and approved, all complete ones in one press;
   3. approved ones become posts of the site that is open, each with its service and a cover from that service's Library
      pictures: as drafts, or with a day each to appear by itself. Nothing is visible before Publish.
   Also the blog page itself for a site that has none. Screen: bloglinepanel.js. */
/* hideEmpty on the Home part: no heading over nothing until the first article shows. */
import { cleanPiece, pieceOf, pieceIssues, flagWords, divisionOf, withSheet, pillarOf } from './contentplan';
import { postFromPiece, findPost } from './contentsend';
import { FORM_BLANK } from './articlemodel';
import { blankSection } from './blocks';
import { styleKind } from './secstyle';

const clone = (v) => JSON.parse(JSON.stringify(v));

/* ---------- 1. writing ---------- */
/** Approved topics of a division that should get an article and have none. needs = it waits for facts or photos from the company. */
export const toWrite = (topics, div) => topics.filter((t) => t.status === 'approved' && t.division === div && (!t.formats.length || t.formats.includes('article')) && !pieceOf(t, div, 'article'))
  .map((t) => ({ t, needs: String(t.needs || '').trim() }));
/** What the article writer gets for a topic: the form of "Create an article", filled from the plan. */
export function writeForm(cfg, setup, t, { length = 'medium' } = {}) {
  const d = divisionOf(withSheet(setup, cfg), t.division), at = pillarOf(setup, t.pillar), two = (x) => x.en || x.ar || '';
  const line = (k, v) => (v ? k + ': ' + v : '');
  return { ...FORM_BLANK(), type: 'howto', length, topic: two(t.title), category: (t.services || []).find((s) => (cfg.categories || []).some((c) => c && c.id === s)) || '',
    notes: [two(t.brief), line('Readers', t.audience || (d && d.readers)), line('What they are deciding', t.need), line('Theme', at && at.pillar.about), line('Voice', d && d.voice), line('Never claim', d && d.never), line('Ends with', d && d.cta), line('Facts and sources from the editor', [t.notes, t.sources].filter(Boolean).join(' ')), setup.rules].filter(Boolean).join('\n').slice(0, 3800) };
}
/** The draft text of the plan from the two answers. en, ar = { title, excerpt, body, tags } (ar may be null). */
export function articlePiece(div, en, ar) {
  const a = ar || { title: '', excerpt: '', body: '' };
  return cleanPiece({ div, kind: 'article', status: 'draft', data: { title: { en: en.title, ar: a.title }, summary: { en: en.excerpt, ar: a.excerpt }, tags: { en: (en.tags || []).join(', '), ar: '' }, body: { en: en.body, ar: a.body } } });
}

/* ---------- 2. reading and approving ---------- */
/** Draft articles of a division with what still stops them. */
export const toRead = (setup, topics, div, avoid = '') => topics.filter((t) => t.status !== 'parked').flatMap((t) => { const p = pieceOf(t, div, 'article'); return p && p.status === 'draft' ? [{ t, p, ...pieceIssues(p, flagWords(setup, div, avoid)) }] : []; });

/* ---------- 3. onto the site ---------- */
/** Approved articles not on this site yet. */
export const toPlace = (cfg, topics, div) => topics.flatMap((t) => { const p = pieceOf(t, div, 'article'); return p && p.status === 'approved' && !p.sent && !findPost(cfg.posts, t, p) ? [{ t, p }] : []; });
/** Days for n articles: the first on start (YYYY-MM-DD) at hour, then one every `every` days. ISO times of this device. */
export function publishDays(n, start, every = 7, hour = 10) {
  const [y, m, d] = String(start).split('-').map(Number); return Array.from({ length: n }, (_, i) => new Date(y, m - 1, d + i * Math.max(1, every), hour).toISOString());
}
/**
 * Makes the posts. mode 'draft' = not published; 'dates' = published with a day each. cover(category, title) → a picture id or ''.
 * Returns [{ t, p, post }] and adds the posts to cfg.
 * @param {any} cfg @param {any[]} rows
 * @param {{ mode?: string, start?: string, every?: number, today: string, id: (i: number) => string, cover?: (category: string, title: string) => string }} o
 */
export function placeArticles(cfg, rows, { mode = 'draft', start = '', every = 7, today, id, cover = () => '' }) {
  const days = mode === 'dates' ? publishDays(rows.length, start || today, every) : [];
  cfg.posts = Array.isArray(cfg.posts) ? cfg.posts : [];
  return rows.map(({ t, p }, i) => {
    const post = postFromPiece(cfg, t, p, { id: id(i), today: days[i] ? days[i].slice(0, 10) : today });
    post.cover = cover(post.category, p.data.title.en) || ''; if (days[i]) { post.published = true; post.publishAt = days[i]; }
    cfg.posts.push(post); return { t, p, post };
  });
}

/* ---------- the blog page ---------- */
const WORDS = { page: { en: 'Articles', ar: 'مقالات' }, home: { en: 'Latest articles', ar: 'أحدث المقالات' } };
const live = (s) => s && s.type === 'blog' && !s.hidden;
/** What the site has: page = a page that lists the posts, home = its home page shows some. */
export function blogState(cfg) {
  const pages = (cfg.pages || []).filter(Boolean), home = pages.find((p) => p.id === (cfg.site || {}).homePage) || pages[0];
  const page = pages.find((p) => p !== home && (p.sections || []).some((s) => live(s) && styleKind(s) !== 'slider'));
  return { page: page ? page.id : '', home: !!(home && (home.sections || []).some(live)), homeId: home ? home.id : '' };
}
/** Adds what is missing: an Articles page in the menu with the look of the home page, and the three latest on Home (before its last section). Returns { page, home, undo }. */
export function addBlog(cfg, uid = (() => { let n = 0; return () => 'bl-' + (++n); })()) {
  const was = { pages: cfg.pages.slice(), home: null }, st = blogState(cfg), home = cfg.pages.find((p) => p.id === st.homeId), two = (v) => ((cfg.site || {}).languages === 'both' ? { ...v } : (cfg.site || {}).languages === 'ar' ? v.ar : v.en);
  const sec = (title, more) => ({ ...clone(blankSection('blog') || {}), id: uid(), type: 'blog', title: two(title), ...more });
  let id = st.page; const made = { page: false, home: false };
  if (!id) {
    id = 'articles'; for (let n = 2; cfg.pages.some((p) => p.id === id); n++) id = 'articles-' + n;
    const look = Object.fromEntries(Object.entries(home || {}).filter(([k]) => !['id', 'title', 'sections', 'nav', 'parent', 'category', 'hidden', 'seo', 'label', 'anchor'].includes(k)));
    const pg = { layout: 'cinematic', ...clone(look), id, title: two(WORDS.page), nav: true, sections: [sec(WORDS.page, { style: 'magazine', limit: 0, filters: true })] };
    const about = cfg.pages.findIndex((p) => p.id === 'about' || p.id === 'contact'); cfg.pages.splice(about < 0 ? cfg.pages.length : about, 0, pg); made.page = true;
  }
  if (home && !st.home) { was.home = home.sections.slice(); home.sections.splice(Math.max(0, home.sections.length - 1), 0, sec(WORDS.home, { style: 'grid', limit: 3, filters: false, hideEmpty: true })); made.home = true; }
  return { ...made, id, undo: () => { cfg.pages.splice(0, cfg.pages.length, ...was.pages); if (was.home) home.sections.splice(0, home.sections.length, ...was.home); } };
}
