import { describe, expect, it } from 'vitest';
// @ts-ignore (node types are not installed)
import { readFileSync, readdirSync } from 'node:fs';

/* CLAUDE.md is loaded in every Claude session: it stays short, and the details live in docs/map/. */
const guide = readFileSync('CLAUDE.md', 'utf8');
describe('the guide for Claude', () => {
  it('stays short: a new part gets its row in docs/map/, not in CLAUDE.md', () => {
    expect(guide.length).toBeLessThan(14000);
  });
  it('lists every area file of the code map', () => {
    const files = readdirSync('docs/map').filter((f: string) => f.endsWith('.md'));
    expect(files.length).toBeGreaterThan(5);
    files.forEach((f: string) => expect(guide).toContain(`(docs/map/${f})`));
  });
});
