import { describe, it, expect } from 'vitest';
import { timeOf, slideTimes, carouselTimes, setTime, setStay, timeForAll, clearTimes, snap, secsWords } from '../src/studio/carouseltime.js';

const flow = { id: 'f', items: [{ id: 'a' }, { id: 'b' }, { id: 'c', hidden: true }] };
const cfg: any = { motion: { slideDuration: 7, slideTiming: { text: 0.8 } }, flows: [flow] };
const sec = (): any => ({ timing: { flow: 2 }, slides: [{ title: 'One', flowId: 'f', timing: { title: 0.3 } }, { title: 'Two', lede: 'x', hidden: true }, { title: 'Three', timing: { duration: 12 } }] });

describe('the carousel timeline', () => {
  it('takes each second from the slide, the carousel, the site, then the design', () => {
    const s = sec();
    expect(timeOf(cfg, s, s.slides[0], 'title')).toEqual({ v: 0.3, from: 'slide' });
    expect(timeOf(cfg, s, s.slides[0], 'flow')).toEqual({ v: 2, from: 'carousel' });
    expect(timeOf(cfg, s, s.slides[0], 'text')).toEqual({ v: 0.8, from: 'site' });
    expect(timeOf(cfg, s, s.slides[0], 'stagger')).toEqual({ v: 0.2, from: 'designed' });
    expect(timeOf(cfg, s, s.slides[2], 'duration').v).toBe(12);
  });
  it('lays the slides one after another; a hidden one takes no time', () => {
    const t = carouselTimes(cfg, sec());
    expect(t.rows.map((r: any) => r.at)).toEqual([0, 7, 7]); expect(t.length).toBe(19);
    expect(t.rows[0].lines.find((l: any) => l.key === 'flow').marks).toEqual([2, 2.2]);
    expect(t.rows[0].lines.find((l: any) => l.key === 'text').shown).toBe(false);
  });
  it('stretches a slide; one with steps shares the seconds between them', () => {
    const s = sec(); setStay(cfg, s, s.slides[0], 9.5); expect(slideTimes(cfg, s, s.slides[0]).stay).toBe(9.5);
    s.steps = 'stay'; expect(slideTimes(cfg, s, s.slides[0])).toMatchObject({ steps: 2, stay: 14 });
    setStay(cfg, s, s.slides[0], 20); expect(slideTimes(cfg, s, s.slides[0])).toMatchObject({ first: 4, step: 8, stay: 20 });
    setStay(cfg, s, s.slides[0], 3); expect(slideTimes(cfg, s, s.slides[0])).toMatchObject({ first: 1, step: 1, stay: 3 });
  });
  it('puts one timing on every slide, and goes back', () => {
    const s = sec(); setTime(s.slides[0], 'duration', 5); timeForAll(cfg, s, s.slides[0]);
    expect(s.timing).toEqual({ flow: 2, title: 0.3 }); expect(s.slides.map((x: any) => x.timing)).toEqual([{ duration: 5 }, { duration: 5 }, { duration: 5 }]);
    clearTimes(s); expect(s.timing).toEqual({}); expect(carouselTimes(cfg, s).length).toBe(14);
    setTime(s, 'title', 1); setTime(s, 'title', ''); expect(s.timing).toEqual({});
  });
  it('rounds and says seconds', () => { expect(snap(1.234)).toBe(1.2); expect(snap(7.3, 0.5)).toBe(7.5); expect(snap(-3)).toBe(0); expect(secsWords(7)).toBe('7 s'); expect(secsWords(65)).toBe('1 min 05 s'); });
});
