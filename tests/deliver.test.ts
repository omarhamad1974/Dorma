import { describe, expect, it } from 'vitest';
import { idOk, idFrom, cleanUrl, cleanDir, secretName, releaseTag, zipUrl, runTitle, runIsFor, normalizePlan, normalizeTarget, siteOk, problems, loginProblem } from '../src/studio/deliver';
import { withSiteUrl, siteUrl, robotsTxt } from '../src/studio/seo';
import { normalize } from '../src/studio/data';

describe('client hosting', () => {
  it('makes safe target ids', () => {
    expect(idFrom('Acme Trading LLC')).toBe('acme-trading-llc');
    expect(idFrom('Acme', ['acme'])).toBe('acme-2');
    expect(idFrom('شركة')).toBe('client');
    expect(idFrom('2024 Expo')).toBe('client-2024-expo');
    expect(idOk('acme-2')).toBe(true);
    expect(idOk('2acme')).toBe(false);
    expect(idOk('a--b')).toBe(false);
    expect(idOk('Acme')).toBe(false);
  });
  it('cleans the client address', () => {
    expect(cleanUrl('acme.com')).toBe('https://acme.com/');
    expect(cleanUrl('https://WWW.Acme.com/site?x=1#y')).toBe('https://www.acme.com/site/');
    expect(cleanUrl('http://acme.com/a/b/')).toBe('http://acme.com/a/b/');
    expect(cleanUrl('ftp://acme.com')).toBe('');
    expect(cleanUrl('https://user:pw@acme.com')).toBe('');
    expect(cleanUrl('localhost')).toBe('');
    expect(cleanUrl('')).toBe('');
  });
  it('keeps server folders inside the login', () => {
    expect(cleanDir('')).toBe('.');
    expect(cleanDir('/public_html/')).toBe('public_html');
    expect(cleanDir('public_html/site')).toBe('public_html/site');
    expect(cleanDir('../etc')).toBe('');
    expect(cleanDir('a;rm -rf')).toBe('');
  });
  it('names the secret, release and run', () => {
    expect(secretName('acme-2')).toBe('DELIVER_ACME_2');
    expect(releaseTag('acme')).toBe('deliver-acme');
    expect(zipUrl('https://github.com/o/r', 'acme')).toBe('https://github.com/o/r/releases/download/deliver-acme/dorma-site-acme.zip');
    const t = runTitle('acme', 'https://acme.com/');
    expect(runIsFor({ display_title: t }, 'acme')).toBe(true);
    expect(runIsFor({ display_title: runTitle('acme-2', 'https://x.com/') }, 'acme')).toBe(false);
  });
  it('normalizes the plan and drops bad or repeated targets', () => {
    const p = normalizePlan({ targets: [{ id: 'acme', name: 'Acme', url: 'acme.com', method: 'sftp' }, { id: 'acme' }, { id: 'BAD' }, { id: 'zed', method: 'scp' }] });
    expect(p.targets.map((t: { id: string }) => t.id)).toEqual(['acme', 'zed']);
    expect(p.targets[0].url).toBe('https://acme.com/');
    expect(p.targets[1].method).toBe('zip');
    expect(normalizePlan(null)).toEqual({ targets: [] });
  });
  it('says what is missing', () => {
    const t = normalizePlan({ targets: [{ id: 'a1', method: 'ftp' }] }).targets[0];
    expect(problems(t, false)).toHaveLength(2);
    expect(problems({ ...t, url: 'https://a.com/', method: 'zip' }, false)).toEqual([]);
    expect(loginProblem({ method: 'sftp', host: 'ftp.acme.com', user: 'me', password: 'x', dir: 'public_html' })).toBe('');
    expect(loginProblem({ method: 'sftp', host: 'sftp://acme.com', user: 'me', password: 'x' })).not.toBe('');
    expect(loginProblem({ method: 'ftp', host: 'acme.com', user: 'me', password: 'x', port: 99999 })).not.toBe('');
    expect(loginProblem({ method: 'zip' })).not.toBe('');
  });
  it('builds for another address', () => {
    const c = normalize(null);
    const d = withSiteUrl(c, 'https://acme.com/');
    expect(siteUrl(d)).toBe('https://acme.com/');
    expect(robotsTxt(d)).toContain('https://acme.com/sitemap.xml');
    expect(siteUrl(c)).not.toBe('https://acme.com/');
    expect(withSiteUrl(c, '')).toBe(c);
  });
});

describe('client hosting: which site', () => {
  it('keeps a valid site name and drops a bad one (empty = Dorma)', () => {
    expect(normalizeTarget({ id: 'acme', site: 'cafe' }).site).toBe('cafe');
    expect(normalizeTarget({ id: 'acme', site: 'dorma' }).site).toBe('');
    expect(normalizeTarget({ id: 'acme', site: '../x' }).site).toBe('');
    expect(normalizeTarget({ id: 'acme' }).site).toBe('');
    expect(siteOk('my-cafe')).toBe(true);
    expect(siteOk('admin')).toBe(false);
  });
});
