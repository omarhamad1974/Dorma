import { describe, it, expect } from 'vitest';
import { normalizeVideo, videoTimeline } from '../src/studio/maker.js';
import { addRange, setRange, rangeState, rangeIssue, dropRange, voiceEvents, voiceGroups, share } from '../src/studio/voicerange.js';
import { fitTotal } from '../src/studio/videotemplates.js';
type Any = any;

/** Five slides of 2 s, a 9 s English recording and a 12 s Arabic one over slides 2 to 4, no pauses. */
const make = (o: Any = {}): Any => {
  const v: Any = normalizeVideo({ perSlide: 2, intro: { on: false }, outro: { on: false }, voice: { on: true, delay: 0, after: 0 },
    slides: [1, 2, 3, 4, 5].map((n) => ({ key: 'k', title: { en: 'S' + n }, vo: n === 3 ? { file: { en: 'own' }, secs: { en: 4 } } : null })), ...o });
  const r: Any = addRange(v, 1, 3); r.vo.file.en = 'long'; r.vo.secs.en = 9;
  v.lang = 'ar'; const a: Any = addRange(v, 1, 3); a.vo.file.ar = 'طويل'; a.vo.secs.ar = 12; v.lang = 'en';
  return v;
};
const durs = (v: Any) => videoTimeline(v).parts.map((p: Any) => +p.dur.toFixed(3));
const heard = (v: Any) => voiceEvents(v, videoTimeline(v)).map((e: Any) => [e.x.file, +(e.start + e.x.delay).toFixed(3), +e.end.toFixed(3)]);

describe('one recording over several slides', () => {
  it('starts once, shares its time between the slides, and each language has its own', () => {
    const v = make(); expect(durs(v)).toEqual([2, 3, 3, 3, 2]); expect(videoTimeline(v).total).toBe(13); expect(heard(v)).toEqual([['long', 2, 11]]);
    v.lang = 'ar'; expect(durs(v)).toEqual([2, 4, 4, 4, 2]); expect(videoTimeline(v).total).toBe(16);
    v.lang = 'en'; expect(videoTimeline(v).total).toBe(13);
  });
  it('is kept when the video is saved and opened again', () => { const v = make(), w: Any = normalizeVideo(JSON.parse(JSON.stringify(v))); expect(w.voiceRanges).toEqual(v.voiceRanges); expect(durs(w)).toEqual(durs(v)); });
  it('counts its pauses once and follows the speed', () => { const v = make(); v.voice.delay = 0.5; v.voice.after = 1; expect(videoTimeline(v).total).toBe(14.5); expect(heard(v)[0][1]).toBe(2.5); v.voice.rate = 1.25; expect(videoTimeline(v).total).toBeCloseTo(4 + 9 / 1.25 + 1.5, 5); });
  it('keeps a slide’s own longer seconds, and never cuts the voice in a set length', () => {
    const v = make(); v.slides[2].seconds = 5; expect(durs(v)).toEqual([2, 2, 5, 2, 2]);
    const w = make({ auto: false, length: 14 }); expect(videoTimeline(w).total).toBeCloseTo(14); const d = durs(w); expect(d[1] + d[2] + d[3]).toBeGreaterThanOrEqual(9);
    const tight = make({ auto: false, length: 6 }), t = durs(tight); expect(t[1] + t[2] + t[3]).toBeCloseTo(9); expect(videoTimeline(tight).total).toBeCloseTo(12);
    expect(share(9, [1, 1, 1], [1.5, 5, 1.5])).toEqual([2, 5, 2]);
  });
  it('a total length for Video templates counts it as one', () => { const v = make(), p: Any = { video: v, timeBy: 'total', total: 15 }; const f = fitTotal(p); expect(f.per).toBe(3); expect(f.total).toBeCloseTo(15); expect(f.exact).toBe(true); });
  it('waits when its slides are moved or gone, and the slides speak for themselves again', () => {
    const v = make(); v.slides.splice(2, 0, v.slides.splice(4, 1)[0]); let s: Any = rangeState(v)[0]; expect(s.why).toBe('moved'); expect(s.fix).toEqual({ from: 1, n: 4 }); expect(heard(v).map((e: Any) => e[0])).toEqual(['own']);
    expect(setRange(v, s.r.id, 1, 4)).toBe(true); expect(heard(v).map((e: Any) => e[0])).toEqual(['long']);
    const g = make(); g.slides.splice(3, 1); s = rangeState(g)[0]; expect(s.why).toBe('gone'); expect(s.fix).toEqual({ from: 1, n: 2 }); g.slides.splice(1, 1); expect(rangeState(g)[0].fix).toBe(null);
    const all = make(); all.slides.unshift(all.slides.pop()); expect(rangeState(all)[0]).toMatchObject({ why: '', from: 2 });
  });
  it('two can’t cover the same slide, two apart can, and removing one gives the voices back', () => {
    const v = make(); expect(rangeIssue(v, 3, 4)).toMatch(/already/); expect(addRange(v, 3, 4)).toBe(null); expect(rangeIssue(v, 1, 1)).toMatch(/two/);
    expect(setRange(v, v.voiceRanges[0].id, 0, 1)).toBe(true); expect(addRange(v, 3, 4)).toBeTruthy(); expect(voiceGroups(v).length).toBe(1);
    const w = make(); dropRange(w, w.voiceRanges[0].id); expect(heard(w).map((e: Any) => e[0])).toEqual(['own']); expect(w.voiceRanges.length).toBe(1);
  });
  it('an empty one, or the voiceover switched off, changes nothing', () => { const v = make(); v.voiceRanges[0].vo.file.en = ''; expect(durs(v)).toEqual([2, 2, 4, 2, 2]); const w = make(); w.voice.on = false; expect(durs(w)).toEqual([2, 2, 2, 2, 2]); expect(heard(w)).toEqual([]); });
});
