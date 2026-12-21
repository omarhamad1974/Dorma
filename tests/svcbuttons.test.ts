import { describe, it, expect } from 'vitest';
import { svcButton, svcButtonSettings, tidySvcButton, svcFromPick } from '../src/studio/svcbuttons.js';
import { treeGroups, servicePopup } from '../src/studio/servicesfill.js';

const cfg = () => ({
  pages: [{ id: 'print', sections: [] }, { id: 'offset', sections: [] }],
  categories: [
    { id: 'co', label: { en: 'Print', ar: 'طباعة' }, kind: 'service', page: 'print' },
    { id: 'off', label: { en: 'Offset', ar: 'أوفست' }, parent: 'co', page: 'offset' },
  ],
  media: [],
});

describe('buttons of one service (svcbuttons.js)', () => {
  it('keeps the built-in words until the service has its own, per language', () => {
    expect(svcButton({}, 'page')).toEqual({ hidden: false, label: { en: 'See the service', ar: 'عرض الخدمة' }, own: false });
    expect(svcButton({ pageBtn: { label: { en: 'Order now', ar: '' } } }, 'page').label).toEqual({ en: 'Order now', ar: 'عرض الخدمة' });
    expect(svcButton({ moreBtn: { off: true } }, 'more').hidden).toBe(true);
  });

  it('tidies an untouched settings object away', () => {
    const c: any = {}; svcButtonSettings(c, 'more'); expect(c.moreBtn).toBeTruthy();
    tidySvcButton(c, 'more'); expect(c.moreBtn).toBeUndefined();
    const k: any = {}; svcButtonSettings(k, 'page').off = true; tidySvcButton(k, 'page'); expect(k.pageBtn).toEqual({ off: true });
  });

  it('finds the service of a tap', () => {
    expect(svcFromPick({ svc: 'off', svcBtn: 'more' })).toEqual({ id: 'off', btn: 'more', popup: '' });
    expect(svcFromPick({ modal: '_svc-off', part: 'button', more: true })).toEqual({ id: 'off', btn: 'page', popup: 'off' });
    expect(svcFromPick({ modal: '_svc-off', part: 'text' })).toEqual({ id: 'off', btn: '', popup: 'off' });
    expect(svcFromPick({ modal: 'm1', part: 'button' })).toBeNull();
  });

  it('the tree uses them: group More and the pop-up button', () => {
    const c = cfg(); const sec: any = { id: 's', type: 'services', source: 'tree', category: 'co', linkTo: 'page', direct: true };
    expect(treeGroups(c, sec).groups[0].button.label).toEqual({ en: 'More', ar: 'المزيد' });
    (c.categories[0] as any).moreBtn = { label: { en: 'All print work', ar: '' } };
    expect(treeGroups(c, sec).groups[0].button.label.en).toBe('All print work');
    (c.categories[0] as any).moreBtn = { off: true };
    expect(treeGroups(c, sec).groups[0].button.label).toBe('');
    expect((servicePopup(c, c.categories[1]).more.label as any).en).toBe('See the service');
    (c.categories[1] as any).pageBtn = { off: true };
    expect(servicePopup(c, c.categories[1]).more.label).toBe('');
  });
});
