import { describe, it, expect } from 'vitest';
import { popCtaShown, popCtaContent, popCtaSection, popCtaChoice } from '../src/studio/popcta';
import { servicePopup } from '../src/studio/servicesfill';

const btn = (label: string, target = 'md-quote') => ({ label, action: { type: 'modal', target } });
const base = (extra: any = {}) => ({
  site: { cta: btn({ en: 'Request a Quote', ar: 'اطلب عرض سعر' } as any), ...(extra.site || {}) },
  motion: { deco: { popCta: '', ...(extra.deco || {}) } },
  categories: [
    { id: 'print', label: 'Printing', kind: 'service', ...(extra.print || {}) },
    { id: 'uv', label: 'UV', parent: 'print', ...(extra.uv || {}) },
    { id: 'ag', label: 'Agency', kind: 'service' },
  ],
  pages: [], media: [], modals: [],
});

describe('call to action in service pop-ups', () => {
  it('is off until something turns it on', () => {
    const cfg: any = base();
    expect(popCtaShown(cfg, cfg.categories[1])).toBe(false);
    expect(popCtaSection(cfg, cfg.categories[1])).toBeNull();
  });
  it('the site switch turns it on for every service', () => {
    const cfg: any = base({ deco: { popCta: 'on' } });
    expect(popCtaShown(cfg, cfg.categories[1])).toBe(true);
    expect(popCtaShown(cfg, cfg.categories[2])).toBe(true);
  });
  it('a category decides for everything under it, and a service beats its category', () => {
    const off: any = base({ deco: { popCta: 'on' }, print: { popCta: 'off' } });
    expect(popCtaShown(off, off.categories[1])).toBe(false);
    expect(popCtaShown(off, off.categories[2])).toBe(true);
    const own: any = base({ deco: { popCta: 'on' }, print: { popCta: 'off' }, uv: { popCta: 'on' } });
    expect(popCtaShown(own, own.categories[1])).toBe(true);
    const on: any = base({ print: { popCta: 'on' } });
    expect(popCtaShown(on, on.categories[1])).toBe(true);
    expect(popCtaShown(on, on.categories[2])).toBe(false);
    expect(popCtaChoice(on, on.categories[1])).toBe('on');
  });
  it('words: service own, then the site, then built in; button falls back to the header button', () => {
    const cfg: any = base({ deco: { popCta: 'on' } });
    const c = cfg.categories[1];
    let k: any = popCtaContent(cfg, c);
    expect(k.title.en).toBe('Have a project in mind?');
    expect(k.button.action.target).toBe('md-quote');
    cfg.site.popCta = { title: { en: 'Site words', ar: '' }, text: { en: 'line', ar: '' }, button: btn('Site button', 'md-site') };
    k = popCtaContent(cfg, c);
    expect(k.title.en).toBe('Site words'); expect(k.button.label).toBe('Site button');
    c.popCtaOwn = { title: { en: 'Mine', ar: '' }, text: { en: '', ar: '' }, button: btn('My button', 'md-mine') };
    k = popCtaContent(cfg, c);
    expect(k.title.en).toBe('Mine'); expect(k.text.en).toBe('line'); expect(k.button.target ?? k.button.action.target).toBe('md-mine');
  });
  it('shows nothing when there is no button anywhere', () => {
    const cfg: any = base({ deco: { popCta: 'on' } }); delete cfg.site.cta;
    expect(popCtaSection(cfg, cfg.categories[1])).toBeNull();
  });
  it('goes last in the automatic pop-up and is also there when it has no pictures', () => {
    const cfg: any = base({ deco: { popCta: 'on' } });
    const pop: any = servicePopup(cfg, cfg.categories[1]);
    const last = pop.sections[pop.sections.length - 1];
    expect(last.type).toBe('cta'); expect(last.id).toBe('_svcc-uv');
    const off: any = base({ uv: { popCta: 'off' }, deco: { popCta: 'on' } });
    expect(servicePopup(off, off.categories[1]).sections.some((s: any) => s.type === 'cta')).toBe(false);
  });
});

describe('sub-services in an automatic pop-up', () => {
  it('a service three levels down lists the services under it, not itself', async () => {
    const { applyServicesTree } = await import('../src/studio/servicesfill');
    const cats: any = [{ id: 'co', label: 'Dorma', kind: 'service' }, { id: 'pr', label: 'Printing', parent: 'co' }, { id: 'pp', label: 'Post-Print', parent: 'pr' },
      { id: 'lam', label: 'Lamination', parent: 'pp' }, { id: 'foil', label: 'Foiling', parent: 'pp' }];
    const cfg: any = { categories: cats, pages: [], media: [], modals: [], motion: { deco: {} } };
    const pop: any = servicePopup(cfg, cats[2]);
    const sub = pop.sections[0];
    expect(sub.direct).toBe(true);
    const out: any = applyServicesTree({ ...cfg, pages: [{ id: 'p', sections: [{ id: 's', type: 'services', source: 'tree', category: 'pp', levels: 1, direct: true, noHead: true, linkTo: 'page', layout: 'cards', groups: [] }] }] });
    const items = out.pages[0].sections[0].groups.flatMap((g: any) => g.items.map((i: any) => i.title));
    expect(items).toEqual(['Lamination', 'Foiling']);
  });
});
