import { describe, it, expect } from 'vitest';
import { keepLiked, removeLiked, renameLiked, allKept, myMixes, myPages, myHomes, myPopups, pourMix, mixById } from '../src/studio/davincikeep';
import { takeDesigns } from '../src/studio/davinciask';
import { matter, davinciEntries, keptSection } from '../src/studio/davincigallery';
import { galleryEntries } from '../src/studio/pagetools';
import { flowDesigns, modalDesigns, sectionDesigns } from '../src/studio/restyle';
import { mixSig, useSurprise } from '../src/studio/surprise';
import { homeFits, makeHomes, briefFrom } from '../src/studio/sitemaker';
import { seededRng } from '../src/studio/lookslevel';
import { SECTION_TYPES } from '../src/studio/data';

const T2 = (en: string) => ({ en, ar: 'ع ' + en });
const site = (): any => ({ theme: {}, site: {}, icons: [], flows: [], blocks: [], modals: [], pages: [{ id: 'home', title: T2('Home'), sections: [] }],
  categories: [{ id: 'print', label: T2('Printing'), kind: 'service', text: T2('We print') }, ...['Books', 'Boxes', 'Banners', 'Bags'].map((x) => ({ id: x.toLowerCase(), label: T2(x), parent: 'print', text: T2(x + ' text') }))],
  media: ['books', 'boxes', 'banners', 'bags'].flatMap((c) => [1, 2].map((i) => ({ id: c + i, kind: 'image', category: c }))) });
let n = 0; const uid = (p: string) => p + n++;
const ask = (cfg: any, kind: string, level: string, rng: any, job = 'services') => takeDesigns(cfg, { kind, level, job } as any, matter(cfg, {}), null, { rng, mix: { from: {}, types: SECTION_TYPES, uid, lean: null } } as any).list as any[];
const ids = (o: any) => [...JSON.stringify(o).matchAll(/"flowId":"([^"]+)"/g)].map((m) => m[1]);

describe('Da Vinci: thumbs up', () => {
  it('keeps any kind of design once, and it can be renamed and removed', () => {
    const cfg = site(), rng = seededRng('keep');
    ['section', 'carousel', 'flow', 'page', 'style'].forEach((kind) => { const d = ask(cfg, kind, 'wild', rng)[0], arg = d.mix ? { mix: d.mix } : d.spec ? { spec: d.spec } : { style: d.style }, a: any = keepLiked(cfg, { name: d.name, say: d.say, ...arg }, uid), b: any = keepLiked(cfg, { name: d.name, ...arg }, uid); expect(a.id, kind).toBe(b.id); expect(a.where).toBeTruthy(); });
    const L = allKept(cfg); expect(L).toHaveLength(5); expect(renameLiked(cfg, L[0].id, '  My   one ')).toBe(true); expect(allKept(cfg)[0].name).toBe('My one'); L.forEach((e: any) => expect(removeLiked(cfg, e.id)).toBe(true)); expect(allKept(cfg)).toHaveLength(0); expect(removeLiked(cfg, 'x')).toBe(false);
  });
  it('a template takes the words and pictures of the page’s service and keeps its look', () => {
    ['section', 'carousel', 'page', 'flow'].forEach((kind) => ['close', 'fresh', 'wild'].forEach((level) => { const cfg = site(), rng = seededRng(kind + level);
      for (let i = 0; i < 4; i++) ask(cfg, kind, level, rng).filter((d) => d.mix).forEach((d) => {
        const k: any = keepLiked(cfg, { name: d.name, mix: d.mix }, uid), e: any = mixById(cfg, k.id), before = JSON.stringify(e), m: any = pourMix(e, matter(cfg, { category: 'print' }), { uid, types: SECTION_TYPES, rng }), text = JSON.stringify(m);
        expect(JSON.stringify(e)).toBe(before); expect(text, d.name).not.toContain('A clear heading for this part'); expect(text).not.toContain('First point'); expect(text).toMatch(/Printing|Books|"print"/);
        ids(m).forEach((id) => expect(m.flows.map((f: any) => f.id), d.name).toContain(id));
        if (m.section) { const [a, b] = [e.mix.section, m.section]; expect(b.type).toBe(a.type); ['headStyle', 'edgeTop', 'edgeBottom', 'cardLook', 'arrange'].forEach((x) => expect(b[x], d.name + x).toEqual(a[x])); expect(b.anim).toEqual(a.anim); expect(b.id).not.toBe(a.id); }
        const D = site(), r: any = useSurprise(D, m, { pageId: 'home' }, uid); expect(r.ok).toBe(true);
      }); }));
  });
  it('without a service it keeps the words it was liked with', () => {
    const cfg = site(), sec = { id: 'a', type: 'cards', title: T2('Our own words'), items: [{ title: T2('One') }], std: { type: 'cards' }, anchor: 'x' }, k: any = keepLiked(cfg, { name: 'Mine', mix: { kind: 'section', section: sec, flows: [] } }, uid);
    const s: any = keptSection(cfg, k.id, { uid }); expect(s.title.en).toBe('Our own words'); expect(s.id).not.toBe('a'); expect(s.std).toBeUndefined(); expect(s.anchor).toBeUndefined();
    const t: any = keptSection(cfg, k.id, { category: 'print', uid }); expect(t.title.en).toBe('Printing'); expect(t.items).toHaveLength(4);
  });
  it('a part made for a site style is filled in place', () => {
    const cfg = site(), sec = { id: 'a', type: 'screenServices', source: 'tree', category: 'old', title: T2('Old'), limit: 6 }, k: any = keepLiked(cfg, { name: 'S', mix: { kind: 'section', section: sec, flows: [] } }, uid), s: any = keptSection(cfg, k.id, { category: 'print', uid });
    expect(s).toMatchObject({ type: 'screenServices', category: 'print', limit: 6 }); expect(s.title.en).toBe('Printing');
  });
  it('shows in ＋ Add section; a flow brings its buttons along', () => {
    const cfg = site(), f = { id: 'f1', name: 'Steps', design: 'orbit', look: 'show', size: 'l', anim: { preset: 'pop' }, items: [{ id: 'x', kind: 'button', label: T2('Go') }] }, k: any = keepLiked(cfg, { name: 'Round', mix: { kind: 'flow', flow: f, flows: [f] } }, uid);
    expect(davinciEntries(cfg)).toHaveLength(1); const e: any = galleryEntries(cfg, SECTION_TYPES).find((x: any) => x.id === k.id); expect(e).toMatchObject({ kind: 'davinci', type: 'flowStrip' });
    const s: any = keptSection(cfg, k.id, { category: 'print', uid }); expect(s.type).toBe('flowStrip'); const made = cfg.flows.find((x: any) => x.id === s.flowId); expect(made).toMatchObject({ design: 'orbit', look: 'show', size: 'l' }); expect(JSON.stringify(made.items)).toContain('Books');
    expect(galleryEntries(cfg, {}).some((x: any) => x.id === k.id)).toBe(false);
  });
  it('likes join the looks for flows, pop-ups and sections on a page', () => {
    const cfg = site(), f: any = { id: 'f1', design: 'path', look: 'show', size: 's', separator: 'line', anim: { preset: 'blur' }, items: [] }; keepLiked(cfg, { name: 'F', mix: { kind: 'flow', flow: f, flows: [f] } }, uid); keepLiked(cfg, { name: 'P', look: { anim: { open: 'zoom' } } }, uid); keepLiked(cfg, { name: 'C', mix: { kind: 'section', section: { type: 'cta', align: 'odd-one' }, flows: [] } }, uid);
    expect(flowDesigns(cfg, { id: 'z', design: 'row', size: 'm', items: [] }, { n: 99 }).some((x: any) => x.from === 'liked')).toBe(true); expect(modalDesigns(cfg, { id: 'm' }, { n: 9 }).map((x: any) => x.from)).toEqual(['liked']); expect(myPopups(cfg)).toHaveLength(1);
    expect(sectionDesigns(cfg, { id: 's', type: 'cta', title: T2('x') }, { n: 99 }).some((x: any) => x.from === 'liked')).toBe(true);
  });
  it('home pages are kept and checked against the brief; damaged entries are left out', () => {
    const cfg = site(), b = briefFrom(cfg), [h] = makeHomes(cfg, b, { seed: 3 }); keepLiked(cfg, { name: 'H', home: h }, uid); expect(myHomes(cfg)).toHaveLength(1); expect(homeFits(cfg, b, h)).toBe(true); expect(homeFits(cfg, b, { ...h, key: 'no.no.1' })).toBe(false);
    cfg.davinci = { sections: [null, { id: 'q' }, { id: 'r', mix: { kind: 'section' } }], pages: [{ id: 'p', mix: { kind: 'page', page: {} } }], homes: 4 } as any; expect(myMixes(cfg)).toEqual([]); expect(myPages(cfg)).toEqual([]); expect(myHomes(cfg)).toEqual([]); expect(mixSig(null)).toBe('');
  });
});
