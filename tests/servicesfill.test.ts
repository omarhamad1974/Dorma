import { describe, it, expect } from 'vitest';
import { treeGroups, applyServicesTree, pageFromCategory, modalFromCategory, carouselFromCategory, treeServices, coverOf } from '../src/studio/servicesfill';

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
  it('makes a pop-up from a category that follows the tree and fills itself', () => {
    let n = 0; const uid = (p: string) => p + '-' + n++;
    const c = cfg(); c.modals.push({ id: 'md-digital-marketing' });
    const m = modalFromCategory(c, c.categories[1], uid);
    expect(m.id).toBe('md-digital-marketing-2'); expect(m.type).toBe(5); expect(m.category).toBe('digital');
    expect(m.sections.map((s: any) => s.type)).toEqual(['services', 'gallery']);
    c.modals.push(m);
    const out = applyServicesTree(c);
    expect(out.modals.find((x: any) => x.id === m.id).sections[0].groups[0].items.map((i: any) => i._cat)).toEqual(['web', 'seo']);
    const w: any = modalFromCategory(c, c.categories[2], uid);
    expect(w.servicePage).toBe('web'); expect(w.more.action).toEqual({ type: 'page', target: 'web' });
    expect(w.sections.map((s: any) => s.type)).toEqual(['gallery']);
  });
  it('a tree carousel gets one slide per service with a button flow, hidden ones left out', () => {
    expect(treeServices(cfg(), 'agency').map((c: any) => c.id)).toEqual(['web', 'seo', 'ush']);
    expect(treeServices(cfg(), '').map((c: any) => c.id)).toEqual(['web', 'seo', 'ush', 'dig']);
    expect(treeServices(cfg(), 'web').map((c: any) => c.id)).toEqual(['web']);
    expect(treeServices(cfg(), 'ads')).toEqual([]);
    let n = 0; const uid = (p: string) => p + '-' + n++;
    const c = cfg(); c.flows = [];
    c.pages[1].sections.push(carouselFromCategory(c, c.categories[1], uid));
    const out = applyServicesTree(c);
    const car = out.pages[1].sections[0];
    expect(car.slides.map((s: any) => [s._cat, s.media, !!s.flowId, s.hideButtons])).toEqual([['web', 'm2', true, false], ['seo', 'm1', true, false]]);
    expect(car.slides[0].eyebrow).toBe('Digital Marketing');
    const f = out.flows.find((x: any) => x.id === car.slides[1].flowId);
    expect(f.items[0].action).toEqual({ type: 'modal', target: '_svc-seo' });
    expect(out.modals.some((m: any) => m.id === '_svc-seo')).toBe(true);
    expect(c.flows).toEqual([]);
    const ev = applyServicesTree({ ...c, pages: [{ id: 'e', sections: [{ ...carouselFromCategory(c, c.categories[5], uid) }] }] });
    expect(ev.pages[0].sections[0].slides[0].hideButtons).toBe(true);
  });
});

describe('levels to show', () => {
  it('one level from nothing shows just the companies, each opening its page or a pop-up', () => {
    const { groups, popups } = treeGroups(cfg(), { source: 'tree', levels: '1' });
    expect(groups.length).toBe(1);
    expect(groups[0].title).toBe('');
    expect(groups[0].items.map((i: any) => i._cat)).toEqual(['agency', 'print']);
    expect(groups[0].items[0].action).toEqual({ type: 'page', target: 'agency' });
    expect(groups[0].items[1].action).toEqual({ type: 'modal', target: '_svc-print' }); // no pictures, but services under it
    expect([...popups]).toEqual(['print']);
  });
  it('two levels from nothing: companies with their service groups, no services under them', () => {
    const { groups } = treeGroups(cfg(), { source: 'tree', levels: 2 });
    expect(groups.map((g: any) => g._cat)).toEqual(['agency', 'print']);
    expect(groups[0].items.map((i: any) => i._cat)).toEqual(['digital', 'events']);
    expect(groups[0].items.every((i: any) => !i.sub)).toBe(true);
  });
  it('one level from a company: its service groups only', () => {
    const { groups } = treeGroups(cfg(), { source: 'tree', levels: 1 }, 'agency');
    expect(groups.length).toBe(1);
    expect(groups[0].items.map((i: any) => i._cat)).toEqual(['digital', 'events']);
  });
  it('opens right here lists the level below in its panel', () => {
    const { groups } = treeGroups(cfg(), { source: 'tree', levels: 1, linkTo: 'here' }, 'agency');
    expect(groups[0].items[0].kids.map((k: any) => k._cat)).toEqual(['web', 'seo']);
    expect(groups[0].items[0].kids[0].action).toEqual({ type: 'page', target: 'web' });
  });
  it('automatic pop-ups list the services under them and those fill too', () => {
    const c = cfg(); c.pages[0].sections[0] = { id: 's1', type: 'services', source: 'tree', levels: 1, linkTo: 'popup', groups: [] };
    const out = applyServicesTree(c);
    const dm = out.modals.find((m: any) => m.id === '_svc-digital');
    expect(dm).toBeTruthy();
    expect(dm.sections[0].type).toBe('services');
    expect(dm.sections[0].groups[0].title).toBe('');
    expect(dm.sections[0].groups[0].items.map((i: any) => i._cat)).toEqual(['web', 'seo']);
    expect(out.modals.some((m: any) => m.id === '_svc-seo')).toBe(true); // a pop-up opened from inside a pop-up
    const ev = out.modals.find((m: any) => m.id === '_svc-events');
    expect(ev.sections.map((s: any) => s.type)).toEqual(['services']); // no pictures: no empty gallery
  });
  it('carousels: one slide per step at the level asked', () => {
    expect(treeServices(cfg(), '', 1).map((c: any) => c.id)).toEqual(['agency', 'print']);
    expect(treeServices(cfg(), 'agency', 1).map((c: any) => c.id)).toEqual(['digital', 'events']);
    expect(treeServices(cfg(), '', 2).map((c: any) => c.id)).toEqual(['digital', 'events', 'pp']);
    expect(treeServices(cfg(), 'agency').map((c: any) => c.id)).toEqual(['web', 'seo', 'ush']);
  });
  it('make from this: levels on the section and a page for every service under it', async () => {
    const { makeFromCategory } = await import('../src/studio/servicesfill');
    const c = cfg(); let n = 0; const uid = (p: string) => p + (++n);
    const ag = c.categories.find((x: any) => x.id === 'agency');
    const r = makeFromCategory(c, ag, { what: 'popup', levels: '1', subPages: true }, uid);
    expect(r.ok).toBe(true);
    const md = c.modals[0]; expect(md.sections[0].levels).toBe('1');
    const ids = c.categories.filter((x: any) => x.page).map((x: any) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['digital', 'seo', 'events', 'ush']));
    expect(c.categories.find((x: any) => x.id === 'ads').page).toBeUndefined(); // hidden for now: no page
    expect(c.categories.find((x: any) => x.id === 'web').page).toBe('web'); // kept its page
  });
});

describe("a service's own card look", () => {
  it('a service with a background picture carries it to its card; the section can switch it off', async () => {
    const { cardLook } = await import('../src/studio/servicesfill');
    const c = cfg(); const seo = c.categories.find((x: any) => x.id === 'seo'); seo.cardPic = 'bg'; seo.cardShade = 0.4;
    expect(cardLook(c, seo)).toEqual({ place: 'bg', media: 'm1', shade: 0.4 });
    const it = treeGroups(c, { source: 'tree', category: 'digital' }).groups[0].items.find((i: any) => i._cat === 'seo');
    expect(it.look.place).toBe('bg');
    const off = treeGroups(c, { source: 'tree', category: 'digital', ownLooks: false }).groups[0].items.find((i: any) => i._cat === 'seo');
    expect(off.look).toBeUndefined();
    seo.cardPic = 'after'; seo.cardMedia = 'm2'; delete seo.cardShade;
    expect(cardLook(c, seo)).toEqual({ place: 'after', media: 'm2', shade: null });
    seo.cardPic = ''; expect(cardLook(c, seo)).toBeNull();
  });
});

describe('Create from services', () => {
  it('lists the whole services tree in order, with levels, and leaves Library folders out', async () => {
    const { serviceChoices } = await import('../src/studio/servicesfill');
    const L = serviceChoices(cfg());
    expect(L.map((x: any) => x.c.id)).toEqual(['agency', 'digital', 'web', 'seo', 'ads', 'events', 'ush', 'print', 'pp', 'dig']);
    expect(L.find((x: any) => x.c.id === 'digital')).toMatchObject({ depth: 1, kids: 3, off: false });
    expect(L.find((x: any) => x.c.id === 'ads')?.off).toBe(true);
    expect(L.find((x: any) => x.c.id === 'seo')?.depth).toBe(2);
  });
  it('makes tabs as a tree Services section in the Tabs design on the page picked', async () => {
    const { makeFromCategory } = await import('../src/studio/servicesfill');
    const d: any = { ...cfg(), pages: [{ id: 'home', title: 'Home', sections: [] }] };
    let n = 0; const uid = (p: string) => p + '-' + (++n);
    const c = d.categories.find((x: any) => x.id === 'digital');
    const r = makeFromCategory(d, c, { what: 'tabs', opens: 'here', pageId: 'home' }, uid);
    expect(r.ok).toBe(true);
    const sec = d.pages[0].sections[0];
    expect(sec).toMatchObject({ type: 'services', source: 'tree', category: 'digital', layout: 'tabs', linkTo: 'here' });
  });
});
