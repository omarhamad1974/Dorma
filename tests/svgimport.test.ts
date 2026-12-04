import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS module
import { prepareSvg, iconName, splitSprite, iconsFromFile, iconFromData, searchUrl, splitName, sameIcon, FREE_SETS } from '../src/studio/svgimport.js';

describe('prepareSvg', () => {
  it('keeps a line icon as a stroke icon in the theme colour', () => {
    const r = prepareSvg('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M3 12h18"/></svg>');
    expect(r.ok).toBe(true); expect(r.kind).toBe('line');
    expect(r.svg).toContain('<g fill="none" stroke="currentColor" stroke-linecap="round">');
    expect(r.svg).not.toContain('width="24"');
    expect(r.svg.startsWith('<svg viewBox="0 0 24 24">')).toBe(true);
  });
  it('wraps a solid icon so the site CSS (fill none) cannot hide it', () => {
    const r = prepareSvg('<svg viewBox="0 0 16 16"><path fill="#1877F2" d="M0 0h16v16z"/></svg>');
    expect(r.kind).toBe('solid');
    expect(r.svg).toContain('<g fill="currentColor" stroke="none">');
    expect(r.svg).toContain('fill="currentColor" d="M0 0h16v16z"');
  });
  it('keeps original colours when asked', () => {
    const r = prepareSvg('<svg viewBox="0 0 16 16"><path fill="#1877F2" d="M0 0h16v16z"/></svg>', { colours: 'keep' });
    expect(r.svg).toContain('fill="#1877F2"');
  });
  it('turns <style> classes and style attributes into attributes, and drops scripts and handlers', () => {
    const src = `<?xml version="1.0"?><!DOCTYPE svg><svg viewBox="0 0 10 10"><style>.a{fill:#f00}.b{stroke:#00f;stroke-width:2}</style><script>alert(1)</script>
      <path class="a" d="M0 0h1" onclick="x()"/><circle class="b" style="opacity:.5" cx="1" cy="1" r="1"/><a href="javascript:x"><path d="M1 1"/></a></svg>`;
    const r = prepareSvg(src, { colours: 'keep' });
    expect(r.ok).toBe(true);
    expect(r.svg).toContain('fill="#f00"'); expect(r.svg).toContain('stroke="#00f"'); expect(r.svg).toContain('opacity=".5"');
    expect(r.svg).not.toMatch(/script|onclick|class=|style|javascript/);
  });
  it('prefixes ids and their references', () => {
    const r = prepareSvg('<svg viewBox="0 0 10 10"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect fill="url(#g)" width="10" height="10"/></svg>', { prefix: 'x1', colours: 'keep' });
    expect(r.svg).toContain('id="x1-g"'); expect(r.svg).toContain('fill="url(#x1-g)"');
  });
  it('makes a viewBox from width and height', () => {
    expect(prepareSvg('<svg width="48" height="32"><rect width="4" height="4"/></svg>').svg).toContain('viewBox="0 0 48 32"');
  });
  it('refuses non-SVG, empty and huge files', () => {
    expect(prepareSvg('<html></html>').ok).toBe(false);
    expect(prepareSvg('<svg viewBox="0 0 1 1"><text>Hi</text></svg>').ok).toBe(false);
    expect(prepareSvg('<svg>' + 'x'.repeat(200000) + '</svg>').ok).toBe(false);
  });
});

describe('names, sprites and files', () => {
  it('names icons from file names', () => {
    expect(iconName('ic_brand-whatsapp_24px.svg')).toBe('Brand whatsapp');
    expect(iconName('C:\\icons\\PhoneCall.svg')).toBe('Phone call');
    expect(iconName('')).toBe('Icon');
  });
  it('splits a sprite file into icons', () => {
    const sp = '<svg><symbol id="icon-home" viewBox="0 0 24 24"><path d="M3 12"/></symbol><symbol id="icon-mail" viewBox="0 0 20 20"><rect width="2" height="2"/></symbol></svg>';
    expect(splitSprite(sp).map((x: any) => x.name)).toEqual(['Home', 'Mail']);
    const list = iconsFromFile('set.svg', sp);
    expect(list.length).toBe(2); expect(list[1].svg).toContain('viewBox="0 0 20 20"');
    expect(iconsFromFile('one.svg', '<svg viewBox="0 0 2 2"><path d="M0 0"/></svg>')[0].name).toBe('One');
  });
  it('reports a bad file', () => { expect(iconsFromFile('bad.svg', 'nope')[0].error).toBeTruthy(); });
});

describe('free icon sets', () => {
  it('only searches the open-licence sets', () => {
    const u = searchUrl('phone', ['lucide', 'evil-set']);
    expect(u).toContain('prefixes=lucide'); expect(u).not.toContain('evil'); expect(u).toContain('query=phone');
    expect(FREE_SETS.every((s: any) => ['ISC', 'MIT', 'Apache 2.0', 'CC0'].includes(s[2]))).toBe(true);
  });
  it('builds an SVG from Iconify data, aliases included', () => {
    const d = { width: 24, height: 24, icons: { home: { body: '<path d="M1 1"/>' } }, aliases: { house: { parent: 'home' } } };
    expect(iconFromData(d, 'home')).toBe('<svg viewBox="0 0 24 24"><path d="M1 1"/></svg>');
    expect(iconFromData(d, 'house')).toContain('M1 1');
    expect(iconFromData(d, 'nope')).toBe('');
    expect(splitName('tabler:brand-whatsapp')).toEqual(['tabler', 'brand-whatsapp']);
  });
  it('recognises the same drawing', () => {
    expect(sameIcon('<svg><path id="a-1" d="M0 0"/></svg>', '<svg>  <path id="b-2" d="M0 0"/></svg>')).toBe(true);
    expect(sameIcon('<svg><path d="M0 0"/></svg>', '<svg><path d="M1 0"/></svg>')).toBe(false);
  });
  it('handles a Lucide body from Iconify as a line icon', () => {
    const r = prepareSvg('<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 9l9-7 9 7"/></g></svg>');
    expect(r.kind).toBe('line');
  });
});
