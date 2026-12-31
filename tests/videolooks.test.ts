import { describe, it, expect } from 'vitest';
import { videoLooks, videoLook, lookGroups, wearVideoLook, videoFromLook, videoParts } from '../src/studio/videolooks';
import { VT_TEMPLATES, normalizeProject, templateOf } from '../src/studio/videotemplates';
import { VIDEO_LAYOUTS, SLIDE_ANIMS, TEXT_ANIMS, PIC_MOTIONS, normalizeVideo } from '../src/studio/maker';
import { takeDesigns } from '../src/studio/davinciask';
import { keepLiked, removeLiked } from '../src/studio/davincikeep';
import { dislike, partsOf, kindOf, likeness, choicesOf } from '../src/studio/taste';
import { seededRng } from '../src/studio/lookslevel';
import { normalize } from '../src/studio/data';

const T2 = (en: string) => ({ en, ar: 'ع ' + en }), KIDS = ['Booths', 'Banners', 'Signs'];
const site = (): any => normalize({ theme: {}, site: { brand: 'Test' }, icons: [], flows: [], blocks: [], modals: [], pages: [{ id: 'home', title: T2('Home'), sections: [] }],
  categories: [{ id: 'print', label: T2('Printing'), kind: 'service' }, ...KIDS.map((k, i) => ({ id: 'k' + i, parent: 'print', label: T2(k), text: T2(k + ' text') }))],
  media: KIDS.flatMap((k, i) => [0, 1, 2].map((n) => ({ id: `m${i}${n}`, label: k + n, kind: 'image', src: `x${i}${n}.jpg`, category: 'k' + i }))) } as any);
let n = 0; const uid = (p: string) => p + ++n, has = (l: any[], v: string) => l.some((x) => x[0] === v);
const three = (cfg: any, level: string, seen = new Set<string>(), rng = seededRng(4)) => takeDesigns(cfg, { kind: 'video', level } as any, null as any, null, { rng, seen } as any).list as any[];

describe('Da Vinci: a video', () => {
  it('three looks that differ in layout and in how slides change, all made of things the Video maker has', () => {
    const group = (a: string) => [['fade', 'rise', 'blur', 'zoom'], ['slide', 'push', 'page', 'whip'], ['wipe', 'diagonal', 'circle', 'blinds', 'doors'], ['stripes', 'logowipe'], ['cube', 'flip', 'depth'], ['leak', 'burn', 'glitch']].findIndex((g) => g.includes(a));
    for (const level of ['close', 'fresh', 'wild']) for (let i = 0; i < 40; i++) {
      const l = three(site(), level, new Set(), seededRng(i)); expect(l.length).toBe(3);
      expect(new Set(l.map((d) => d.video.set.layout)).size).toBe(3); expect(new Set(l.map((d) => group(d.video.set.anim))).size).toBe(3);
      l.forEach((d) => { const s = d.video.set; expect(d.name && d.say).toBeTruthy(); expect(has(VIDEO_LAYOUTS, s.layout) && has(SLIDE_ANIMS, s.anim) && has(TEXT_ANIMS, s.textAnim) && has(PIC_MOTIONS, s.motion)).toBe(true); expect(kindOf(d)).toBe('video'); expect(choicesOf(partsOf(d)).length).toBeGreaterThan(2); });
    }
  });
  it('“Three more” brings others, thumbs down keeps alike ones away', () => {
    const cfg = site(), seen = new Set<string>(), sig = (d: any) => videoParts(d.video).join(); const all = [0, 1, 2, 3, 4].flatMap((i) => three(cfg, 'fresh', seen, seededRng(i)).map(sig)); expect(new Set(all).size).toBe(all.length);
    const bad = three(cfg, 'wild')[2]; dislike(cfg, { kind: 'video', name: 'x', parts: partsOf(bad), never: ['vlayout:' + bad.video.set.layout] }, uid);
    for (let i = 0; i < 20; i++) three(cfg, 'wild', new Set(), seededRng(i)).forEach((d) => { expect(d.video.set.layout).not.toBe(bad.video.set.layout); expect(likeness('video', partsOf(bad), partsOf(d))).toBeLessThan(0.65); });
  });
  it('thumbs up puts a look in the one list, once; Make three offers it; deleted looks leave videos working', () => {
    const cfg = site(), d = three(cfg, 'wild')[2], r = keepLiked(cfg, d, uid)!; expect(keepLiked(cfg, d, uid)!.id).toBe(r.id);
    expect(videoLooks(cfg)[0].id).toBe(r.id); expect(videoLooks(cfg).length).toBe(VT_TEMPLATES.length + 1); expect(lookGroups(cfg)[0].list[0]).toEqual([r.id, r.name]);
    expect(three(cfg, 'wild')[0].video.id).toBe(r.id);
    const p: any = videoFromLook(cfg, videoLook(cfg, r.id), { category: 'print', keepId: true }); expect(p.template).toBe(r.id); expect(p.tpl).toBeUndefined(); expect(normalizeProject(JSON.parse(JSON.stringify(p))).template).toBe(r.id);
    removeLiked(cfg, r.id); expect(videoLook(cfg, r.id)).toBeNull(); expect(templateOf(p.template, cfg)).toBe(VT_TEMPLATES[0]);
  });
  it('a video is filled with the services under the chosen one, with two pictures where the look shows two', () => {
    const cfg = site(), before = JSON.stringify(cfg), look = { id: '', name: 'x', pair: true, ad: {}, set: { ...VT_TEMPLATES[0].set, layout: 'duo', anim: 'doors' } } as any, p: any = videoFromLook(cfg, look, { category: 'print' });
    expect(p.video.slides.map((s: any) => s.title.en)).toEqual(KIDS); p.video.slides.forEach((s: any) => { expect(s.image).toBeTruthy(); expect(s.after).toBeTruthy(); }); expect(p.video.layout).toBe('duo');
    expect((videoFromLook(cfg, look, {}) as any).video.slides.length).toBe(3); expect((videoFromLook(cfg, look, { category: 'k1' }) as any).video.slides.length).toBeGreaterThan(0); expect(JSON.stringify(cfg)).toBe(before);
  });
  it('a look on any video keeps its words, pictures and size; one picture is never shown as two', () => {
    const v: any = normalizeVideo({ size: 'square', slides: [{ title: T2('Mine'), image: 'a' }, { title: T2('Two'), image: 'b' }], outro: { on: true, seconds: 3, title: T2('My words') } } as any), duo = VT_TEMPLATES.find((t: any) => t.id === 'duo');
    wearVideoLook(v, duo, { pics: ['a', 'b'] }); expect(v.layout).toBe('duo'); expect(v.size).toBe('square'); expect(v.slides[0].title.en).toBe('Mine'); expect(v.slides[0].after).toBe('b'); expect(v.outro.title.en).toBe('My words');
    const w: any = normalizeVideo({ slides: [{ title: T2('Mine'), image: 'a' }] } as any); wearVideoLook(w, duo, { pics: ['a'] }); expect(w.slides[0].layout).toBe('full');
  });
});
