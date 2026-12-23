import { describe, it, expect } from 'vitest';
// @ts-expect-error node types are not installed for the browser app; vitest runs in node
import { readFileSync, readdirSync } from 'node:fs';
import { CHANGE_PARTS, changePart, changesFor } from '../src/studio/changemap';
import { PANEL_AREA } from '../src/studio/roles';
import { tabHeads, TAB_HEADS } from '../src/studio/tabcombos';

const src = (readdirSync('src/studio') as string[]).filter((f) => f.endsWith('.js') && f !== 'changemap.js').map((f) => readFileSync('src/studio/' + f, 'utf8')).join('\n');
const admin = readFileSync('src/studio/admin.js', 'utf8');

describe('What do you want to change? (changemap.js)', () => {
  it('has unique parts, each leading somewhere', () => {
    expect(new Set(CHANGE_PARTS.map((p) => p.id)).size).toBe(CHANGE_PARTS.length);
    CHANGE_PARTS.forEach((p) => expect(p.go.length, p.id).toBeGreaterThan(0));
    expect(changePart('nope')).toBeNull();
  });
  it('points only at tabs and cards that exist', () => {
    CHANGE_PARTS.forEach((p) => p.go.forEach(([words, tab, title]) => {
      expect(PANEL_AREA[tab as keyof typeof PANEL_AREA], p.id + ' → ' + tab).toBeTruthy();
      expect(admin.includes('["' + tab + '","'), tab + ' is a tab').toBe(true);
      if (title) expect(src.includes('"' + title) || src.includes("'" + title) || src.includes('>' + title), words + ' → ' + title).toBe(true);
    }));
  });
  it('leaves out what a role cannot open', () => {
    expect(changesFor('icon', (k) => k !== 'icons').some((g) => g[1] === 'icons')).toBe(false);
  });
});

describe('Headings over the tabs of Pages and content', () => {
  const g = /\["content","Pages and content","pages",\[([^\]]+)\]/.exec(admin)![1].split(',').map((x) => x.replace(/"/g, ''));
  it('puts every tab of the area under exactly one heading', () => {
    const under = TAB_HEADS.content.flatMap((h) => h[1] as string[]);
    expect([...under].sort()).toEqual([...g].sort());
    expect(tabHeads('content', g, (k: string) => k).map((x) => x[0])).toEqual(['Pages', 'Services', 'Shop', 'News', 'Set-up']);
  });
  it('shows no headings elsewhere, or when only one would be left', () => {
    expect(tabHeads('design', ['style'], (k: string) => k)).toEqual([['', ['style']]]);
    expect(tabHeads('content', ['pages', 'flows'], (k: string) => k)).toEqual([['', ['pages', 'flows']]]);
    expect(tabHeads('content', ['pages', 'blog', 'x'], (k: string) => k).slice(-1)[0]).toEqual(['More', ['x']]);
  });
});
