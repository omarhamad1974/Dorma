import { describe, expect, it } from 'vitest';
import { postState, postLive, sectionShows, upcoming, byNewest, toLocalInput, fromLocalInput, untilText } from '../src/studio/schedule';

const NOW = Date.parse('2026-12-01T10:00:00Z');
const at = (h: number) => new Date(NOW + h * 3600e3).toISOString();

describe('news scheduling', () => {
  it('keeps drafts hidden whatever their time', () => {
    expect(postState({ published: false, publishAt: at(-5) }, NOW)).toBe('draft');
  });
  it('hides a published post until its time, then shows it by itself', () => {
    const p = { published: true, publishAt: at(2) };
    expect(postState(p, NOW)).toBe('scheduled');
    expect(postLive(p, NOW + 3 * 3600e3)).toBe(true);
  });
  it('takes a post down after its hide time', () => {
    const p = { published: true, hideAt: at(1) };
    expect(postLive(p, NOW)).toBe(true);
    expect(postState(p, NOW + 2 * 3600e3)).toBe('ended');
  });
  it('treats an empty or broken time as no time', () => {
    expect(postLive({ published: true, publishAt: '', hideAt: 'not a date' }, NOW)).toBe(true);
  });
  it('filters a section by kind and category', () => {
    const news = { kind: 'news', category: 'news' }, art = { category: 'guides' };
    expect(sectionShows({ show: 'news' }, news)).toBe(true);
    expect(sectionShows({ show: 'news' }, art)).toBe(false);
    expect(sectionShows({ show: 'article' }, art)).toBe(true);
    expect(sectionShows({ show: 'all', category: 'guides' }, news)).toBe(false);
    expect(sectionShows({}, art)).toBe(true);
  });
  it('lists scheduled posts soonest first and sorts by go-live time', () => {
    const a = { id: 'a', published: true, publishAt: at(30) }, b = { id: 'b', published: true, publishAt: at(3) }, c = { id: 'c', published: true, date: '2026-11-01' };
    expect(upcoming([a, b, c], NOW).map((p: { id: string }) => p.id)).toEqual(['b', 'a']);
    expect([c, b, a].sort(byNewest).map(p => p.id)).toEqual(['a', 'b', 'c']);
  });
  it('round-trips the datetime box and words the wait', () => {
    const iso = at(5);
    expect(fromLocalInput(toLocalInput(iso))).toBe(iso);
    expect(fromLocalInput('')).toBe('');
    expect(untilText(at(3), NOW)).toBe('in 3 hours');
    expect(untilText(at(72), NOW)).toBe('in 3 days');
  });
});
