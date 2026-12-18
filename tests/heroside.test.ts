import { describe, it, expect } from 'vitest';
import { heroSideOpts, cutoutFor, barsPlan, counterStyle } from '../src/studio/heroside.js';
import { sectionFrame, applyFrames, shapeSvg } from '../src/studio/frames.js';

describe('hero carousel: picture beside the words', () => {
  it('cleans the settings', () => {
    expect(heroSideOpts({}).side).toBe(false);
    const o = heroSideOpts({ layout: 'side', sideShape: 'bad', sideColor: 'red', sideBg: '#111', sideSize: 'l', useCutout: false });
    expect(o).toEqual({ side: true, circle: 'circle', color: '', bg: '#111', size: 'l', cut: false });
  });
  it('uses a cut-out only beside the words, when wanted and there', () => {
    const m = { kind: 'image', cutout: 'https://x/c.webp' };
    expect(cutoutFor(m, heroSideOpts({ layout: 'side' }))).toBe('https://x/c.webp');
    expect(cutoutFor(m, heroSideOpts({}))).toBe('');
    expect(cutoutFor(m, heroSideOpts({ layout: 'side', useCutout: false }))).toBe('');
    expect(cutoutFor({ kind: 'image' }, heroSideOpts({ layout: 'side' }))).toBe('');
  });
  it('plans the bars', () => {
    expect(barsPlan(4, 1)).toEqual(['done', 'now', 'next', 'next']);
    expect(barsPlan(0, 0)).toEqual([]);
    expect(counterStyle({ counter: 'bars' })).toBe('bars');
    expect(counterStyle({ counter: 'x' })).toBe('');
  });
});

describe('picture frames', () => {
  it('reads a section frame', () => {
    expect(sectionFrame({ imgfx: { frame: 'pill', frameLine: true } })).toEqual({ frame: 'pill', line: true });
    expect(sectionFrame({ imgfx: { frame: 'nope', frameLine: true } })).toEqual({ frame: '', line: false });
    expect(sectionFrame({})).toEqual({ frame: '', line: false });
  });
  it('adds classes to pictures, never full-screen ones or heroes', () => {
    const mk = (cls: string) => { const set = new Set(cls.split(' ')); return { classList: { add: (...c: string[]) => c.forEach((x) => set.add(x)), contains: (c: string) => set.has(c) }, closest: () => null, set }; };
    const a = mk('ph'), b = mk('ph bleed');
    const el = { querySelectorAll: () => [a, b] };
    expect(applyFrames({ type: 'imageText', imgfx: { frame: 'arch' } }, el)).toBe(1);
    expect(a.set.has('pf-arch')).toBe(true); expect(b.set.has('pf')).toBe(false);
    expect(applyFrames({ type: 'hero', imgfx: { frame: 'arch' } }, el)).toBe(0);
  });
  it('draws the small shapes', () => {
    ['sparkle', 'star', 'blob', 'half'].forEach((s) => expect(shapeSvg(s)).toContain('<svg'));
    expect(shapeSvg('circle')).toBe('');
  });
});
