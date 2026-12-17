/* ================= NEWS: WHICH POSTS GO WHERE (pure) =================
   Used by newsviews.js (the slider, the News page, related posts on an article) and by data.js (the settings).
   No page or browser code here, so it is tested on its own in tests/news.test.ts. */
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const slugOf = (p) => p.slug || p.id;
import { inCategory, catChain } from './libcats'; // pure

export const NEWS_STYLES = [['grid', 'Cards'], ['list', 'List'], ['slider', 'Slider with effects (good for the Home page)'], ['magazine', 'News page (featured story, latest, by category)']];
export const SLIDER_EFFECTS = [['fade', 'Fade with slow zoom'], ['slide', 'Slide across'], ['zoom', 'Zoom through'], ['wipe', 'Wipe reveal'], ['blinds', 'Blinds'], ['mix', 'Mix (a different effect each time)']];
export const EFFECTS = ['fade', 'slide', 'zoom', 'wipe', 'blinds'];

/** The stories a slider shows: posts marked Featured first when "Featured first" is on, else newest; at most sec.limit. */
export function sliderPosts(posts, sec = {}) {
  const n = Math.max(1, Math.min(12, +sec.limit || 5));
  let list = (posts || []).slice();
  if (sec.pick === 'featured') { const f = list.filter((p) => p.featured); if (f.length) list = f; }
  else if (sec.pick === 'featuredFirst') list = [...list.filter((p) => p.featured), ...list.filter((p) => !p.featured)];
  return list.slice(0, n);
}

/** A news page: { featured, latest[], groups:[{cat, posts[]}], rest[] }. Every post shows once. posts: newest first. */
export function magazinePlan(posts, sec = {}) {
  const all = (posts || []).slice(); if (!all.length) return { featured: null, latest: [], groups: [], rest: [] };
  const featured = all.find((p) => p.featured) || all[0];
  const left = all.filter((p) => p !== featured);
  const nLatest = Math.max(0, Math.min(8, sec.latest == null || sec.latest === '' ? 4 : +sec.latest));
  const latest = left.slice(0, nLatest);
  let pool = left.slice(nLatest);
  const groups = [];
  if (sec.byCategory !== false) {
    const per = Math.max(1, Math.min(6, +sec.perCategory || 3)), order = [];
    pool.forEach((p) => { if (p.category && !order.includes(p.category)) order.push(p.category); });
    order.forEach((cat) => { const ps = pool.filter((p) => p.category === cat).slice(0, per); groups.push({ cat, posts: ps }); });
    const used = new Set(groups.flatMap((g) => g.posts));
    pool = pool.filter((p) => !used.has(p));
  }
  return { featured, latest, groups, rest: pool };
}

/** How close two posts' categories are in the tree: 10 the same, 6 one under the other, 4 the same parent, else 0. */
export function categoryNear(cfg, a, b) {
  if (!a || !b) return 0; if (a === b) return 10; if (!cfg) return 0;
  if (inCategory(cfg, a, b) || inCategory(cfg, b, a)) return 6;
  const pa = catChain(cfg, a), pb = catChain(cfg, b);
  return pa[1] && pb[1] && pa[1].id === pb[1].id ? 4 : 0;
}
/** Posts related to one post: same category (or near it in the tree when cfg is given), then most shared tags, then newest. posts: newest first. */
export function relatedPosts(posts, post, n = 3, cfg = null) {
  if (!post) return [];
  const tags = new Set((post.tags || []).map((x) => P(x).toLowerCase()).filter(Boolean));
  const score = (p) => categoryNear(cfg, post.category, p.category) + (p.tags || []).filter((x) => tags.has(P(x).toLowerCase())).length;
  return (posts || []).filter((p) => p !== post && slugOf(p) !== slugOf(post))
    .map((p, i) => ({ p, s: score(p), i })).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, Math.max(0, +n || 0)).map((x) => x.p);
}

/** The newer and older story next to one post. posts: newest first. */
export function neighbours(posts, post) {
  const i = (posts || []).findIndex((p) => p === post || slugOf(p) === slugOf(post));
  if (i < 0) return { newer: null, older: null };
  return { newer: posts[i - 1] || null, older: posts[i + 1] || null };
}

/** About how long a post takes to read, in minutes (200 words a minute), or 0 for a short one. */
export function readMinutes(body) {
  const words = String(P(body) || '').replace(/[#*_>`\[\]()!-]/g, ' ').split(/\s+/).filter(Boolean).length;
  return words < 120 ? 0 : Math.max(1, Math.round(words / 200));
}

/** Settings a new Blog posts section starts with (the slider and News page ones only matter for those styles). */
export const NEWS_BLANK = { pick: 'newest', effect: 'fade', duration: 6, autoplay: true, speed: 1.1, height: 'm', arrows: true, thumbs: true, excerpt: true, seeAll: true, latest: 4, byCategory: true, perCategory: 3, related: 3, count: true };
