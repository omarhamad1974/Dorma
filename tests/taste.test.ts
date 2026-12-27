import { describe, it, expect } from 'vitest';
import { partsOf, kindOf, layoutOf, tasteOf, withTaste, dislike, undislike, dislikes, pointAt, neverPart, patterns, likeness, choicesOf, partWords, avoidLines, trimChoices, homeParts, flowLookParts, restyleParts, MOST_NO } from '../src/studio/taste';
import { takeDesigns, askBody, leanBody, SECTION_CHOICES } from '../src/studio/davinciask';
import { makeDesigns } from '../src/studio/davincirules';
import { STYLE_CHOICES } from '../src/studio/davincistyle';
import { designsAt, magicDesigns } from '../src/studio/magicstyles';
import { flowDesigns } from '../src/studio/restyle';
import { makeHomes, buildWebsite, briefFrom } from '../src/studio/sitemaker';
import { seededRng } from '../src/studio/lookslevel';
import { matter } from '../src/studio/davincigallery';
import { SECTION_TYPES, SECTION_BLANK } from '../src/studio/data';
import { cleanDaVinci, daVinciUser } from '../supabase/functions/ai-write/davinci';
import { cleanDesignRef, designRefBody } from '../supabase/functions/ai-write/designref';

const site = (): any => ({ theme: {}, site: {}, categories: [], media: Array.from({ length: 8 }, (_, i) => ({ id: 'p' + i, kind: 'image' })), pages: [], modals: [], blocks: [], icons: [], flows: [] });
let n = 0; const uid = (p: string) => p + n++;
const ask = (cfg: any, kind: string, level = 'fresh', job = 'open', rng = Math.random) => takeDesigns(cfg, { kind, level, job } as any, matter(cfg, {}), null, { rng, mix: { from: {}, types: SECTION_TYPES, uid, lean: null } } as any).list as any[];
const down = (cfg: any, d: any) => dislike(cfg, { kind: kindOf(d), name: d.name, parts: partsOf(d) }, uid);

describe('Da Vinci: thumbs down', () => {
  it('every design has ingredients an editor can read, whatever made it', () => {
    ['section', 'carousel', 'flow', 'page', 'style'].forEach((kind) => ['close', 'fresh', 'wild'].forEach((level) => ask(site(), kind, level).forEach((d) => {
      const c = choicesOf(partsOf(d)); expect(c.length, kind + level + d.name).toBeGreaterThan(0); c.forEach((x: any) => expect(x.words).not.toMatch(/undefined|:.*:|\bnull\b/));
    })));
  });
  it('tells layouts apart by where things stand', () => {
    const seen = new Set<string>(), rng = seededRng('lay'); ['open', 'services', 'pictures', 'contact'].forEach((job) => { for (let i = 0; i < 40; i++) makeDesigns(job, { pics: 6, items: 3, itemPics: true }, { n: 1, rng }).forEach((d: any) => seen.add(layoutOf(d.spec))); });
    expect(seen.size).toBeGreaterThan(10); seen.forEach((l) => expect(partWords('layout:' + l)).not.toBe(''));
  });
  it('never offers the same design again, nor one alike, for every kind', () => {
    ['section', 'carousel', 'flow', 'page', 'style'].forEach((kind) => {
      const cfg = site(), rng = seededRng(kind), bad = ask(cfg, kind, 'fresh', 'open', rng)[0], parts = partsOf(bad), k = kindOf(bad); down(cfg, bad);
      for (let i = 0; i < 25; i++) { const got = ask(cfg, kind, 'fresh', 'open', rng); expect(got, kind).toHaveLength(3); got.forEach((d) => { if (kindOf(d) === k) expect(likeness(k, parts, partsOf(d))).toBeLessThan(0.9); }); }
      expect(tasteOf(cfg).ok(k, parts)).toBe(false);
    });
  });
  it('still finds three after many dislikes, and the closest ones stay out', () => {
    const cfg = site(), rng = seededRng('many'); for (let i = 0; i < 12; i++) ask(cfg, 'flow', 'fresh', '', rng).forEach((d) => down(cfg, d));
    expect(dislikes(cfg).length).toBeGreaterThan(20); expect(ask(cfg, 'style', 'wild', '', rng)).toHaveLength(3); ask(cfg, 'flow', 'fresh', '', rng).forEach((d) => expect(tasteOf(cfg).near('flow', partsOf(d))).toBe(true));
  });
  it('pointing at one thing keeps only that away, in every kind of design', () => {
    const cfg = site(), e: any = dislike(cfg, { kind: 'section', name: 'x', parts: ['layout:climb', 'frame:pill', 'edge:wave'] }, uid);
    expect(tasteOf(cfg).ok('section', ['layout:climb', 'frame:pill'])).toBe(false);
    expect(pointAt(cfg, e.id, 'edge:wave', true)).toBe(true); expect(pointAt(cfg, e.id, 'edge:torn', true)).toBe(false);
    const T = tasteOf(cfg); expect(T.ok('section', ['layout:climb', 'frame:pill'])).toBe(true); expect(T.ok('style', ['grounds:paper', 'edge:wave'])).toBe(false); expect(T.near('style', ['grounds:paper', 'edge:wave'])).toBe(false);
    const rng = seededRng('edge'); for (let i = 0; i < 25; i++) [...ask(cfg, 'style', 'wild', '', rng), ...ask(cfg, 'section', 'fresh', 'open', rng)].forEach((d) => expect(partsOf(d)).not.toContain('edge:wave'));
    pointAt(cfg, e.id, 'edge:wave', false); expect(tasteOf(cfg).ok('section', ['layout:climb', 'frame:pill', 'edge:wave'])).toBe(false);
  });
  it('can be taken back, is kept once and survives a damaged file', () => {
    const cfg = site(), d = { kind: 'home', name: 'a', parts: ['site:wall', 'opening:dots'] }, a: any = dislike(cfg, d, uid), b: any = dislike(cfg, d, uid); expect(a.id).toBe(b.id); expect(dislikes(cfg)).toHaveLength(1);
    expect(undislike(cfg, a.id)).toBe(true); expect(tasteOf(cfg).empty).toBe(true); expect(dislike(cfg, { kind: 'home', name: '', parts: [] }, uid)).toBeNull();
    cfg.davinci.no = [null, 5, { id: 'x' }, { id: 'y', kind: 'zzz', parts: ['edge:wave', 7], never: ['edge:wave', 'edge:nope'] }] as any; expect(dislikes(cfg)).toHaveLength(1); expect([...tasteOf(cfg).never]).toEqual(['edge:wave']);
    expect(dislikes({ davinci: { no: 'x' } })).toEqual([]); expect(dislikes(null)).toEqual([]);
    const full = site(); for (let i = 0; i < MOST_NO + 5; i++) dislike(full, { kind: 'section', name: 'n', parts: ['layout:l' + i] }, uid); expect(dislikes(full)).toHaveLength(MOST_NO);
  });
  it('asks before it makes a rule of a habit', () => {
    const cfg = site(); ['row', 'orbit', 'path'].forEach((f) => dislike(cfg, { kind: 'section', name: f, parts: ['layout:' + f, 'edge:zigzag'] }, uid));
    const [p] = patterns(cfg); expect(p).toMatchObject({ p: 'edge:zigzag', n: 3 }); expect(patterns(cfg, [['edge:zigzag']])).toEqual([]);
    neverPart(cfg, p.p, uid); expect(patterns(cfg)).toEqual([]); expect(tasteOf(cfg).ok('style', ['edge:zigzag'])).toBe(false);
  });
  it('makers fill up only when too few are left', () => {
    const cfg = site(); let calls = 0; const make = (k: number, ok: any, have: any[]) => { calls++; return [{ v: 'a' }, { v: 'b' }].filter((x) => !have.some((h) => h.v === x.v) && ok('section', ['layout:' + x.v, 'frame:arch'])).slice(0, k); };
    expect(withTaste(cfg, 2, make)).toHaveLength(2); expect(calls).toBe(1); dislike(cfg, { kind: 'section', name: '', parts: ['layout:a', 'frame:arch'] }, uid); expect(withTaste(cfg, 2, make)).toEqual([{ v: 'b' }]);
  });
});

describe('Thumbs down on a page and in the website maker', () => {
  const T2 = (t: string) => ({ en: t, ar: t }), blank = (t: string) => ((SECTION_BLANK as any)[t] ? JSON.parse(JSON.stringify((SECTION_BLANK as any)[t]())) : {}), make = (t: string) => ({ id: uid('s'), type: t, ...blank(t) });
  const sec: any = { ...blank('cards'), id: 'c', type: 'cards', title: T2('What we print'), text: T2('All kinds'), items: ['a', 'b', 'c'].map((x) => ({ title: T2(x), text: T2(x + x), media: 'p1' })) };
  const cfg = () => { const c = site(); c.pages = [{ id: 'home', title: 'Home', sections: [sec] }]; return c; }, o = (rng: any) => ({ make, blank, rng, types: SECTION_TYPES });
  it('a look turned down for a section does not come back, dressed or not', () => {
    ['close', 'fresh', 'wild'].forEach((level) => {
      const c = cfg(), rng = seededRng('p' + level), first = designsAt(c, c.pages[0], sec, level, o(rng))[0], parts = restyleParts(sec, first, first.make()); dislike(c, { kind: 'restyle', name: first.label, parts }, uid);
      for (let i = 0; i < 12; i++) { const l = [...designsAt(c, c.pages[0], sec, level, o(rng)), ...magicDesigns(c, c.pages[0], sec, o(rng))]; expect(l).toHaveLength(6); l.forEach((d) => expect(restyleParts(sec, d, d.make())[0]).not.toBe(parts[0])); }
    });
  });
  it('only what the design brings counts, not what the section had', () => { const s = { ...sec, edgeTop: 'wave' }; expect(restyleParts(s, { key: 't:x' }, { ...s, headStyle: 'marker' })).toEqual(['design:t:x', 'head:marker']); });
  it('flows and home pages too', () => {
    const c = cfg(), f: any = { id: 'f', design: 'row', size: 'm', separator: 'dots3', anim: { preset: 'fade' }, items: [] }, bad = flowDesigns(c, f)[0]; dislike(c, { kind: 'flow', name: '', parts: flowLookParts(bad) }, uid);
    const all = flowDesigns(c, f, { n: 99, ok: (x: any) => tasteOf(c).ok('flow', flowLookParts(x)) }); expect(all.length).toBeGreaterThan(3); expect(all.map((x: any) => x.sig)).not.toContain(bad.sig);
    const b = briefFrom(c), [h] = makeHomes(c, b, { seed: 4 }); dislike(c, { kind: 'home', name: h.name, parts: homeParts(h) }, uid);
    makeHomes(c, b, { count: 99, ok: (x: any) => tasteOf(c).ok('home', homeParts(x)) }).forEach((x) => expect([x.style, x.open]).not.toEqual([h.style, h.open]));
    expect(dislikes(buildWebsite(c, b, h, { only: ['home'] }))).toHaveLength(2);
  });
});

describe('The AI hears about it in a few words', () => {
  it('sends short lines and shorter lists, and the function passes them on', () => {
    const c = site(), M = matter(c, {}), S: any = { kind: 'section', job: 'open', idea: 'calm', image: null, url: '', level: 'fresh' };
    expect(askBody(c, S, M)).not.toHaveProperty('dislikes'); expect(trimChoices(c, SECTION_CHOICES)).toBe(SECTION_CHOICES);
    dislike(c, { kind: 'section', name: 'x', parts: ['layout:climb', 'frame:pill', 'ground:deep'] }, uid); neverPart(c, 'edge:zigzag', uid); dislike(c, { kind: 'style', name: 'y', parts: ['ground:pop', 'edge:torn'] }, uid);
    const body: any = askBody(c, S, M); expect(body.dislikes).toEqual(['zigzag edge', 'three pictures climbing, tall pill pictures, your dark colour behind it']); expect(body.choices.edge).not.toContain('zigzag'); expect(body.choices.edge).toContain('wave');
    const r: any = cleanDaVinci(body); expect(daVinciUser(r)).toContain('- three pictures climbing'); expect((cleanDaVinci({ ...body, dislikes: 'x' }) as any).dislikes).toEqual([]);
    const lean: any = leanBody({ ...S, kind: 'page' }, c), ref: any = cleanDesignRef(lean); expect(ref.choices.edge).not.toContain('zigzag'); expect(JSON.stringify(designRefBody(ref, 'x'))).toContain('- zigzag edge');
    expect(askBody(c, { ...S, kind: 'style' }, null).choices.edge).not.toContain('zigzag'); for (let i = 0; i < 40; i++) dislike(c, { kind: 'section', name: '', parts: ['layout:x' + i] }, uid); expect(avoidLines(c, 'section')).toHaveLength(10);
  });
  it('never empties a list', () => { const c = site(); STYLE_CHOICES.motion.forEach((m) => neverPart(c, 'motion:' + m, uid)); STYLE_CHOICES.edge.forEach((e) => neverPart(c, 'edge:' + e, uid)); Object.values(trimChoices(c, STYLE_CHOICES)).forEach((l: any) => expect(l.length).toBeGreaterThan(0)); });
  it('an answer with something turned down is not used', () => {
    const c = site(), style = { grounds: ['paper'], edge: 'zigzag', card: 'flat', button: 'solid', backdrop: 'none' }; neverPart(c, 'edge:zigzag', uid);
    const r = takeDesigns(c, { kind: 'style', level: 'fresh' } as any, null, [{ name: 'AI', say: '', style }]); expect(r.made).toBe(0); expect(r.list).toHaveLength(3);
  });
});
