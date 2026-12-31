import { describe, it, expect } from 'vitest';
import { normalizeMaker } from '../src/studio/maker';
import { emptyVideo, putVideo, bringBack, videoLabel, serviceVideo, pictureVideo } from '../src/studio/newvideo';

const T = (en: string, ar = '') => ({ en, ar });
const maker = (video: any) => normalizeMaker({ video }) as any;
const old = { name: 'Offset', lang: 'ar', music: 'm1', layout: 'steps', from: { key: 'flow:f', kind: 'flow', label: T('Flow'), text: 'none' }, stepsTitle: T('Steps'), slides: [{ key: 'fs:1', title: T('One') }, { key: 'fs:2', title: T('Two') }], outro: { title: T('Call us'), contact: { phone: '123' } }, ad: { cta: T('Buy') } };
const cfg = { categories: [
  { id: 'co', label: T('Print'), kind: 'service' },
  { id: 'off', label: T('Offset', 'أوفست'), parent: 'co', text: T('Big runs'), voice: { line: T('Hear this'), file: { en: 'vo1', ar: '' }, secs: { en: 3, ar: 0 } } },
  { id: 'dig', label: T('Digital'), parent: 'co', text: T('Short runs') },
  { id: 'models', label: T('Models') }, { id: 'office', label: T('Office') }],
media: [{ id: 'p1', kind: 'image', category: 'off' }, { id: 'p2', kind: 'image', category: 'dig' }, { id: 'g', kind: 'model', category: 'models' }, { id: 'o1', kind: 'image', category: 'office' }], pages: [], flows: [], motion: {} } as any;

describe('start a new video', () => {
  it('empties the video and keeps what belongs to the brand', () => {
    const e = emptyVideo(old) as any;
    expect(e.slides).toEqual([]); expect(e.from).toBeNull(); expect(e.name).toBe(''); expect(e.layout).toBe('full'); expect(e.stepsTitle.en).toBe(''); expect(e.ad.cta.en).toBe('');
    expect(e.lang).toBe('ar'); expect(e.music).toBe('m1'); expect(e.outro.title.en).toBe('Call us');
  });
  it('drops an ad template\'s closing words, never the contact lines', () => {
    const e = emptyVideo({ ...old, ad: { template: 'spotlight' } }) as any;
    expect(e.outro.title.en).not.toBe('Call us'); expect(e.outro.contact.phone).toBe('123');
  });
  it('keeps the video before, in the same object, and swaps back', () => {
    const M = maker(old), v = M.video; putVideo(M, emptyVideo(v));
    expect(M.video).toBe(v); expect(v.slides.length).toBe(0); expect(M.lastVideo.slides.length).toBe(2);
    v.slides = pictureVideo(['a']); expect(bringBack(M)).toBe(true);
    expect(v.name).toBe('Offset'); expect(M.lastVideo.slides[0].image).toBe('a');
    expect((normalizeMaker(JSON.parse(JSON.stringify(M))) as any).lastVideo.slides.length).toBe(1);
  });
  it('an empty video never pushes the kept one out', () => {
    const M = maker(old); putVideo(M, emptyVideo(M.video)); putVideo(M, emptyVideo(M.video));
    expect(M.lastVideo.name).toBe('Offset'); expect(bringBack(M)).toBe(true); expect(M.lastVideo).toBeNull(); expect(bringBack(M)).toBe(false);
  });
  it('fills from a service, with its voice', () => {
    const R = serviceVideo(cfg, { id: 'co', depth: '1' }) as any;
    expect(R.slides.map((s: any) => s.title.en)).toEqual(['Offset', 'Digital']); expect(R.slides[0].image).toBe('p1');
    expect(R.voices).toBe(true); expect(R.slides[0].vo.file.en).toBe('vo1'); expect(R.name).toBe('Print');
    expect((serviceVideo(cfg, { id: 'dig' }) as any).voices).toBe(false);
  });
  it('a folder gives its pictures; 3D models give nothing', () => {
    expect(serviceVideo(cfg, { id: 'office' }).slides.map((s: any) => s.image)).toEqual(['o1']);
    expect(serviceVideo(cfg, { id: 'models' }).slides).toEqual([]);
  });
  it('one slide per picked picture, and a name to show', () => {
    expect(pictureVideo(['a', 'b', 'a']).map((s) => s.image)).toEqual(['a', 'b']);
    expect(videoLabel(old)).toBe('Offset'); expect(videoLabel({ slides: [{ title: T('One') }] })).toBe('One');
  });
});
