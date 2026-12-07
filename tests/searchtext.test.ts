import { describe, it, expect } from 'vitest';
import { foldText, fuzzyFind } from '../src/studio/searchtext.js';
import { searchIndex, searchFind } from '../src/studio/navmodel.js';
import { findMatches } from '../src/studio/comfort';

describe('foldText', () => {
  it('makes Arabic letter forms the same', () => {
    expect(foldText('أإآٱ')).toBe('اااا');
    expect(foldText('مدرسة')).toBe(foldText('مدرسه'));
    expect(foldText('مبنى')).toBe(foldText('مبني'));
    expect(foldText('مُطَبَّعَات')).toBe('مطبعات');
    expect(foldText('طـبـاعة')).toBe('طباعه');
  });
  it('takes ال and its joined forms off each word', () => {
    expect(foldText('الخدمات')).toBe('خدمات');
    expect(foldText('والطباعة بالألوان')).toBe('طباعه الوان');
    expect(foldText('ال')).toBe('ال');
  });
  it('turns Arabic digits into 0-9 and drops accents', () => {
    expect(foldText('٢٠٢٦')).toBe('2026');
    expect(foldText('Café  Menu')).toBe('cafe menu');
  });
});

const site = () => ({
  pages: [{ id: 'home', title: 'Home', sections: [
    { id: 's1', type: 'hero', title: { en: 'Large format printing', ar: 'الطباعة الكبيرة' } },
    { id: 's2', type: 'grid', title: { en: 'Services', ar: 'خدماتنا' } },
    { id: 's3', type: 'grid', title: { en: 'Gallery', ar: 'معرض الأعمال' } }] }],
  modals: [], flows: [], posts: [], media: []
});
const panels = [['theme', 'Colours and type'], ['logo', 'Logo'], ['media', 'Library'], ['pages', 'Pages']];
const idx = searchIndex(site(), panels, []);

describe('forgiving studio search', () => {
  it('finds through typos', () => {
    expect(searchFind(idx, 'logoo')[0].go).toEqual({ panel: 'logo' });
    expect(searchFind(idx, 'gallary')[0].go).toEqual({ panel: 'pages', sel: 'home', section: 's3' });
    expect(searchFind(idx, 'colr')[0].go).toEqual({ panel: 'theme' });
    expect(searchFind(idx, 'printng')[0].go.section).toBe('s1');
  });
  it('finds Arabic with or without ال, hamza or ta marbuta', () => {
    expect(searchFind(idx, 'طباعه')[0].go.section).toBe('s1');
    expect(searchFind(idx, 'الاعمال')[0].go.section).toBe('s3');
    expect(searchFind(idx, 'خدما')[0].go.section).toBe('s2');
  });
  it('keeps exact matches ahead of close spellings', () => {
    const r = searchFind(idx, 'logo');
    expect(r[0].go).toEqual({ panel: 'logo' });
  });
  it('does not guess from very short or unrelated words', () => {
    expect(searchFind(idx, 'zq')).toEqual([]);
    expect(searchFind(idx, 'xylophone')).toEqual([]);
  });
});

describe('Find on a tab', () => {
  const all = [
    { kind: 'field', label: 'Title size', where: 'Text' },
    { kind: 'group', label: 'Background colour', where: '' },
    { kind: 'field', label: 'لون الخلفية', where: '' }];
  it('lists exact matches first and close spellings after', () => {
    expect(findMatches(all, 'colour')[0].label).toBe('Background colour');
    expect(findMatches(all, 'backgrund')[0].label).toBe('Background colour');
    expect(findMatches(all, 'الخلفيه')[0].label).toBe('لون الخلفية');
  });
  it('fuzzyFind returns nothing for a query under three letters', () => {
    expect(fuzzyFind(all, 'ti', [{ name: 'label' }])).toEqual([]);
  });
});
