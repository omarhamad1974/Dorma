/* Content plan, Phase 2: an approved text goes to News and articles (an unpublished draft) or to the Social calendar.
   Pure; contentplanpanel.js saves. Only the written text travels: the plan's private notes never do. tests/contentsend.test.ts. */
import { txSet, slugFor } from './articlemodel';

export const SOCIAL_KINDS = ['linkedin', 'facebook', 'instagram'];
export const sendKey = (t, p) => ['plan', t.id, p.div, p.kind].join(':');
/** Where a piece can go: 'article', 'social' or '' (carousels and videos are not sent yet). */
export const sendTarget = (kind) => (kind === 'article' ? 'article' : SOCIAL_KINDS.includes(kind) ? 'social' : '');

/** The draft post already made from this piece, or null. */
export const findPost = (posts, t, p) => (posts || []).find((x) => x.from === sendKey(t, p) || (p.sent && x.id === p.sent.ref)) || null;
export const findEntry = (entries, t, p) => (entries || []).find((x) => x.source === sendKey(t, p) || (p.sent && x.id === p.sent.ref)) || null;

export function postFromPiece(cfg, t, p, { id, today }) {
  const site = cfg.site || {}, langs = site.languages, d = p.data;
  const both = (v) => txSet(txSet('', 'en', v.en, langs), 'ar', v.ar, langs);
  return { id, slug: slugFor(d.title.en, (cfg.posts || []).map((x) => x.slug)), kind: 'article', title: both(d.title), date: today, category: (t.services || []).find((s) => (cfg.categories || []).some((c) => c && c.id === s)) || '',
    tags: String(d.tags.en || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean), author: site.brand || '', cover: '',
    excerpt: both(d.summary), body: both(d.body), published: false, publishAt: '', hideAt: '', from: sendKey(t, p) };
}
