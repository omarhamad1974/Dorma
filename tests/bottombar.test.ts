import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS modules
import { phoneDigits, phoneOk, emailOk, telHref, waHref, mailHref, contactHref, contactStatus } from '../src/studio/contact.js';
// @ts-ignore
import { barFor, barItems, barShows, activeIndex, barHeight, barProblems, itemWorks, BAR_LIMIT, BAR_STARTERS } from '../src/studio/bottombar.js';
// @ts-ignore
import { normalize } from '../src/studio/data.js';
// @ts-ignore
import { runHealth } from '../src/studio/health.js';

describe('contact links', () => {
  it('cleans phone numbers', () => {
    expect(phoneDigits('+971 (4) 123-4567')).toBe('+97141234567');
    expect(phoneDigits('00971 50 1')).toBe('+971501');
    expect(phoneOk('123')).toBe(false); expect(phoneOk('050 123 4567')).toBe(true);
  });
  it('builds tel, WhatsApp and mailto links', () => {
    expect(telHref('+971 50 123 4567')).toBe('tel:+971501234567');
    expect(waHref('+971 50 123 4567', 'Hello Dorma')).toBe('https://wa.me/971501234567?text=Hello%20Dorma');
    expect(waHref('12')).toBe('');
    expect(mailHref('info@dorma.ae', 'Quote')).toBe('mailto:info@dorma.ae?subject=Quote');
    expect(mailHref('not an email')).toBe('');
    expect(emailOk('a@b.co')).toBe(true);
    expect(contactHref({ type: 'call', target: '+97150 1234567' })).toBe('tel:+971501234567');
    expect(contactHref({ type: 'page', target: 'x' })).toBe('');
  });
  it('says what is wrong', () => {
    expect(contactStatus({ type: 'call', target: '' })[0]).toBe('empty');
    expect(contactStatus({ type: 'email', target: 'x@' })[0]).toBe('warn');
    expect(contactStatus({ type: 'whatsapp', target: '+971501234567' })[0]).toBe('ok');
  });
});

const cfg = (bar: any) => ({ pages: [{ id: 'home', title: 'Home' }, { id: 'about', title: 'About' }], modals: [{ id: 'md-quote', name: 'Quote' }], posts: [], bottomBar: bar });

describe('bottom bar rules', () => {
  it('is on in a fresh site with Call and WhatsApp, but hidden until a number is typed', () => {
    expect(barFor({}).show).toBe(false);
    const n = normalize({});
    expect(n.bottomBar.show).toBe(true);
    expect(n.bottomBar.items.length).toBe(5);
    expect(n.bottomBar.items[0].action.type).toBe('call');
    expect(n.bottomBar.items[2].action.type).toBe('whatsapp');
    expect(n.bottomBar.items[2].highlight).toBe(true);
    expect(n.icons.some((i: any) => i.id === 'i-news')).toBe(true);
    const items = barItems(n).map((it: any) => it.action.type);
    expect(items).not.toContain('call'); expect(items).not.toContain('whatsapp');
    n.bottomBar.items[0].action.target = '+20 100 000 0000'; n.bottomBar.items[2].action.target = '+20 100 000 0001';
    expect(barItems(n).map((it: any) => it.action.type)).toEqual(expect.arrayContaining(['call', 'whatsapp']));
    expect(n.icons.some((i: any) => i.id === 'i-whatsapp')).toBe(true);
  });
  it('adds its icons to older saves once', () => {
    const old = normalize({ icons: [{ id: 'i-x', label: 'X', svg: '<svg/>' }] });
    expect(old.icons.some((i: any) => i.id === 'i-home')).toBe(true);
    const later = normalize({ icons: [{ id: 'i-x', label: 'X', svg: '<svg/>' }], bottomBar: { show: true, items: [] } });
    expect(later.icons.some((i: any) => i.id === 'i-home')).toBe(false); // deleted on purpose after the bar existed: not added back
  });
  it('shows only working, visible buttons, at most the limit', () => {
    const items = [
      { label: 'Home', action: { type: 'page', target: 'home' } },
      { label: 'Gone', action: { type: 'page', target: 'nope' } },
      { label: 'Call', action: { type: 'call', target: '' } },
      { label: 'Hidden', hidden: true, action: { type: 'top', target: '' } },
      { label: 'Menu', action: { type: 'menu', target: '' } },
      ...Array.from({ length: 8 }, () => ({ label: 'Top', action: { type: 'top', target: '' } }))];
    const c = cfg({ show: true, items });
    const shown = barItems(c);
    expect(shown.length).toBe(BAR_LIMIT);
    expect(shown[0].label).toBe('Home'); expect(shown[1].label).toBe('Menu');
    expect(itemWorks(c, { type: 'modal', target: 'md-quote' })).toBe(true);
    expect(itemWorks(c, { type: 'url', target: 'http://x' })).toBe(false);
  });
  it('knows where it shows', () => {
    const c = cfg({ show: true, hideOnPages: ['about'], items: [{ label: 'Home', action: { type: 'page', target: 'home' } }] });
    expect(barShows(c, { id: 'home' })).toBe(true);
    expect(barShows(c, { id: 'about' })).toBe(false);
    expect(barShows(c, { id: 'home' }, { proposal: true })).toBe(false);
    expect(barShows({ ...c, bottomBar: { ...c.bottomBar, inPresentations: true } }, { id: 'home' }, { proposal: true })).toBe(true);
    expect(barShows({ ...c, bottomBar: { ...c.bottomBar, show: false } }, { id: 'home' })).toBe(false);
  });
  it('marks the current page and sizes itself', () => {
    const items = [{ action: { type: 'modal', target: 'md-quote' } }, { action: { type: 'page', target: 'about' } }, { action: { type: 'page', target: 'about', section: 'x' } }];
    expect(activeIndex(items, 'about')).toBe(1);
    expect(activeIndex(items, 'home')).toBe(-1);
    expect(barHeight({ iconSize: 22, labelSize: 11, labels: 'below', look: 'bar' })).toBeGreaterThan(barHeight({ iconSize: 22, labels: 'none', look: 'bar' }));
  });
  it('lists problems in plain words', () => {
    const c = cfg({ show: true, items: [{ label: { en: 'Call' }, action: { type: 'call', target: '' } }, { label: 'A', highlight: true, action: { type: 'top' } }, { label: 'B', highlight: true, action: { type: 'top' } }] });
    const p = barProblems(c).join(' | ');
    expect(p).toContain('Button 1 (Call) does nothing yet');
    expect(p).toContain('More than one button stands out');
    expect(barProblems(cfg({ show: true, items: [] }))[0]).toContain('Add at least one button');
  });
  it('starter sets point at the home page', () => {
    BAR_STARTERS.forEach(([, , make]: any) => expect(make('home').length).toBeGreaterThan(2));
    expect((BAR_STARTERS[0][2] as any)('start')[1].action.target).toBe('start');
  });
});

describe('health check of the bar', () => {
  it('only checks the bar when it is on, and flags empty numbers', () => {
    const base = normalize({}); base.bottomBar.show = false;
    const off = runHealth(base).issues.filter((i: any) => /Phone bottom menu/.test(i.where || ''));
    expect(off.length).toBe(0);
    base.bottomBar.show = true;
    const on = runHealth(base).issues.filter((i: any) => /Phone bottom menu/.test(i.where || ''));
    expect(on.some((i: any) => /has no number/.test(i.title))).toBe(true);
  });
});
