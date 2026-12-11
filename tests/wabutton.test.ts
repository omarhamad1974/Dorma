import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS modules
import { waFor, waNumber, waLink, waShows, waSide, waBarMode, waSize, waText, waProblems, WA_DEFAULTS } from '../src/studio/wabutton.js';
// @ts-ignore
import { normalize } from '../src/studio/data.js';

const base = (wa: any, bar: any = {}) => ({ pages: [{ id: 'home' }, { id: 'about' }], modals: [], posts: [], waButton: wa, bottomBar: bar });
const barWithWa = (n = '+971 50 111 2222') => ({ show: true, items: [{ label: 'WhatsApp', action: { type: 'whatsapp', target: n } }] });

describe('floating WhatsApp button', () => {
  it('is off by default and in a fresh or older save', () => {
    expect(waFor({}).show).toBe(false);
    const n = normalize({});
    expect(n.waButton.show).toBe(false);
    expect(n.waButton.bg).toBe('#25D366');
    expect(normalize({ site: {} }).waButton.side).toBe('end');
    expect(waShows(base({ number: '+971501234567' }), { id: 'home' })).toBe(false);
  });
  it('builds the link with the message in the visitor language', () => {
    const c = base({ show: true, number: '+971 50 123 4567', message: { en: 'Hello Dorma', ar: 'مرحبا' } });
    expect(waLink(c, 'en')).toBe('https://wa.me/971501234567?text=Hello%20Dorma');
    expect(waLink(c, 'ar')).toBe('https://wa.me/971501234567?text=' + encodeURIComponent('مرحبا'));
    expect(waLink(base({ number: '+971501234567', message: { en: 'Hi', ar: '' } }), 'ar')).toContain('text=Hi');
    expect(waLink(base({ number: '+971501234567', message: 'Plain' }), 'en')).toContain('text=Plain'); // localized site copy
  });
  it('falls back to the bottom menu WhatsApp number', () => {
    const c = base({ show: true, number: '' }, barWithWa());
    expect(waNumber(c)).toBe('+971 50 111 2222');
    expect(waShows(c, { id: 'home' })).toBe(true);
    expect(waShows(base({ show: true, number: '' }), { id: 'home' })).toBe(false);
  });
  it('respects hidden pages and presentations', () => {
    const c = base({ show: true, number: '+971501234567', hideOnPages: ['about'] });
    expect(waShows(c, { id: 'about' })).toBe(false);
    expect(waShows(c, { id: 'home' }, { proposal: true })).toBe(false);
    expect(waShows({ ...c, waButton: { ...c.waButton, inPresentations: true } }, { id: 'home' }, { proposal: true })).toBe(true);
  });
  it('picks the corner for the reading direction', () => {
    expect(waSide({ side: 'end' }, 'ltr')).toBe('right');
    expect(waSide({ side: 'end' }, 'rtl')).toBe('left');
    expect(waSide({ side: 'start' }, 'rtl')).toBe('right');
    expect(waSide({ side: 'right' }, 'rtl')).toBe('right');
    expect(waSide({}, 'ltr')).toBe('right');
  });
  it('steps aside only when the bottom menu has its own WhatsApp button', () => {
    expect(waBarMode(base({ whenBar: 'auto' }, barWithWa()))).toBe('hide');
    expect(waBarMode(base({ whenBar: 'auto' }, { show: true, items: [{ action: { type: 'menu' } }] }))).toBe('above');
    expect(waBarMode(base({ whenBar: 'auto' }, { ...barWithWa(), show: false }))).toBe('above');
    expect(waBarMode(base({ whenBar: 'hide' }))).toBe('hide');
  });
  it('keeps the size sensible and reads text', () => {
    expect(waSize({ size: 10 })).toBe(40); expect(waSize({ size: 200 })).toBe(80); expect(waSize({})).toBe(WA_DEFAULTS.size);
    expect(waText({ en: '', ar: 'أهلا' }, 'en')).toBe('أهلا'); expect(waText('x', 'ar')).toBe('x');
  });
  it('says what to fix', () => {
    expect(waProblems(base({ show: true, number: '' }))[0]).toMatch(/Add your WhatsApp number/);
    expect(waProblems(base({ number: '12' }))[0]).toMatch(/too short/);
    expect(waProblems(base({ number: '0501234567' })).join(' ')).toMatch(/country code/);
    expect(waProblems(base({ number: '+971501234567', message: { en: 'Hi', ar: '' } })).join(' ')).toMatch(/no Arabic/);
    expect(waProblems(base({ number: '' }, barWithWa()))[0]).toMatch(/^Using the WhatsApp number/);
  });
});
