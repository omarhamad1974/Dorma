import { describe, it, expect, beforeAll, vi } from 'vitest';
let cardDescHidden: any, hideParts: any;
beforeAll(async () => {
  vi.stubGlobal('innerWidth', 1200); vi.stubGlobal('innerHeight', 800); vi.stubGlobal('addEventListener', () => {});
  await import('../src/studio/site' as string).catch(() => {});
  ({ cardDescHidden, hideParts } = await import('../src/studio/extras' as string));
});
const cfg = (g = '') => ({ theme: {}, motion: { deco: { cardDesc: g } } });
describe('short descriptions on cards', () => {
  const sec = (o = {}) => ({ type: 'grid', items: [{ title: 'A', text: 'one' }, { title: 'B', text: 'two' }], ...o });
  it('follows global, then the page, then the section', () => {
    expect(cardDescHidden(cfg('hide'), sec(), null)).toBe(true);
    expect(cardDescHidden(cfg('hide'), sec({ cardDesc: 'show' }), null)).toBe(false);
    expect(cardDescHidden(cfg(''), sec(), { deco: { cardDesc: 'hide' } })).toBe(true);
    expect(cardDescHidden(cfg('hide'), sec(), { deco: { cardDesc: 'show' } })).toBe(false);
    expect(cardDescHidden(cfg(''), sec({ cardDesc: 'hide' }), { deco: { cardDesc: 'show' } })).toBe(true);
  });
  it('a blog section follows the cascade (CSS hides its excerpt)', () => { expect(cardDescHidden(cfg('hide'), { type: 'blog' }, null)).toBe(true); });
  it('a hand-typed service hides its own short line', () => {
    const out = hideParts({ type: 'services', groups: [{ title: 'G', items: [{ title: 'S', text: 's', hideText: true }, { title: 'T', text: 't' }] }] }, {});
    expect(out.groups[0].items.map((i: any) => i.text)).toEqual(['', 't']);
  });
  it('only card sections are affected', () => { expect(cardDescHidden(cfg('hide'), { type: 'hero' }, null)).toBe(false); });
  it('hides each card text but keeps the saved words and titles', () => {
    const s = sec(), out = hideParts(s, { cardDesc: true });
    expect(out.items.map((i: any) => i.text)).toEqual(['', '']);
    expect(out.items.map((i: any) => i.title)).toEqual(['A', 'B']);
    expect(s.items[0].text).toBe('one');
  });
  it('services: no short line on cards or groups', () => {
    const out = hideParts({ type: 'services', showText: true, groups: [{ title: 'G', text: 'g', items: [{ title: 'S', text: 's' }] }] }, { cardDesc: true });
    expect(out.showText).toBe(false); expect(out.groups[0].items[0].text).toBe(''); expect(out.groups[0].text).toBe('');
  });
});
