import { describe, expect, test } from 'vitest';
// @ts-ignore
import { follow, hasTaken, named, offers, ownParts, siteNames, skipNew, stopFollowing, take, takeAgain, takeNew, tick, usersOf, whatsNew } from '../src/studio/fromsystem.js';
// @ts-ignore
import { normalize } from '../src/studio/data.js';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const T = (en: string, ar = '') => ({ en, ar });
const pic = (id: string, category: string, more: Any = {}) => ({ id, kind: 'image', category, label: T(id), assetId: 'f/' + id + '.webp', from: { site: 'dorma', id, file: 'f/' + id + '.webp' }, ...more });
const sys = (): Any => ({
  categories: [
    { id: 'printing', kind: 'service', label: T('Printing', 'الطباعة'), icon: 'i-p', text: T('{company} prints it.', 'تطبعها {company}.'), lines: [{ id: 'l1', text: T('Ready today', 'جاهز اليوم') }, { id: 'l2', text: T('Sharp colour') }], ref: { brief: 'About printing', links: [{ url: 'u' }] }, cover: 'm-1' },
    { id: 'boxes', parent: 'printing', label: T('Boxes'), desc: T('Boxes by {company}') }, { id: 'books', parent: 'printing', label: T('Books') },
    { id: 'signs', kind: 'service', label: T('Signs') }, { id: 'backgrounds', label: T('Backgrounds') }, { id: 'empty', label: T('Empty') }],
  media: [pic('m-1', 'printing'), pic('m-2', 'boxes', { label: T('{company} box') }), pic('m-bg', 'backgrounds'), pic('m-hid', 'boxes', { hidden: true })],
  icons: [{ id: 'i-p', svg: 's' }], glossary: { terms: [{ id: 'g1', en: 'Finishing', ar: 'التقفيل' }] }, ai: { avoid: 'world-class', svcWrite: { note: 'Short' } },
});
const site = (more: Any = {}): Any => ({ site: { brand: T('North Studio', 'نورث') }, categories: [], media: [], icons: [], glossary: { terms: [] }, ai: { brand: 'ours', avoid: 'x' }, ...more });
const cat = (c: Any, id: string) => c.categories.find((x: Any) => x.id === id);

describe('taking', () => {
  test('the site’s own name, in each language', () => {
    expect(siteNames(site())).toEqual({ en: 'North Studio', ar: 'نورث' });
    expect(named(T('{company} prints', 'تطبع {company}'), siteNames(site({ site: { brand: T('North') } })))).toEqual(T('North prints', 'تطبع North'));
  });
  test('a service comes with what is above it, its texts, icon and pictures; nothing else', () => {
    const c = site(), s = sys(), before = JSON.stringify(s), r = take(c, s, { ids: ['boxes'] });
    expect(r).toEqual({ services: 2, folders: 0, files: 2, words: 0, writer: 0 });
    expect(c.categories.map((x: Any) => x.id)).toEqual(['printing', 'boxes']);
    expect(cat(c, 'printing').text).toEqual(T('North Studio prints it.', 'تطبعها نورث.')); expect(cat(c, 'printing').cover).toBe('m-1'); expect(c.icons).toHaveLength(1);
    expect(c.media[1]).toMatchObject({ sys: 'm-2', category: 'boxes', label: T('North Studio box'), from: { site: 'dorma', file: 'f/m-2.webp' } });
    expect(JSON.stringify(s)).toBe(before); expect(hasTaken(c)).toBe(true); expect(ownParts(cat(c, 'printing'))).toEqual([]);
  });
  test('without pictures no cover points nowhere; a file the site has already isn’t added twice', () => {
    const c = site(); take(c, sys(), { ids: ['printing'], pictures: false }); expect(c.media).toEqual([]); expect('cover' in cat(c, 'printing')).toBe(false);
    const d = site({ media: [{ id: 'z', kind: 'image', assetId: 'f/m-bg.webp' }] }); expect(take(d, sys(), { ids: ['backgrounds'] }).files).toBe(0);
  });
  test('the site’s own version wins, empty places are filled', () => {
    const c = site({ categories: [{ id: 'printing', kind: 'service', label: T('Our print', ''), text: T('Ours') }], media: [{ id: 'm-1', kind: 'image', assetId: 'own.webp' }] }); take(c, sys(), { ids: ['printing'] });
    expect(cat(c, 'printing')).toMatchObject({ label: T('Our print', 'الطباعة'), text: T('Ours', 'تطبعها نورث.'), cover: 'm-1-2' }); expect(cat(c, 'printing').lines).toHaveLength(2);
    expect(ownParts(cat(c, 'printing')).sort()).toEqual(['label', 'text']); const s = sys(); cat(s, 'printing').text.en = 'Other'; expect(follow(c, s)).toBe(0);
  });
  test('words and the writer’s settings are ticks of their own', () => {
    const c = site(), r = take(c, sys(), { words: true, writer: true }); expect(r.words).toBe(1); expect(c.ai).toMatchObject({ brand: 'ours', avoid: 'world-class', svcWrite: { note: 'Short' } }); expect(c.categories).toEqual([]);
  });
  test('survives normalize', () => { const c = normalize(site()); take(c, sys(), { ids: ['boxes'], words: true }); const d = normalize(JSON.parse(JSON.stringify(c))); expect(cat(d, 'boxes').sys.id).toBe('boxes'); expect(d.sysTake.words).toBe(true); expect(follow(d, sys())).toBe(0); });
});
describe('following', () => {
  test('a change arrives where nothing was changed here', () => {
    const c = site(), s = sys(); take(c, s, { ids: ['printing', 'boxes'], words: true, writer: true }); expect(follow(c, s)).toBe(0);
    cat(c, 'printing').text.en = 'My own words'; c.ai.avoid = 'mine';
    const p = cat(s, 'printing'); p.text = T('New by {company}', 'جديد'); p.lines[0].text.en = 'Ready now'; p.lines.push({ id: 'l3', text: T('Third') }); s.ai.avoid = 'cheap'; s.glossary.terms[0].ar = 'التشطيب'; s.media[0].assetId = 'f/new.webp'; s.media[0].from.file = 'f/new.webp';
    expect(follow(c, s)).toBeGreaterThan(0); const t = cat(c, 'printing');
    expect(t.text).toEqual(T('My own words', 'جديد')); expect(t.lines.map((l: Any) => l.text.en)).toEqual(['Ready now', 'Sharp colour', 'Third']); expect(ownParts(t)).toEqual(['text']);
    expect(c.ai.avoid).toBe('mine'); expect(c.glossary.terms[0].ar).toBe('التشطيب'); expect(c.media[0].assetId).toBe('f/new.webp'); expect(follow(c, s)).toBe(0);
  });
  test('emptied or taken out here stays that way; removed in Dorma X stays here', () => {
    const c = site(), s = sys(); take(c, s, { ids: ['printing'] }); const t = cat(c, 'printing'); t.text.ar = ''; t.lines.shift(); cat(s, 'printing').text.ar = 'آخر'; follow(c, s);
    expect(t.text.ar).toBe(''); expect(t.lines.map((l: Any) => l.id)).toEqual(['l2']); expect(ownParts(t).sort()).toEqual(['lines', 'text']);
    s.categories = []; s.media = []; expect(follow(c, s)).toBe(0); expect(cat(c, 'printing').label.en).toBe('Printing'); expect(c.media).toHaveLength(1);
  });
  test('a new name of the company reaches the texts', () => { const c = site(), s = sys(); take(c, s, { ids: ['printing'] }); c.site.brand.en = 'South'; follow(c, s); expect(cat(c, 'printing').text.en).toBe('South prints it.'); });
  test('stop following, and back to what Dorma X says', () => {
    const c = site(), s = sys(); take(c, s, { ids: ['printing'] }); const t = cat(c, 'printing'); t.text.en = 'Mine'; t.lines = []; expect(takeAgain(c, s, t)).toBeGreaterThan(0); expect(t.text.en).toBe('North Studio prints it.'); expect(t.lines).toHaveLength(2);
    stopFollowing(t); cat(s, 'printing').label.en = 'Press'; expect(follow(c, s)).toBe(0); expect(offers(s, c)[0].state).toBe('own');
  });
});
describe('choosing, new things and who uses what', () => {
  test('the list in tree order; ticking takes the group along', () => {
    expect(offers(sys(), site()).map((o: Any) => o.depth + o.id)).toEqual(['0printing', '1boxes', '1books', '0signs', '0backgrounds']);
    expect([...tick(sys(), new Set(), 'boxes', true)].sort()).toEqual(['boxes', 'printing']); expect([...tick(sys(), new Set(['printing', 'boxes', 'signs']), 'printing', false)]).toEqual(['signs']);
  });
  test('only what belongs to something taken is offered, until it is refused', () => {
    const c = site(), s = sys(); take(c, s, { ids: ['boxes'], words: true }); expect(whatsNew(c, s)).toEqual({ services: [], files: [], words: [] }); // books was left unticked
    s.categories.push({ id: 'menus', parent: 'printing', label: T('Menus') }); expect(whatsNew(c, s).services).toEqual(['menus']);
    s.media.push(pic('m-9', 'boxes'), pic('m-b', 'menus'), pic('m-s', 'signs')); s.glossary.terms.push({ id: 'g2', en: 'Foil', ar: '' });
    const d = JSON.parse(JSON.stringify(c)); expect(takeNew(c, s)).toEqual({ services: 1, files: 2, words: 1 }); expect(whatsNew(c, s)).toEqual({ services: [], files: [], words: [] }); expect(cat(c, 'signs')).toBeUndefined();
    skipNew(d, s); expect(whatsNew(d, s)).toEqual({ services: [], files: [], words: [] }); expect(cat(d, 'menus')).toBeUndefined();
    take(d, s, { ids: ['books'] }); expect(cat(d, 'books')).toBeTruthy();
  });
  test('who uses a service', () => { const c = site(); take(c, sys(), { ids: ['boxes'] }); cat(c, 'boxes').label.en = 'Crates'; const u = usersOf([{ name: 'North', categories: c.categories }]); expect(u.get('boxes')).toEqual([{ name: 'North', own: ['label'] }]); expect(u.has('signs')).toBe(false); });
});
