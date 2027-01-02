import { describe, expect, test } from 'vitest';
// @ts-ignore
import { bringIn, companyNames, contents, doorPage, emptySystem, folderPlan, nameFinder, SYSTEM_TABS, isSystem } from '../src/studio/dormax.js';
// @ts-ignore
import { normalize } from '../src/studio/data.js';
// @ts-ignore
import { siteIdOk } from '../src/studio/sitekits.js';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const T = (en: string, ar = '') => ({ en, ar });
const pic = (id: string, category: string, more: Any = {}) => ({ id, kind: 'image', category, label: T(id), assetId: 'f/' + id + '.webp', url: 'https://x/f/' + id + '.webp', ...more });
const cfg = (): Any => ({
  site: { brand: T('Blueline Print', 'بلولاين للطباعة') }, company: { short: T('Blueline', 'بلولاين') },
  categories: [
    { id: 'printing', kind: 'service', label: T('Printing'), page: 'p1', text: T('Blueline prints it. Ask Blueline’s team.', 'تطبع بلولاين كل شيء، ولبلولاين فريق'), lines: [{ id: 'l1', text: T('Ready today') }], ref: { brief: 'About printing', notes: 'A real Blueline press' }, cover: 'm-own', guide: { title: T('Help'), action: { type: 'page', target: 'p2' } } },
    { id: 'boxes', parent: 'printing', label: T('Boxes'), cover: 'm-box', popCta: 'on' },
    { id: 'backgrounds', label: T('Backgrounds') }, { id: 'client-logos', label: T('Client logos') }, { id: 'blueline-office', label: T('Our office') },
  ],
  media: [pic('m-box', 'boxes', { forSite: true }), pic('m-own', 'printing', { tags: ['Blueline work'] }), pic('m-bg', 'backgrounds'), pic('m-named', 'backgrounds', { label: T('Blueline wall') }),
    pic('m-logo', 'client-logos'), pic('m-off', 'blueline-office'), pic('m-hid', 'boxes', { hidden: true }), { id: 'sc', kind: 'scene', category: 'backgrounds' }],
  icons: [{ id: 'i-x', svg: '' }], glossary: { enabled: true, terms: [{ id: 'g1', en: 'Finishing', ar: 'التقفيل' }, { id: 'g2', en: 'Blueline', ar: 'بلولاين' }] },
  ai: { brand: 'Secret notes about Blueline', avoid: 'world-class', svcRefs: { title: 'Blueline Print | References' } },
});
const go = (o?: Any) => bringIn(emptySystem(normalize(null)), cfg(), o);

describe('the company’s name', () => {
  test('every way it is written, longest first', () => expect(companyNames(cfg())).toEqual(['بلولاين للطباعة', 'Blueline Print', 'Blueline', 'بلولاين'].sort((a, b) => b.length - a.length)));
  test('whole words in Latin letters, joined ones in Arabic', () => {
    const f = nameFinder(['Dorma', 'دورما']);
    expect(f.swap('Dorma’s team, Dormant, DORMA')).toBe('{company}’s team, Dormant, {company}');
    expect(f.swap('لدورما ودورما')).toBe('ل{company} و{company}');
    expect(f.has('nothing') || f.has('Dormant')).toBe(false); expect(nameFinder([]).swap('a')).toBe('a');
  });
});
describe('what comes in and what stays', () => {
  test('services come with texts and sentences, without links to the website', () => {
    const r = go(), c = r.config.categories.find((x: Any) => x.id === 'printing');
    expect(c.text).toEqual(T('{company} prints it. Ask {company}’s team.', 'تطبع {company} كل شيء، ول{company} فريق'));
    expect(c.ref.notes).toBe('A real {company} press'); expect(c.lines).toHaveLength(1);
    expect('page' in c || 'cover' in c || 'action' in c.guide).toBe(false); // its page, a picture that stayed home, a button
    const b = r.config.categories.find((x: Any) => x.id === 'boxes'); expect(b.cover).toBe('m-box'); expect('popCta' in b).toBe(false);
    expect(r.added).toMatchObject({ services: 2, sentences: 1, facts: 1, folders: 1, files: 2, words: 1 });
  });
  test('general folders are ticked, the company’s own are not', () => {
    const p = Object.fromEntries(folderPlan(cfg()).map((f: Any) => [f.id, f.on])); expect(p).toEqual({ backgrounds: true, 'client-logos': false, 'blueline-office': false });
  });
  test('files keep the same stored file and say whose it is; the company’s own stay', () => {
    const r = go(), m = r.config.media; expect(m.map((x: Any) => x.id)).toEqual(['m-box', 'm-bg']);
    expect(m[0].assetId).toBe('f/m-box.webp'); expect(m[0].from).toEqual({ site: 'dorma', id: 'm-box', file: 'f/m-box.webp' }); expect('forSite' in m[0]).toBe(false);
    expect(r.stayed.reduce((n: number, s: Any) => n + s.n, 0)).toBe(5);
    expect(go({ folders: ['client-logos'] }).config.media.map((x: Any) => x.id)).toEqual(['m-box', 'm-logo']);
  });
  test('nothing in it names the company, and its long notes stay home', () => {
    const s = JSON.stringify(go().config); expect(s).not.toMatch(/blueline|بلولاين/i); expect(s).not.toContain('Secret');
  });
  test('the site it came from is not changed', () => { const c = cfg(), was = JSON.stringify(c); bringIn(emptySystem(normalize(null)), c); expect(JSON.stringify(c)).toBe(was); });
  test('a second time only adds what is new', () => {
    const first = go().config, c = cfg(); first.categories.find((x: Any) => x.id === 'boxes').label.en = 'My boxes'; first.ai.avoid = 'mine';
    c.categories.push({ id: 'bags', parent: 'printing', label: T('Bags') });
    const r = bringIn(first, c); expect(r.added).toMatchObject({ services: 1, files: 0, words: 0, icons: 0 });
    expect(r.config.categories.find((x: Any) => x.id === 'boxes').label.en).toBe('My boxes'); expect(r.config.ai.avoid).toBe('mine');
  });
  test('the studio can open it, and it still has no website in it', () => {
    const n = normalize(go().config); expect(n.pages).toHaveLength(1); expect(n.pages[0].sections).toEqual([]); expect([n.modals, n.posts, n.flows].map((x: Any) => x.length)).toEqual([0, 0, 0]);
    expect(contents(n)).toEqual({ services: 2, sentences: 1, files: 2, words: 1 });
  });
});
describe('its place', () => {
  test('no website can take its address', () => { expect(siteIdOk('dorma-x')).toBe(false); expect(isSystem('dorma-x') && !isSystem('')).toBe(true); });
  test('its studio has no pages, settings of a website or Publish', () => ['pages', 'site', 'deliver', 'backups', 'blog', 'style'].forEach((k) => expect(SYSTEM_TABS.has(k)).toBe(false)));
  test('the door opens its studio and stays out of search', () => { const p = doorPage('dorma-x', 'Dorma X'); expect(p).toContain("'../?site=dorma-x#admin'"); expect(p).toContain('noindex'); });
});
