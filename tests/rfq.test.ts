import { describe, it, expect } from 'vitest';
import { normalizeRfq, newRfq, copyRfq, rfqKit, rfqNumber, lineTotal, answerTotal, money, safeFileName, filePath, cleanFile, isImage, rfqLink, rfqMessage, rfqState, rfqAnswer } from '../src/studio/rfq.js';
import { AREA_IDS, keyArea, configAreas, PANEL_AREA } from '../src/studio/roles.js';

describe('price requests', () => {
  it('fills in a new request from the settings', () => {
    const r = newRfq('x', { currency: 'USD', receiver: 'u1', note: 'Hi' }, '2026-12-05');
    expect(r.status).toBe('draft');
    expect(r.assignee).toBe('u1');
    expect(r.data.date).toBe('2026-12-05');
    expect(r.data.currency).toBe('USD');
    expect(r.data.note).toBe('Hi');
    expect(r.data.items).toHaveLength(1);
  });
  it('cleans odd data', () => {
    const r = normalizeRfq({ status: 'weird', data: { items: [{ id: 'a', desc: 'Roll-up', qty: '10', files: [{ url: 'javascript:alert(1)' }, { path: 'x/brief/a.pdf', name: 'a.pdf' }] }], client: { logoBg: 'x' } } });
    expect(r.status).toBe('draft');
    expect(r.data.items[0].qty).toBe(10);
    expect(r.data.items[0].files).toEqual([{ path: 'x/brief/a.pdf', name: 'a.pdf', type: '', size: 0 }]);
    expect(r.data.client.logoBg).toBe('white');
    expect(normalizeRfq({ data: { items: [{ qty: '' }] } }).data.items[0].qty).toBe('');
  });
  it('copies without the answer', () => {
    const r = normalizeRfq({ id: 'a', status: 'answered', assignee: 'u', data: { brief: 'b', due: '2026-12-09', items: [{ id: 'i', desc: 'd' }] }, answer: { lines: { i: { price: 4 } } } });
    const c = copyRfq(r, 'b', '2026-12-10');
    expect(c.id).toBe('b'); expect(c.status).toBe('draft'); expect(c.data.brief).toBe('b'); expect(c.data.due).toBe(''); expect(c.data.date).toBe('2026-12-10');
    expect(c.answer.lines).toEqual({});
  });
  it('numbers and totals', () => {
    expect(rfqNumber(7, 'RFQ-')).toBe('RFQ-0007');
    expect(rfqNumber(0)).toBe('');
    expect(lineTotal(3, 0.1)).toBe(0.3);
    expect(lineTotal('', 5)).toBe(null);
    const d = { items: [{ id: 'a', qty: 10 }, { id: 'b', qty: '' }, { id: 'c', qty: 2 }] };
    expect(answerTotal(d, { lines: { a: { price: 1.5 }, b: { price: 100 }, c: { price: null } } })).toEqual({ total: 115, priced: 2, items: 3 });
    expect(money(1234.5, 'EGP')).toBe('1,234.50 EGP');
    expect((rfqAnswer({ lines: { a: { price: '12,000' } } }).lines as Record<string, { price: number }>).a.price).toBe(12000);
  });
  it('makes safe file paths', () => {
    expect(safeFileName('Roll up (final) v2.PDF')).toBe('roll-up-final-v2.pdf');
    expect(safeFileName('صورة.jpg')).toBe('file.jpg');
    expect(filePath('id1', 'reply', 'A b.png', () => 0)).toBe('id1/reply/000000-a-b.png');
    expect(filePath('id1', 'other', 'x', () => 0)).toMatch(/^id1\/brief\//);
    // the database accepts only <id>/reply/[A-Za-z0-9._-]{1,140}
    expect(/^id1\/reply\/[A-Za-z0-9._-]{1,140}$/.test(filePath('id1', 'reply', 'x'.repeat(300) + '.jpeg'))).toBe(true);
    expect(isImage({ name: 'a.HEIC' })).toBe(true);
    expect(isImage({ type: 'application/pdf', name: 'a.pdf' })).toBe(false);
    expect(cleanFile({})).toBe(null);
  });
  it('writes the message with the link', () => {
    const link = rfqLink('https://x.io/Dorma/#admin', 'abc');
    expect(link).toBe('https://x.io/Dorma/#rfq/abc');
    const en = rfqMessage({ link, name: 'Ahmed', client: 'Acme', number: 'RFQ-0001', due: '2026-12-09', lang: 'en' });
    expect(en).toContain('Hello Ahmed'); expect(en).toContain('Acme'); expect(en).toContain(link); expect(en).toContain('2026-12-09');
    const both = rfqMessage({ link, lang: 'both' });
    expect(both).toContain('مرحباً'); expect(both).toContain('Hello,');
    expect(rfqMessage({ link, name: 'Sam', lang: 'en', template: { en: 'Hi [name], [link]', ar: '' } })).toBe('Hi Sam, ' + link);
  });
  it('says where a request stands', () => {
    expect(rfqState({ status: 'draft' })).toBe('Draft');
    expect(rfqState({ status: 'answered', answer_seen: false })).toBe('Prices received · new');
    expect(rfqState({ status: 'sent', sent_at: '2026-12-01T00:00:00Z', opened_at: null }, Date.parse('2026-12-03T01:00:00Z'))).toBe('Sent, not opened yet · 2 days');
  });
  it('settings have defaults', () => {
    const k = rfqKit(null);
    expect(k.prefix).toBe('RFQ-'); expect(k.currency).toBe('EGP'); expect(k.uploads).toBe(true); expect(k.lang).toBe('both');
    expect(rfqKit({ prefix: '', uploads: false }).prefix).toBe('');
  });
  it('is its own team area', () => {
    expect(AREA_IDS).toContain('rfq');
    expect(keyArea('rfqKit')).toBe('rfq');
    expect(configAreas({ rfqKit: { prefix: 'A' } }, { rfqKit: { prefix: 'B' } })).toEqual(['rfq']);
    expect(PANEL_AREA.rfq).toBe('rfq'); expect(PANEL_AREA.rfqSet).toBe('rfq');
  });
});
