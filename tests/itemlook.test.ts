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
    expect(itemImage({}, {}, it0)).toMatchObject({ id: 'm-x', pos: 'title', size: 120, phone: null, shade: 0.55, overlay: null });
    expect(itemImage({ itemImagePos: 'bg', itemImageSize: 200 }, {}, it0)).toMatchObject({ pos: 'bg', size: 200 });
    expect(itemImage({ itemImagePos: 'bg' }, { itemImagePos: 'below', itemImagePhone: 90 }, it0)).toMatchObject({ pos: 'below', phone: 90 });
    expect(itemImage({}, { itemImagePos: 'below' }, { ...it0, imagePos: 'before', imageSize: 5000, imageShade: 0 })).toMatchObject({ pos: 'before', size: 1200, shade: 0 });
    expect((itemImage({}, {}, { ...it0, imagePos: 'nowhere' }) as Any).pos).toBe('title');
    expect((itemImage({ itemImagePos: 'bg' }, { itemImagePos: 'title' }, it0) as Any).pos).toBe('title');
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
