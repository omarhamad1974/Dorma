import { describe, it, expect } from 'vitest';
import { postFromPiece, findPost, sendTarget } from '../src/studio/contentsend.js';
import { cleanPiece } from '../src/studio/contentplan.js';

const t = { id: 'pp-education-01', notes: 'private' };
const data = { title: { en: 'Paper guide', ar: 'دليل الورق' }, summary: { en: 's', ar: 'م' }, tags: { en: 'paper, print', ar: '' }, body: { en: 'b', ar: 'ن' } };
const p = { div: 'print', kind: 'article', status: 'approved', data };

describe('sending an approved text', () => {
  it('makes an unpublished draft without the planning notes', () => {
    const post = postFromPiece({ site: { languages: 'both' }, posts: [{ slug: 'paper-guide' }] }, t, p, { id: 'p1', today: '2026-12-29' });
    expect(post.published).toBe(false);
    expect(post.slug).toBe('paper-guide-2');
    expect(post.title).toEqual({ en: 'Paper guide', ar: 'دليل الورق' });
    expect(JSON.stringify(post)).not.toContain('private');
    expect(findPost([post], t, p)).toBe(post);
  });
  it('keeps the sent mark on a piece', () => expect(cleanPiece({ ...p, sent: { ref: 'p1', at: '2026-12-29' } }).sent).toEqual({ ref: 'p1', at: '2026-12-29' }));
  it('leaves carousels and videos', () => expect(sendTarget('carousel')).toBe(''));
});
