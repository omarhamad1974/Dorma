import { describe, it, expect } from 'vitest';
import { itemTextLook } from '../src/studio/itemlook';

describe('service list look (itemTextLook)', () => {
  it('leaves everything unset by default', () => {
    expect(itemTextLook({}, {})).toEqual({ group: null, title: null, text: null, titleColor: '', iconColor: '', iconPos: '' });
  });
  it('uses the section first, then the global setting', () => {
    const G = { itemTitleSize: 1.2, itemTextSize: 0.9, itemTitleColor: '#ffcb08', itemIconPos: 'above' };
    expect(itemTextLook(G, { itemTitleSize: 1.6, itemIconColor: '#0072bc' })).toEqual({ group: null, title: 1.6, text: 0.9, titleColor: '#ffcb08', iconColor: '#0072bc', iconPos: 'above' });
  });
  it('sizes the group titles over Services lists, section first', () => {
    expect(itemTextLook({ groupTitleSize: 1.4 }, {}).group).toBe(1.4);
    expect(itemTextLook({ groupTitleSize: 1.4 }, { groupTitleSize: 2 }).group).toBe(2);
    expect(itemTextLook({}, { groupTitleSize: 9 }).group).toBe(4);
  });
  it('clamps sizes and ignores bad colours and places', () => {
    const L = itemTextLook({}, { itemTitleSize: 99, itemTextSize: 0.01, itemTitleColor: 'red', itemIconPos: 'sideways' });
    expect(L.title).toBe(4); expect(L.text).toBe(0.4); expect(L.titleColor).toBe(''); expect(L.iconPos).toBe('');
  });
});
