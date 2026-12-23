import { describe, it, expect } from 'vitest';
import { normalizeNeeds, needServices, needIssues, quotePage, quoteButton, addNeedExamples, NEED_EXAMPLES } from '../src/studio/needs';
import { applyServicesTree, finderCards } from '../src/studio/servicesfill';
import { removeCategory } from '../src/studio/libcats';
import { normalize, SECTION_TYPES } from '../src/studio/data';
import { languageGaps } from '../src/studio/langcheck';

const cfg = (): any => ({
  site: { languages: 'both' },
  categories: [
    { id: 'print', label: 'Print', kind: 'service' },
    { id: 'signage', label: 'Signage', parent: 'print', icon: 'i-sign' },
    { id: 'signs', label: 'Signs', parent: 'signage', text: 'Clear signs' },
    { id: 'shop', label: 'Shop branding', parent: 'signage' },
    { id: 'old', label: 'Old', parent: 'signage', off: true },
    { id: 'large', label: 'Large format', parent: 'print' },
    { id: 'wide', label: 'Wide', parent: 'large' },
    { id: 'uv', label: 'UV', parent: 'large' },
    { id: 'general', label: 'General' },
  ],
  media: [{ id: 'm1', kind: 'image', category: 'shop', forSite: true }, { id: 'm2', kind: 'image', category: 'signs' }],
  motion: { deco: { picsMarked: 'strict' } },
  pages: [{ id: 'home', sections: [{ id: 'f', type: 'finder' }] }, { id: 'quote', sections: [{ id: 'b', type: 'brief' }] }],
  modals: [], flows: [],
  needs: [{ id: 'store', title: { en: 'Opening a store', ar: 'افتتاح متجر' }, text: '', services: ['signs', 'shop', 'old', 'gone', 'wide', 'uv'] }, { id: 'x', title: 'Hidden one', services: [], hidden: true }],
});

describe('client needs', () => {
  it('keeps the order and leaves out hidden and removed services', () => {
    expect(needServices(cfg(), cfg().needs[0]).map((c: any) => c.id)).toEqual(['signs', 'shop', 'wide', 'uv']);
  });
  it('fills the finder: three services on a need, every service on a group, pictures only when marked', () => {
    const r = finderCards(cfg(), {});
    expect(r.needCards.length).toBe(1);
    expect(r.needCards[0]).toMatchObject({ media: 'm1', action: { type: 'modal', target: '_need-store' } });
    expect(r.needCards[0].items.map((i: any) => i._cat)).toEqual(['signs', 'shop', 'wide']);
    expect(r.needCards[0].quote!.action).toEqual({ type: 'page', target: 'quote', brief: { services: ['signs', 'shop', 'wide', 'uv'], occasion: { en: 'Opening a store', ar: 'افتتاح متجر' } } });
    expect(r.serviceCards.map((c: any) => c.id)).toEqual(['signage', 'large']);
    expect(r.serviceCards[0].items.map((i: any) => i._cat)).toEqual(['signs', 'shop']);
  });
  it('every card and service opens a pop-up that exists, even without a picture; saved settings stay as they are', () => {
    const c = cfg(), before = JSON.stringify(c), out = applyServicesTree(c), ids = new Set(out.modals.map((m: any) => m.id));
    expect(JSON.stringify(c)).toBe(before);
    const f = out.pages[0].sections[0], acts = [...f.needCards, ...f.serviceCards].flatMap((x: any) => [x.action, ...x.items.map((i: any) => i.action)]);
    acts.forEach((a: any) => { expect(a.type).toBe('modal'); expect(ids.has(a.target)).toBe(true); });
    const uv = out.modals.find((m: any) => m.id === '_svc-uv');
    expect(uv.sections.find((s: any) => s.type === 'cta').button.action.brief.services).toEqual(['uv']);
  });
  it('no brief form showing: no quote buttons', () => {
    const c = cfg(); c.pages[1].sections[0].hidden = true;
    expect(quotePage(c)).toBe(''); expect(quoteButton(c, ['uv'])).toBeNull();
    expect(finderCards(c, {}).needCards[0].quote).toBeNull();
    const d = cfg(); d.site.quoteAsk = { off: true }; expect(quoteButton(d, ['uv'])).toBeNull();
  });
  it('Missing texts lists a need without its Arabic and opens the right box', () => {
    const c = normalize({ needs: [{ id: 'a', title: { en: 'Open a store', ar: '' }, text: { en: 'x', ar: 'س' } }] }) as any;
    const rows = (languageGaps(c, SECTION_TYPES) as any).rows.filter((r: any) => r.go && r.go.panel === 'needs');
    expect(rows.length).toBe(1); expect(rows[0]).toMatchObject({ need: 'ar', key: 'title', go: { sel: 'a' } });
  });
  it('says what needs a look', () => {
    const c = cfg(), t = needIssues(c, c.needs[0]).join(' ');
    expect(t).toContain('1 service was removed'); expect(t).toContain('Old');
    expect(needIssues(c, { id: 'n', title: 'Only English', services: ['uv'] }).join(' ')).toContain('Arabic name');
  });
  it('a removed service is swapped for its new home, with Undo', () => {
    const c = cfg(); const r: any = removeCategory(c, 'signs', 'shop');
    expect(c.needs[0].services).toEqual(['shop', 'old', 'gone', 'wide', 'uv']);
    r.undo(); expect(c.needs[0].services[0]).toBe('signs');
  });
  it('normalizes and adds examples once, only with services the site has', () => {
    const c: any = { categories: [{ id: 'uv-printing' }], needs: 'x' }; normalizeNeeds(c); expect(c.needs).toEqual([]);
    expect(addNeedExamples(c)).toBe(NEED_EXAMPLES.length); expect(addNeedExamples(c)).toBe(0);
    expect(c.needs.flatMap((n: any) => n.services)).toEqual(['uv-printing']);
    NEED_EXAMPLES.forEach((n: any) => { expect(n.title.ar && n.text.ar && n.text.en).toBeTruthy(); });
    expect((normalize({ needs: [{ id: 'a', title: 'A' }] }) as any).needs[0]).toMatchObject({ id: 'a', services: [], hidden: false });
  });
});
