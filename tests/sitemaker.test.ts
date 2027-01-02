import { describe, expect, it } from 'vitest';
import { STARTER, SECTION_TYPES, normalize } from '../src/studio/data';
import { ALL, canJoin, switchDepth, switchRoot, workPictures, MAKER_STYLES, hasGroups, FEELS, OPENINGS, briefFrom, buildWebsite, cleanBrief, leafServices, leftOut, makeHomes, planPages, rootsFor } from '../src/studio/sitemaker';
import { OBJECTS, STORY } from '../src/studio/sitemakerwords';
import { styleServices } from '../src/studio/stylekit';
import { syncServices } from '../src/studio/followservice';
import { READY_MODELS, readyModel } from '../src/studio/readymodels';

const T = (en: string, ar = '') => ({ en, ar });
const NAMES: [string, string][] = [['design', 'Graphic design'], ['copy', 'Copywriting'], ['photo', 'Photography'], ['web', 'Websites'], ['social', 'Social media'], ['video', 'Video production'], ['seo', 'SEO']];
function site(o: any = {}): any {
  const c: any = normalize(JSON.parse(JSON.stringify(STARTER)));
  c.categories = [{ id: 'agency', label: T('Agency', 'وكالة'), kind: 'service', desc: T('We plan and make.') }, { id: 'group', label: T('Brand'), parent: 'agency' }, ...NAMES.map(([id, en]) => ({ id, label: T(en, 'خ'), parent: 'group', text: T(en + ' text', 'نص'), desc: T(en + ' long text', 'نص طويل'), hideDesc: true })),
    { id: 'print', label: T('Print'), kind: 'service' }, { id: 'cards', label: T('Business cards'), parent: 'print' }, { id: 'client-logos', label: T('Client logos') }, { id: 'office', label: T('Office') }];
  c.media = [{ id: 'l1', kind: 'image', url: 'https://x.supabase.co/a.png', category: 'client-logos' }, { id: 'p1', kind: 'image', url: 'https://x.supabase.co/p.png', category: 'print' }, ...[1, 2, 3].map((n) => ({ id: 'w' + n, kind: 'image', url: 'https://x.supabase.co/w' + n + '.png', category: 'office', tags: ['Agency work'] }))];
  c.pages = [{ id: 'home', title: T('Home'), sections: [{ id: 's', type: 'stats', items: [{ value: 12, label: T('People') }] }] }, { id: 'about-us', title: T('About'), sections: [{ id: 'v', type: 'features', items: [{ title: T('Mission'), text: T('Do it') }, { title: T('Vision'), text: T('See it') }] }] }];
  c.site.contact = { phone: '+20 100', whatsapp: '+20 100', email: 'a@b.c' }; Object.assign(c, o); return c;
}
let n = 0; const uid = () => 'u' + ++n;
const build = (c: any, b: any, seed = 1, o: any = {}) => normalize(buildWebsite(c, b, makeHomes(c, b, { seed })[0], { uid, ...o }));

describe('the brief', () => {
  it('is filled in from what the site knows', () => {
    const c = site(), b = briefFrom(c, 'agency');
    expect(b.services).toEqual(NAMES.map((x) => x[0])); expect(b.name.en).toMatch(/Agency$/); expect(b.logos).toBe('client-logos'); expect(b.workTag).toBe('');
    expect(rootsFor(c).map((x: any) => x.id)).toEqual(['agency', 'group', 'print']); expect(leafServices(c, 'print').map((x: any) => x.id)).toEqual(['cards']);
  });
  it('turns odd answers into ones that work', () => {
    const b = cleanBrief(site(), { root: 'agency', name: '', services: ['nope'], colours: ['red'], feel: ['bold', 'x', ...FEELS.map((f) => f[0])], level: 'lots', goal: 'x' });
    expect(b.services).toHaveLength(7); expect(b.colours).toEqual(['#0072bc', '', '']); expect(b.feel).toHaveLength(3); expect(b.level).toBe('max'); expect(b.goal).toBe('brief'); expect(b.name.en).toBeTruthy();
  });
});

describe('three home pages', () => {
  const c = site(), b = briefFrom(c, 'agency');
  it('differ in style and in opening, and come out the same for the same seed', () => {
    for (let seed = 1; seed < 60; seed++) { const L = makeHomes(c, b, { seed }); expect(L).toHaveLength(3); expect(new Set(L.map((x) => x.style)).size).toBe(3); expect(new Set(L.map((x) => x.open)).size).toBe(3); }
    expect(makeHomes(c, b, { seed: 5 })).toEqual(makeHomes(c, b, { seed: 5 }));
  });
  it('three more are never ones already shown', () => {
    const seen = new Set(makeHomes(c, b, { seed: 2 }).map((x) => x.key)); makeHomes(c, b, { seed: 3, seen }).forEach((x) => expect(seen.has(x.key)).toBe(false));
  });
  it('have no 3D when none is wanted', () => {
    const flat = { ...b, level: 'none' };
    for (let seed = 1; seed < 30; seed++) makeHomes(c, flat, { seed }).forEach((x) => { expect(OPENINGS.find((o) => o.id === x.open)!.d3).toBe(false); const s = normalize(buildWebsite(c, flat, x, { uid })); expect(JSON.stringify(s.pages)).not.toMatch(/\.glb|"model(Hero|Menu|Tour|Gallery)"/); });
  });
});

describe('what it takes from the site', () => {
  const words = (s: any) => JSON.stringify(s.pages.find((p: any) => p.id === 'about').sections);
  it('never copies words nobody has written yet, and finds the values in a flow', () => {
    const c = site(); c.pages = [{ id: 'x', title: T('New page'), sections: [{ id: 'a', type: 'cards', items: [{ title: T('Our mission'), text: T('Write your mission here.', 'اكتب رسالتك هنا.') }, { title: T('Our values'), text: T('Write your values here.') }] }] }];
    expect(words(build(c, briefFrom(c, 'agency')))).not.toMatch(/Write your|mission/);
    c.pages.push({ id: 'about', title: T('About'), sections: [{ id: 'f', type: 'flowStrip', flowId: 'mvv' }] }); c.flows = [{ id: 'mvv', items: [{ id: '1', label: T('Mission'), detail: T('Finish what we start') }, { id: '2', label: T('Values'), detail: T('Care') }] }];
    expect(words(build(c, briefFrom(c, 'agency')))).toMatch(/Finish what we start/);
  });
  it('leaves the print shop out of an agency site only when there is another address', () => {
    const c = site({ branches: [{ id: 'o', title: T('Head office') }, { id: 'p', title: T('Printing plant') }] }), ids = (x: any) => build(x, briefFrom(x, 'agency')).branches.map((b: any) => b.id);
    expect(ids(c)).toEqual(['o']); c.branches.shift(); expect(ids(c)).toEqual(['p']);
  });
  it('gives neighbouring service pages a different side and a different way to the next service', () => {
    const c = site(), s = build(c, briefFrom(c, 'agency')), has = (id: string, t: string) => s.pages.find((p: any) => p.id === 'svc-' + id).sections.some((x: any) => x.type === t);
    expect(has('design', 'cards')).toBe(true); expect(has('copy', 'modelGallery')).toBe(true);
  });
});

describe('the whole site', () => {
  const c = site(), b = briefFrom(c, 'agency'), types = new Set(Object.keys(SECTION_TYPES));
  it('uses only sections the studio can edit, whatever the home page', () => {
    for (let seed = 1; seed < 40; seed++) makeHomes(c, b, { seed }).forEach((x) => normalize(buildWebsite(c, b, x, { uid })).pages.forEach((p: any) => { expect(p.sections.length).toBeGreaterThan(1); p.sections.forEach((s: any) => expect(types.has(s.type), s.type).toBe(true)); }));
  });
  it('leaves this site as it is and keeps nothing of it that was not asked for', () => {
    const before = JSON.stringify(c), s = build(c, b);
    expect(JSON.stringify(c)).toBe(before); expect(s.categories.some((x: any) => ['print', 'cards', 'office'].includes(x.id))).toBe(false); expect(s.media.some((m: any) => m.id === 'p1')).toBe(false); expect(s.media.some((m: any) => m.id === 'l1')).toBe(true);
    expect(s.posts || []).toHaveLength(0);
  });
  it('has a page for every service, linked from the tree, with every link leading somewhere', () => {
    const s = build(c, b), ids = new Set(s.pages.map((p: any) => p.id)); NAMES.forEach(([id]) => { expect(ids.has('svc-' + id)).toBe(true); expect(s.categories.find((x: any) => x.id === id)).toMatchObject({ page: 'svc-' + id, parent: 'agency' }); });
    const walk = (v: any) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (v.type === 'page' && v.target) expect(ids.has(v.target), v.target).toBe(true); Object.values(v).forEach(walk); } }; walk(s.pages); walk(s.site.cta);
  });
  it('gives a service without a picture one from its Library category, the marked one first', () => {
    const c2 = site(); c2.media.push({ id: 'd1', kind: 'image', url: 'https://x.supabase.co/d1.png', category: 'design' }, { id: 'd2', kind: 'image', url: 'https://x.supabase.co/d2.png', category: 'design', forSite: true });
    const s = build(c2, briefFrom(c2, 'agency')); expect(s.categories.find((x: any) => x.id === 'design').cover).toBe('d2'); expect(s.categories.find((x: any) => x.id === 'seo').cover || '').toBe('');
  });
  it('a page left out opens as a pop-up instead', () => {
    const pages = planPages(c, b).map((p) => ({ ...p, on: p.id !== 'svc-seo' })), s = build(c, b, 1, { pages });
    expect(s.pages.some((p: any) => p.id === 'svc-seo')).toBe(false); expect(JSON.stringify(s.pages)).not.toContain('"target":"svc-seo"'); expect(s.categories.find((x: any) => x.id === 'seo').page || '').toBe('');
  });
  it('invents nothing: no work page, numbers or values without real ones', () => {
    const bare = site(); bare.pages = []; const s = build(bare, briefFrom(bare, 'agency')); expect(s.pages.some((p: any) => p.id === 'work')).toBe(false); expect(JSON.stringify(s.pages)).not.toContain('"stats"'); expect(leftOut(bare, briefFrom(bare, 'agency')).length).toBeGreaterThanOrEqual(3);
    const w = build(c, { ...b, workTag: 'agency work' }); expect(w.pages.find((p: any) => p.id === 'work')).toBeTruthy(); expect(w.media.filter((m: any) => m.id.startsWith('w'))).toHaveLength(3);
  });
  it('another company’s site takes no phone, logo or address from this one', () => {
    const s = build(c, { ...b, own: false }); expect(s.site.contact).toMatchObject({ phone: '', whatsapp: '', email: '' }); expect(s.site.logo || '').toBe(''); expect(JSON.stringify(s)).not.toContain('+20 100');
  });
  it('every agency object has its words and a place in the story', () => { const all = READY_MODELS.map((r: any) => r.path.match(/(agency-[a-z-]+)\.glb/)).filter(Boolean).map((m: any) => m[1]).sort(); expect(Object.keys(OBJECTS).sort()).toEqual(all); expect([...STORY].sort()).toEqual(all); });
  it('every object in the word list is a ready model', () => { Object.keys(OBJECTS).forEach((k) => expect(readyModel('3d-models/' + k + '.glb'), k).toBeTruthy()); });
});

describe('the style first, and how deep', () => {
  it('a chosen style gives three home pages in that style, each different', () => {
    const c = site(), b = briefFrom(c, 'agency');
    MAKER_STYLES.forEach((style) => { const L = makeHomes(c, { ...b, style }, { seed: 4 }); expect(L).toHaveLength(3); expect(L.every((x: any) => x.style === style)).toBe(true); expect(new Set(L.map((x: any) => x.key)).size).toBe(3); });
    expect(cleanBrief(c, { ...b, style: 'nope' }).style).toBe('');
  });
  it('groups only, or groups with every service under them', () => {
    const c = site(), b = { ...briefFrom(c, 'agency'), services: undefined }, ids = (depth: string) => planPages(c, { ...b, depth }).filter((p: any) => p.id.startsWith('svc-')).map((p: any) => p.id);
    expect(hasGroups(c, 'agency')).toBe(true); expect(hasGroups(c, 'print')).toBe(false);
    expect(ids('all')).toHaveLength(7); expect(ids('1')).toEqual(['svc-group']); expect(ids('tree')).toHaveLength(8);
    const s = build(c, { ...b, depth: 'tree' }), page = (id: string) => s.pages.find((p: any) => p.id === id);
    expect(page('svc-design').parent).toBe('svc-group'); expect(s.categories.find((x: any) => x.id === 'design').parent).toBe('group');
    expect(page('svc-group').sections.some((x: any) => x.type === 'services' && x.category === 'group')).toBe(true);
  });
  it('About shows the sections that were ticked, in order', () => {
    const c = site(), b = briefFrom(c, 'agency'), pages: any[] = planPages(c, b), about = pages.find((p) => p.id === 'about');
    const types = () => build(c, b, 1, { pages }).pages.find((p: any) => p.id === 'about').sections.map((x: any) => x.type);
    expect(types()).not.toContain('steps'); about.parts.forEach((x: any) => { x.on = x.id === 'steps'; });
    expect(types()).toHaveLength(3); expect(types()[1]).toBe('steps');
  });
  it('service pages follow their service: a new name there changes the page', () => {
    const c = site(), s = build(c, briefFrom(c, 'agency')), at = () => JSON.stringify(s.pages.find((p: any) => p.id === 'svc-design').sections[0]);
    const was = JSON.stringify(s.pages); expect(syncServices(s)).toBe(0); expect(JSON.stringify(s.pages)).toBe(was);
    s.categories.find((x: any) => x.id === 'design').label = T('Design studio', 'استوديو'); syncServices(s); expect(at()).toMatch(/Design studio/);
  });
});

describe('every company on one site', () => {
  const c = site(), all = briefFrom(c, ALL), ids = (b: any) => planPages(c, b).filter((p: any) => p.id.startsWith('svc-')).map((p: any) => p.id.slice(4));
  it('is offered only when there are several companies', () => {
    expect(canJoin(c)).toBe(true); const one = site(); one.categories = one.categories.filter((x: any) => !['print', 'cards'].includes(x.id)); expect(canJoin(one)).toBe(false); expect(briefFrom(one, ALL).root).toBe('agency');
  });
  it('has the services of both, once each, at every depth', () => {
    expect(ids(all)).toEqual([...NAMES.map((x) => x[0]), 'cards']);
    ['all', '1', 'tree'].forEach((depth) => { const L = ids({ ...all, depth, services: undefined }); expect(new Set(L).size).toBe(L.length); expect(L).toContain('cards'); });
  });
  it('keeps each service under its own company, and every link leads somewhere', () => {
    MAKER_STYLES.forEach((style) => ['all', 'tree'].forEach((depth) => { const b = { ...all, style, depth, services: undefined }, s = build(c, b, 3), pages = new Set(s.pages.map((p: any) => p.id)), cat = (id: string) => s.categories.find((x: any) => x.id === id);
      expect(cat('cards').parent).toBe('print'); expect(cat('print').parent).toBeUndefined(); expect(cat('design').parent).toBe(depth === 'all' ? 'agency' : 'group'); if (depth === 'tree') expect(cat('group').parent).toBe('agency');
      const walk = (v: any) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (v.type === 'page' && v.target) expect(pages.has(v.target), v.target).toBe(true); Object.values(v).forEach(walk); } }; walk(s.pages);
      const at = (id: string) => s.pages.find((p: any) => p.id === id).sections.filter((x: any) => x.source === 'tree').map((x: any) => x.category);
      ['home', 'services'].forEach((id) => { expect(at(id)).toContain('agency'); expect(at(id)).toContain('print'); }); }));
  });
  it('one company with nothing ticked leaves it out', () => {
    const s = build(c, { ...all, services: ['cards'] }); expect(s.categories.some((x: any) => x.id === 'agency')).toBe(false); expect(s.pages.some((p: any) => p.id === 'svc-cards')).toBe(true);
  });
  it('an opening takes the companies in turn', () => {
    const cats: any = { a: ['a1', 'a2', 'a3'], b: ['b1'] }, H: any = { ownerCat: '', byId: () => null, kids: (id: string) => (cats[id] || []).map((x: string) => ({ id: x })), companies: () => [{ id: 'a' }, { id: 'b' }] };
    expect(styleServices({ mix: true }, H).map((x: any) => x.id)).toEqual(['a1', 'b1', 'a2', 'a3']); expect(styleServices({}, H).map((x: any) => x.id)).toEqual(['a1', 'a2', 'a3', 'b1']);
  });
  it('a company with many services shows all of them on the Services page', () => {
    const big = site(); for (let i = 0; i < 16; i++) big.categories.push({ id: 'x' + i, label: T('Service ' + i), parent: 'print' });
    expect(build(big, briefFrom(big, 'print')).pages.find((p: any) => p.id === 'services').sections[0].type).toBe('services');
  });
});

describe('changing the company', () => {
  it('keeps what was typed and the services ticked, and changes only untouched words', () => {
    const c = site(), first = briefFrom(c, 'print'), auto = { name: first.name, line: first.line, audience: first.audience }, picks = {};
    const typed = { ...first, name: { en: 'Dormax', ar: first.name.ar }, services: ['cards'] };
    const there = switchRoot(c, typed, auto, 'agency', picks); expect(there.brief.name.en).toBe('Dormax'); expect(there.brief.line).toEqual(briefFrom(c, 'agency').line);
    const some = { ...there.brief, services: ['design', 'copy'] }, deep = switchDepth(c, some, '1', picks); expect(deep.services).toEqual(['group']); expect(switchDepth(c, deep, 'all', picks).services).toEqual(['design', 'copy']);
    const back = switchRoot(c, some, there.auto, 'print', picks); expect(back.brief.name).toEqual(typed.name); expect(back.brief.services).toEqual(['cards']); expect(back.brief.line).toEqual(first.line);
    expect(switchRoot(c, back.brief, back.auto, 'agency', picks).brief.services).toEqual(['design', 'copy']);
  });
});

describe('pictures of real work', () => {
  it('come from labels, folders and single picks, each once, without the ones taken out', () => {
    const c = site(), got = (o: any) => workPictures(c, cleanBrief(c, { ...briefFrom(c, 'agency'), ...o })).map((m: any) => m.id);
    expect(got({})).toEqual([]); expect(got({ workTag: 'agency work' })).toEqual(['w1', 'w2', 'w3']);
    expect(got({ workTags: ['Agency Work'], workCats: ['print'], workIds: ['w3', 'gone'], workOff: ['w1'] })).toEqual(['w3', 'p1', 'w2']);
  });
});

it('a blog page on request: in the menu, with the latest articles on Home', () => {
  const c = site(), b = briefFrom(c, 'agency'), plan: any[] = planPages(c, b); expect(plan.find((p) => p.id === 'articles').on).toBe(false);
  expect(build(c, b, 0).pages.some((p: any) => p.id === 'articles')).toBe(false);
  const s = build(c, b, 0, { pages: plan.map((p) => (p.id === 'articles' ? { ...p, on: true } : p)) }), pg = s.pages.find((p: any) => p.id === 'articles'), home = s.pages.find((p: any) => p.id === 'home');
  expect(pg.nav).toBe(true); expect(pg.sections[0].type).toBe('blog'); expect(home.sections[home.sections.length - 2]).toMatchObject({ type: 'blog', hideEmpty: true });
});
