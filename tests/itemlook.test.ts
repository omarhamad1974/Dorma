import { describe, expect, it } from 'vitest';
import { ITEM_LOOK_DEFAULTS, itemIconSize, itemImage, titleIconPhone } from '../src/studio/itemlook';
import { SECTION_TYPES, mediaSlots, normalize } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe('item icon sizes', () => {
  it('uses the item, then the section, then the global size', () => {
    const G = { ...ITEM_LOOK_DEFAULTS, itemIconSize: 1.5 };
    expect(itemIconSize(G, {}, {}).size).toBe(1.5);
    expect(itemIconSize(G, { itemIconSize: 2 }, {}).size).toBe(2);
    expect(itemIconSize(G, { itemIconSize: 2 }, { headIconSize: 3 }).size).toBe(3);
    expect(itemIconSize(G, { itemIconSize: '' }, { headIconSize: '' }).size).toBe(1.5);
  });
  it('keeps sizes in range and has a separate phone size', () => {
    expect(itemIconSize({}, {}, { headIconSize: 50 }).size).toBe(8);
    expect(itemIconSize({}, {}, { headIconSize: 0.01 }).size).toBe(0.2);
    expect(itemIconSize({}, {}, {}).phone).toBeNull();
    expect(itemIconSize({ itemIconPhone: 1.2 }, {}, {}).phone).toBe(1.2);
    expect(itemIconSize({ itemIconPhone: 1.2 }, { itemIconPhone: 2.5 }, {}).phone).toBe(2.5);
    expect(titleIconPhone({ headIconPhone: 3 }, {})).toBe(3);
    expect(titleIconPhone({}, { headIconPhone: 2 })).toBe(2);
    expect(titleIconPhone({}, {})).toBeNull();
  });
});

describe('linked item pictures', () => {
  it('shows nothing without a picture or when it is hidden', () => {
    expect(itemImage({}, {}, {})).toBeNull();
    expect(itemImage({}, {}, { image: 'm-x', imageHidden: true })).toBeNull();
  });
  it('follows item, section and global settings', () => {
    const it0 = { image: 'm-x' };
    expect(itemImage({}, {}, it0)).toMatchObject({ id: 'm-x', pos: 'after', size: 120, phone: null, shade: 0.55, overlay: null });
    expect(itemImage({ itemImagePos: 'bg', itemImageSize: 200 }, {}, it0)).toMatchObject({ pos: 'bg', size: 200 });
    expect(itemImage({ itemImagePos: 'bg' }, { itemImagePos: 'below', itemImagePhone: 90 }, it0)).toMatchObject({ pos: 'below', phone: 90 });
    expect(itemImage({}, { itemImagePos: 'below' }, { ...it0, imagePos: 'before', imageSize: 5000, imageShade: 0 })).toMatchObject({ pos: 'before', size: 1200, shade: 0 });
    expect((itemImage({}, {}, { ...it0, imagePos: 'nowhere' }) as Any).pos).toBe('after');
  });
  it('uses its own colour filter only when one is chosen', () => {
    expect((itemImage({}, {}, { image: 'm-x', imageOverlay: { mode: 'default' } }) as Any).overlay).toBeNull();
    expect((itemImage({}, {}, { image: 'm-x', imageOverlay: { mode: 'solid', c1: '#0072bc', a1: 0.4 } }) as Any).overlay).toMatchObject({ mode: 'solid' });
  });
});

describe('studio fields', () => {
  it('lets every linked item pick a picture, its place, sizes and filter', () => {
    const items: Any = (SECTION_TYPES as Any).division.fields.find((f: Any) => f[0] === 'items');
    const keys = items[3].fields.map((f: Any) => f[0]);
    expect(keys).toEqual(expect.arrayContaining(['headIconSize', 'headIconPhone', 'headIconColor', 'image', 'imagePos', 'imageSize', 'imagePhone', 'imageShade', 'imageOverlay']));
  });
  it('counts a linked item picture as a used library image', () => {
    const c: Any = normalize(null);
    const sec = c.pages.flatMap((p: Any) => p.sections).find((s: Any) => s.type === 'division' && (s.items || []).length);
    const id = c.media.find((m: Any) => m.kind === 'image' || m.kind === 'scene').id;
    sec.items[0].image = id;
    const slots = mediaSlots(c, { all: true });
    expect(slots.some((x: Any) => x.obj === sec.items[0] && x.key === 'image')).toBe(true);
  });
});

describe('items look for a whole section', () => {
  it('picks the item icon: own, the same for all, or none', async () => {
    const { itemIconChoice } = await import('../src/studio/itemlook');
    expect(itemIconChoice({}, {})).toBeNull();
    expect(itemIconChoice({}, { headIcon: 'pen' })).toEqual({ id: 'pen', pos: 'before' });
    expect(itemIconChoice({ itemIcons: 'all', itemIcon: 'star' }, {})).toEqual({ id: 'star', pos: 'before' });
    expect(itemIconChoice({ itemIcons: 'all', itemIcon: 'star' }, { headIcon: 'pen' })!.id).toBe('pen');
    expect(itemIconChoice({ itemIcons: 'all', itemIcon: 'star' }, { headIconHidden: true })).toBeNull();
    expect(itemIconChoice({ itemIcons: 'off' }, { headIcon: 'pen' })).toBeNull();
    expect(itemIconChoice({ itemIcon: 'star' }, {})).toBeNull();
    expect(itemIconChoice({ itemIcons: 'all', itemIcon: 'star', itemIconPos: 'above' }, {})!.pos).toBe('above');
    expect(itemIconChoice({ itemIcons: 'all', itemIcon: 'star', itemIconPos: 'above' }, { headIconPos: 'after' })!.pos).toBe('after');
    expect(itemIconChoice({ itemIcons: 'all', itemIcon: 'star', headIconPos: 'after' }, {})!.pos).toBe('after');
  });
  it('colours the icon from the item, the section, then global', async () => {
    const { itemIconColor } = await import('../src/studio/itemlook');
    expect(itemIconColor({}, {}, {})).toBe('');
    expect(itemIconColor({ itemIconColor: '#111111' }, {}, {})).toBe('#111111');
    expect(itemIconColor({ itemIconColor: '#111111' }, { headIconColor: '#222222' }, {})).toBe('#222222');
    expect(itemIconColor({}, { headIconColor: '#222222', itemIconColor: '#333333' }, {})).toBe('#333333');
    expect(itemIconColor({}, { itemIconColor: '#333333' }, { headIconColor: '#444444' })).toBe('#444444');
  });
  it('sets title and text colour and size with the same chain', async () => {
    const { itemTextLook } = await import('../src/studio/itemlook');
    expect(itemTextLook({}, {}, {})).toEqual({ titleColor: '', titleSize: null, textColor: '', textSize: null });
    const G = { itemTextSize: 0.8 };
    expect(itemTextLook(G, {}, {}).textSize).toBe(0.8);
    expect(itemTextLook(G, { itemTextSize: 0.6, itemTitleColor: '#ffcc00' }, {})).toEqual({ titleColor: '#ffcc00', titleSize: null, textColor: '', textSize: 0.6 });
    expect(itemTextLook(G, { itemTextSize: 0.6 }, { textSize: 1.2, titleColor: '#000000' })).toMatchObject({ textSize: 1.2, titleColor: '#000000' });
    expect(itemTextLook({}, {}, { textSize: 99 }).textSize).toBe(4);
    expect(itemTextLook({}, { itemTitleColor: 'red; x' }, {}).titleColor).toBe('');
  });
  it('offers the item look settings on every item list but not on slides', () => {
    for (const t of ['chapters', 'grid', 'accordion', 'division', 'catalog']) {
      const list = (SECTION_TYPES as Any)[t].fields.find((f: Any) => f[1] === 'list');
      const keys = list[3].fields.map((f: Any) => f[0]);
      expect(keys).toEqual(expect.arrayContaining(['headIconHidden', 'titleColor', 'titleSize', 'textColor', 'textSize']));
    }
    const slides = (SECTION_TYPES as Any).heroCarousel.fields.find((f: Any) => f[0] === 'slides');
    expect(slides[3].fields.map((f: Any) => f[0])).not.toContain('titleColor');
  });
});
