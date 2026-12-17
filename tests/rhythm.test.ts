import { describe, it, expect } from 'vitest';
// @ts-ignore
import { rhythmOf, rhythmIndex, rhythmSec, rhythmLook } from '../src/studio/rhythm';

const page = (rhythm = 'calm') => ({ rhythm, sections: [
  { id: 'h', type: 'hero' }, { id: 'a', type: 'cards' }, { id: 'b', type: 'features', hidden: true }, { id: 'c', type: 'grid' },
  { id: 'd', type: 'faq', style: { custom: true, bg: '#112233' } }, { id: 'e', type: 'services' },
] });
describe('page rhythm', () => {
  it('ignores an unknown or empty rhythm', () => { expect(rhythmOf({ rhythm: 'x' })).toBe(''); expect(rhythmLook({ sections: [] }, { id: 'a', type: 'cards' }).classes).toEqual([]); });
  it('counts only visible sections that are not heroes', () => {
    const p = page(); expect(rhythmIndex(p, p.sections[0])).toBe(-1); expect(rhythmIndex(p, p.sections[3])).toBe(1); expect(rhythmIndex(p, p.sections[2])).toBe(-1);
  });
  it('tints every second section and spaces them', () => {
    const p = page(); expect(rhythmLook(p, p.sections[1]).classes).toEqual(['rh', 'rh-calm']);
    const l = rhythmLook(p, p.sections[3]); expect(l.classes).toContain('rh-soft'); expect((l.vars as any)['--sec-pad']).toBe('1.1');
  });
  it('keeps a section\'s own background', () => { const p = page(); expect(rhythmLook(p, p.sections[4]).classes).not.toContain('rh-soft'); });
  it('bold is wide with big headings', () => { const p = page('bold'), l = rhythmLook(p, p.sections[3]); expect(l.classes).toContain('rh-deep'); expect(l.classes).toContain('rh-big'); expect((l.vars as any)['--wrap-w']).toBe('1440px'); });
  it('editorial alternates the heading column but respects a choice', () => {
    const p = page('editorial'); expect(rhythmSec(p, p.sections[1]).desk).toEqual({ split: 'alt' });
    expect(rhythmSec(p, { ...p.sections[1], desk: { split: 'end' } }).desk.split).toBe('end');
    expect(rhythmSec(p, p.sections[0])).toBe(p.sections[0]); expect(rhythmSec(page('calm'), p.sections[1])).toBe(p.sections[1]);
  });
});
