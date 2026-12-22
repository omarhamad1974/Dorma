import { describe, it, expect } from 'vitest';
import { isPicLabelKey, picLabelsOn, pictureSource } from '../src/studio/piclabels';
const cfg = {
  categories: [{ id: 'print', label: { en: 'Printing', ar: 'طباعة' } }, { id: 'boxes', label: 'Boxes', parent: 'print' }],
  media: [{ id: 'a', category: 'boxes', label: 'Gift box', forSite: true }, { id: 'b', category: 'print', label: '' }, { id: 'c', category: '' }, { id: 'd', category: 'gone', label: 'Old' }],
};
describe('where a carousel picture comes from', () => {
  it('names the category with the ones above it, and the picture', () => {
    expect(pictureSource(cfg, 'a')).toEqual({ category: 'Printing › Boxes', name: 'Gift box', marked: true });
    expect(pictureSource(cfg, 'b')).toEqual({ category: 'Printing', name: '', marked: false });
  });
  it('says so when there is no category, or it was removed', () => {
    expect(pictureSource(cfg, 'c')!.category).toBe('No category');
    expect(pictureSource(cfg, 'd')!.category).toBe('gone');
  });
  it('nothing for a missing picture', () => { expect(pictureSource(cfg, 'zz')).toBeNull(); expect(pictureSource(cfg, '')).toBeNull(); });
  it('is off by default and follows only its own key', () => { expect(picLabelsOn()).toBe(false); expect(isPicLabelKey('dorma.picLabels')).toBe(true); expect(isPicLabelKey('dorma.siteMode')).toBe(false); });
});
