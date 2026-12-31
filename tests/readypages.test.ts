import { describe, it, expect } from 'vitest';
import { READY_PAGES, READY_STYLES, JOB_PART, readyParts, buildReadyPage, readyToFill, readyById } from '../src/studio/readypages';
import { sectionFromTemplate, templateById } from '../src/studio/blocks';
import { pageId } from '../src/studio/pageplan';
import { STYLES } from '../src/studio/stylekit';

const H = (n = { i: 0 }): any => ({
  make: (tid: string) => sectionFromTemplate(tid),
  hero: (w: any) => ({ id: 'h' + n.i++, type: 'hero', ...w }),
  pageId,
});
const bi = (v: any) => v && typeof v === 'object' && typeof v.en === 'string' && typeof v.ar === 'string';

describe('ready pages', () => {
  it('has the nine pages the plan asks for, none of the dropped ones', () => {
    expect(READY_PAGES.map((r) => r.id)).toEqual(['faq', 'thanks', 'notfound', 'team', 'clients', 'testimonials', 'work', 'how', 'downloads']);
    ['careers', 'privacy', 'terms', 'awards'].forEach((x) => expect(readyById(x)).toBeNull());
  });
  it('covers every site style', () => { expect(READY_STYLES.sort()).toEqual(STYLES.map((s) => s.id).sort()); });
  it('every part of every recipe, in every look, is a template that exists', () => {
    ['', ...READY_STYLES].forEach((st) => READY_PAGES.forEach((r) => {
      const parts = readyParts(r.id, st);
      expect(parts.length, r.id + '/' + st).toBe(r.parts.length);
      parts.forEach((p: any) => { const tid = typeof p === 'string' ? p : p.t; if (tid !== '@hero') expect(templateById(tid), r.id + '/' + st + ' ' + tid).toBeTruthy(); });
    }));
  });
  it('the job parts really are the style\'s own part types', () => {
    READY_STYLES.forEach((st) => { ['intro', 'contact'].forEach((j) => { const t: any = templateById((JOB_PART as any)[st][j]); expect(t.type.toLowerCase().startsWith(st), st + ' ' + j).toBe(true); }); });
  });
  it('builds a page: bilingual title, out of the menu, its look and its words', () => {
    const cfg: any = { pages: [] };
    const page: any = buildReadyPage(cfg, 'team', 'wall', H());
    expect(bi(page.title)).toBe(true); expect(page.nav).toBe(false); expect(page.ready).toEqual({ id: 'team', style: 'wall' });
    expect(cfg.pages).toHaveLength(1);
    expect(page.sections[0].type).toBe('wallIntro'); expect(page.sections[0].title.en).toBe('The people behind the work');
    expect(page.sections.map((s: any) => s.type)).toContain('team');
    expect(page.sections[page.sections.length - 1].type).toBe('wallContact');
  });
  it('the site\'s own look starts with the ordinary hero and ends with the contact form', () => {
    const cfg: any = { pages: [] };
    const page: any = buildReadyPage(cfg, 'faq', '', H());
    expect(page.sections[0].type).toBe('hero'); expect(page.sections[0].lede.en).toMatch(/clients ask/);
    expect(page.sections.map((s: any) => s.type)).toContain('faq');
    expect(page.ready).toEqual({ id: 'faq' });
  });
  it('gives each page its own free address, even when made twice', () => {
    const cfg: any = { pages: [] };
    const a: any = buildReadyPage(cfg, 'work', 'press', H()), b: any = buildReadyPage(cfg, 'work', 'press', H());
    expect(a.id).not.toBe(b.id);
  });
  it('part words only change title fields, never links, pictures or items', () => {
    const cfg: any = { pages: [] };
    const page: any = buildReadyPage(cfg, 'how', '', H());
    const cards = page.sections.find((s: any) => s.type === 'cards');
    expect(cards.title.en).toBe('What we need from you');
    expect(Array.isArray(cards.items)).toBe(true);
  });
  it('invents nothing: the trust pages tell the editor what to add and carry the marker for it', () => {
    ['team', 'clients', 'testimonials'].forEach((id) => {
      const r: any = readyById(id); expect(r.fill).toMatch(/real|permission|only/i); expect(r.intro.text.en).toContain('[To be supplied');
      expect(readyToFill({ ready: { id } })).toBe(r.fill);
    });
    expect(readyToFill({})).toBe(''); expect(readyToFill({ ready: { id: 'work' } })).toBe('');
  });
  it('every word of every recipe has English and Arabic', () => {
    READY_PAGES.forEach((r: any) => { expect(r.ar.length).toBeGreaterThan(0); Object.values(r.intro).forEach((v) => expect(bi(v), r.id).toBe(true));
      r.parts.forEach((p: any) => { if (p.set) Object.values(p.set).forEach((v) => expect(bi(v), r.id).toBe(true)); }); });
  });
  it('an unknown recipe or look makes nothing', () => {
    expect(buildReadyPage({ pages: [] }, 'nope', '', H())).toBeNull();
    expect(buildReadyPage({ pages: [] }, 'faq', 'nostyle', H())).toBeNull();
  });
});
