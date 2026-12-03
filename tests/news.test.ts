import { describe, it, expect } from 'vitest';
import { sliderPosts, magazinePlan, relatedPosts, neighbours, readMinutes, NEWS_BLANK } from '../src/studio/news.js';
import { normalize, SECTION_BLANK } from '../src/studio/data.js';

const post = (id: string, category = '', extra: Record<string, unknown> = {}) => ({ id, slug: id, category, tags: [] as string[], ...extra });
const posts = [post('a', 'print'), post('b', 'brand', { featured: true }), post('c', 'print'), post('d', 'events'), post('e', 'print'), post('f', 'brand'), post('g', ''), post('h', 'print')];

describe('news slider posts', () => {
  it('takes the newest, five by default', () => {
    expect(sliderPosts(posts).map((p: any) => p.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(sliderPosts(posts, { limit: 2 }).map((p: any) => p.id)).toEqual(['a', 'b']);
  });
  it('puts Featured first, or shows only Featured (falls back to newest when none)', () => {
    expect(sliderPosts(posts, { pick: 'featuredFirst', limit: 3 }).map((p: any) => p.id)).toEqual(['b', 'a', 'c']);
    expect(sliderPosts(posts, { pick: 'featured' }).map((p: any) => p.id)).toEqual(['b']);
    expect(sliderPosts([post('x')], { pick: 'featured' }).map((p: any) => p.id)).toEqual(['x']);
  });
});

describe('news page plan', () => {
  it('features the Featured post, lists the latest, then a row per category, and shows every post once', () => {
    const plan = magazinePlan(posts, { latest: 2, perCategory: 2 });
    expect(plan.featured!.id).toBe('b');
    expect(plan.latest.map((p: any) => p.id)).toEqual(['a', 'c']);
    expect(plan.groups.map((g) => [g.cat, g.posts.map((p: any) => p.id)])).toEqual([['events', ['d']], ['print', ['e', 'h']], ['brand', ['f']]]);
    expect(plan.rest.map((p: any) => p.id)).toEqual(['g']);
    const all = [plan.featured, ...plan.latest, ...plan.groups.flatMap((g) => g.posts), ...plan.rest].map((p: any) => p.id).sort();
    expect(all).toEqual(posts.map((p: any) => p.id).sort());
  });
  it('without category rows the rest is one list; without posts it is empty', () => {
    const plan = magazinePlan(posts, { byCategory: false, latest: 0 });
    expect(plan.featured!.id).toBe('b'); expect(plan.groups).toEqual([]); expect(plan.rest.length).toBe(7);
    expect(magazinePlan([], {}).featured).toBeNull();
  });
});

describe('related posts on an article', () => {
  it('same category first, then shared tags, then newest', () => {
    const list = [post('a', 'print', { tags: ['foil'] }), post('b', 'brand', { tags: ['Foil'] }), post('c', 'events'), post('d', 'print'), post('e', 'brand')];
    expect(relatedPosts(list, list[0], 3).map((p: any) => p.id)).toEqual(['d', 'b', 'c']);
    expect(relatedPosts(list, list[0], 0)).toEqual([]);
  });
  it('previous and next story', () => {
    expect(neighbours(posts, posts[0])).toEqual({ newer: null, older: posts[1] });
    expect(neighbours(posts, posts[3]).newer!.id).toBe('c');
  });
  it('reading time', () => {
    expect(readMinutes('short')).toBe(0);
    expect(readMinutes(Array(600).fill('word').join(' '))).toBe(3);
  });
});

describe('settings', () => {
  it('a new Blog posts section has the slider and news page settings', () => {
    expect(SECTION_BLANK.blog()).toMatchObject(NEWS_BLANK);
  });
  it('older saved Blog posts sections get them, keeping their own choices', () => {
    const c = normalize({ pages: [{ id: 'news', title: 'News', sections: [{ id: 's', type: 'blog', style: 'grid', autoplay: false }] }], contentVersion: 99 });
    const s = c.pages.find((p: { id: string }) => p.id === 'news').sections[0];
    expect(s.style).toBe('grid'); expect(s.autoplay).toBe(false); expect(s.effect).toBe('fade'); expect(s.related).toBe(3);
  });
});
