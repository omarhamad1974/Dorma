import { describe, it, expect } from 'vitest';
// @ts-ignore
import { pickedPosts, newsPage, postsImpact, deletePosts, duplicatePosts, setPostsPublished } from '../src/studio/postbulk.js';

const btn = (target: string) => ({ label: { en: 'Read' }, action: { type: 'post', target, section: 'x' } });
const cfg = (): any => ({
  site: { homePage: 'home' },
  pages: [
    { id: 'home', title: { en: 'Home' }, sections: [{ id: 's1', type: 'blog', style: 'slider' }, { id: 's2', type: 'text', buttons: [btn('p1'), btn('p3')] }] },
    { id: 'news', title: { en: 'News' }, sections: [{ id: 's3', type: 'blog', style: 'grid' }] },
  ],
  blocks: [{ id: 'b1', name: 'Band', section: { id: 's4', type: 'text', buttons: [btn('p2')] } }],
  modals: [], flows: [], media: [],
  posts: [
    { id: 'p1', slug: 'one', title: { en: 'One', ar: 'واحد' }, date: '2026-12-01', published: true, featured: true, publishAt: '2026-12-02T08:00:00Z', hideAt: '' },
    { id: 'p2', slug: 'two', title: 'Two', date: '2026-12-10', published: false, body: '', buttons: [btn('p1')] },
    { id: 'p3', slug: 'three', title: 'Three', date: '2026-12-05', published: true },
  ],
});

describe('news: select several posts', () => {
  it('lists the ticked posts newest first and leaves the saved order alone', () => {
    const c = cfg();
    expect(pickedPosts(c, new Set(['p1', 'p2', 'gone'])).map((p: any) => p.id)).toEqual(['p2', 'p1']);
    expect(c.posts.map((p: any) => p.id)).toEqual(['p1', 'p2', 'p3']);
  });
  it('finds the page that lists posts, not the one with the slider', () => {
    const c = cfg(); expect(newsPage(c).id).toBe('news');
    c.pages.pop(); expect(newsPage(c).id).toBe('home');
  });
  it('reports links elsewhere, saved blocks included, but not links inside deleted posts', () => {
    const im = postsImpact(cfg(), ['p1', 'p2']);
    expect(im.live).toBe(1);
    expect(im.links.map((l: any) => l.target).sort()).toEqual(['p1', 'p2']);
    expect(im.links.some((l: any) => /Saved section/.test(l.where))).toBe(true);
    expect(postsImpact(cfg(), ['p1']).links).toHaveLength(2); // Two stays, so its link counts
  });
  it('deletes and sends links to the news page', () => {
    const c = cfg(), r = deletePosts(c, ['p1', 'p2']);
    expect(r.relinked).toBe(2);
    expect(c.posts.map((p: any) => p.id)).toEqual(['p3']);
    expect(c.pages[0].sections[1].buttons.map((b: any) => b.action)).toEqual([{ type: 'page', target: 'news' }, { type: 'post', target: 'p3', section: 'x' }]);
    expect(c.blocks[0].section.buttons[0].action).toEqual({ type: 'page', target: 'news' });
  });
  it('can clear or keep the links', () => {
    const a = cfg(); deletePosts(a, ['p1'], { links: 'clear' });
    expect(a.pages[0].sections[1].buttons[0].action).toEqual({ type: 'none', target: '' });
    const b = cfg(); expect(deletePosts(b, ['p1'], { links: 'keep' }).relinked).toBe(0);
    expect(b.pages[0].sections[1].buttons[0].action.target).toBe('p1');
  });
  it('duplicates as drafts with their own address', () => {
    const c = cfg(); let n = 0; const id = () => 'n' + ++n;
    const [d] = duplicatePosts(c, ['p1'], id); duplicatePosts(c, ['p1'], id);
    expect(d).toMatchObject({ slug: 'one-copy', published: false, featured: false, publishAt: '', title: { en: 'One (copy)', ar: 'واحد (نسخة)' } });
    expect(new Set(c.posts.map((p: any) => p.slug)).size).toBe(5);
  });
  it('publishes and unpublishes, counting only what changed', () => {
    const c = cfg();
    expect(setPostsPublished(c, ['p1', 'p2'], true)).toBe(1);
    expect(setPostsPublished(c, ['p1', 'p2', 'p3'], false)).toBe(3);
    expect(c.posts[0].publishAt).toBe('2026-12-02T08:00:00Z');
  });
});
