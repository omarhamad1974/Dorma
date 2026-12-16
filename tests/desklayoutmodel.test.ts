import { describe, it, expect } from 'vitest';
import { normalizeDesk, deskIsPlain, resolveSide, supportsSplit, supportsBento } from '../src/studio/desklayoutmodel.js';

describe('desk layout model', () => {
  it('fills defaults and drops unknown values', () => {
    expect(normalizeDesk(undefined)).toEqual({ split: '', ratio: '35', bento: false, tabletCols: '', tabletPic: '' });
    expect(normalizeDesk({ split: 'sideways', ratio: 99, bento: 'yes', tabletCols: 5, tabletPic: 'x' })).toEqual({ split: '', ratio: '35', bento: false, tabletCols: '', tabletPic: '' });
    expect(normalizeDesk({ split: 'end', ratio: 40, bento: true, tabletCols: 2, tabletPic: 'beside' })).toEqual({ split: 'end', ratio: '40', bento: true, tabletCols: '2', tabletPic: 'beside' });
  });
  it('knows when nothing is set', () => {
    expect(deskIsPlain({})).toBe(true);
    expect(deskIsPlain({ bento: true })).toBe(false);
  });
  it('alternates sides across the visible alt sections of a page', () => {
    const list = [{ id: 'a', desk: { split: 'alt' } }, { id: 'b' }, { id: 'c', desk: { split: 'alt' } }, { id: 'h', hidden: true, desk: { split: 'alt' } }, { id: 'd', desk: { split: 'alt' } }, { id: 'e', desk: { split: 'start' } }];
    expect(['a', 'c', 'd'].map(id => resolveSide(list.find(s => s.id === id), list))).toEqual(['start', 'end', 'start']);
    expect(resolveSide(list[5], list)).toBe('start');
    expect(resolveSide(list[1], list)).toBe('');
  });
  it('lists which section types can split or be a bento', () => {
    expect(supportsSplit('grid') && supportsSplit('cards') && supportsSplit('services')).toBe(true);
    expect(supportsSplit('hero')).toBe(false);
    expect(supportsBento('team')).toBe(true);
    expect(supportsBento('steps')).toBe(false);
  });
});
