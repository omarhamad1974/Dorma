import { describe, it, expect } from 'vitest';
import { formPlaces, formKind, quickKind, applyQuick, formModal, placeLabel } from '../src/studio/ctaquick';
import { siteContacts, contactHref, contactStatus, siteTarget } from '../src/studio/contact';
import { TEMPLATES as BLOCK_TEMPLATES } from '../src/studio/blocks';

const cfg = (): any => ({
  site: { contact: { phone: '', whatsapp: '', email: '' }, quoteEmail: 'hello@dorma.test' },
  bottomBar: { items: [{ action: { type: 'call', target: '+20 100 655 2252' } }, { action: { type: 'whatsapp', target: '+201006552255' } }] },
  waButton: { number: '' },
  modals: [
    { id: 'md-quote', name: 'Request a Quote', type: 5, sections: [{ id: 's1', type: 'quote', form: 'quote' }] },
    { id: 'md-gal', name: 'Gallery', type: 2 },
    { id: 'md-hid', name: 'Hidden form', type: 5, sections: [{ id: 's2', type: 'contact', hidden: true }] }
  ],
  pages: [
    { id: 'contact', title: { en: 'Contact', ar: 'تواصل' }, sections: [{ id: 'h', type: 'hero' }, { id: 'c', type: 'quote', form: 'contact', anchor: 'write' }] },
    { id: 'home', title: 'Home', sections: [{ id: 'h', type: 'hero' }] }
  ]
});

describe('site contact numbers', () => {
  it('falls back to the bottom menu and forms email when nothing is typed', () => {
    expect(siteContacts(cfg())).toEqual({ phone: '+20 100 655 2252', whatsapp: '+201006552255', email: 'hello@dorma.test' });
  });
  it('typed site numbers win, WhatsApp falls back to the phone', () => {
    const c = cfg(); c.site.contact = { phone: '+971 50 111 2222', whatsapp: '', email: 'a@b.co' }; c.bottomBar.items = [];
    expect(siteContacts(c)).toEqual({ phone: '+971 50 111 2222', whatsapp: '+971 50 111 2222', email: 'a@b.co' });
  });
  it('an empty button uses the site number; its own number wins', () => {
    const c = cfg();
    expect(contactHref({ type: 'call', target: '' }, c)).toBe('tel:+201006552252');
    expect(contactHref({ type: 'whatsapp', target: '', message: 'Hi' }, c)).toBe('https://wa.me/201006552255?text=Hi');
    expect(contactHref({ type: 'call', target: '+44 20 7946 0000' }, c)).toBe('tel:+442079460000');
    expect(contactHref({ type: 'call', target: '' })).toBe(''); // without cfg: old behaviour
    expect(siteTarget(c, 'email')).toBe('hello@dorma.test');
  });
  it('health status: empty is fine when the site has a number', () => {
    expect(contactStatus({ type: 'call', target: '' }, cfg())[0]).toBe('ok');
    const bare = { site: {} };
    expect(contactStatus({ type: 'call', target: '' }, bare)[0]).toBe('empty');
  });
});

describe('quick button choices', () => {
  it('lists only shown pop-ups and pages with a form', () => {
    const p = formPlaces(cfg());
    expect(p.map(x => x.type + ':' + x.target)).toEqual(['modal:md-quote', 'page:contact']);
    expect(p[1]).toMatchObject({ section: 'write', form: 'contact', name: 'Contact' });
    expect(placeLabel(p[0])).toBe('Request a Quote · pop-up · quote form');
    expect(formKind({ type: 'hero' })).toBe('');
  });
  it('knows which quick choice a button is', () => {
    const c = cfg();
    expect(quickKind({ type: 'modal', target: 'md-quote' }, c)).toBe('form');
    expect(quickKind({ type: 'modal', target: 'md-gal' }, c)).toBe('');
    expect(quickKind({ type: 'whatsapp', target: '' }, c)).toBe('whatsapp');
  });
  it('sets the action in place', () => {
    const a: any = { type: 'url', target: 'https://x.test', section: 'old' };
    applyQuick(a, 'form', formPlaces(cfg())[1]);
    expect(a).toEqual({ type: 'page', target: 'contact', section: 'write' });
    applyQuick(a, 'whatsapp');
    expect(a).toEqual({ type: 'whatsapp', target: '' });
    a.message = 'Hello'; applyQuick(a, 'whatsapp');
    expect(a.message).toBe('Hello');
    applyQuick(a, 'call');
    expect(a).toEqual({ type: 'call', target: '' });
  });
  it('makes a new form pop-up', () => {
    let n = 0; const m = formModal('contact', (p: string) => p + (++n), (t: string) => ({ anchor: t }));
    expect(m.type).toBe(5); expect(m.sections[0].type).toBe('contact'); expect(m.title.ar).toBeTruthy();
  });
  it('the gallery has WhatsApp, Call and three-ways blocks that use the site numbers', () => {
    const ids = ['cta-whatsapp', 'cta-call', 'cta-three'];
    const got = (BLOCK_TEMPLATES as any[]).filter(b => ids.includes(b.id));
    expect(got.length).toBe(3);
    const wa = got.find(b => b.id === 'cta-whatsapp').make();
    expect(wa.button.action).toMatchObject({ type: 'whatsapp', target: '' });
  });
});
