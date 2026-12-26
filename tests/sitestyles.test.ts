import { describe, it, expect } from 'vitest';
import { STYLES, MATCHES, styleColours, styleTone, styleOfType, blockTone, matchType, restyleSection, switchStyle, fillStyle, pageStyle } from '../src/studio/stylekit.js';
import { STYLE_TYPES, STYLE_BLANK } from '../src/studio/styletypes.js';
import { SECTION_TYPES, SECTION_BLANK, normalize } from '../src/studio/data.js';
import { TEMPLATES, PAGE_STARTERS, starterSections } from '../src/studio/blocks.js';
import { PAGE_THEMES, applyPageTheme, clearPageTheme } from '../src/studio/pagethemes.js';
import { applyServicesTree } from '../src/studio/servicesfill.js';
import { sectionDrawing } from '../src/studio/typepick.js';

type Any = any;
const T = (en: string, ar: string) => ({ en, ar });
const make = (type: string): Any => { const t: Any = TEMPLATES.find((x: Any) => x.type === type); return { ...(SECTION_BLANK as Any)[type](), ...(t ? t.make() : {}) }; };
const cfg = (sections: Any[], page: Any = {}): Any => ({ site: { quoteAsk: { off: true } }, motion: { deco: {} }, flows: [], modals: [], needs: [],
  categories: [{ id: 'co', kind: 'service', label: T('Production', 'الإنتاج') }, { id: 'g', parent: 'co', label: T('Signs', 'اللافتات') }, { id: 's1', parent: 'g', label: T('Vehicles', 'المركبات') }, { id: 's2', parent: 'g', label: T('Shops', 'المتاجر') }, { id: 's3', parent: 'g', label: T('Old', 'قديم'), off: true }],
  media: [['a', 's1'], ['b', 's2'], ['c', 's3']].map(([id, category]) => ({ id, category, kind: 'image', label: id })), pages: [{ id: 'home', title: 'Home', sections, ...page }] });
const fill = (sec: Any, page: Any = {}) => { const out: Any = applyServicesTree(cfg([sec], page)); return { sec: out.pages[0].sections[0], out }; };

describe('the site styles', () => {
  it('each has a page theme, three ready pages that open in it, and a drawing for every part', () => {
    STYLES.forEach((st: Any) => { const th: Any = PAGE_THEMES.find((t: Any) => t.id === st.id); expect(th.set.skin).toBe(st.id); expect(st.pages.length).toBe(3);
      st.pages.forEach(([id]: Any) => { const s: Any = PAGE_STARTERS.find((x: Any) => x.id === id); expect(s.theme, id).toBe(st.id); expect(starterSections(id).length).toBe(s.parts.length);
        starterSections(id).forEach((x: Any) => expect(['', st.id], id + ' ' + x.type).toContain(styleOfType(x.type))); }); });
    Object.keys(STYLE_TYPES).forEach((t) => expect(sectionDrawing(t), t).toContain('<svg'));
  });
  it('every part starts with exactly the keys its editor shows, and has a template in both languages', () => {
    Object.keys(STYLE_TYPES).forEach((t) => { const keys = (SECTION_TYPES as Any)[t].fields.map((f: Any) => f[0]).sort(), b = (STYLE_BLANK as Any)[t](); expect(Object.keys(b).filter((k) => k !== 'anchor').sort(), t).toEqual(keys);
      const tpl: Any = TEMPLATES.find((x: Any) => x.type === t); expect(tpl, t).toBeTruthy(); Object.entries(tpl.make()).forEach(([k, v]: Any) => { expect(keys, t).toContain(k); if (v && v.en) expect(v.ar, t + '.' + k).toBeTruthy(); }); });
  });
  it('colours come from the site, and each style can have its own', () => {
    const th: Any = { accent: '#ffd23f', ink: '#002a52', press: { pop: '#ed0677' } };
    expect(styleColours(th, 'press').pop).toBe('#ed0677'); expect(styleColours(th, 'street').pop).toBe('#ffd23f'); expect(styleColours(th, 'street').deep).toBe('#002a52');
    expect(styleTone({ type: 'pressFan', tone: '' })).toBe('pop'); expect(styleTone({ type: 'pressFan', tone: 'none' })).toBe('');
  });
  it('service parts fill from the tree, leave out hidden services, and open pop-ups that exist', () => {
    ['pressFan', 'pressFollow', 'streetList', 'streetPanels'].forEach((type) => { const { sec, out } = fill({ id: 'x', type, source: 'tree', category: 'g' });
      expect(sec.stackCards.map((c: Any) => c._cat), type).toEqual(['s1', 's2']); sec.stackCards.forEach((c: Any) => expect(out.modals.some((m: Any) => m.id === c.action.target), type).toBe(true)); });
    expect(fill({ id: 'x', type: 'streetList', source: 'tree' }).sec.stackCards.map((c: Any) => c._cat)).toEqual(['g']);
    expect(fill({ id: 'x', type: 'streetList', source: 'tree' }, { category: 'g' }).sec.stackCards.length).toBe(2);
  });
  it('the newer styles fill the same way, and the carousel follows any of them', () => {
    ['screenOpen', 'screenServices', 'screenDetail', 'showDetail', 'wallOpen', 'wallServices', 'wallDetail', 'coverOpen', 'coverServices', 'coverDetail', 'styleSlides'].forEach((type) => { const { sec, out } = fill({ id: 'x', type, source: 'tree', category: 'g' });
      expect(sec.stackCards.map((c: Any) => c._cat), type).toEqual(['s1', 's2']); sec.stackCards.forEach((c: Any) => expect(out.modals.some((m: Any) => m.id === c.action.target), type).toBe(true)); });
    expect(styleOfType('styleSlides')).toBe(''); expect(styleOfType('screenOpen')).toBe('screen'); expect(styleOfType('showcase')).toBe('');
    const slides = [{ title: 'Mine' }]; expect(fill({ id: 'x', type: 'styleSlides', source: 'pick', items: slides }).sec.items).toMatchObject(slides);
  });
  it('On the wall has a fourth colour, and neighbouring blocks never share one', () => {
    expect(styleColours({}, 'wall').extra).toBe('#ed0677'); expect(styleColours({ wall: { extra: '#00aa88' } }, 'wall').extra).toBe('#00aa88');
    const t = [0, 1, 2, 3, 4, 5, 6].map((n) => blockTone(n, '')); t.slice(1).forEach((x, i) => expect(x, String(i)).not.toBe(t[i])); [0, 1, 2, 3, 4].forEach((n) => expect(blockTone(n, 'pop')).not.toBe('pop'));
  });
  it('an empty picture takes a service picture, a chosen one stays', () => {
    expect(fill({ id: 'x', type: 'pressHero', media: '' }).sec.media).toBeTruthy(); expect(fill({ id: 'x', type: 'pressHero', media: 'mine' }).sec.media).toBe('mine');
    const s = fill({ id: 'x', type: 'streetFull', items: [{ title: 'A' }, { title: 'B', media: 'mine' }] }, { category: 'g' }).sec; expect(s.items[0].media).toBeTruthy(); expect(s.items[1].media).toBe('mine');
    expect(fillStyle({ type: 'grid' }, {} as Any)).toEqual({ type: 'grid' });
  });
});

describe('moving a page from one style to another', () => {
  it('every part has a match in each style', () => { MATCHES.forEach((row: Any) => { expect(row.map(styleOfType)).toEqual(['table', 'press', 'street', 'screen', 'show', 'wall', 'cover']); STYLES.forEach((s: Any) => expect(matchType(row[0], s.id)).toBeTruthy()); }); });
  it('words, pictures, buttons and lists go along, and coming back brings everything back', () => {
    const act = { type: 'whatsapp', target: '' };
    const page: Any = { id: 'p', sections: [{ id: 'a', type: 'tableHero', ...make('tableHero'), title: T('My title', 'عنواني'), media: 'pic', button: { label: 'Go', action: act }, tone: 'deep', hidden: true },
      { id: 'b', type: 'tableDoors', ...make('tableDoors'), title: T('Doors', 'أبواب'), items: [{ title: 'Left', category: 'g' }] }, { id: 'n', type: 'stats', style: 'shapes', items: [{ label: 'x', value: 1 }] },
      { id: 'q', type: 'faq', title: 'Kept' }, { id: 'c', type: 'tableContact', ...make('tableContact'), showEmail: true }] };
    const was = JSON.parse(JSON.stringify(page));
    expect(switchStyle(page, 'street', make)).toBe(4);
    expect(page.sections.map((s: Any) => s.type)).toEqual(['streetHero', 'streetList', 'stats', 'faq', 'streetContact']);
    expect(page.sections[0]).toMatchObject({ id: 'a', title: T('My title', 'عنواني'), media: 'pic', hidden: true, button: { label: 'Go', action: act } }); expect(page.sections[0].tone).toBe('');
    expect(page.sections[1]).toMatchObject({ source: 'tree', items: [] }); expect(page.sections[2].style).toBe('giant'); expect(page.sections[4].showEmail).toBe(true);
    switchStyle(page, 'press', make); switchStyle(page, 'table', make);
    expect(page.sections[1].items).toEqual(was.sections[1].items); expect(page.sections[0].tone).toBe('deep');
    was.sections.forEach((s: Any, i: number) => expect(page.sections[i]).toMatchObject(s));
  });
  it('an opening with no words of its own takes the ready ones', () => {
    const r: Any = restyleSection({ id: 'a', type: 'tableAsk', ...make('tableAsk') }, 'press', make); expect(r.type).toBe('pressHero'); expect(r.title.ar).toBeTruthy(); expect(r.button.label.en).toBeTruthy();
    expect(switchStyle({ sections: [] }, 'nope', make)).toBe(0);
  });
  it('the theme says which style a page is in, and Back to site style leaves it', () => {
    const p: Any = { id: 'p' }; applyPageTheme(p, 'street'); expect(pageStyle(p)).toBe('street'); clearPageTheme(p); expect(pageStyle(p)).toBe('');
    const d: Any = normalize({}), pg: Any = d.pages.find((x: Any) => x.sections); d.theme.press = { pop: '#ed0677' }; pg.sections.unshift({ id: 'x', type: 'pressHero', ...make('pressHero') });
    const c: Any = normalize(JSON.parse(JSON.stringify(d))); expect(c.theme.press.pop).toBe('#ed0677'); expect(c.pages.find((x: Any) => x.id === pg.id).sections[0]).toMatchObject({ type: 'pressHero', length: 3, title: { ar: 'والنهاية بين يديك.' } });
  });
});
