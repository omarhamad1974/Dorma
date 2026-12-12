import { describe, it, expect } from 'vitest';
import { FEATHER_STYLES, featherFor, featherMask, featherStyleProps } from '../src/studio/feather.js';

const cfg = (g: any = {}, media: any[] = []) => ({ motion: { imageFx: g }, media });

describe('feather styles', () => {
  it('every style except none draws a mask', () => {
    FEATHER_STYLES.forEach(([k]) => { const m = featherMask(k, 40); if (k === 'none') expect(m).toBeNull(); else expect(m && m.image).toBeTruthy(); });
  });
  it('unknown styles draw nothing', () => { expect(featherMask('nope', 40)).toBeNull(); });
  it('soft all edges needs two gradients intersected', () => {
    const P = featherStyleProps('edges', 40);
    expect(P.maskComposite).toBe('intersect'); expect(P.webkitMaskComposite).toBe('source-in');
  });
  it('none clears every property', () => { Object.values(featherStyleProps('none', 40)).forEach((v) => expect(v).toBe('')); });
  it('the one-sided styles mirror in Arabic', () => {
    expect(featherMask('start', 40)!.image).toContain('to left');
    expect(featherMask('start', 40, { rtl: true })!.image).toContain('to right');
    expect(featherMask('end', 40)!.image).toContain('to right');
    expect(featherMask('corner', 40, { rtl: true })!.image).toContain('to bottom left');
    expect(featherMask('bottom', 40, { rtl: true })!.image).toBe(featherMask('bottom', 40)!.image);
  });
  it('a bigger amount fades more', () => {
    const a = featherMask('oval', 20)!.image, b = featherMask('oval', 80)!.image;
    expect(a).toContain('#000 80%'); expect(b).toContain('#000 20%');
  });
  it('amount is kept between 5 and 100', () => { expect(featherMask('oval', 500)!.image).toContain('#000 0%'); expect(featherMask('oval', -3)!.image).toContain('#000 95%'); });
});

describe('which soft edges a picture uses', () => {
  it('defaults to none', () => { expect(featherFor({}, null, '').style).toBe('none'); });
  it('follows the site', () => { const f = featherFor(cfg({ feather: 'oval', featherSize: 50 }), {}, ''); expect(f).toMatchObject({ style: 'oval', size: 50, from: 'site' }); });
  it('a section overrides the site, empty follows it', () => {
    expect(featherFor(cfg({ feather: 'oval' }), { imgfx: { feather: 'bottom', featherSize: 20 } }, '')).toMatchObject({ style: 'bottom', size: 20, from: 'section' });
    expect(featherFor(cfg({ feather: 'oval' }), { imgfx: { feather: '' } }, '').style).toBe('oval');
  });
  it('a Library picture wins, and None keeps it sharp', () => {
    const c = cfg({ feather: 'oval' }, [{ id: 'a', feather: 'brush', featherSize: 70 }, { id: 'b', feather: 'none' }, { id: 'c', feather: '' }]);
    expect(featherFor(c, { imgfx: { feather: 'top' } }, 'a')).toMatchObject({ style: 'brush', size: 70, from: 'item' });
    expect(featherFor(c, { imgfx: { feather: 'top' } }, 'b').style).toBe('none');
    expect(featherFor(c, { imgfx: { feather: 'top' } }, 'c').style).toBe('top');
  });
  it('the amount falls back to the section, then the site', () => {
    const c = cfg({ feather: 'oval', featherSize: 60 }, [{ id: 'a', feather: 'blob' }]);
    expect(featherFor(c, { imgfx: { featherSize: 25 } }, 'a').size).toBe(25);
    expect(featherFor(c, {}, 'a').size).toBe(60);
  });
});
