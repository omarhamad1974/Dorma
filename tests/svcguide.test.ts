import { describe, it, expect } from 'vitest';
import { guideFor, guideSection, tidyGuide } from '../src/studio/svcguide';
import { servicePopup } from '../src/studio/servicesfill';

const guide = { title: { en: 'Which size and paper?', ar: 'أي مقاس وأي ورق؟' }, text: '', icon: '', action: { type: 'page', target: 'paper' } };
const base = (print: any = {}, offset: any = {}): any => ({
  site: {}, motion: { deco: {} }, media: [], modals: [], pages: [{ id: 'paper', title: 'Paper guide' }],
  categories: [{ id: 'co', label: 'Print', kind: 'service' }, { id: 'print', label: 'Printing', parent: 'co', guide, ...print }, { id: 'offset', label: 'Offset', parent: 'print', ...offset }, { id: 'signs', label: 'Signs', parent: 'co' }],
});
const cat = (cfg: any, id: string) => cfg.categories.find((c: any) => c.id === id);

describe("a helpful guide in a service's pop-up", () => {
  it('reaches the services under it and nothing beside it', () => {
    const cfg = base();
    expect(guideFor(cfg, cat(cfg, 'offset'))).toBe(guide);
    expect(guideFor(cfg, cat(cfg, 'signs'))).toBeNull();
    const pop: any = servicePopup(cfg, cat(cfg, 'offset'));
    expect(pop.sections.map((s: any) => s.id)).toContain('_svch-offset');
    expect(pop.sections.find((s: any) => s.id === '_svch-offset').autoPics.off).toBe(true); // never an unrelated photo
    expect((servicePopup(cfg, cat(cfg, 'signs')) as any).sections).toEqual([]);
  });
  it('can be switched off lower down, and never points to a deleted page', () => {
    const off = base({}, { guideOff: true });
    expect(guideFor(off, cat(off, 'offset'))).toBeNull();
    const gone = base(); gone.pages = [];
    expect(guideSection(gone, cat(gone, 'offset'))).toBeNull();
  });
  it('empty settings are removed', () => {
    const c: any = { id: 'x', guideOff: false, guide: { title: { en: '', ar: '' }, text: '', icon: '', action: { type: 'none', target: '' } } };
    tidyGuide(c); expect(c).toEqual({ id: 'x' });
  });
});
