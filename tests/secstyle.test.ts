import { describe, it, expect } from 'vitest';
import { styleKind, lookStyle, setStyleKind } from '../src/studio/secstyle';
import { pasteLook, copyLook } from '../src/studio/pagetools';
import { buildFromCategory } from '../src/studio/catbuild';
import { applySmart, logoCount } from '../src/studio/smartfill';

describe('Style word and own Look share sec.style', () => {
  it('a scrolling logo row stays scrolling when its Look goes Custom', () => {
    const s: any = { type: 'logoWall', style: 'marquee' };
    lookStyle(s).custom = true; lookStyle(s).accent = '#ffcb08';
    expect(s.style).toEqual({ kind: 'marquee', custom: true, accent: '#ffcb08' });
    expect(styleKind(s)).toBe('marquee');
    setStyleKind(s, 'grid'); expect(styleKind(s)).toBe('grid'); expect(s.style.accent).toBe('#ffcb08');
  });
  it('works without a style or with an old Look that lost its word', () => {
    expect(styleKind({})).toBe(''); expect(styleKind({ style: { custom: true } })).toBe('');
    const s: any = {}; lookStyle(s); expect(s.style).toEqual({});
  });
  it('pasting the look of another kind of section keeps this one\'s Style', () => {
    const s: any = { type: 'logoWall', style: 'marquee' };
    pasteLook(s, copyLook({ type: 'cards', style: { kind: 'overlay', custom: true, bg: '#000000' } }));
    expect(styleKind(s)).toBe('marquee'); expect(s.style.bg).toBe('#000000');
  });
});

describe('logos from a category', () => {
  const media = [{ id: 'a', forSite: true }, { id: 'b' }, { id: 'c', forSite: true }].map((m) => ({ ...m, kind: 'image', category: 'logos', label: m.id }));
  const make = (): any => ({ media: media.map((m) => ({ ...m })), categories: [{ id: 'logos', label: 'Logos' }], motion: { deco: { picsMarked: 'strict' } }, modals: [], blocks: [],
    pages: [{ id: 'home', sections: [{ id: 's', type: 'logoWall', category: 'logos', items: [{ media: 'a', name: 'A' }] }] }] });
  it('building follows the category, so a logo marked later appears', () => {
    const cfg = make(), sec = cfg.pages[0].sections[0];
    expect(buildFromCategory(cfg, sec, 'section', 'logos', 1).ok).toBe(true);
    expect((applySmart(cfg) as any).pages[0].sections[0].smartIds).toEqual(['a', 'c']);
    cfg.media[1].forSite = true;
    expect((applySmart(cfg) as any).pages[0].sections[0].smartIds).toEqual(['a', 'b', 'c']);
    expect(sec.items).toHaveLength(1);
  });
  it('counts what shows and what the mark keeps out', () => {
    const cfg = make(); expect(logoCount(cfg, 'logos')).toEqual({ shown: 2, left: ['b'] });
    cfg.motion.deco.picsMarked = ''; expect(logoCount(cfg, 'logos')).toEqual({ shown: 3, left: [] });
  });
});
