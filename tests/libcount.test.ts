import { describe, it, expect } from 'vitest';
import { cleanSize, markCounts, markState, markWords, sizePx } from '../src/studio/libcount.js';
import { foldedByDefault } from '../src/studio/comfort.js';

describe('Library counts and picture size', () => {
  const list = [{ id: 'a', kind: 'image', forSite: true }, { id: 'b', kind: 'video' }, { id: 'c', kind: 'pdf' }, { id: 'd', kind: 'scene' }, { id: 'e', kind: 'image' }];
  it('counts files, and marks only on pictures and videos', () => {
    const n = markCounts(list);
    expect(n).toEqual({ files: 5, pics: 3, marked: 1 });
    expect(markWords(n)).toBe('1 of 3 for the website');
    expect(markState(n)).toBe('some');
  });
  it('knows none, all and nothing to mark', () => {
    expect(markState(markCounts([{ kind: 'image' }]))).toBe('none');
    expect(markState(markCounts([{ kind: 'image', forSite: true }]))).toBe('all');
    expect(markState(markCounts([{ kind: 'pdf' }]))).toBe('');
    expect(markWords(markCounts([]))).toBe('no pictures');
  });
  it('falls back to medium pictures', () => {
    expect(cleanSize('l')).toBe('l');
    expect(cleanSize('huge')).toBe('m');
    expect(sizePx('s')).toBeLessThan(sizePx('m'));
    expect(sizePx('m')).toBeLessThan(sizePx('l'));
  });
  it('folds the icon and category tables on the services tab', () => {
    expect(foldedByDefault('Where service icons show')).toBe(true);
    expect(foldedByDefault('What is in each category')).toBe(true);
  });
});
