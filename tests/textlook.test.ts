import { describe, it, expect } from 'vitest';
import { textVarsFor, textClasses, pageText, modalText, globalText, countTextOwn, TEXT_KEYS } from '../src/studio/textlook';
import { advSummary } from '../src/studio/comfort';

describe('text and icon look', () => {
  it('turns an override into CSS variables, empty values follow the level above', () => {
    const v = textVarsFor({ heading: '#112233', sub: '', text: '#abcdef', icon: 'red', headingSize: 1.2, bodySize: '', headingFont: 'Inter' });
    expect(v['--heading']).toBe('#112233');
    expect(v['--sub-c']).toBeNull();
    expect(v['--text-c']).toBe('#abcdef');
    expect(v['--icon-c']).toBeNull(); // not a hex colour
    expect(v['--ts-h']).toBe('1.2');
    expect(v['--md-ts']).toBe('1.2');
    expect(v['--ts-body']).toBeNull();
    expect(v['--display']).toContain('"Inter"');
    expect(textClasses(v)).toEqual({ 'sub-c': false, 'tx-c': true });
  });
  it('keeps sizes in a sane range and refuses odd font names', () => {
    expect(textVarsFor({ subSize: 99 })['--ts-sub']).toBe('3');
    expect(textVarsFor({ bodyFont: 'x";}body{' })['--body']).toBeNull();
  });
  it('reads page and modal overrides only when set to Custom', () => {
    expect(pageText({ text: { custom: false, heading: '#111111' } })).toBeNull();
    expect(pageText({ text: { custom: true, heading: '#111111' } })!.heading).toBe('#111111');
    expect(modalText({ look: { custom: false, heading: '#111111' } })).toBeNull();
    const m = modalText({ look: { custom: true, heading: '#111111', titleSize: 1.1, titleFont: 'Inter' } })!;
    expect(m.heading).toBe('#111111'); expect(m.headingSize).toBe(1.1); expect(m.headingFont).toBe('Inter');
  });
  it('uses the light mode colours in light mode', () => {
    const theme = { iconColor: '#ffffff', type: { subColor: '#eeeeee', textColor: '#dddddd' }, light: { icon: '#0072bc' } };
    expect(globalText(theme)).toEqual({ sub: '#eeeeee', text: '#dddddd', icon: '#ffffff' });
    expect(globalText(theme, true)).toEqual({ sub: undefined, text: undefined, icon: '#0072bc' });
  });
  it('counts pages and modals with their own look', () => {
    const cfg = { pages: [{ text: { custom: true } }, { text: { custom: false } }, {}], modals: [{ look: { custom: true, width: 900 } }, { look: { custom: true, sub: '#123456' } }] };
    expect(countTextOwn(cfg)).toEqual({ pages: 1, modals: 1 });
    expect(TEXT_KEYS).toContain('icon');
  });
  it('summarises an Advanced box', () => {
    expect(advSummary([])).toBe('Advanced');
    expect(advSummary(['Blur behind (px)'])).toBe('Advanced · 1 setting: Blur behind');
    expect(advSummary(['A', 'B', 'C', 'D'])).toBe('Advanced · 4 settings: A, B, C…');
  });
});
