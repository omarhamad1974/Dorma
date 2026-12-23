import { describe, it, expect } from 'vitest';
import { BACKDROPS, cleanBackdrop, backdropFor, backdropCss, backdropOpacity, backdropWords, followSiteBackdrop } from '../src/studio/backdrops.js';
import { overridePlaces } from '../src/studio/overrides.js';

describe('Section backgrounds', () => {
  it('has textures, patterns, gradients and halftone, each with CSS', () => {
    const groups = new Set(BACKDROPS.map(b => b[2]));
    expect([...groups]).toEqual(['texture', 'pattern', 'gradient', 'halftone']);
    BACKDROPS.forEach(([id]) => { const c = backdropCss({ kind: id }); expect(c, id).toBeTruthy(); expect(c!.image.length).toBeGreaterThan(10); });
  });
  it('cleans values', () => {
    expect(cleanBackdrop({ kind: 'nope' })).toBeNull();
    expect(cleanBackdrop({ kind: 'dots', strength: 500, size: 1, color: 'red' })).toEqual({ kind: 'dots', color: '', color2: '', strength: 100, size: 50, angle: 135 });
    expect(backdropWords({ kind: 'none' })).toBe('Off here');
    expect(backdropOpacity({ kind: 'grain', strength: 50 })).toBe(0.5);
  });
  it('takes section → page → site, and skips heroes for inherited ones', () => {
    const cfg = { theme: { sections: { backdrop: { kind: 'grid' } } } };
    expect(backdropFor(cfg, { type: 'cards' }, {}).from).toBe('site');
    expect(backdropFor(cfg, { type: 'cards' }, { backdrop: { kind: 'dots' } }).bd!.kind).toBe('dots');
    expect(backdropFor(cfg, { type: 'cards', backdrop: { kind: 'none' } }, { backdrop: { kind: 'dots' } }).bd).toBeNull();
    expect(backdropFor(cfg, { type: 'hero' }, {}).bd).toBeNull();
    expect(backdropFor(cfg, { type: 'hero', backdrop: { kind: 'mesh' } }, {}).bd!.kind).toBe('mesh');
    expect(backdropFor(cfg, { type: 'cards', bgfx: { type: 'waves' } }, {}).bd!.kind).toBe('grid'); // under the animated effect
  });
  it('puts colours in and encodes SVG pictures', () => {
    expect(backdropCss({ kind: 'dots', color: '#ff0000' })!.image).toContain('#ff0000');
    expect(backdropCss({ kind: 'plus', color: '#00ff00' })!.image).toContain('data:image/svg+xml,');
    expect(backdropCss({ kind: 'grain' })!.image).toContain('url(%23n)');
  });
  it('lists pages and sections that keep their own, and makes them follow the site', () => {
    const cfg: any = { theme: { sections: { backdrop: { kind: 'grid' } } }, pages: [
      { id: 'home', title: 'Home', backdrop: { kind: 'paper' }, sections: [{ id: 'h', type: 'hero', backdrop: { kind: 'mesh' } }, { id: 'a', type: 'cards', name: 'Cards', backdrop: { kind: 'none' } }, { id: 'b', type: 'cards' }] },
      { id: 'about', title: 'About', sections: [] }] };
    expect(overridePlaces(cfg, 'backdrop').map((x: any) => x.label)).toEqual(['Page · Home · Paper fibre', 'Home · Cards · Off here']);
    expect(followSiteBackdrop(cfg)).toBe(2);
    expect(overridePlaces(cfg, 'backdrop')).toEqual([]);
    expect(backdropFor(cfg, cfg.pages[0].sections[1], cfg.pages[0]).bd!.kind).toBe('grid');
    expect(cfg.pages[0].sections[0].backdrop.kind).toBe('mesh');
  });
});
