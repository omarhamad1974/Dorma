import { describe, it, expect } from 'vitest';
import { itemTextLook } from '../src/studio/itemlook';

describe('service list look (itemTextLook)', () => {
  it('leaves everything unset by default', () => {
    expect(itemTextLook({}, {})).toEqual({ title: null, text: null, titleColor: '', iconColor: '', iconPos: '', group: null });
  });
  it('uses the section first, then the global setting', () => {
    const G = { itemTitleSize: 1.2, itemTextSize: 0.9, itemTitleColor: '#ffcb08', itemIconPos: 'above' };
    expect(itemTextLook(G, { itemTitleSize: 1.6, itemIconColor: '#0072bc' })).toEqual({ title: 1.6, text: 0.9, titleColor: '#ffcb08', iconColor: '#0072bc', iconPos: 'above', group: null });
  });
  it('clamps sizes and ignores bad colours and places', () => {
    const L = itemTextLook({}, { itemTitleSize: 99, itemTextSize: 0.01, itemTitleColor: 'red', itemIconPos: 'sideways' });
    expect(L.title).toBe(4); expect(L.text).toBe(0.4); expect(L.titleColor).toBe(''); expect(L.iconPos).toBe('');
  });
  it('group title size: section first, then global, clamped', () => {
    expect(itemTextLook({ groupTitleSize: 1.3 }, {}).group).toBe(1.3);
    expect(itemTextLook({ groupTitleSize: 1.3 }, { groupTitleSize: 1.6 }).group).toBe(1.6);
    expect(itemTextLook({}, { groupTitleSize: 20 }).group).toBe(4);
    expect(itemTextLook({}, { groupTitleSize: '' }).group).toBe(null);
  });
});
