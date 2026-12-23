/* ================= STUDIO › NEWS AND ARTICLES › SELECT SEVERAL (pure) =================
   Tick several posts, then delete, duplicate, publish or unpublish them together.
   No DOM, so it is tested (tests/postbulk.test.ts). The panel is in postbulkpanel.js; Pages has the same in pagebulk.js.
   Buttons and links on the rest of the site that open a deleted post can go to the page that lists the posts,
   be cleared, or be left as they are (Site care → Health check lists them). */
import { locate } from './health';
import { styleKind } from './secstyle';
import { byNewest } from './schedule';

/** The ticked posts that still exist, newest first (the order of the list). */
export function pickedPosts(cfg, ids) {
  const set = ids instanceof Set ? ids : new Set(ids || []);
  return (cfg.posts || []).filter((p) => p && set.has(p.id)).sort(byNewest);
}

/** The page that lists the posts (a Blog posts section that isn't the slider), else the home page, else null. */
export function newsPage(cfg) {
  const pages = (cfg.pages || []).filter(Boolean);
  return pages.find((p) => (p.sections || []).some((s) => s && s.type === 'blog' && !s.hidden && styleKind(s) !== 'slider'))
    || pages.find((p) => p.id === (cfg.site || {}).homePage) || null;
}

/** Every {type:"post", target} in the settings that opens one of these posts, except inside those posts. fn(action, path) */
function eachLinkTo(cfg, gone, fn) {
  const seen = new Set();
  const walk = (v, path) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v);
    if (path.length === 2 && path[0].k === 'posts' && gone.has(v.id)) return;
    if (v.type === 'post' && gone.has(v.target)) fn(v, path);
    Object.keys(v).forEach((k) => walk(v[k], [...path, { k: Array.isArray(v) ? +k : k, v: v[k] }]));
  };
  walk(cfg, []);
}

/** What deleting these posts would touch: { posts, live: how many are published, links: [{ where, target }] }. */
export function postsImpact(cfg, ids) {
  const posts = pickedPosts(cfg, ids), links = [];
  eachLinkTo(cfg, new Set(posts.map((p) => p.id)), (a, path) => links.push({ where: locate(cfg, path).where || 'Site', target: a.target }));
  return { posts, live: posts.filter((p) => p.published).length, links };
}

/**
 * Deletes the ticked posts. links: "news" sends buttons that opened them to the page that lists the posts,
 * "clear" makes them do nothing, "keep" leaves them. Returns { removed: ids, relinked: n }.
 */
export function deletePosts(cfg, ids, { links = 'news' } = {}) {
  const gone = new Set(pickedPosts(cfg, ids).map((p) => p.id));
  if (!gone.size) return { removed: [], relinked: 0 };
  let relinked = 0;
  if (links !== 'keep') {
    const to = links === 'news' ? newsPage(cfg) : null, hits = [];
    eachLinkTo(cfg, gone, (a) => hits.push(a));
    hits.forEach((a) => { a.type = to ? 'page' : 'none'; a.target = to ? to.id : ''; delete a.section; });
    relinked = hits.length;
  }
  for (let i = cfg.posts.length - 1; i >= 0; i--) if (cfg.posts[i] && gone.has(cfg.posts[i].id)) cfg.posts.splice(i, 1);
  return { removed: [...gone], relinked };
}

/** Copies each ticked post as an unpublished draft with its own address and no show/hide times. Returns the copies. */
export function duplicatePosts(cfg, ids, newId) {
  return pickedPosts(cfg, ids).map((p) => {
    const c = JSON.parse(JSON.stringify(p));
    const base = (p.slug || p.id) + '-copy'; let slug = base, n = 2;
    while (cfg.posts.some((x) => x && (x.slug || x.id) === slug)) slug = base + '-' + n++;
    Object.assign(c, { id: newId(), slug, title: copyTitle(p.title), published: false, featured: false, publishAt: '', hideAt: '' });
    cfg.posts.splice(cfg.posts.indexOf(p) + 1, 0, c);
    return c;
  });
}
const copyTitle = (t) => (t && typeof t === 'object'
  ? { ...t, ...(t.en ? { en: t.en + ' (copy)' } : {}), ...(t.ar ? { ar: t.ar + ' (نسخة)' } : {}) }
  : (t || 'Untitled') + ' (copy)');

/** Publishes (on=true) or unpublishes the ticked posts; show/hide times are kept. Returns how many changed. */
export function setPostsPublished(cfg, ids, on) {
  let n = 0;
  pickedPosts(cfg, ids).forEach((p) => { if (!!p.published !== !!on) { p.published = !!on; n++; } });
  return n;
}
