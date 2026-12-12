import { describe, it, expect } from 'vitest';
import { applyServicesOff, offParts, offCount } from '../src/studio/serviceoff';
import { buildPlan } from '../src/studio/seo';

const cfg = (): any => ({
  site: { homePage: 'home', bottomBar: { items: [{ label: 'Apps', action: { type: 'page', target: 'apps' } }] } },
  categories: [
    { id: 'agency', kind: 'service' },
    { id: 'dm', parent: 'agency', off: true },
    { id: 'web', parent: 'dm', page: 'apps' },
    { id: 'design', parent: 'agency', page: 'design' },
  ],
  pages: [
    { id: 'home', nav: true, sections: [
      { type: 'services', groups: [{ items: [{ title: 'Apps', action: { type: 'page', target: 'apps' } }, { title: 'Design', action: { type: 'page', target: 'design' } }] }] },
      { type: 'grid', category: 'web', items: [] },
      { type: 'about', button: { label: 'Our apps', action: { type: 'modal', target: 'md-apps' } } },
    ] },
    { id: 'apps', nav: true, sections: [] },
    { id: 'design', nav: true, sections: [] },
  ],
  modals: [{ id: 'md-apps', sections: [] }, { id: 'md-design', sections: [{ type: 'grid', items: [{ action: { type: 'page', target: 'apps/quote' } }] }] }],
  flows: [{ id: 'f', items: [{ label: 'Apps', action: { type: 'modal', target: 'md-apps' } }, { label: 'Design' }] }],
  products: [{ id: 'p1', type: 'web' }, { id: 'p2', type: 'design' }],
});

describe('services hidden for now', () => {
  it('finds the hidden services with everything under them, their pages and pop-ups', () => {
    const p = offParts(cfg());
    expect([...p.cats].sort()).toEqual(['dm', 'web']);
    expect([...p.pages]).toEqual(['apps']);
    expect([...p.modals]).toEqual(['md-apps']);
  });
  it('takes them off every place on the site, without changing the saved settings', () => {
    const c = cfg(), before = JSON.stringify(c), o = applyServicesOff(c);
    expect(JSON.stringify(c)).toBe(before);
    expect(o.pages.map((p: any) => p.id)).toEqual(['home', 'design']);
    expect(o.modals.map((m: any) => m.id)).toEqual(['md-design']);
    const home = o.pages[0];
    expect(home.sections.length).toBe(2); // the section set to a hidden category is gone
    expect(home.sections[0].groups[0].items.map((i: any) => i.title)).toEqual(['Design']);
    expect(home.sections[1].button.label).toBe('');
    expect(o.modals[0].sections[0].items).toEqual([]);
    expect(o.flows[0].items.map((i: any) => i.label)).toEqual(['Design']);
    expect(o.products.map((p: any) => p.id)).toEqual(['p2']);
    expect(o.site.bottomBar.items).toEqual([]);
  });
  it('changes nothing when no service is hidden', () => {
    const c = cfg(); c.categories[1].off = false;
    expect(applyServicesOff(c)).toBe(c);
  });
  it('the home page always stays, and counts what a switch would hide', () => {
    const c = cfg(); c.categories[3].page = 'home'; c.categories[3].off = true;
    expect(offParts(c).pages.has('home')).toBe(false);
    expect(offCount(cfg(), 'design')).toEqual({ services: 1, pages: 1, modals: 1 });
  });
  it('hidden service pages get no static page', () => {
    const ids = buildPlan(cfg()).entries.map((e: any) => e.id);
    expect(ids).not.toContain('apps');
  });
});
