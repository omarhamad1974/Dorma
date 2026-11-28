import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { buildProposalSite, normalizeProposal, normalizeKit, proposalPrint, proposalsUsing, freezeSnapshot } from '../src/studio/proposals';
import { isPdf, refKind, pdfPages, pdfMeta, fmtSize, normalizeEntry, addMedia, newGroup, blockFromGroup, blockDiffers, refreshBlock, groupFromBlock,
  refSections, libCopies, refreshCopies, withCopies, normalizeFinancial, financialFileName, proposalsWithGroup } from '../src/studio/proposalrefs';
import { parseMediaLink } from '../src/studio/libtools';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const enc = (s: string) => new TextEncoder().encode(s);
const LIB: Any[] = [
  { id: 'p1', kind: 'image', label: 'Booth', url: '' },
  { id: 'v1', kind: 'video', label: 'Reel', embed: { provider: 'youtube', id: 'abcdefghijk' } },
  { id: 'd1', kind: 'pdf', label: 'Catalogue', url: 'x', bytes: 3565158, pages: 12, cover: 'p1' },
  { id: 'a1', kind: 'article', label: 'Old pdf', path: 'docs/old.pdf' },
  { id: 's1', kind: 'scene', label: 'Placeholder' },
];

describe('PDFs in the library', () => {
  it('knows PDFs, old PDF articles and what each item shows as', () => {
    expect(isPdf(LIB[2])).toBe(true);
    expect(isPdf(LIB[3])).toBe(true);
    expect(isPdf({ kind: 'article', link: 'https://x.com/a' })).toBe(false);
    expect(LIB.map(refKind)).toEqual(['image', 'embed', 'pdf', 'pdf', '']);
    expect(refKind({ kind: 'video', url: 'u' })).toBe('video');
    expect(parseMediaLink('https://example.com/files/menu.pdf')).toMatchObject({ kind: 'pdf', provider: 'file' });
  });
  it('reads the page count from the file', () => {
    expect(pdfPages(enc('%PDF-1.4\n1 0 obj << /Type /Pages /Kids [3 0 R] /Count 7 >> endobj'))).toBe(7);
    expect(pdfPages(enc('%PDF-1.7 << /Type /Page >> << /Type /Page /Parent 2 0 R >> << /Type /Pages >>'))).toBe(2);
    expect(pdfPages(enc('not a pdf /Count 3 /Type /Pages'))).toBe(0);
  });
  it('labels size and pages in both languages', () => {
    expect(pdfMeta(LIB[2])).toBe('PDF · 12 pages · 3.4 MB');
    expect(pdfMeta(LIB[2], 'ar')).toBe('PDF · 12 صفحة · 3.4 ميغابايت');
    expect(pdfMeta({ pages: 3, bytes: 2048 }, 'ar')).toBe('PDF · 3 صفحات · 2 كيلوبايت');
    expect(fmtSize(0)).toBe('');
  });
});

describe('reference groups', () => {
  it('keeps library items and https video links only', () => {
    expect(normalizeEntry('p1')).toEqual({ media: 'p1' });
    expect(normalizeEntry({ link: 'http://x.com/v' })).toBeNull();
    expect(normalizeEntry({ link: 'https://youtu.be/abcdefghijk', title: 'Reel' })).toEqual({ link: 'https://youtu.be/abcdefghijk', title: { en: 'Reel', ar: '' } });
    const list: Any[] = [{ media: 'p1' }];
    expect(addMedia(list, ['p1', 'd1', 'd1'])).toBe(1);
    expect(list).toEqual([{ media: 'p1' }, { media: 'd1' }]);
  });
  it('copies a saved group into a proposal and notices later changes', () => {
    const g: Any = newGroup('Signage References', 't0'); g.items = [{ media: 'p1' }, { media: 'd1' }];
    const b = blockFromGroup(g, 't1');
    expect(b).toMatchObject({ from: g.id, titleMode: 'own', title: { en: 'Signage References', ar: '' }, items: [{ media: 'p1' }, { media: 'd1' }], took: 't1' });
    expect(blockDiffers(b, g)).toBe(false);
    g.items.push({ media: 'v1' });
    expect(b.items).toHaveLength(2); // the proposal's copy doesn't change
    expect(blockDiffers(b, g)).toBe(true);
    const nb = refreshBlock({ ...b, titleMode: 'general' }, g, 't2');
    expect(nb.items).toHaveLength(3); expect(nb.titleMode).toBe('general'); expect(nb.took).toBe('t2');
    const back = groupFromBlock(nb, 'Kept');
    expect(back.name).toBe('Kept'); expect(back.items).toHaveLength(3); expect(back.id).not.toBe(g.id);
    const rows = [{ data: { refs: [b] } }, { data: { refs: [] } }];
    expect(proposalsWithGroup(rows, g.id)).toHaveLength(1);
  });
  it('gives each group its own title or the general one, shared by groups in a row', () => {
    const gen = { en: 'References', ar: 'المراجع' };
    const s = refSections([
      { titleMode: 'own', title: 'Digital Printing', items: ['p1'] },
      { titleMode: 'general', items: ['d1'] },
      { titleMode: 'own', title: '', items: ['v1'] }, // no title: falls back to general, continues the heading
      { titleMode: 'general', items: ['gone'] }, // nothing to show: left out
      { titleMode: 'own', title: 'Signage', items: ['p1'] },
      { titleMode: 'general', items: ['p1'] },
    ], gen, (id: string) => LIB.find(m => m.id === id));
    expect(s.map(x => x.heading && x.heading.en)).toEqual(['Digital Printing', 'References', null, 'Signage', 'References']);
  });
  it('keeps small copies of the items so new uploads show before publishing', () => {
    const blocks = [{ items: [{ media: 'd1' }] }];
    const copies = libCopies(LIB, blocks);
    expect(copies.map((m: Any) => m.id)).toEqual(['d1', 'p1']); // the PDF and its cover picture
    expect(copies[0]).not.toHaveProperty('category');
    expect(withCopies([LIB[0]], copies).map((m: Any) => m.id)).toEqual(['p1', 'd1']);
    // removed from the Library later: the old copy stays; items no longer used are dropped
    const kept = refreshCopies([], blocks, [...copies, { id: 'zz', kind: 'image' }]);
    expect(kept.map((m: Any) => m.id)).toEqual(['d1', 'p1']);
  });
  it('saves groups with the studio kit', () => {
    expect(normalizeKit({}).refGroups).toEqual([]);
    const k = normalizeKit({ refGroups: [{ id: 'g', name: 'A', items: ['p1', { link: 'nope' }], archived: true }] });
    expect(k.refGroups[0]).toMatchObject({ id: 'g', name: 'A', items: [{ media: 'p1' }], archived: true });
  });
});

describe('financial proposal', () => {
  it('only keeps https links and makes hard-to-guess names', () => {
    expect(normalizeFinancial({ url: 'http://x/a.pdf' }).url).toBe('');
    expect(normalizeFinancial(null)).toMatchObject({ url: '', header: true });
    let n = 0; const name = financialFileName('acme-k7p2', () => (n++ % 7) / 7);
    expect(name).toMatch(/^acme-k7p2-financial-[a-z2-9]{10}$/);
  });
});

describe('proposal site with references and a financial PDF', () => {
  const cfg: Any = normalize(null);
  const data: Any = {
    client: { name: 'Acme' }, services: [{ page: 'packaging' }],
    words: { refs: { en: 'Our work', ar: 'أعمالنا' } },
    refs: [{ titleMode: 'own', title: { en: 'Signage', ar: 'اللافتات' }, items: [{ media: 'd1' }, { link: 'https://vimeo.com/123456' }] }, { titleMode: 'general', items: [{ media: 'p1' }] }],
    lib: libCopies(LIB, [{ items: [{ media: 'd1' }, { media: 'p1' }] }]),
    financial: { url: 'https://cdn.example/acme-financial.pdf', bytes: 420000, pages: 3, note: 'Valid 30 days' },
  };
  it('adds reference sections, the financial band and the header link', () => {
    const site: Any = buildProposalSite(cfg, data, 'acme-k7p2');
    const secs = site.pages[0].sections;
    const refs = secs.filter((s: Any) => s.type === 'forRefs');
    expect(refs.map((s: Any) => s.title.en)).toEqual(['Signage', 'Our work']);
    expect(refs[0].anchor).toBe('references');
    expect(site.media.some((m: Any) => m.id === 'd1')).toBe(true); // from the proposal's copies
    const money = secs.find((s: Any) => s.type === 'forMoney');
    expect(money).toMatchObject({ url: 'https://cdn.example/acme-financial.pdf', title: { en: 'Financial proposal', ar: 'العرض المالي' }, meta: { en: 'PDF · 3 pages · 410 KB' } });
    const order = secs.map((s: Any) => s.type);
    expect(order.indexOf('forRefs')).toBeGreaterThan(order.indexOf('division'));
    expect(order.indexOf('forMoney')).toBeGreaterThan(order.lastIndexOf('forRefs'));
    expect(site.__proposal.financial).toMatchObject({ url: 'https://cdn.example/acme-financial.pdf' });
    expect(buildProposalSite(cfg, { ...data, financial: { ...data.financial, header: false } }, 'x').__proposal.financial).toBeNull();
    expect(buildProposalSite(cfg, { client: { name: 'B' } }, 'x').pages[0].sections.some((s: Any) => s.type === 'forMoney' || s.type === 'forRefs')).toBe(false);
  });
  it('lists references and the financial PDF in the printable version', () => {
    const p: Any = proposalPrint(cfg, data, 'ar');
    expect(p.refs[0]).toMatchObject({ heading: 'اللافتات' });
    expect(p.refs[0].items.map((x: Any) => x.kind)).toEqual(['pdf', 'link']);
    expect(p.refs[0].items[0].meta).toContain('12 صفحة');
    expect(p.financial).toMatchObject({ title: 'العرض المالي', note: 'Valid 30 days', url: 'https://cdn.example/acme-financial.pdf' });
  });
  it('counts references as uses of a library item, and freezes them', () => {
    expect(proposalsUsing([{ data }], { media: 'd1' })).toHaveLength(1);
    expect(normalizeProposal(data).refs).toHaveLength(2);
    const lib = { ...cfg, media: [...cfg.media, ...LIB] };
    expect(freezeSnapshot(lib, data).media.map((m: Any) => m.id)).toContain('d1');
  });
});

describe('a saved group without a title', () => {
  it('uses the general title in the proposal', () => {
    const g: Any = { id: 'g', name: 'Digital Media References', title: { en: '', ar: '' }, items: ['p1'] };
    expect(blockFromGroup(g)).toMatchObject({ titleMode: 'general', title: { en: '', ar: '' } });
    expect(blockDiffers(blockFromGroup(g), g)).toBe(false);
  });
});
