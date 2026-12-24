import { describe, it, expect } from 'vitest';
import { replaceText, matchesIn, findEverywhere, applyReplace, undoReplace, saveToGlossary, snippet, groupRows, afterText } from '../src/studio/replacemodel.js';

describe('replaceText (Arabic)', () => {
  it('keeps joined letters and does not double ال', () => {
    expect(replaceText('الانتاج والانتاج بالانتاج وبالإنتاج', 'الانتاج', 'التصنيع').text).toBe('التصنيع والتصنيع بالتصنيع وبالتصنيع');
  });
  it('handles لل in front', () => {
    expect(replaceText('خدمات للإنتاج وللانتاج', 'الانتاج', 'التصنيع').text).toBe('خدمات للتصنيع وللتصنيع');
    expect(replaceText('للتشطيب', 'التشطيب', 'التقفيل').text).toBe('للتقفيل');
  });
  it('a word without ال also finds it with ال', () => {
    expect(replaceText('الانتاج وإنتاج', 'إنتاج', 'تصنيع').text).toBe('التصنيع وتصنيع');
  });
  it('alef, ta marbuta and short vowels', () => {
    expect(replaceText('الإِنتاج', 'الانتاج', 'التصنيع').text).toBe('التصنيع');
    expect(matchesIn('طباعه', 'طباعة').length).toBe(1);
  });
  it('a word typed with ال also finds it without, and drops ال there', () => {
    expect(replaceText('انتاج سريع وإنتاجنا', 'الانتاج', 'التصنيع').text).toBe('تصنيع سريع وإنتاجنا');
  });
  it('whole words only', () => {
    expect(replaceText('الانتاجية', 'الانتاج', 'التصنيع').n).toBe(0);
  });
  it('a sentence with any spacing', () => {
    expect(replaceText('الطباعة   والتشطيب', 'الطباعة والتشطيب', 'الطباعة والتقفيل').text).toBe('الطباعة والتقفيل');
  });
});

describe('replaceText (English)', () => {
  it('keeps capitals, whole words, leaves links', () => {
    const r = replaceText('Production and production. PRODUCTION [see](https://x.com/production) productions', 'production', 'manufacturing');
    expect(r.text).toBe('Manufacturing and manufacturing. MANUFACTURING [see](https://x.com/production) productions');
    expect(r.n).toBe(3);
  });
});

const cfg = () => ({
  site: { footer: { en: 'Production house', ar: 'بيت الانتاج' }, siteUrl: 'https://production.com' },
  pages: [{ id: 'home', title: { en: 'Home', ar: 'الرئيسية' }, sections: [
    { id: 's1', type: 'cards', title: { en: 'Our production', ar: 'الانتاج' }, items: [{ title: { en: 'A', ar: 'خدمات الانتاج' }, bullets: { en: ['Fast production'], ar: ['انتاج سريع'] } }] },
    { id: 'h1', type: 'heroCarousel', slides: [{ title: { en: 'x', ar: 'التشطيب والانتاج' } }] },
  ] }],
  modals: [{ id: 'm1', name: 'Print', title: { en: 'Print', ar: 'للانتاج' }, image: 'production.jpg' }],
  flows: [{ id: 'f1', name: 'F', items: [{ label: { en: 'l', ar: 'الإنتاج' } }] }],
  posts: [{ id: 'p1', slug: 'production', title: { en: 'News', ar: 'أخبار' }, body: { en: 'b', ar: 'عن الانتاج' } }],
  glossary: { enabled: true, check: 'fix', terms: [{ id: 'g1', kind: 'exact', en: 'Printing & Production', ar: 'الطباعة والانتاج', alsoEn: [], alsoAr: [] }], closings: [] },
});

describe('findEverywhere', () => {
  it('finds every place with where and go', () => {
    const c = cfg();
    const rows = findEverywhere(c, 'الانتاج');
    expect(rows.length).toBe(8);
    expect(rows.map((r) => r.where[0])).toContain('Pop-up: Print');
    const slide = rows.find((r) => r.go.section === 'h1');
    expect(slide && slide.go).toEqual({ panel: 'pages', sel: 'home', section: 'h1' });
    const bullet = rows.find((r) => r.idx === 0);
    expect(bullet && bullet.text).toBe('انتاج سريع');
    expect(rows.some((r) => r.go.panel === 'site')).toBe(true);
    expect(groupRows(rows)[0].name).toBe('Page: Home');
  });
  it('never looks in ids, addresses, file names or the glossary', () => {
    const rows = findEverywhere(cfg(), 'production');
    expect(rows.map((r) => r.text).sort()).toEqual(['Fast production', 'Our production', 'Production house']);
  });
  it('replaces chosen rows and undoes them', () => {
    const c = cfg();
    const rows = findEverywhere(c, 'الانتاج');
    const keep = rows.find((r) => r.where[0].startsWith('News: News'))!;
    expect(afterText(rows.find((r) => r.go.panel === 'site')!, 'الانتاج', 'التصنيع')).toBe('بيت التصنيع');
    const rec = applyReplace(rows.filter((r) => r !== keep), 'الانتاج', 'التصنيع');
    expect(rec.count).toBe(7);
    expect(c.pages[0].sections[0].items![0].bullets!.ar[0]).toBe('تصنيع سريع');
    expect(c.modals[0].title.ar).toBe('للتصنيع');
    expect(c.posts[0].body.ar).toBe('عن الانتاج');
    expect(c.site.siteUrl).toBe('https://production.com');
    expect(undoReplace(rec)).toBe(7);
    expect(c.modals[0].title.ar).toBe('للانتاج');
    expect(c.pages[0].sections[1].slides![0].title.ar).toBe('التشطيب والانتاج');
  });
});

describe('saveToGlossary', () => {
  it('adds a Never use entry and updates approved wording', () => {
    const c: any = cfg();
    const r = saveToGlossary(c, 'الانتاج', 'التصنيع');
    const t = c.glossary.terms.find((x: any) => x.kind === 'avoid');
    expect(t.ar).toBe('الانتاج'); expect(t.insteadAr).toBe('التصنيع');
    expect(c.glossary.terms[0].ar).toBe('الطباعة والتصنيع');
    expect(r.exact).toBe(1);
    saveToGlossary(c, 'production', 'manufacturing');
    expect(c.glossary.terms.filter((x: any) => x.kind === 'avoid').length).toBe(2);
    saveToGlossary(c, 'الإنتاج', 'الصناعة');
    const avoid = c.glossary.terms.filter((x: any) => x.kind === 'avoid' && x.ar);
    expect(avoid.length).toBe(1); expect(avoid[0].insteadAr).toBe('الصناعة');
    expect(r.before.terms.length).toBe(1);
  });
});

describe('snippet', () => {
  it('marks the found words', () => {
    const parts = snippet('a '.repeat(60) + 'production line', 'production');
    expect(parts.some((p) => p.hit && p.t === 'production')).toBe(true);
    expect(parts[0].t).toBe('…');
  });
});
