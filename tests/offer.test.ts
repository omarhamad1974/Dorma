import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { normalizeOffer, offerTotals, fmtMoney, fmtQty, validUntil, offerExpired, offerFromKit, nextNumber, normalizeOfferKit, offerView, offerMedia, newLine } from '../src/studio/offer';
import { buildProposalSite, normalizeProposal, proposalPrint, proposalsUsing, longDate, proposalTitle } from '../src/studio/proposals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const lines = [
  { id: 'a', media: ['p1', 'p2'], desc: { en: 'Roll-up banner\n85 x 200 cm', ar: 'رول أب' }, qty: 3, unit: 1250 },
  { id: 'b', media: [], desc: { en: 'Flyers A5', ar: '' }, qty: 2.5, unit: 0.1 },
  { id: 'c', media: [], desc: { en: 'Booth', ar: '' }, qty: 1, unit: 10000.335 },
];

describe('price offer maths', () => {
  it('adds line totals, VAT at 14% and the total in whole cents', () => {
    const t = offerTotals({ on: true, lines });
    expect(t.lines.map((l: Any) => l.total)).toEqual([3750, 0.25, 10000.34]);
    expect(t.subtotal).toBe(13750.59);
    expect(t.vat).toBe(1925.08);
    expect(t.total).toBe(15675.67);
    expect(t.rate).toBe(14);
  });
  it('uses another VAT rate, or none', () => {
    expect(offerTotals({ lines, vat: 5 }).vat).toBe(687.53);
    const off = offerTotals({ lines, vatOn: false });
    expect(off.vat).toBe(0); expect(off.total).toBe(13750.59);
  });
  it('never goes negative and survives bad input', () => {
    const o = normalizeOffer({ lines: [{ qty: -2, unit: 'abc' }, null, 'x'], vat: 500, validDays: -3 });
    expect(o.lines).toHaveLength(1);
    expect(o.lines[0]).toMatchObject({ qty: 0, unit: 0 });
    expect(o.vat).toBe(100); expect(o.validDays).toBe(0);
    expect(normalizeOffer(null)).toMatchObject({ on: false, vat: 14, validDays: 30, vatOn: true, currency: { en: 'EGP', ar: 'ج.م' } });
  });
  it('formats money and quantities', () => {
    expect(fmtMoney(1234567.5)).toBe('1,234,567.50');
    expect(fmtMoney(0.1 + 0.2)).toBe('0.30');
    expect(fmtQty(2.5)).toBe('2.5'); expect(fmtQty(1000)).toBe('1,000');
  });
});

describe('date and validity', () => {
  it('works out the valid-until date', () => {
    expect(validUntil('2026-12-01', 30)).toBe('2026-12-31');
    expect(validUntil('2026-12-15', 30)).toBe('2027-01-14');
    expect(validUntil('2026-12-01', 0)).toBe('');
    expect(validUntil('', 30)).toBe('');
    expect(offerExpired('2026-12-01', 30, '2026-12-31')).toBe(false);
    expect(offerExpired('2026-12-01', 30, '2027-01-01')).toBe(true);
  });
});

describe('saved defaults and presets', () => {
  const kit = { currency: { en: 'USD', ar: 'دولار' }, vat: 10, validDays: 15, prefix: 'Q-', next: 7,
    terms: [{ id: 't1', name: 'Half', body: { en: '50% advance', ar: '٥٠٪ مقدماً' } }], defaultTerms: 't1', notes: [], defaultNotes: 'gone' };
  it('starts a new offer from the defaults with one empty line and no made-up prices', () => {
    const o = offerFromKit(kit);
    expect(o).toMatchObject({ on: true, vat: 10, validDays: 15, currency: { en: 'USD' }, terms: { en: '50% advance' }, notes: { en: '' } });
    expect(o.lines).toHaveLength(1); expect(o.lines[0]).toMatchObject({ qty: 1, unit: 0 });
    expect(normalizeOfferKit(kit).defaultNotes).toBe('');
    expect(normalizeOfferKit(null)).toMatchObject({ terms: [], notes: [], vat: 14 });
  });
  it('numbers offers when a prefix is set', () => {
    expect(nextNumber(kit, 2026)).toBe('Q-2026-007');
    expect(nextNumber({}, 2026)).toBe('');
  });
});

describe('what the client sees', () => {
  const price = { on: true, lines, number: 'Q-2026-007', terms: { en: 'Pay 50% now', ar: 'ادفع ٥٠٪' }, notes: { en: '', ar: '' } };
  it('builds the table, totals and validity in each language', () => {
    const en: Any = offerView(price, { date: '2026-12-01', lang: 'en', longDate });
    expect(en.title).toBe('Price offer');
    expect(en.rows).toHaveLength(3);
    expect(en.rows[0]).toMatchObject({ n: 1, qty: '3', unit: '1,250.00', total: '3,750.00', desc: 'Roll-up banner\n85 x 200 cm' });
    expect(en.totals.map((t: Any) => t.label)).toEqual(['Total before VAT', 'VAT 14%', 'Total including VAT']);
    expect(en.totals[2].value).toBe('15,675.67 EGP');
    expect(en.meta.map((m: Any) => m.value)).toEqual(['Q-2026-007', '1 December 2026', '31 December 2026 (Valid for 30 days)']);
    expect(en.notes).toBe('');
    const ar: Any = offerView(price, { date: '2026-12-01', lang: 'ar', longDate });
    expect(ar.dir).toBe('rtl');
    expect(ar.rows[1].desc).toBe('Flyers A5'); // falls back to English
    expect(ar.totals[2]).toMatchObject({ label: 'الإجمالي شامل الضريبة', value: '15,675.67 ج.م' });
    expect(ar.terms).toBe('ادفع ٥٠٪');
    expect(offerView({ ...price, on: false })).toBeNull();
    expect(offerMedia(price)).toEqual(['p1', 'p2']);
    expect(newLine().id).toMatch(/^ln-/);
  });
  it('puts the table on the presentation, first for an offer, and in the printable version', () => {
    const cfg: Any = normalize({});
    const offer = { kind: 'offer', client: { name: { en: 'Acme', ar: '' } }, date: '2026-12-01', price };
    const site: Any = buildProposalSite(cfg, offer, 'acme-k7p2');
    const ids = site.pages[0].sections.map((s: Any) => s.id);
    expect(ids).toContain('pr-price');
    expect(ids.indexOf('pr-price')).toBeLessThan(Math.max(0, ids.indexOf('pr-cta')) || 99);
    expect(proposalTitle(normalizeProposal(offer)).en).toBe('Our price offer for you');
    const pr: Any = proposalPrint(cfg, offer, 'en');
    expect(pr.price.rows).toHaveLength(3);
    expect(pr.kind).toBe('offer');
    expect(proposalsUsing([{ data: offer }], { media: 'p2' })).toHaveLength(1);
    const none: Any = buildProposalSite(cfg, { client: { name: { en: 'B' } } }, 'b-1234');
    expect(none.pages[0].sections.some((s: Any) => s.type === 'forPrice')).toBe(false);
  });
});
