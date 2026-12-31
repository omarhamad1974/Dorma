import { describe, expect, it } from 'vitest';
import { asTemplate, fillFlow, fillSection, followPage, syncServices, toFill } from '../src/studio/followservice';
import { sectionFromTemplate, TEMPLATES } from '../src/studio/blocks';

const T = (en: string, ar = '') => ({ en, ar });
const pic = (id: string, category: string) => ({ id, kind: 'image', url: id + '.webp', category, title: '' });
const base = (): any => ({
  categories: [
    { id: 'print', kind: 'service', label: T('Print', 'طباعة'), text: T('All print.', 'كل الطباعة.') },
    { id: 'offset', parent: 'print', label: T('Offset printing', 'أوفست'), text: T('Long runs.', 'كميات كبيرة.'), icon: 'i-print' },
    { id: 'digital', parent: 'print', label: T('Digital printing', 'رقمية'), text: T('Short runs.', 'كميات صغيرة.'), page: 'pg-digital' },
    { id: 'empty', parent: 'print', label: T('New service', 'خدمة جديدة') },
    { id: 'bg', label: T('Backgrounds') },
  ],
  media: [pic('o1', 'offset'), pic('o2', 'offset'), pic('d1', 'digital'), pic('b1', 'bg'), pic('mine', 'bg'), { id: 'm3', kind: 'model', category: 'offset', url: 'x.glb' }],
  pages: [{ id: 'home', title: 'Home', sections: [] }, { id: 'pg-digital', title: 'Digital', sections: [] }], modals: [], blocks: [], flows: [], posts: [], products: [], site: {}, motion: { deco: {} }, theme: {},
});
const detail = () => sectionFromTemplate('service-detail') as any;
const cards = () => sectionFromTemplate('cards-3') as any;

describe('a section about one service', () => {
  it('swaps the sample title, text and picture', () => {
    const cfg = base(), s = detail(); cfg.pages[0].sections.push(s);
    fillSection(cfg, s, 'offset');
    expect(s.title).toEqual(T('Offset printing', 'أوفست')); expect(s.text.en).toBe('Long runs.'); expect(['o1', 'o2']).toContain(s.media); expect(s.eyebrow.en).toBe('Print');
  });
  it('keeps what the editor wrote or picked, and swaps the rest again for another service', () => {
    const cfg = base(), s = detail(); cfg.pages[0].sections.push(s); fillSection(cfg, s, 'offset');
    s.title = T('My own title'); fillSection(cfg, s, 'digital');
    expect(s.title.en).toBe('My own title'); expect(s.text.en).toBe('Short runs.'); expect(s.media).toBe('d1');
    s.media = 'mine'; fillSection(cfg, s, 'offset'); expect(s.media).toBe('mine');
  });
  it('leaves what the service has not got empty, and says so in the studio only', () => {
    const cfg = base(), s = detail(); fillSection(cfg, s, 'offset'); fillSection(cfg, s, 'empty');
    expect(s.text).toEqual(T('')); expect(s.media).toBe(''); expect(toFill(s)).toEqual(expect.arrayContaining(['text', 'picture']));
    s.media = 'mine'; expect(toFill(s)).not.toContain('picture');
    cfg.categories[3].text = T('Now it has words.'); s.category = 'empty'; cfg.pages[0].sections.push(s); syncServices(cfg); expect(s.text.en).toBe('Now it has words.');
  });
  it('a folder gives its pictures, not its name', () => {
    const cfg = base(), s = detail(), t = s.title; fillSection(cfg, s, 'bg'); expect(s.title).toEqual(t); expect(['b1', 'mine']).toContain(s.media);
  });
  it('points its button at the page of the service, and moves it with the service', () => {
    const cfg = base(), s = detail(); s.button = { label: T('Read more'), action: { type: 'none', target: '' } };
    fillSection(cfg, s, 'digital'); expect(s.button.action).toEqual({ type: 'page', target: 'pg-digital' }); fillSection(cfg, s, 'offset'); expect(s.button.action.type).toBe('none');
    s.button.action = { type: 'page', target: 'home' }; fillSection(cfg, s, 'digital'); expect(s.button.action.target).toBe('home');
  });
  it('finds the 3D model of the service', () => { const cfg = base(), s = sectionFromTemplate('model-hero') as any; cfg.categories[1].model = 'm3'; fillSection(cfg, s, 'offset'); expect(s.model).toBe('m3'); });
});

describe('cards', () => {
  it('makes one card for each service under the one chosen', () => {
    const cfg = base(), s = cards(); fillSection(cfg, s, 'print');
    expect(s.items.map((i: any) => i.title.en)).toEqual(['Offset printing', 'Digital printing', 'New service']); expect(s.items[1].media).toBe('d1'); expect(s.items[1].button.action.target).toBe('pg-digital'); expect(s.items.every((i: any) => !i.hidden)).toBe(true);
  });
  it('a card with its own service wins, before and after the section gets one', () => {
    const cfg = base(), s = cards(); s.items[0].category = 'digital'; cfg.pages[0].sections.push(s); followPage(cfg, cfg.pages[0], '', { only: [s] as any });
    expect(s.items[0].title.en).toBe('Digital printing'); expect(s.items[1].title.en).toBe('Second card');
    fillSection(cfg, s, 'print'); expect(s.items[0].title.en).toBe('Digital printing'); expect(s.items[1].title.en).toBe('Offset printing');
  });
  it('cards with their own service stay, and the others share the rest of the tree', () => {
    const cfg = base(), s = cards(); s.items = [s.items[0], s.items[1]]; s.items[0].category = 'digital'; fillSection(cfg, s, 'print');
    expect(s.items.map((i: any) => i.title.en)).toEqual(['Digital printing', 'Offset printing', 'New service']);
  });
  it('leaves a card with its own title whole', () => {
    const cfg = base(), s = cards(); s.items[1].title = T('Mine'); fillSection(cfg, s, 'print');
    expect(s.items).toHaveLength(3); expect(s.items[1].title.en).toBe('Mine'); expect(s.items[2].title.en).toBe('Digital printing');
  });
  it('a new service adds a card, a moved card stays moved, a deleted card stays deleted', () => {
    const cfg = base(), s = cards(); s.category = 'print'; cfg.pages[0].sections.push(s); fillSection(cfg, s, 'print');
    s.items.reverse(); expect(syncServices(cfg)).toBe(0); expect(s.items[2].title.en).toBe('Offset printing');
    s.items.splice(1, 1); syncServices(cfg); expect(s.items).toHaveLength(2);
    cfg.categories.push({ id: 'uv', parent: 'print', label: T('UV printing') }); cfg.categories[1].label = T('Offset'); syncServices(cfg);
    expect(s.items.map((i: any) => i.title.en)).toEqual(['New service', 'Offset', 'UV printing']);
    cfg.categories.find((c: any) => c.id === 'uv').off = true; syncServices(cfg); expect(s.items).toHaveLength(2);
  });
  it('a service with nothing under it gives its pictures, and hides the cards left over', () => {
    const cfg = base(), s = cards(); fillSection(cfg, s, 'digital'); expect(s.items[0].media).toBe('d1'); expect(s.items.filter((i: any) => i.hidden)).toHaveLength(2);
    fillSection(cfg, s, 'print'); expect(s.items.filter((i: any) => i.hidden)).toHaveLength(0);
  });
});

describe('carousels and flows', () => {
  it('a carousel takes slides, and its step buttons go with them', () => {
    const cfg = base(), s = sectionFromTemplate('hero-classic') as any; cfg.pages[0].sections.push(s); fillSection(cfg, s, 'print');
    expect(s.slides.map((x: any) => x.title.en)).toContain('Offset printing'); const n = cfg.flows.length; fillSection(cfg, s, 'print'); expect(cfg.flows.length).toBe(n);
  });
  it('a flow changes with its service; steps typed by hand stay', () => {
    const cfg = base(), f: any = { id: 'f1', items: [] }; expect(fillFlow(cfg, f, 'print')).toBeGreaterThan(0); expect(f.items.map((i: any) => i.label.en)).toEqual(['Offset printing', 'Digital printing', 'New service']); expect(f.items[1].action.target).toBe('pg-digital');
    fillFlow(cfg, f, 'offset'); expect(f.items.every((i: any) => ['o1', 'o2'].includes(i.media))).toBe(true);
    f.items[0].label = T('My step'); const was = JSON.stringify(f.items); expect(fillFlow(cfg, f, 'print')).toBe(-1); expect(JSON.stringify(f.items)).toBe(was);
  });
});

describe('a page passes its service down', () => {
  it('fills what follows, and never a part with its own service', () => {
    const cfg = base(), a = detail(), b = detail(), p = cfg.pages[0]; b.category = 'digital'; p.sections = [a, b]; followPage(cfg, p, 'offset', { only: [a, b] as any });
    expect(a.title.en).toBe('Offset printing'); expect(b.title.en).toBe('Digital printing');
    p.category = 'empty'; followPage(cfg, p, 'empty'); expect(a.title.en).toBe('New service'); expect(b.title.en).toBe('Digital printing');
  });
  it('leaves sections made before this exactly as they were', () => {
    const cfg = base(), s: any = { id: 'x', type: 'imageText', title: T('Offset printing', 'أوفست'), text: '', media: 'mine' }, was = JSON.stringify(s); cfg.pages[0].sections = [s];
    followPage(cfg, cfg.pages[0], 'digital'); expect(JSON.stringify(s)).toBe(was); syncServices(cfg); expect(JSON.stringify(s)).toBe(was);
  });
  it('a copy of a saved section waits for a choice, then swaps its words', () => {
    const cfg = base(), s: any = asTemplate({ id: 'x', type: 'imageText', title: T('Old campaign'), text: T('Old words'), media: 'mine' }); cfg.pages[0].sections = [s]; cfg.pages[0].category = 'offset';
    syncServices(cfg); expect(s.title.en).toBe('Old campaign'); fillSection(cfg, s, 'offset'); expect(s.title.en).toBe('Offset printing'); expect(['o1', 'o2']).toContain(s.media);
  });
});

it('every ready section takes a service without breaking, and a second time changes nothing', () => {
  TEMPLATES.forEach((t: any) => ['print', 'offset', 'empty', 'bg'].forEach((id) => { const cfg = base(), s = sectionFromTemplate(t.id) as any; if (!s) return; s.category = id; cfg.pages[0].sections.push(s); fillSection(cfg, s, id); const was = JSON.stringify(s); syncServices(cfg); expect(JSON.stringify(s), t.id + ' ' + id).toBe(was); }));
});
