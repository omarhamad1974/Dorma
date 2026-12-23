import { describe, expect, it } from 'vitest';
import { applySmart, postCovers } from '../src/studio/smartfill';
import { buildPlan } from '../src/studio/seo';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const img = (id: string, category: string, forSite = false) => ({ id, label: id, kind: 'image', category, added: '2026-01-01', ...(forSite ? { forSite } : {}) });
const post = (id: string, category: string, date: string, more: Any = {}) => ({ id, slug: id, title: id, category, date, cover: '', published: true, ...more });
const site = (picsMarked = ''): Any => ({
  site: {}, pages: [], modals: [], blocks: [], flows: [], products: [], motion: { deco: { picsMarked } },
  categories: [{ id: 'co', kind: 'service' }, { id: 'print', parent: 'co' }, { id: 'digital', parent: 'print' }, { id: 'finish', parent: 'print' }, { id: 'gifts', parent: 'co' }, { id: 'laser', parent: 'gifts' }],
  media: [img('d1', 'digital', true), img('d2', 'digital'), img('f1', 'finish'), img('p1', 'print', true)],
  posts: [post('a', 'digital', '2026-02-02'), post('b', 'finish', '2026-02-01')],
});

describe('automatic article covers', () => {
  it('takes a picture from the article\'s own category', () => {
    const c = site(); expect(postCovers(c).get('b')).toBe('f1'); expect(['d1', 'd2']).toContain(postCovers(c).get('a'));
  });
  it('uses marked pictures only when the site says so, then the group above', () => {
    const m = postCovers(site('strict')); expect(m.get('a')).toBe('d1'); expect(m.get('b')).toBe('p1');
  });
  it('never climbs to the company', () => { const c = site(); c.posts = [post('l', 'laser', '2026-01-01')]; expect(postCovers(c).size).toBe(0); });
  it('two articles share a picture only when none is left', () => {
    const c = site('strict'); c.posts.pop(); c.posts.push(post('c', 'digital', '2026-01-01'), post('d', 'digital', '2025-01-01'));
    const m = postCovers(c); expect(m.get('c')).not.toBe(m.get('a')); expect(m.get('d')).toBe('d1');
  });
  it('keeps a hand-picked cover, replaces one that left the Library, and can be switched off', () => {
    const c = site(); c.posts[0].cover = 'd2'; c.posts[1].cover = 'gone'; expect([...postCovers(c)]).toEqual([['b', 'f1']]);
    c.posts[1].noAutoCover = true; expect(postCovers(c).size).toBe(0);
    const o = site(); o.motion.deco.postCovers = 'off'; expect(postCovers(o).size).toBe(0);
  });
  it('shows on the drawn site and the share picture, never in the saved posts', () => {
    const c = site(); expect(applySmart(c).posts[1].cover).toBe('f1'); expect(c.posts[1].cover).toBe('');
    expect(buildPlan(c).entries.find((e: Any) => e.id === 'post/b').post.cover).toBe('f1');
  });
});
