import { describe, it, expect } from 'vitest';
// @ts-ignore
import { readFileSync } from 'node:fs';

const html = readFileSync('public/404.html', 'utf8');
describe('404.html', () => {
  it('has English and Arabic, the Arabic right to left', () => {
    expect(html).toContain('We could not find that page'); expect(html).toContain('لم نجد هذه الصفحة'); expect(html).toMatch(/dir="rtl"[^>]*lang="ar"|lang="ar"[^>]*dir="rtl"/);
  });
  it('is not listed by search engines and loads nothing from outside', () => {
    expect(html).toMatch(/name="robots" content="noindex"/);
    expect(html).not.toMatch(/(src|href)="https?:\/\//);
    expect(html).not.toMatch(/url\(\s*['"]?https?:/);
  });
  it('finds the front door on a project site and on an own domain', () => {
    expect(html).toContain("/\\.github\\.io$/i.test(location.hostname)");
    expect(html).toContain("root = /\\.github\\.io$/i.test(location.hostname) && seg ? '/' + seg + '/' : '/'");
  });
  it('only takes six-digit colours from the published copy', () => { expect(html).toContain('/^#[0-9a-f]{6}$/i'); });
});
