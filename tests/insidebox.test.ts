import { describe, it, expect } from 'vitest';
import { withInside, takeInside, fitsInside, savedIn, INSIDE_TYPES, INSIDE_NEW } from '../src/studio/insidebox.js';
import { addBlock, blockUses, deleteBlock, brokenPlacements } from '../src/studio/blocks.js';
import { SECTION_TYPES } from '../src/studio/data.js';
import { newBox, growsTall, layoutFor } from '../src/studio/freelayout.js';
import { editSlots } from '../src/studio/pagetools.js';

type Any = any;
let n = 0; const uid = (p: string) => p + ++n;
const site = () => {
  const cfg: Any = { pages: [{ id: 'home', title: 'Home', sections: [] }], modals: [], blocks: [] };
  const b: Any = addBlock(cfg, { template: 'faq' });
  const box: Any = newBox('saved', [], uid); box.blockId = b.id;
  cfg.pages[0].sections.push({ id: 's1', type: 'freeLayout', boxes: [box] });
  return { cfg, b, box };
};

describe('saved sections inside a Free layout', () => {
  it('only offers kinds that exist and fit', () => {
    INSIDE_TYPES.forEach((t: string) => expect((SECTION_TYPES as Any)[t], t).toBeTruthy());
    INSIDE_NEW.forEach(([k]: Any) => expect(fitsInside({ type: k.split(':')[0] })).toBe(true));
    ['heroCarousel', 'freeLayout', 'hero', 'block', 'styleSlides'].forEach((type) => expect(fitsInside({ type })).toBe(false));
  });
  it('goes through the same steps as a page, then leaves no extra page behind', () => {
    const { cfg, b } = site(), before = JSON.stringify(cfg);
    const w: Any = withInside(cfg); expect(w.pages).toHaveLength(2); expect(w.pages[1].sections[0].type).toBe('faq');
    const t: Any = takeInside(w); expect(t.pages).toHaveLength(1); expect(t.__inside[b.id].type).toBe('faq');
    expect(JSON.stringify(cfg)).toBe(before);
  });
  it('changes nothing on a site without them', () => {
    const cfg: Any = { pages: [{ id: 'home', sections: [{ id: 'x', type: 'freeLayout', boxes: [{ id: 'a', kind: 'text' }] }] }] };
    expect(withInside(cfg)).toBe(cfg); expect(takeInside(cfg)).toBe(cfg);
  });
  it('counts as a use, is not deleted while in use, and is reported when missing', () => {
    const { cfg, b, box } = site();
    expect(blockUses(cfg, b.id)).toMatchObject([{ kind: 'page', id: 'home', section: 's1', inside: true }]);
    expect(deleteBlock(cfg, b.id)).toBe(-1); expect(cfg.blocks).toHaveLength(1);
    cfg.blocks = []; expect(brokenPlacements(cfg)).toHaveLength(1);
    box.blockId = ''; expect(brokenPlacements(cfg)).toHaveLength(0); expect(savedIn(cfg.pages[0].sections[0])).toEqual([]);
  });
});
describe('groups of buttons, flows and logos in a Free layout', () => {
  it('makes each with a place, and lets the tall ones grow', () => {
    ['buttons', 'flow', 'logo', 'saved'].forEach((k) => { const b: Any = newBox(k, [], uid); expect(b.kind).toBe(k); expect(layoutFor([b], 'phone')).toHaveLength(1); expect(growsTall(b)).toBe(k !== 'logo'); });
  });
  it('finds the words on every button of a group', () => {
    const b: Any = newBox('buttons', [], uid), s = { type: 'freeLayout', boxes: [b] };
    expect(editSlots(s, SECTION_TYPES.freeLayout.fields).filter((x: Any) => x.pkey === 'button').map((x: Any) => x.obj.label.en)).toEqual(['Get in touch', 'See more']);
  });
});
