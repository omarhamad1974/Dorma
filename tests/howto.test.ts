import { describe, it, expect } from 'vitest';
// @ts-ignore
import { readFileSync } from 'node:fs';
// @ts-ignore
import { HOWTO, searchHowto, groupHowto } from '../src/studio/howto.js';
const admin = readFileSync('src/studio/admin.js', 'utf8');
const panelLine = admin.split('\n').find((l: string) => l.startsWith('const PANELS=')) || '';
const PANELS = [...panelLine.matchAll(/\["([A-Za-z]+)","/g)].map((m) => m[1]);
describe('How do I…?', () => {
  it('finds the panel list', () => { expect(PANELS.length).toBeGreaterThan(40); });
  it('every answer opens a tab that exists and has steps', () => {
    HOWTO.forEach((x: any) => { expect(PANELS, x.id).toContain(x.go.panel); expect(x.steps.length, x.id).toBeGreaterThan(0); expect(x.title.length, x.id).toBeGreaterThan(5); });
  });
  it('ids are unique', () => { const ids = HOWTO.map((x: any) => x.id); expect(new Set(ids).size).toBe(ids.length); });
  it('searches by any word of the question, steps or extra words', () => {
    expect((searchHowto('hero height') as any[])[0].id).toBe('hero-height');
    expect((searchHowto('centre cards') as any[])[0].id).toBe('cards');
    expect(searchHowto('rewrite services').map((x: any) => x.id)).toContain('service-texts');
    expect(searchHowto('zzzz').length).toBe(0);
    expect(searchHowto('').length).toBe(HOWTO.length);
  });
  it('hides jobs the role cannot open', () => { expect(searchHowto('', (p: string) => p !== 'pages').every((x: any) => x.go.panel !== 'pages')).toBe(true); });
  it('groups in order', () => { expect(groupHowto(HOWTO).map((g: any) => g[0])).toEqual(['Look', 'Words and pictures', 'Pages and links', 'Publishing and safety']); });
});
