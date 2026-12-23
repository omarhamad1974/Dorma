import { describe, it, expect } from 'vitest';
import { withNote, opensForm } from '../src/studio/asknote';
import { paperLook, materialAction, PAPER_LOOKS } from '../src/studio/materials';
import { TEMPLATES } from '../src/studio/blocks.js';

describe('ask about this size or paper', () => {
  it('writes the pick into a WhatsApp or email message, and leaves the saved button alone', () => {
    const a = { type: 'whatsapp', target: '', message: 'Hello' };
    expect(withNote(a, 'Paper: Kraft').message).toBe('Hello\nPaper: Kraft');
    expect(a.message).toBe('Hello');
    expect(withNote({ type: 'whatsapp', target: '' }, 'Paper: Kraft').message).toBe('Paper: Kraft');
    expect(withNote({ type: 'email', target: '', message: 'Print' }, 'A4').message).toBe('Print - A4');
    const page = { type: 'page', target: 'quote' };
    expect(withNote(page, 'A4')).toBe(page);
    expect(withNote(null, 'A4')).toBeNull();
  });
  it('keeps the pick only for places that can hold a brief form', () => {
    expect(opensForm({ type: 'page' })).toBe(true);
    expect(opensForm({ type: 'whatsapp' })).toBe(false);
  });
});

describe('materials: drawn papers and one button', () => {
  it('draws the paper only when there is no picture', () => {
    expect(paperLook({ paper: 'kraft' })).toBe('kraft');
    expect(paperLook({ paper: 'kraft', media: 'm1' })).toBe('');
    expect(paperLook({ paper: 'nonsense' })).toBe('');
  });
  it("a material's own button wins over the section's", () => {
    const wa = { type: 'whatsapp', target: '' }, own = { type: 'page', target: 'x' }, none = { type: 'none', target: '' };
    expect(materialAction({ action: wa }, { action: own })).toBe(own);
    expect(materialAction({ action: wa }, { action: none })).toBe(wa);
    expect(materialAction({ action: none }, {})).toBeNull();
  });
  it('every paper in the Paper types template has its own drawing', () => {
    const items = (TEMPLATES.find((t: any) => t.id === 'paper-types') as any).make().items;
    const looks = items.map((x: any) => x.paper);
    expect(new Set(looks).size).toBe(9);
    looks.forEach((k: string) => expect(PAPER_LOOKS.some((o) => o[0] === k)).toBe(true));
  });
});
