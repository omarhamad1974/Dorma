import { describe, it, expect } from 'vitest';
import { SHELF_SECTIONS, SHELF_CAROUSELS, SHELF_FLOWS, SHELF_PAGES } from '../src/studio/davincishelf';
import { keptFor, jobOfKept } from '../src/studio/davinciwide';
import { takeDesigns } from '../src/studio/davinciask';
import { matter } from '../src/studio/davincigallery';
import { cleanSpec, specSig } from '../src/studio/davinci';
import { keepLiked } from '../src/studio/davincikeep';
import { seededRng } from '../src/studio/lookslevel';
import { SECTION_TYPES, normalize } from '../src/studio/data';

const T2 = (en: string) => ({ en, ar: 'ع ' + en }), KIDS = ['Booths', 'Banners', 'Signs', 'Gift boxes'];
const site = (): any => normalize({ theme: {}, site: { brand: 'Test' }, icons: [], flows: [], blocks: [], modals: [], pages: [{ id: 'home', title: T2('Home'), sections: [] }],
  categories: [{ id: 'print', label: T2('Printing'), kind: 'service', text: T2('We print') }, ...KIDS.map((k, i) => ({ id: 'k' + i, parent: 'print', label: T2(k), text: T2(k + ' text') }))],
  media: KIDS.flatMap((k, i) => [0, 1, 2].map((n) => ({ id: `m${i}${n}`, name: k + n, kind: 'image', src: `x${i}${n}.jpg`, category: 'k' + i }))) } as any);
let n = 0; const uid = (p: string) => p + ++n;
const press = (cfg: any, S: any, seen: Set<string>, rng = seededRng(3)) => { const from = { category: 'print' }; return takeDesigns(cfg, S, matter(cfg, from), null, { rng, seen, mix: { from, types: SECTION_TYPES, uid } } as any).list; };

describe('the collection', () => {
  it('has a name, a line and its own id for every design, and every layout is a good one', () => {
    const all: any[] = [...SHELF_SECTIONS, ...SHELF_CAROUSELS, ...SHELF_FLOWS, ...SHELF_PAGES];
    all.forEach((e) => { expect(e.name).toBeTruthy(); expect(e.say).toBeTruthy(); });
    const specs = SHELF_SECTIONS.map((e: any) => cleanSpec({ rowH: 28, gap: 16, ...e.spec, job: e.job }, e.job)); specs.forEach((s) => expect(s).toBeTruthy());
    expect(new Set(specs.map((s) => specSig(s))).size).toBe(specs.length);
  });
});

describe('Make three uses what was kept', () => {
  it('offers one kept design in a press, each of them once', () => {
    for (const S of [{ kind: 'carousel', level: 'fresh' }, { kind: 'flow', level: 'wild' }, { kind: 'page', level: 'fresh' }, { kind: 'section', job: 'services', level: 'fresh' }, { kind: 'section', job: 'contact', level: 'close' }] as any[]) {
      const cfg = site(), liked = press(cfg, S, new Set(), seededRng(9)).slice(0, 2).map((d: any) => keepLiked(cfg, d, uid)!.id);
      expect(liked.length).toBe(2); const seen = new Set<string>(), shown: string[] = [];
      for (let i = 0; i < 4; i++) { const l = press(cfg, S, seen, seededRng(20 + i)); expect(l.length, S.kind).toBe(3); const k = l.filter((d: any) => /^k-/.test(d.fam || '')); expect(k.length).toBeLessThan(2); shown.push(...k.map((d: any) => d.fam.slice(2))); expect(new Set(l.map((d: any) => d.name)).size).toBe(3); }
      expect(shown.sort(), S.kind + (S.job || '')).toEqual(liked.slice().sort());
    }
  });
  it('fills it from the service asked about, and leaves what was kept untouched', () => {
    const cfg = site(), S: any = { kind: 'carousel', level: 'fresh' }; keepLiked(cfg, press(cfg, S, new Set())[0], uid); const was = JSON.stringify(cfg.davinci);
    const [k] = keptFor(cfg, S, matter(cfg, { category: 'k1' }), { uid, types: SECTION_TYPES } as any), d: any = k.make();
    expect(JSON.stringify(d.mix.section)).toMatch(/"category":"k1"|Banners/); expect(JSON.stringify(cfg.davinci)).toBe(was);
  });
  it('an idea, a picture or a link asks for something new; other jobs stay out', () => {
    const cfg = site(), S: any = { kind: 'section', job: 'contact', level: 'fresh' }, M = matter(cfg, { category: 'print' });
    press(cfg, S, new Set()).forEach((d: any) => keepLiked(cfg, d, uid)); expect(cfg.davinci.sections.every((e: any) => jobOfKept(e) === 'contact')).toBe(true);
    expect(keptFor(cfg, S, M, { uid } as any).length).toBeGreaterThan(1); expect(keptFor(cfg, { ...S, idea: 'waves' }, M, { uid } as any)).toEqual([]); expect(keptFor(cfg, { ...S, job: 'open' }, M, { uid } as any)).toEqual([]);
  });
});
