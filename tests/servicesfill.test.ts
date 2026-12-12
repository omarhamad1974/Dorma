import { describe, it, expect } from 'vitest';
import { treeGroups, applyServicesTree, pageFromCategory, coverOf } from '../src/studio/servicesfill';

const cfg = (): any => ({
  categories: [
    { id: 'agency', label: 'Agency services', kind: 'service', page: 'agency' },
    { id: 'digital', label: 'Digital Marketing', parent: 'agency', text: 'Online' },
    { id: 'web', label: 'Websites', parent: 'digital', page: 'web' },
    { id: 'seo', label: 'SEO', parent: 'digital' },
    { id: 'ads', label: 'Paid ads', parent: 'digital', off: true },
    { id: 'events', label: 'Events', parent: 'agency' },
    { id: 'ush', label: 'Ushering', parent: 'events' },
    { id: 'print', label: 'Print', kind: 'service' },
    { id: 'pp', label: 'Printing', parent: 'print' },
    { id: 'dig', label: 'Digital printing', parent: 'pp' },
    { id: 'general', label: 'General' },
  ],
  media: [
    { id: 'm1', kind: 'image', category: 'seo', added: '2026-01-01' },
    { id: 'm2', kind: 'image', category: 'web', added: '2026-02-01' },
  ],
  pages: [{ id: 'agency', title: 'Agency', sections: [{ id: 's1', type: 'services', source: 'tree', groups: [] }] }, { id: 'web', title: 'Web', sections: [] }],
  modals: [],
});

describe('services that follow the tree', () => {
  it('a company shows a group per service group, hidden services left out', () => {
    const { groups } = treeGroups(cfg(), { source: 'tree' }, 'agency');
    expect(groups.map((g: any) => g._cat)).toEqual(['digital', 'events']);
    expect(groups[0].items.map((i: any) => i._cat)).toEqual(['web', 'seo']);
    expect(groups[0].text).toBe('Online');
  });
  it('links to the page, else a pop-up of pictures, else nothing', () => {
    const { groups, popups } = treeGroups(cfg(), { source: 'tree', category: 'digital' });
    expect(groups.length).toBe(1);
    expect(groups[0].items[0].action).toEqual({ type: 'page', target: 'web' });
    expect(groups[0].items[1].action).toEqual({ type: 'modal', target: '_svc-seo' });
    expect([...popups]).toEqual(['seo']);
    const ev = treeGroups(cfg(), { source: 'tree', category: 'events' }).groups[0];
    expect(ev.items[0].action.type).toBe('none');
  });
  it('a service start shows its group with only it; no start shows companies with sub-services', () => {
    const one = treeGroups(cfg(), { source: 'tree', category: 'seo' }).groups;
    expect(one[0]._cat).toBe('digital'); expect(one[0].items.length).toBe(1);
    const all = treeGroups(cfg(), { source: 'tree' }).groups;
    expect(all.map((g: any) => g._cat)).toEqual(['agency', 'print']);
    expect(all[1].items.map((i: any) => [i._cat, i.sub])).toEqual([['pp', false], ['dig', true]]);
  });
  it('a hidden start shows nothing', () => {
    expect(treeGroups(cfg(), { source: 'tree', category: 'ads' }).groups).toEqual([]);
  });
  it('fills sections and adds pop-ups without changing the settings passed in', () => {
    const c = cfg(); const out = applyServicesTree(c);
    expect(c.pages[0].sections[0].groups).toEqual([]);
    expect(out.pages[0].sections[0].groups.length).toBe(2);
    expect(out.modals.map((m: any) => m.id)).toEqual(['_svc-seo']);
    expect(out.modals[0].sections[0].categories).toEqual(['seo']);
    const plain = { ...cfg(), pages: [{ id: 'x', sections: [{ type: 'services', groups: [] }] }] };
    expect(applyServicesTree(plain)).toBe(plain);
  });
  it('cover is the chosen one, else the newest picture under it', () => {
    expect(coverOf(cfg(), cfg().categories[1])).toBe('m2');
    const c = cfg(); c.categories[1].cover = 'm1';
    expect(coverOf(c, c.categories[1])).toBe('m1');
  });
  it('makes a page from a category with a free address', () => {
    let n = 0; const uid = (p: string) => p + '-' + n++;
    const c = cfg(); const p = pageFromCategory(c, c.categories[1], uid);
    expect(p.id).toBe('digital-marketing'); expect(p.category).toBe('digital');
    expect(p.sections.map((s: any) => s.type)).toEqual(['pageBanner', 'services', 'gallery']);
    const leaf = pageFromCategory(c, { id: 'agency2', label: 'Agency' }, uid);
    expect(leaf.id).toBe('agency-2'); expect(leaf.sections.map((s: any) => s.type)).toEqual(['pageBanner', 'gallery']);
  });
});
