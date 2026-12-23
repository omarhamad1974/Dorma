import { describe, expect, it } from 'vitest';
import { normalizeVoice, normalizeVo, VOICE_DEFAULTS, voOf, voNeed, voScenes, spokenText, readingTime, shownLetters, speaking, duckAt, matchFiles, allLines, stretch, autoTiming, hasOwnTiming } from '../src/studio/voiceover';
import { normalizeVideo, videoTimeline } from '../src/studio/maker';
import { normalizeProject, fitTotal } from '../src/studio/videotemplates';

const vo = (line = 'Hello there friend', secs = 3, more: any = {}) => ({ line: { en: line, ar: '' }, file: { en: secs ? 'm-v' : '', ar: '' }, secs: { en: secs, ar: 0 }, ...more });
const video = (o: any = {}) => normalizeVideo({ perSlide: 2, intro: { on: false }, outro: { on: false }, voice: { on: true, delay: 0.5, after: 0.5 }, slides: [{ vo: vo() }, {}, { vo: vo('Two', 5) }], ...o });

describe('voiceover settings', () => {
  it('fills gaps and keeps numbers inside their limits', () => {
    expect(normalizeVoice(null)).toEqual(VOICE_DEFAULTS);
    expect(normalizeVoice({ on: true, rate: 9, delay: -3, look: 'x' })).toMatchObject({ on: true, rate: 1.25, delay: 0, look: 'box' });
    expect(normalizeVo({ delay: '', rate: 2 })).toMatchObject({ delay: '', rate: 1.25 });
    const o = normalizeVo({ delay: 1 }); expect(hasOwnTiming(o)).toBe(true); expect(hasOwnTiming(autoTiming(o))).toBe(false);
  });
  it('leaves the voice tool\'s marks off the screen', () => {
    expect(spokenText('[excited] Hello <break time="1s"/> there')).toBe('Hello there'); expect(readingTime('[calm]')).toBe(0);
  });
});

describe('scene length', () => {
  it('follows the voice and its pauses; scenes without one keep the usual seconds', () => {
    expect(videoTimeline(video()).parts.map((p: any) => p.dur)).toEqual([4, 2, 6]);
  });
  it('never cuts a voice: a shorter own length is stretched, a longer one is kept', () => {
    const v = video({ slides: [{ seconds: 2, vo: vo() }, { seconds: 9, vo: vo() }] });
    expect(videoTimeline(v).parts.map((p: any) => p.dur)).toEqual([4, 9]);
  });
  it('a faster voice and its own pauses change only that scene', () => {
    const v = video({ slides: [{ vo: vo('Hi', 5, { rate: 1.25, delay: 0, after: 0 }) }, { vo: vo() }] });
    expect(videoTimeline(v).parts.map((p: any) => p.dur)).toEqual([4, 4]);
  });
  it('with a set length, the other scenes share what is left, and the video grows when the voices need more', () => {
    const p = videoTimeline(video({ auto: false, length: 16 })).parts.map((x: any) => x.dur);
    expect(p.reduce((a: number, b: number) => a + b, 0)).toBeCloseTo(16, 1); expect(p[0]).toBeGreaterThanOrEqual(4); expect(p[2]).toBeGreaterThanOrEqual(6);
    const s = videoTimeline(video({ auto: false, length: 6 })); expect(s.parts.map((x: any) => x.dur)).toEqual([4, 1.5, 6]);
  });
  it('covers the opening and the closing', () => {
    const v = video({ intro: { on: true, seconds: 1, vo: vo() }, outro: { on: true, seconds: 8, vo: vo() } });
    const t = videoTimeline(v); expect(t.parts[0].dur).toBe(4); expect(t.parts[t.parts.length - 1].dur).toBe(8);
    expect(voScenes(v).map((s: any) => s.n)).toEqual([0, 1, 2, 3, 4]);
  });
  it('changes nothing while the voiceover is off, and follows the language', () => {
    const off = video({ voice: { on: false } }); expect(videoTimeline(off).parts.map((p: any) => p.dur)).toEqual([2, 2, 2]); expect(voNeed(off, off.slides[0])).toBe(0);
    expect(voOf(video({ lang: 'ar' }), video().slides[0])).toBe(null);
  });
  it('Video templates share the total length around the voices', () => {
    const p = normalizeProject({ timeBy: 'total', total: 20, video: { ...video(), slides: [{ vo: vo() }, {}, {}] } });
    fitTotal(p); expect(p.video.perSlide).toBe(8); expect(videoTimeline(p.video).total).toBe(20);
  });
});

describe('the sentence on screen', () => {
  const x = { line: 'one two three four', delay: 1, show: 0, words: 1, secs: 4 };
  it('starts with the voice and adds whole words until the voice ends', () => {
    expect(shownLetters(x, 0.9)).toBe(0); expect(x.line.slice(0, shownLetters(x, 1.01))).toBe('one'); expect(shownLetters(x, 5)).toBe(x.line.length);
    expect(['one two', 'one two three']).toContain(x.line.slice(0, shownLetters(x, 3)));
  });
  it('can come earlier, faster or all at once', () => {
    expect(shownLetters({ ...x, show: -1 }, 0.05)).toBe(3); expect(shownLetters({ ...x, words: 2 }, 3)).toBe(x.line.length); expect(shownLetters(x, 1.01, 'all')).toBe(x.line.length);
  });
});

describe('the music under the voice', () => {
  it('goes down while someone speaks, stays down over short pauses and comes back', () => {
    const talk = speaking([{ at: 2, secs: 2 }, { at: 5, secs: 1 }, { at: 12, secs: 1 }]);
    expect(talk).toEqual([{ start: 2, end: 6 }, { start: 12, end: 13 }]);
    expect(duckAt(0, talk, 0.25)).toBe(1); expect(duckAt(4.5, talk, 0.25)).toBe(0.25); expect(duckAt(9, talk, 0.25)).toBe(1);
  });
});

describe('several files at once', () => {
  const scenes = voScenes(video()), f = (name: string) => ({ name });
  it('matches by the number the name starts with', () => {
    const m = matchFiles([f('03 end.mp3'), f('1-welcome.mp3'), f('9.mp3')], scenes);
    expect(m.by).toBe('number'); expect(m.pairs.map((p: any) => [p.file.name, p.key])).toEqual([['03 end.mp3', 2], ['1-welcome.mp3', 0]]); expect(m.left).toHaveLength(1);
  });
  it('goes in order when no name has a number, never over a voice already there, and dates are not scene numbers', () => {
    const v = video({ slides: [{ vo: vo('A', 0) }, { vo: vo('B', 2) }, { vo: vo('C', 0) }] });
    const m = matchFiles([f('ElevenLabs_2026-12-23T10_02.mp3'), f('ElevenLabs_2026-12-23T10_01.mp3')], voScenes(v));
    expect(m.by).toBe('order'); expect(m.pairs.map((p: any) => [p.file.name.slice(-5, -4), p.key])).toEqual([['1', 0], ['2', 2]]);
    expect(matchFiles([f('2026-12-23 voice.mp3')], voScenes(v)).by).toBe('order');
  });
  it('copies the sentences one paragraph each', () => { expect(allLines(video(), 'en')).toBe('Hello there friend\n\nTwo'); });
});

describe('voice speed', () => {
  it('changes the length and keeps the tone', () => {
    const sr = 16000, tone = new Float32Array(sr * 2).map((_, i) => Math.sin(2 * Math.PI * 200 * i / sr) * 0.5);
    for (const rate of [0.8, 1.25]) {
      const [o] = stretch([tone], rate, sr); expect(o.length).toBeCloseTo(sr * 2 / rate, -1);
      const mid = o.slice(4000, 4000 + sr); let z = 0; for (let i = 1; i < mid.length; i++) if (mid[i - 1] < 0 && mid[i] >= 0) z++;
      expect(Math.abs(z - 200)).toBeLessThan(5); expect(Math.max(...mid)).toBeGreaterThan(0.4); expect(Math.max(...mid)).toBeLessThan(0.6);
    }
  });
});
