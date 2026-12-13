import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS module
import * as S from '../src/studio/subtitles.js';
// @ts-ignore plain JS module
import { normalizeVideo } from '../src/studio/maker.js';

describe('subtitles: cleaning and reading', () => {
  it('drops Whisper non-speech marks', () => {
    expect(S.cleanText(' [Music]  hello   (applause) world ♪ ')).toBe('hello world');
    expect(S.cleanText('(موسيقى) مرحبا')).toBe('مرحبا');
  });
  it('normalizes m.subs with defaults and drops empty lines', () => {
    const s: any = S.normSubs({ lang: 'ar', cues: [{ s: 3, e: 2, ar: 'ب' }, { s: 1, e: 2, en: 'a' }, { s: 5, e: 6 }], size: 'x' });
    expect(s.lang).toBe('ar');
    expect(s.cues.map((c: any) => c.s)).toEqual([1, 3]);
    expect(s.cues[1].e).toBeGreaterThan(3);
    expect([s.show, s.size, s.look, s.at]).toEqual([true, 'm', 'box', 'bottom']);
    expect(S.normSubs(null)).toBe(null);
  });
  it('finds the line on screen and falls back to the spoken language', () => {
    const cues = [{ s: 0, e: 2, en: 'one', ar: '' }, { s: 3, e: 4, en: 'two', ar: 'اثنان' }];
    expect(S.cueAt(cues, 1)).toBe(cues[0]);
    expect(S.cueAt(cues, 2.5)).toBe(null);
    expect(S.cueText(S.cueAt(cues, 3.5), 'ar', 'en')).toBe('اثنان');
    expect(S.cueText(cues[0], 'ar', 'en')).toBe('one');
    expect(S.missingIn(cues, 'ar')).toBe(1);
  });
  it('subsOf only for uploaded videos with lines', () => {
    const cfg = { media: [{ id: 'v', kind: 'video', path: 'a.mp4', subs: { cues: [{ s: 0, e: 1, en: 'hi' }] } }, { id: 'y', kind: 'video', embed: { id: 'x' }, subs: { cues: [{ s: 0, e: 1, en: 'hi' }] } }, { id: 'e', kind: 'video', subs: { cues: [] } }] };
    expect((S.subsOf(cfg, 'v') as any).cues.length).toBe(1);
    expect(S.subsOf(cfg, 'y')).toBe(null);
    expect(S.subsOf(cfg, 'e')).toBe(null);
  });
});

describe('subtitles: making lines from speech', () => {
  it('splits long text at sentence ends, then commas, then spaces', () => {
    const t = 'We print banners for every event. We also design the logos, the menus and the signs you need.';
    const parts = S.splitText(t, 40);
    expect(parts.every((p: string) => p.length <= 40)).toBe(true);
    expect(parts[0]).toBe('We print banners for every event.');
    expect(parts.join(' ')).toBe(t);
  });
  it('turns timed chunks into lines with the window offset and no overlaps', () => {
    const c = S.cuesFromChunks([{ timestamp: [0, 2], text: ' Hello there.' }, { timestamp: [1.5, null], text: 'مرحبا' }], { lang: 'ar', offset: 30, end: 36 });
    expect(c[0]).toMatchObject({ s: 30, ar: 'Hello there.' });
    expect(c[0].e).toBeLessThanOrEqual(c[1].s);
    expect(c[1]).toMatchObject({ s: 31.5, e: 36, ar: 'مرحبا', en: '' });
  });
  it('cuts audio at the quietest moment near each 30 s mark', () => {
    const sr = 100, n = 75 * sr, x = new Float32Array(n).fill(0.5);
    for (let i = 27 * sr; i < 27.3 * sr; i++) x[i] = 0; // a pause at 27 s
    const w = S.splitWindows(x, sr, { max: 30, look: 6 });
    expect(w[0][0]).toBe(0);
    expect(Math.abs(w[0][1] / sr - 27.05)).toBeLessThan(0.2);
    expect(w[w.length - 1][1]).toBe(n);
    w.forEach(([a, b]: number[]) => expect(b - a).toBeLessThanOrEqual(30 * sr));
    expect(S.splitWindows(new Float32Array(10 * sr), sr)).toEqual([[0, 10 * sr]]);
  });
  it('joins windows and merges a line repeated at the join', () => {
    const a = [{ s: 0, e: 29, en: 'same', ar: '' }];
    const j = S.joinCues(a, [{ s: 29.5, e: 31, en: 'same', ar: '' }, { s: 31, e: 33, en: 'next', ar: '' }]);
    expect(j.length).toBe(2);
    expect(j[0].e).toBe(31);
  });
});

describe('subtitles: files and times', () => {
  const cues = [{ s: 1.5, e: 3, en: 'Hello', ar: 'مرحبا' }, { s: 62.25, e: 64, en: 'Bye', ar: '' }];
  it('writes SRT and VTT and reads them back', () => {
    const srt = S.toSrt(cues, 'ar', 'en');
    expect(srt).toContain('1\n00:00:01,500 --> 00:00:03,000\nمرحبا');
    expect(srt).toContain('00:01:02,250 --> 00:01:04,000\nBye');
    const vtt = S.toVtt(cues, 'en');
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    expect(vtt).toContain('00:00:01.500 --> 00:00:03.000');
    const back = S.parseSubs(vtt.replace('Hello', '<i>Hello</i>'));
    expect(back).toEqual([{ s: 1.5, e: 3, text: 'Hello' }, { s: 62.25, e: 64, text: 'Bye' }]);
    expect(S.parseSubs('﻿1\r\n00:00:01,000 --> 00:00:02,000\r\nhi\r\n').length).toBe(1);
  });
  it('imports a file into one language, filling overlapping lines', () => {
    const out = S.importInto(cues, [{ s: 62.3, e: 64, text: 'مع السلامة' }, { s: 70, e: 72, text: 'جديد' }], 'ar');
    expect(out[1].ar).toBe('مع السلامة');
    expect(out[2]).toMatchObject({ s: 70, ar: 'جديد', en: '' });
  });
  it('reads and shows times', () => {
    expect(S.shortTime(62.25)).toBe('1:02.3');
    expect(S.readTime('1:02.3')).toBeCloseTo(62.3);
    expect(S.readTime('00:01:02,300')).toBeCloseTo(62.3);
    expect(S.readTime('5')).toBe(5);
    expect(Number.isNaN(S.readTime('abc'))).toBe(true);
  });
});

describe('subtitles in Social videos', () => {
  const cfg = { media: [{ id: 'v', kind: 'video', path: 'a.mp4', subs: { lang: 'ar', size: 'l', cues: [{ s: 0, e: 1, ar: 'هلا' }] } }] };
  it('keeps the video settings', () => {
    const v = normalizeVideo({ subs: 'off', subsAt: 'top', subsSize: 'x' });
    expect([v.subs, v.subsAt, v.subsSize]).toEqual(['off', 'top', '']);
    expect(normalizeVideo({}).subs).toBe('auto');
  });
  it('gives a slide clip its lines unless switched off', () => {
    const v = normalizeVideo({});
    expect(S.makerSubs(cfg, 'v', v)).toMatchObject({ spoken: 'ar', size: 'l', at: 'bottom' });
    expect((S.makerSubs(cfg, 'v', { ...v, subsSize: 's' }) as any).size).toBe('s');
    expect(S.makerSubs(cfg, 'v', { ...v, subs: 'off' })).toBe(null);
    expect(S.makerSubs(cfg, 'nope', v)).toBe(null);
  });
});
