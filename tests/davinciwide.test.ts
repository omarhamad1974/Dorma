import { describe, it, expect } from 'vitest';
import { POOL, wide, whatIs, IDEAS } from '../src/studio/davinciwide';
import { takeDesigns } from '../src/studio/davinciask';
import { matter } from '../src/studio/davincigallery';
import { useSurprise, surpriseScene } from '../src/studio/surprise';
import { showKind } from '../src/studio/flowshowmodel';
import { seededRng } from '../src/studio/lookslevel';
import { SECTION_TYPES, normalize } from '../src/studio/data';
import { dislike, partsOf, kindOf } from '../src/studio/taste';
import { keepLiked, mixById, pourMix } from '../src/studio/davincikeep';

const T2 = (en: string) => ({ en, ar: 'ع ' + en });
const KIDS = ['Booths', 'Banners', 'Signs', 'Gift boxes'];
const site = (): any => normalize({ theme: {}, site: { brand: 'Test' }, icons: [], flows: [], blocks: [], modals: [], pages: [{ id: 'home', title: T2('Home'), sections: [] }, { id: 'plain', title: T2('Plain'), sections: [{ id: 'c', type: 'cards', title: T2('Our words'), items: ['A', 'B', 'C'].map((x) => ({ title: T2(x), text: T2(x + ' text'), media: 'booths1' })) }] }],
  categories: [{ id: 'print', label: T2('Printing'), kind: 'service', text: T2('We print') }, ...KIDS.map((x) => ({ id: x.toLowerCase().replace(' ', '-'), label: T2(x), parent: 'print', text: T2(x + ' text') }))],
  media: KIDS.flatMap((c) => [1, 2].map((i) => ({ id: c.toLowerCase().replace(' ', '-') + i, kind: 'image', path: 'x/' + c + i + '.webp', category: c.toLowerCase().replace(' ', '-') }))) } as any);
let n = 0; const uid = (p: string) => p + '-' + n++;
const KINDS: any[] = [...['open', 'services', 'story', 'pictures', 'contact', 'offer'].map((job) => ({ kind: 'section', job })), { kind: 'carousel' }, { kind: 'flow' }, { kind: 'page' }];
const three = (cfg: any, S: any, rng: any, from: any = { category: 'print' }, seen = new Set<string>()) => takeDesigns(cfg, S, matter(cfg, from), null, { rng, seen, mix: { from, types: SECTION_TYPES, uid, lean: null } } as any).list as any[];
const secsOf = (m: any) => (m.kind === 'page' ? m.page.sections : m.kind === 'flow' ? [] : [m.section]);

describe('Da Vinci uses everything the studio has', () => {
  it('every design in the pool can be made, holds no sample words, and leaves the site as it was', () => {
    const cfg = site(), M = matter(cfg, { category: 'print' });
    Object.entries(POOL).forEach(([k, list]: any) => { const job = !['carousel', 'flow', 'page'].includes(k), S = job ? { kind: 'section', job: k } : { kind: k };
      list.forEach((e: any) => { const before = JSON.stringify(cfg), m: any = wide(cfg, { ...S, level: e.at[0] }, M, e, { rng: seededRng(e.fam), uid });
        expect(m, k + ' ' + e.fam).toBeTruthy(); expect(JSON.stringify(cfg)).toBe(before); expect(IDEAS).toHaveProperty(e.idea); expect(m.label.length).toBeGreaterThan(2);
        secsOf(m).forEach((s: any) => { expect(SECTION_TYPES, e.fam).toHaveProperty(s.type); if (/Reveal$/.test(s.type) && s.type !== 'styleReveal') expect(s.media, e.fam).toBeTruthy(); const { fill, ...rest } = s; expect(JSON.stringify(rest), e.fam).not.toMatch(/supplied|One or two sentences|Write your|First choice|A clear heading/); });
        expect(surpriseScene(cfg, m).cfg.pages.length).toBe(cfg.pages.length + 1); }); });
  });
  it('the three are always from different families, at every level, for every question; with little to show there are still three', () => {
    [{ category: 'print' }, { category: 'booths' }, { page: 'plain' }, {}].forEach((from, w) => KINDS.forEach((k) => ['close', 'fresh', 'wild'].forEach((level) => { const cfg = site(), S = { ...k, level }, rng = seededRng(w + JSON.stringify(S));
      for (let i = 0; i < 5; i++) { const l = three(cfg, S, rng, from), what = JSON.stringify(S) + JSON.stringify(from); expect(l, what).toHaveLength(3); if (!w) expect(new Set(l.map((d) => whatIs(cfg, d).fam)).size, what + l.map((d) => d.name)).toBe(l.length);
        const m = l.find((d) => d.mix); if (m) expect((useSurprise(site(), m.mix, { pageId: 'home' }, uid) as any).ok).toBe(true); } })));
  });
  it('carousels and flows reach the newer kinds, and Close to mine stays calm', () => {
    const cfg = site(), rng = seededRng('reach'), fams = (S: any) => { const seen = new Set<string>(), all = new Set<string>(); for (let i = 0; i < 6; i++) three(cfg, S, rng, undefined, seen).forEach((d) => all.add(whatIs(cfg, d).fam)); return all; };
    const c = fams({ kind: 'carousel', level: 'wild' }); ['dots', 'walk', 'guide', 'film', 'posters'].forEach((x) => expect(c, x).toContain(x));
    const f = fams({ kind: 'flow', level: 'fresh' }); ['wheel', 'road', 'story', 'panels'].forEach((x) => expect(f, x).toContain(x));
    three(cfg, { kind: 'flow', level: 'fresh' }, rng).filter((d) => d.mix.fam !== 'reveal' && !d.mix.fam.startsWith('c-')).forEach((d) => expect(showKind(cfg, d.mix.flow, ''), d.name).toBe(d.mix.fam));
    three(cfg, { kind: 'flow', level: 'close' }, rng).forEach((d) => expect(showKind(cfg, d.mix.flow, '')).toBe(''));
    const calm = fams({ kind: 'carousel', level: 'close' }); ['dots', 'walk', 'guide', 'object'].forEach((x) => expect(calm, x).not.toContain(x));
  });
  it('“Three more” shows every design before one comes back', () => {
    const cfg = site(), seen = new Set<string>(), rng = seededRng('more'), S = { kind: 'section', job: 'open', level: 'wild' }, got: string[] = [];
    for (let i = 0; i < 6; i++) three(cfg, S, rng, undefined, seen).filter((d) => d.mix && d.mix.fam).forEach((d) => got.push(d.mix.fam)); expect(got.length).toBeGreaterThan(9); expect(new Set(got).size).toBe(got.length);
  });
  it('a thumbs down keeps a kind of carousel away', () => {
    const cfg = site(), rng = seededRng('no'), d = three(cfg, { kind: 'carousel', level: 'wild' }, rng).find((x) => x.mix.section.type !== 'heroCarousel') as any, part = 'kind:' + d.mix.section.type;
    dislike(cfg, { kind: kindOf(d), name: d.name, parts: partsOf(d), never: [part] }, uid);
    for (let i = 0; i < 6; i++) { const l = three(cfg, { kind: 'carousel', level: 'wild' }, rng); expect(l).toHaveLength(3); l.forEach((x) => expect(partsOf(x)).not.toContain(part)); }
  });
  it('a page in a site style keeps that style when it is kept and used', () => {
    const cfg = site(), d = three(cfg, { kind: 'page', level: 'fresh' }, seededRng('page')).find((x) => x.mix.page.skin) as any; expect(d).toBeTruthy();
    expect((surpriseScene(cfg, d.mix).cfg.pages.pop() as any).skin).toBe(d.mix.page.skin);
    const k: any = keepLiked(cfg, { name: d.name, mix: d.mix }, uid), m: any = pourMix(mixById(cfg, k.id), matter(cfg, { category: 'print' }), { uid, types: SECTION_TYPES }); expect(m.page.pageTheme).toBe(d.mix.page.pageTheme); expect(m.page.skin).toBe(d.mix.page.skin);
  });
});
