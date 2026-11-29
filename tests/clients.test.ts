import { describe, it, expect } from 'vitest';
import { normalizeClient, newClient, clientName, usernameFrom, usernameOk, clientLoginMessage, loginState } from '../src/studio/clients.js';
import { normalizeProposal } from '../src/studio/proposals.js';

describe('clients', () => {
  it('normalizes anything into a usable row', () => {
    const r = normalizeClient({ id: 'a', kind: 'x', status: 'nope', name: 'Acme', data: { name: { ar: 'أكمي' }, uses: ['p1', 'p1', 3], contact: { email: 'a@b.co', evil: 1 } } });
    expect(r.kind).toBe('lead'); expect(r.status).toBe('active');
    expect(r.data.uses).toEqual(['p1']); expect(r.data.contact.email).toBe('a@b.co'); expect(r.data.contact.evil).toBeUndefined();
    expect(r.data.logo).toEqual({ id: '', src: '', bg: 'white' });
    expect(clientName(r, 'ar')).toBe('أكمي'); expect(clientName(r)).toBe('Acme');
    expect(newClient('z').status).toBe('talking'); expect(newClient('z', 'client').status).toBe('active');
  });
  it('makes a valid, unique username from a name', () => {
    expect(usernameFrom('Acme Trading Co.')).toBe('acme-trading');
    expect(usernameFrom('Acme Trading', ['acme-trading'])).toBe('acme-trading-2');
    expect(usernameFrom('شركة')).toBe('client');
    expect(usernameFrom('Café Nour')).toBe('cafe-nour');
    for (const n of ['A', 'Acme Trading Co.', 'Ünïcödé Group Holdings International', '***']) expect(usernameOk(usernameFrom(n))).toBe(true);
    expect(usernameOk('Ab')).toBe(false); expect(usernameOk('-abc')).toBe(false); expect(usernameOk('abc def')).toBe(false);
  });
  it('writes the sign-in message with the #client link', () => {
    const m = clientLoginMessage({ url: 'https://x.io/Dorma/#admin', username: 'acme', password: 'abcd-2345-efgh', name: 'Rami' });
    expect(m).toContain('https://x.io/Dorma/#client'); expect(m).toContain('abcd-2345-efgh'); expect(m).toContain('اسم المستخدم: acme');
    expect(clientLoginMessage({ url: 'u', username: 'a', password: 'p', lang: 'en' })).not.toContain('مرحباً');
  });
  it('describes a login', () => {
    const now = Date.parse('2026-12-01T10:00:00Z');
    expect(loginState({ disabled: true }, now)).toBe('Turned off');
    expect(loginState({ disabled: false, locked_until: '2026-12-01T10:10:00Z' }, now)).toMatch(/Paused/);
    expect(loginState({ disabled: false, last_login: null }, now)).toBe('Never signed in');
  });
  it('presentations keep a known kind', () => {
    expect(normalizeProposal({ kind: 'offer' }).kind).toBe('offer');
    expect(normalizeProposal({ kind: 'bogus' }).kind).toBe('proposal');
    expect(normalizeProposal(null).kind).toBe('proposal');
  });
});
