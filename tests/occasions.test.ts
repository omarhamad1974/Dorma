import { describe, it, expect } from 'vitest';
import { OCCASIONS, ARTS, occasionDay, postDay, occasionSources, clientMessage, normalizeGreeting, countAt, countNeeds } from '../src/studio/occasions';
import { normalizeCompose, startFrom, captionOf, videoOf, sourceNow, picturesOf, postSources, emptyPost, isEdited } from '../src/studio/onepost';
import { normalizeSocial } from '../src/studio/social';
import { finishCaption } from '../src/studio/socialai';
import { normalizeVideo, videoTimeline } from '../src/studio/maker';
type Any = any;
const cfg: Any = { site: { brand: { en: 'Dorma', ar: 'دورما' }, homePage: 'home' }, pages: [{ id: 'about', title: { en: 'About', ar: 'عنّا' }, sections: [{ id: 'h', type: 'hero', title: { en: 'About', ar: 'عنّا' }, lede: { en: 'Who we are.', ar: 'من نحن.' } }] }], categories: [], media: [], flows: [], posts: [] };
const S: Any = normalizeSocial(null), day = new Date(2026, 11, 31), get = (id: string) => occasionSources(cfg, day).find((s) => s.key === 'occ:' + id) as Any;

describe('greetings for occasions', () => {
  it('has words in both languages and a known decoration', () => {
    OCCASIONS.forEach((o) => { [o.title, o.text].forEach((t) => { expect(t.en && t.ar).toBeTruthy(); }); expect(ARTS.some((a) => a[0] === o.art)).toBe(true); });
  });
  it('knows the coming day and the new year', () => {
    expect(get('newyear')).toMatchObject({ day: '2027-01-01', label: 'New Year 2027', big: { en: '2027', ar: '2027' } });
    expect(occasionDay(OCCASIONS[0], new Date(2027, 0, 3))).toBe('2027-01-01'); expect(occasionDay(OCCASIONS[0], new Date(2027, 0, 20))).toBe('2028-01-01');
    expect(postDay('2027-01-01', new Date(2027, 0, 3))).toBe('2027-01-03');
    const r = occasionDay(OCCASIONS.find((o) => o.id === 'ramadan') as Any, day); expect(r >= '2027-02-06' && r <= '2027-02-10').toBe(true);
    expect(get('thanks').day).toBe('');
  });
  it('is offered in Make a post, and never writes a link, a button or a call to action', () => {
    expect(postSources(cfg).some((s: Any) => s.key === 'occ:newyear')).toBe(true);
    const src = get('newyear'), P: Any = startFrom(normalizeCompose(null), cfg, src), now = sourceNow(P, cfg, src);
    expect(P.words.cta).toEqual({ en: '', ar: '' }); expect(P.words.text.en).toBe(src.summary.en); expect(picturesOf(P, ['en']).every((p: Any) => p.layout === 'greeting')).toBe(true);
    const all = ['linkedin', 'facebook', 'instagram'].flatMap((n) => ['en', 'ar'].map((l) => captionOf(P, cfg, S, now, n, l)));
    const v: Any = normalizeVideo(videoOf(P, cfg, S, now, 'ar'));
    all.push(JSON.stringify(v), clientMessage(P, 'en'), finishCaption(cfg, S, now, 'linkedin', 'en', 'Happy New Year').text);
    all.forEach((t) => expect(t).not.toMatch(/https?:|github|link in our bio|request a quote|read more|رابط/i));
    expect(v.slides[0]).toMatchObject({ art: 'fireworks', big: { en: '2027' } }); expect(v.outro.title.en).toBe('With best wishes from all of us at Dorma'); expect(videoTimeline(v).total).toBe(12);
    expect(isEdited(P, cfg, src)).toBe(false);
  });
  it('gives the post its look back when something else is picked', () => {
    const start: Any = normalizeCompose(null); start.style = 'yellow'; const was = JSON.stringify([start.pictures, start.video]);
    const P: Any = startFrom(start, cfg, get('ramadan')); startFrom(P, cfg, get('eidfitr')); expect(P.style).toBe('blue');
    startFrom(P, cfg, postSources(cfg).find((s: Any) => s.type === 'page')); expect(P.greet).toBe(null); expect(P.style).toBe('yellow'); expect(JSON.stringify([P.pictures, P.video])).toBe(was);
    startFrom(P, cfg, get('own')); emptyPost(P); expect(P.style).toBe('yellow');
  });
  it('is kept through a save', () => {
    const P: Any = startFrom(normalizeCompose(null), cfg, get('newyear')); P.greet.msg.en = 'Hello'; const again: Any = normalizeCompose(JSON.parse(JSON.stringify(P)));
    expect(again.greet).toEqual(P.greet); expect([again.art, again.big]).toEqual([P.art, P.big]); expect(clientMessage(again, 'en')).toBe('Hello'); expect(normalizeGreeting({ art: 'x' })).toMatchObject({ art: 'confetti', greet: null });
  });
  it('counts up to the big number and gives the words time after it lands', () => {
    const c = { from: '2000', secs: 3 }, at = (t: number) => countAt(c, '2027', t) as Any;
    expect(at(0).text).toBe('2000'); expect(at(at(0).land).text).toBe('2027'); expect(+at(2).text > 2000 && +at(2).text < 2027).toBe(true); expect(at(9)).toMatchObject({ text: '2027', p: 1, speed: 0 });
    expect(countAt({ from: '٢٠٠٠' }, '٢٠٢٧', 9)?.text).toBe('٢٠٢٧'); [['', '2027'], ['2000', ''], ['2000', 'Offer'], ['2027', '2027']].forEach(([a, b]) => expect(countAt({ from: a }, b, 1)).toBe(null)); expect(countNeeds({}, '2027')).toBe(0);
    const src = get('newyear'), P: Any = startFrom(normalizeCompose(null), cfg, src); P.count = { from: '2000', secs: 3, line: { en: 'Since 2000', ar: '' } };
    const v: Any = normalizeVideo(videoOf(P, cfg, S, sourceNow(P, cfg, src), 'en')); expect(v.slides[0].count).toMatchObject({ from: '2000', line: { en: 'Since 2000' } }); expect(videoTimeline(v).parts[1].dur).toBeGreaterThanOrEqual(8.8);
    startFrom(P, cfg, get('ramadan')); expect(P.count.from).toBe('');
  });
});
