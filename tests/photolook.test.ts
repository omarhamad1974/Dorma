import { describe, it, expect } from 'vitest';
import { photoLookFor, lookActive, duotoneMatrix, duotoneId, toneFilter, glowBackground, glowShadow, cleanLook, lookWords, validKey } from '../src/studio/photolook.js';

const cfg = (site = {}, media: any[] = []) => ({ motion: { imageFx: { look: site } }, media });

describe('photoLookFor', () => {
  it('is natural when nothing is set', () => {
    const L = photoLookFor(cfg(), null, '');
    expect(L.tone).toBe('none'); expect(lookActive(L)).toBe(false);
  });
  it('takes picture, then section, then site, key by key', () => {
    const c = cfg({ tone: 'bw', glow: 'around' }, [{ id: 'm1', kind: 'image', look: { tone: 'duotone' } }]);
    const L = photoLookFor(c, { imgfx: { look: { glow: 'inside', blend: 'multiply' } } }, 'm1');
    expect(L.tone).toBe('duotone'); expect(L.from.tone).toBe('item');
    expect(L.glow).toBe('inside'); expect(L.from.glow).toBe('section');
    expect(L.blend).toBe('multiply');
  });
  it('skips the site default on full-screen backgrounds, and drops frame and outer glow there', () => {
    const c = cfg({ tone: 'bw' });
    expect(photoLookFor(c, null, '', { bleed: true }).tone).toBe('none');
    const L = photoLookFor(c, { imgfx: { look: { glow: 'around', glass: 'thick' } } }, '', { bleed: true });
    expect(L.glow).toBe('inside'); expect(L.glass).toBe('none');
  });
  it('turns the cut-out off when the picture has none', () => {
    const c = cfg({ cutout: 'rings' }, [{ id: 'a', kind: 'image' }, { id: 'b', kind: 'image', cutout: 'https://x/b-cutout.webp' }]);
    expect(photoLookFor(c, null, 'a').cutout).toBe('off');
    expect(photoLookFor(c, null, 'b').cutout).toBe('rings');
  });
  it('ignores unknown values and bad colours', () => {
    const L = photoLookFor(cfg({ tone: 'neon', glowA: 'red', glowSize: 500 }), null, '');
    expect(L.tone).toBe('none'); expect(L.glowA).toBe(''); expect(L.glowSize).toBe(100);
    expect(validKey('glowA', '#ff0066')).toBe(true);
    expect(cleanLook({ tone: '', blend: 'screen', junk: 1 })).toEqual({ blend: 'screen' });
  });
});

describe('drawing rules', () => {
  it('duotone maps black to the dark colour and white to the light one', () => {
    const v = duotoneMatrix('#000000', '#ffffff').split(' ').map(Number);
    expect(v.length).toBe(20);
    expect(v[0] + v[1] + v[2]).toBeCloseTo(1, 2); expect(v[4]).toBe(0);
    const w = duotoneMatrix('#ff0000', '#ff0000').split(' ').map(Number);
    expect(w[4]).toBe(1); expect(w[0]).toBe(0);
    expect(duotoneId('#112233', '#FFCC00')).toBe('pl-duo-112233ffcc00');
  });
  it('gives each tone a filter', () => {
    expect(toneFilter('bw')).toContain('grayscale(1)');
    expect(toneFilter('duotone', 'pl-duo-x')).toBe('url(#pl-duo-x)');
    expect(toneFilter('none')).toBe('');
  });
  it('mirrors glows on Arabic pages', () => {
    expect(glowBackground('red', 'blue', 50)).toContain('circle at 18% 22%');
    expect(glowBackground('red', 'blue', 50, { rtl: true })).toContain('circle at 82% 22%');
    expect(glowShadow('red', 'blue', 50).startsWith('-')).toBe(true);
    expect(glowShadow('red', 'blue', 50, { rtl: true }).startsWith('-')).toBe(false);
  });
  it('describes a look in words', () => {
    expect(lookWords(photoLookFor(cfg({ tone: 'bw', glass: 'thin' }), null, ''))).toBe('Black and white, frosted frame');
  });
});
