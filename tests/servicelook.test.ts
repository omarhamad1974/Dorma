import { describe, expect, it } from 'vitest';
import { normalize, STARTER } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

declare const require: Any;
const { readFileSync } = require('fs');

describe('service icons, pictures and pages', () => {
  it('adds the new service icons to older saves', () => {
    const c: Any = normalize({ icons: [{ id: 'i-idea', label: 'Idea', svg: '<svg/>' }] });
    for (const id of ['i-megaphone', 'i-calendar', 'i-rollup', 'i-factory']) expect(c.icons.some((i: Any) => i.id === id)).toBe(true);
  });
  it('starter service lists: an icon, a picture under the title and the service page on every service', () => {
    const c: Any = normalize(STARTER);
    for (const pid of ['agency', 'print']) {
      const sec = c.pages.find((p: Any) => p.id === pid).sections.find((s: Any) => s.type === 'division');
      expect(sec.itemImagePos).toBe('title');
      for (const it of sec.items) {
        expect(it.headIcon).toMatch(/^i-/);
        expect(c.icons.some((i: Any) => i.id === it.headIcon)).toBe(true);
        expect(it.action.type).toBe('page');
        expect(c.pages.some((p: Any) => p.id === it.action.target)).toBe(true);
      }
    }
  });
  it('Arabic titles start on the right unless the site follows section alignment', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/html:not\(\.ar-follow\) :is\(\[dir=rtl\],\[dir=rtl\] \*\) :is\(h1,h2,h3[^{]*\{text-align:right!important;direction:rtl/);
    expect(readFileSync('src/studio/core.js', 'utf8')).toContain('root.classList.toggle("ar-follow"');
  });
});
