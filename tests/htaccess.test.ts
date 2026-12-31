import { describe, expect, it } from 'vitest';
import { hostsFor, rootHtaccess, assetsHtaccess } from '../src/studio/htaccess';

describe('htaccess for own hosting', () => {
  it('reads the address', () => {
    expect(hostsFor('https://dorma-adv.com/')).toEqual({ host: 'dorma-adv.com', bare: 'dorma-adv.com', www: 'www.dorma-adv.com' });
    expect(hostsFor('https://WWW.Acme.com/shop/')).toEqual({ host: 'www.acme.com', bare: 'acme.com', www: 'www.acme.com' });
    expect(hostsFor('ftp://acme.com')).toBeNull();
    expect(hostsFor('not a url')).toBeNull();
    expect(() => rootHtaccess('')).toThrow();
  });
  it('sends www to the bare address and http to https, only for these two names', () => {
    const t = rootHtaccess('https://dorma-adv.com/');
    expect(t).toContain('RewriteCond %{HTTP_HOST} ^www\\.dorma-adv\\.com$ [NC]');
    expect(t).toContain('RewriteCond %{HTTP_HOST} ^dorma-adv\\.com$ [NC]');
    expect(t).toContain('RewriteRule ^ https://dorma-adv.com%{REQUEST_URI} [L,R=301]');
    expect(t).toContain('RewriteRule ^\\.well-known/ - [L]');
    expect(t.indexOf('.well-known')).toBeLessThan(t.indexOf('R=301'));
  });
  it('sends the bare address to www when www was typed', () => {
    const t = rootHtaccess('https://www.acme.com/');
    expect(t).toContain('RewriteCond %{HTTP_HOST} ^acme\\.com$ [NC]');
    expect(t).toContain('https://www.acme.com%{REQUEST_URI}');
  });
  it('keeps pages fresh and the build files for a year, every rule guarded', () => {
    const t = rootHtaccess('https://dorma-adv.com/');
    expect(t).toMatch(/html\|json\|xml\|txt[\s\S]*no-cache/);
    expect(assetsHtaccess()).toContain('max-age=31536000, immutable');
    const opens = (t.match(/<IfModule/g) || []).length, closes = (t.match(/<\/IfModule>/g) || []).length;
    expect(opens).toBe(3); expect(closes).toBe(3);
    expect(t).not.toMatch(/^Options/m);
  });
});
