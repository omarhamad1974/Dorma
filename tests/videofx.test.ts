import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS module
import { VIDEO_LOOKS, applyLook, surpriseMix, snapshotMix, restoreMix, countText, hasNumber, aimOf } from '../src/studio/videofx.js';
// @ts-ignore plain JS module
import { normalizeVideo, SLIDE_ANIMS, TEXT_ANIMS, PIC_MOTIONS, VIDEO_LAYOUTS, SLIDE_LAYOUTS } from '../src/studio/maker.js';

const keys = (list: any[]) => list.map((x: any) => x[0]);
const video = () => normalizeVideo({ slides: [{ key: 'a', anim: 'blur', textAnim: 'pop' }, { key: 'b' }, { key: 'c', motion: 'aim', aim: { x: .2, y: .8 } }, { key: 'd' }] });

describe('looks', () => {
  it('only use effects the video maker has', () => {
    VIDEO_LOOKS.forEach((L: any) => {
      expect(keys(SLIDE_ANIMS)).toContain(L.set.anim);
      expect(keys(TEXT_ANIMS)).toContain(L.set.textAnim);
      expect(keys(PIC_MOTIONS)).toContain(L.set.motion);
      L.pool.anim.forEach((k: string) => expect(keys(SLIDE_ANIMS)).toContain(k));
      L.pool.textAnim.forEach((k: string) => expect(keys(TEXT_ANIMS)).toContain(k));
      L.pool.motion.forEach((k: string) => expect(keys(PIC_MOTIONS)).toContain(k));
    });
  });
  it('apply sets the video and clears each slide, keeping an aimed zoom', () => {
    const v = video(); applyLook(v, 'energetic');
    expect(v.anim).toBe('whip'); expect(v.textAnim).toBe('pop'); expect(v.perSlide).toBe(2.5); expect(v.look).toBe('energetic');
    expect(v.slides[0].anim).toBe(''); expect(v.slides[0].textAnim).toBe('');
    expect(v.slides[2].motion).toBe('aim');
    expect(normalizeVideo(v).look).toBe('energetic');
  });
  it('keep a set length', () => {
    const v = video(); v.auto = false; v.perSlide = 4; applyLook(v, 'calm'); expect(v.perSlide).toBe(4);
  });
});

describe('surprise me', () => {
  it('is the same for the same seed and never repeats a scene change twice in a row', () => {
    const a = video(), b = video(); a.look = b.look = 'corporate';
    surpriseMix(a, 'x1'); surpriseMix(b, 'x1');
    expect(a.slides).toEqual(b.slides);
    for (let i = 1; i < a.slides.length; i++) expect(a.slides[i].anim).not.toBe(a.slides[i - 1].anim);
    const L: any = VIDEO_LOOKS.find((x: any) => x.id === 'corporate');
    a.slides.forEach((s: any) => { expect(L.pool.anim).toContain(s.anim); expect(L.pool.textAnim).toContain(s.textAnim); });
    expect(a.slides[2].motion).toBe('aim');
  });
  it('can be undone', () => {
    const v = video(), snap = snapshotMix(v), before = JSON.stringify(v);
    surpriseMix(v, 'y'); applyLook(v, 'playful'); restoreMix(v, snap);
    expect(JSON.stringify(v)).toBe(before);
  });
});

describe('count up', () => {
  it('counts numbers up and keeps the words', () => {
    expect(countText('25 years', 1)).toBe('25 years');
    expect(countText('25 years', 0)).toBe('0 years');
    expect(countText('25 years', .5)).toBe('13 years');
    expect(countText('+1,500 jobs', 1)).toBe('+1,500 jobs');
    expect(countText('+1,500 jobs', .5)).toBe('+750 jobs');
    expect(countText('99.5% on time', 0)).toBe('0.0% on time');
  });
  it('keeps Arabic digits', () => {
    expect(countText('٢٥ عاماً', 1)).toBe('٢٥ عاماً');
    expect(countText('٢٥ عاماً', 0)).toBe('٠ عاماً');
    expect(hasNumber('منذ ٢٠٠٠')).toBe(true);
    expect(hasNumber('No numbers')).toBe(false);
  });
  it('counts a year from a century before', () => {
    expect(countText('Since 2000', 0)).toBe('Since 1900');
    expect(countText('Since 2000', 1)).toBe('Since 2000');
  });
});

describe('new slide settings', () => {
  it('keeps the aim point, own layout and new effects', () => {
    const v = normalizeVideo({ layout: 'pip', stepLine: false, slides: [{ key: 'a', layout: 'duo', anim: 'logowipe', textAnim: 'highlight', motion: 'aim', aim: { x: 2, y: '.25' } }, { layout: 'steps', aim: 'x' }] });
    expect(v.layout).toBe('pip'); expect(v.stepLine).toBe(false);
    expect(v.slides[0]).toMatchObject({ layout: 'duo', anim: 'logowipe', textAnim: 'highlight', motion: 'aim', aim: { x: 1, y: .25 } });
    expect(v.slides[1].layout).toBe(''); expect(v.slides[1].aim).toBe(null);
    expect(keys(VIDEO_LAYOUTS)).toContain('duo'); expect(keys(SLIDE_LAYOUTS)).not.toContain('steps');
    expect(aimOf({ aim: { x: 'a', y: 1 } })).toBe(null);
  });
});
