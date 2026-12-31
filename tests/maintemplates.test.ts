import { describe, expect, it } from 'vitest';
import { MAIN_TEMPLATES, buildMain, looksFor, mainParts, siteLook } from '../src/studio/maintemplates';
import { STYLES } from '../src/studio/stylekit';
import { normalize, SECTION_BLANK } from '../src/studio/data';
import { sectionFromTemplate, setSectionBlanks, templateById } from '../src/studio/blocks';

setSectionBlanks(SECTION_BLANK);
const T = (en: string) => ({ en, ar: 'ع ' + en });
let n = 0; const H = { uid: () => 's' + n++, make: (t: string) => sectionFromTemplate(t), hero: () => ({ id: 'h' + n++, type: 'hero', ...(SECTION_BLANK as any).hero() }) };
const site = (): any => { const c: any = normalize(null); c.categories = [{ id: 'co', kind: 'service', label: T('Print') }, { id: 'dig', parent: 'co', label: T('Digital Printing'), text: T('Short runs'), desc: T('Long words') }, { id: 'a', parent: 'dig', label: T('Cards'), text: T('Cards text') }];
  c.media = [1, 2, 3, 4, 5, 6].map((i) => ({ id: 'm' + i, kind: 'image', url: '/' + i + '.jpg', category: 'dig' })); return c; };

describe('the seven main templates', () => {
  it('are the seven asked for', () => expect(MAIN_TEMPLATES.map((t) => t.label)).toEqual(['Home', 'Service page', 'Service pop-up', 'About', 'Contact and quote', 'Offer or campaign', 'Project story']));
  it('every part exists in every look', () => {
    ['', ...STYLES.map((s) => s.id)].forEach((look) => MAIN_TEMPLATES.forEach((t) => mainParts({ branches: [{ id: 'b' }] }, t.id, look).forEach((p) => { if (p.tid[0] !== '@') expect(templateById(p.tid), look + ' ' + t.id + ' ' + p.tid).toBeTruthy(); })));
  });
  it('fill from the service: its name, words and pictures', () => {
    ['', 'street', 'show'].forEach((look) => { const c = site(), p = buildMain(c, 'service', { look, cat: 'dig', title: T('Digital Printing'), address: 'dp' }, H) as any;
      expect(c.pages.at(-1)).toBe(p); expect([p.category, p.nav, p.pageTheme || '']).toEqual(['dig', false, look]); expect(p.sections[0].title).toEqual(T('Digital Printing'));
      expect(JSON.stringify(p)).toMatch(/"m[1-6]"/); });
  });
  it('a page with its own opening words keeps them', () => {
    const c = site(), p = buildMain(c, 'project', { look: 'street', cat: 'dig', title: T('Job'), address: 'job' }, H) as any; expect(p.sections[0].title.en).toBe('[Project name]');
  });
  it('the pop-up starts at its first part and has no page look', () => {
    const c = site(), m = buildMain(c, 'popup', { look: 'street', cat: 'dig', title: T('Digital Printing'), address: 'md-dp' }, H) as any;
    expect(c.modals.at(-1)).toBe(m); expect([m.type, m.sections[0].anchor, m.pageTheme]).toEqual([5, 'start', undefined]);
  });
  it('survive saving in every look, and shows branches only when there are some', () => {
    const c = site(); c.branches = []; STYLES.forEach((s) => MAIN_TEMPLATES.forEach((t) => buildMain(c, t.id, { look: s.id, cat: 'co', title: T(t.label), address: s.id + t.id }, H)));
    const d: any = normalize(JSON.parse(JSON.stringify(c))); expect(d.pages.length).toBe(c.pages.length); expect(JSON.stringify(c.pages)).not.toContain('"type":"branches"');
  });
  it('start in the look of the home page', () => {
    const c = site(); expect(siteLook(c)).toBe(''); c.pages.find((p: any) => p.id === c.site.homePage).pageTheme = 'street'; expect(siteLook(c)).toBe('street');
    expect(new Set([0, 1, 2, 3].flatMap((r) => looksFor(c, r))).size).toBe(8); expect(looksFor(c, 2)[0]).toBe('street');
  });
});
describe('words that are nobody’s but the editor’s', () => {
  it('a project keeps its facts to fill, and takes only pictures', () => {
    const c = site(), p = buildMain(c, 'project', { look: '', cat: 'dig', title: T('Job'), address: 'job' }, H) as any, by = (t: string) => p.sections.find((s: any) => s.type === t);
    expect(by('imageText').title.en).toBe('The project at a glance'); expect(by('imageText').media).toMatch(/^m/); expect(by('features').items[0].title.en).toBe('The challenge'); expect(by('gallery').categories).toEqual(['dig']);
  });
  it('the whole company gives pictures, not its words, and the page follows no service', () => {
    const c = site(), p = buildMain(c, 'home', { look: '', cat: '', pics: 'co', title: T('Home'), address: 'h2' }, H) as any;
    expect(p.category).toBeUndefined(); expect(p.sections[0].media).toMatch(/^m/); expect(JSON.stringify(p.sections[0].title)).not.toContain('Print');
  });
  it('the contact page is never about one service', () => { const c = site(), p = buildMain(c, 'contact', { look: 'street', cat: 'dig', title: T('C'), address: 'c' }, H) as any; expect(p.category).toBeUndefined(); expect(p.sections[0].title.en).toBe('Tell us what you need'); });
});
it('photos keep their own heading instead of saying the service again', () => { const c = site(), m = buildMain(c, 'popup', { look: '', cat: 'dig', title: T('D'), address: 'd' }, H) as any; expect(m.sections.find((s: any) => s.type === 'gallery').title.en).toBe('Latest work'); });
it('the list of what is inside only comes when the service has something inside', () => { const c = site() as any, make = () => (buildMain(c, 'service', { look: 'street', cat: 'dig', title: T('D'), address: 'd' }, H) as any).sections.some((s: any) => s.type === 'streetPanels');
  expect(make()).toBe(true); c.categories = c.categories.filter((x: any) => x.id !== 'a'); expect(make()).toBe(false); });
