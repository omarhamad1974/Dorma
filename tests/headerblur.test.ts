import { describe, it, expect } from 'vitest';
// @ts-ignore no Node types in this project
import { readdirSync, readFileSync } from 'node:fs';

/* The full-screen menu (.menu-ov) is position:fixed inside .site-head. A filter, backdrop-filter or transform on the
   header itself makes the header its frame: the menu is then as tall as the header and its links can't be seen. */
const files = ['src/styles.css', ...readdirSync('src/studio').filter((f: string) => f.endsWith('.css')).map((f: string) => 'src/studio/' + f)];
const TRAPS = /(?:^|;)\s*(?:-webkit-)?(?:backdrop-filter|filter|transform|translate|rotate|scale|perspective|contain|will-change)\s*:\s*(?!none)/;

describe('the header never holds the full-screen menu inside itself', () => {
  it('no rule for .site-head sets a filter, blur or transform on the header', () => {
    const bad: string[] = [];
    for (const f of files) {
      const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (sel.split(',').some((s: string) => /\.site-head(?:[.:][\w-]+(?:\([^)]*\))?)*$/.test(s.trim()) && !/::/.test(s)) && TRAPS.test(body)) bad.push(f + ': ' + sel.trim());
      }
    }
    expect(bad).toEqual([]);
  });
});
