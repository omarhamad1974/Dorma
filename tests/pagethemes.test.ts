import { describe, it, expect } from 'vitest';
import { PAGE_THEMES, applyPageTheme, clearPageTheme, restore, themeChanged, themeWords } from '../src/studio/pagethemes.js';
import { cleanBackdrop } from '../src/studio/backdrops.js';
import { settingSources, useInherited } from '../src/studio/settingsource.js';

describe('Page themes', () => {
  it('every theme uses real backdrops and levels', () => {
    PAGE_THEMES.forEach(t => { expect(cleanBackdrop(t.set.backdrop), t.id).toBeTruthy(); expect(['static', 'subtle', 'standard', 'cinematic']).toContain(t.set.motionLevel); });
  });
  it('applies a theme to one page, keeps other page settings, and undoes', () => {
    const p: any = { id: 'p', title: 'X', deco: { cardDesc: 'hide' }, sections: [] };
    const snap = applyPageTheme(p, 'print')!;
    expect(p.rhythm).toBe('bold');
    expect(p.deco).toEqual({ cardDesc: 'hide', cardLook: 'print', cardRound: 'sharp', btnLook: 'print' });
    expect(p.backdrop.kind).toBe('rosette');
    expect(p.motionLevel).toBeUndefined(); // standard = follow the site
    expect(themeWords(p)).toBe('Print shop');
    p.rhythm = 'calm';
    expect(themeChanged(p)).toBe(true);
    expect(themeWords(p)).toBe('Print shop (changed)');
    restore(p, snap);
    expect(p).toEqual({ id: 'p', title: 'X', deco: { cardDesc: 'hide' }, sections: [] });
  });
  it('Back to site style takes every part away but keeps other page settings', () => {
    const p: any = { id: 'p', deco: { cardDesc: 'hide' } };
    applyPageTheme(p, 'showcase');
    expect(p.motionLevel).toBe('cinematic');
    clearPageTheme(p);
    expect(p).toEqual({ id: 'p', deco: { cardDesc: 'hide' } });
    expect(applyPageTheme(p, 'nope')).toBeNull();
  });
  it('shows up in Where each setting comes from', () => {
    const p: any = { id: 'p' }; applyPageTheme(p, 'calm');
    const sec: any = { type: 'cards' }, ctx = { sec, host: { kind: 'page' as const, obj: p } };
    const rows = settingSources({ motion: { level: 'cinematic' } }, ctx);
    const by = (id: string) => rows.find(r => r.id === id)!;
    expect(by('backdrop').from).toBe('page');
    expect(by('motionLevel').from).toBe('page');
    expect(by('motionLevel').value).toBe('subtle');
    expect(by('pageTheme').canInherit).toBe(false);
    expect(useInherited({ motion: { level: 'cinematic' } }, ctx, 'motionLevel')).toBe('page');
    expect(p.motionLevel).toBeUndefined();
  });
});
