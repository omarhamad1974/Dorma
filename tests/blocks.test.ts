import { describe, expect, it } from 'vitest';
import { TEMPLATES, PAGE_STARTERS, sectionFromTemplate, addBlock, placement, copyOf, expandBlocks, resolvePlacement, blockUses, brokenPlacements, deleteBlock, duplicateBlock, starterSections, galleryPhotos, photoKey, faqJsonLd } from '../src/studio/blocks';
import { SECTION_TYPES, mediaSlots, mediaUsage, normalize } from '../src/studio/data';
import { keyArea, configAreas } from '../src/studio/roles';
import { previewHtml, registerTemplates } from '../src/studio/typepick';
import { TEMPLATE_TYPES } from '../src/studio/blocks';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const fresh = (): Any => normalize(null);

describe('block templates', () => {
  it('every template makes a section of a known type with an id', () => {
    for (const t of TEMPLATES) {
      const s: Any = sectionFromTemplate(t.id);
      expect(s, t.id).toBeTruthy();
      expect((SECTION_TYPES as Any)[s.type], t.id).toBeTruthy();
      expect(s.id).toMatch(/^s-/);
    }
  });
  it('every template has a drawing in the pickers', () => {
    registerTemplates(TEMPLATE_TYPES);
    for (const t of TEMPLATES) expect(previewHtml('template', t.id), t.id).toContain('<svg');
    for (const k of ['gallery', 'cards', 'imageText', 'faq', 'team', 'logoWall', 'steps', 'block']) expect(previewHtml('section', k), k).toContain('<svg');
    for (const p of PAGE_STARTERS) expect(previewHtml('pageTemplate', p.id), p.id).toContain('<svg');
  });
  it('page starters are made of real sections', () => {
    for (const p of PAGE_STARTERS) {
      const secs = starterSections(p.id);
      expect(secs.length, p.id).toBe(p.parts.length);
      secs.forEach((s: Any) => expect((SECTION_TYPES as Any)[s.type]).toBeTruthy());
    }
  });
  it('the starter site has an empty block list', () => {
    expect(fresh().blocks).toEqual([]);
  });
});

describe('saving and placing blocks', () => {
  it('saves a block from a template and from a section (a copy)', () => {
    const cfg = fresh();
    const a: Any = addBlock(cfg, { template: 'faq' });
    expect(a.section.type).toBe('faq'); expect(a.group).toBe('questions');
    const sec = { id: 's-1', type: 'cta', title: 'Hi', hidden: true };
    const b: Any = addBlock(cfg, { section: sec } as Any);
    expect(b.section).not.toBe(sec); expect(b.section.hidden).toBeUndefined(); expect(b.name).toBe('Hi'); expect(b.group).toBe('mine');
    expect(addBlock(cfg, { section: { id: 'x', type: 'block', blockId: a.id } } as Any)).toBeNull();
    const c: Any = addBlock(cfg, { template: 'faq' });
    expect(c.name).toBe(a.name + ' (2)');
  });

  it('a linked place shows the saved block with its own id, label and hidden switch', () => {
    const cfg = fresh(); const b: Any = addBlock(cfg, { template: 'cta' });
    const pl: Any = { ...placement(b.id), anchor: 'here' };
    const r: Any = resolvePlacement(cfg, pl);
    expect(r.type).toBe('cta'); expect(r.id).toBe(pl.id); expect(r.anchor).toBe('here'); expect(r.hidden).toBe(false);
    expect(resolvePlacement(cfg, { ...pl, hidden: true })!.hidden).toBe(true);
    expect(resolvePlacement(cfg, { id: 'z', type: 'block', blockId: 'nope' })).toBeNull();
  });

  it('expands linked blocks on pages and modals without changing the settings', () => {
    const cfg = fresh(); const b: Any = addBlock(cfg, { template: 'steps' });
    const page = cfg.pages[0], before = page.sections.length;
    page.sections.push(placement(b.id), { id: 's-gone', type: 'block', blockId: 'deleted' });
    const m = { id: 'md-x', type: 5, name: 'X', sections: [placement(b.id)] }; cfg.modals.push(m);
    const out: Any = expandBlocks(cfg);
    expect(out).not.toBe(cfg);
    expect(out.pages[0].sections.length).toBe(before + 1); // the missing block is left out
    expect(out.pages[0].sections[before].type).toBe('steps');
    expect(out.modals.find((x: Any) => x.id === 'md-x').sections[0].type).toBe('steps');
    expect(cfg.pages[0].sections[before].type).toBe('block');
    expect(expandBlocks(out)).toBe(out);
    // editing the block changes every place
    b.section.title = 'Changed';
    expect((expandBlocks(cfg) as Any).pages[0].sections[before].title).toBe('Changed');
  });

  it('lists where a block is used, and broken places', () => {
    const cfg = fresh(); const b: Any = addBlock(cfg, { template: 'team' });
    cfg.pages[0].sections.push(placement(b.id)); cfg.pages[1].sections.push({ ...placement(b.id), hidden: true });
    cfg.pages[1].sections.push({ id: 's-gone', type: 'block', blockId: 'deleted' });
    const u = blockUses(cfg, b.id);
    expect(u.map(x => x.id)).toEqual([cfg.pages[0].id, cfg.pages[1].id]); expect(u[1].hidden).toBe(true);
    expect(brokenPlacements(cfg).map(x => x.section.id)).toEqual(['s-gone']);
  });

  it('deleting a block leaves a copy where it was linked; a copy keeps the place id and label', () => {
    const cfg = fresh(); const b: Any = addBlock(cfg, { template: 'cards-3' });
    const pl: Any = { ...placement(b.id), anchor: 'offer' }; cfg.pages[0].sections.push(pl);
    expect(deleteBlock(cfg, b.id)).toBe(1);
    expect(cfg.blocks.length).toBe(0);
    const s = cfg.pages[0].sections.find((x: Any) => x.id === pl.id);
    expect(s.type).toBe('cards'); expect(s.anchor).toBe('offer'); expect(s.items.length).toBe(3);
    const b2: Any = addBlock(cfg, { template: 'faq' });
    expect(copyOf(b2).id).not.toBe(b2.section.id);
    const d: Any = duplicateBlock(cfg, b2.id); expect(d.name).toMatch(/copy/); expect(d.section).not.toBe(b2.section);
  });

  it('pictures in blocks count as used in the Library', () => {
    const cfg = fresh(); const img = cfg.media.find((m: Any) => m.kind !== 'article');
    const b: Any = addBlock(cfg, { template: 'image-left' }); b.section.media = img.id;
    expect(mediaSlots(cfg, { all: true }).some((x: Any) => x.where[0].startsWith('Saved section: ') && x.obj[x.key] === img.id)).toBe(true);
    expect((mediaUsage(cfg).get(img.id) || []).some((w: string) => w.startsWith('Saved section: '))).toBe(true);
  });
});

describe('team roles', () => {
  it('blocks belong to the Blocks area; words only count as Text and pictures', () => {
    expect(keyArea('blocks')).toBe('blocks');
    const a = { blocks: [{ id: 'b-1', name: 'A', section: { type: 'cta', title: 'One' } }] };
    expect(configAreas(a, { blocks: [{ id: 'b-1', name: 'A', section: { type: 'cta', title: 'Two' } }] })).toEqual(['words']);
    expect(configAreas(a, { blocks: [{ id: 'b-1', name: 'A', section: { type: 'cta', title: 'One', align: 'center' } }] })).toEqual(['blocks']);
  });
});

describe('photo grid and questions', () => {
  const cfg: Any = { media: [
    { id: 'a', kind: 'image', category: 'events', tags: ['stage'], label: 'A', added: '2026-01-01' },
    { id: 'b', kind: 'image', category: 'print', tags: ['label'], label: 'B', alt: 'Bee', added: '2026-03-01' },
    { id: 'c', kind: 'scene', category: 'events', label: 'C' },
    { id: 'd', kind: 'image', category: 'events', tags: ['stage'], label: 'D', added: '2026-02-01', hidden: true } ] };
  it('fills itself from Library categories, newest first, real pictures only', () => {
    expect(galleryPhotos(cfg, { source: 'library', categories: [] }).map((p: Any) => p.media)).toEqual(['b', 'a']);
    expect(galleryPhotos(cfg, { source: 'library', categories: ['events'] }).map((p: Any) => p.media)).toEqual(['a']);
    expect(galleryPhotos(cfg, { source: 'library', onlyTag: 'label' }).map((p: Any) => p.media)).toEqual(['b']);
    expect(galleryPhotos(cfg, { source: 'library', limit: 1 }).length).toBe(1);
    expect(galleryPhotos(cfg, { source: 'library' })[0].caption).toBe('Bee');
  });
  it('uses picked photos, skipping hidden and empty ones', () => {
    const sec = { source: 'pick', photos: [{ media: 'a', caption: 'x' }, { media: '', caption: 'y' }, { media: 'b', hidden: true }] };
    expect(galleryPhotos(cfg, sec).map((p: Any) => p.media)).toEqual(['a']);
  });
  it('filters by the filter word, then the Library category or tag', () => {
    const [b, a] = galleryPhotos(cfg, { source: 'library' });
    expect(photoKey(a, 'category')).toBe('events'); expect(photoKey(b, 'tag')).toBe('label');
    expect(photoKey({ ...a, tag: 'Mine' }, 'category')).toBe('Mine');
  });
  it('writes FAQPage data for shown questions with answers', () => {
    const ld: Any = faqJsonLd([{ type: 'faq', items: [{ title: 'Q1?', text: 'A *1*' }, { title: 'Q2?', text: '' }, { title: 'Q3?', text: 'A3', hidden: true }] }, { type: 'faq', schema: false, items: [{ title: 'Q4', text: 'A4' }] }]);
    expect(ld['@type']).toBe('FAQPage'); expect(ld.mainEntity.length).toBe(1); expect(ld.mainEntity[0].acceptedAnswer.text).toBe('A 1');
    expect(faqJsonLd([{ type: 'faq', items: [] }])).toBeNull();
  });
});

describe('bigger template set and ready-made modals', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  it('sample words come in English and Arabic', async () => {
    const { BLOCK_GROUPS } = await import('../src/studio/blocks');
    const groups = new Set(BLOCK_GROUPS.map((g: Any) => g[0]));
    for (const t of TEMPLATES) {
      expect(groups.has(t.group), t.id).toBe(true);
      const s: Any = sectionFromTemplate(t.id);
      const strings: string[] = [];
      const walk = (v: Any, k = ''): void => {
        if (typeof v === 'string' && v && /title|text|lede|eyebrow|label|name|role|quote|kicker|body/.test(k)) strings.push(k + '=' + v);
        else if (v && typeof v === 'object' && !Array.isArray(v) && !('en' in v)) Object.entries(v).forEach(([kk, vv]) => walk(vv, kk));
        else if (Array.isArray(v)) v.forEach((x) => walk(x, k));
      };
      walk(s);
      expect(strings, t.id + ' has English-only words').toEqual([]);
    }
  });
  it('makes every ready-made modal from real templates, the first part marked start', async () => {
    const { MODAL_TEMPLATES, modalTemplateSections } = await import('../src/studio/blocks');
    expect(MODAL_TEMPLATES.length).toBeGreaterThanOrEqual(8);
    for (const m of MODAL_TEMPLATES) {
      const secs: Any[] = modalTemplateSections(m.id);
      expect(secs.length, m.id).toBe(m.parts.length);
      expect(secs[0].anchor).toBe('start');
      secs.forEach((s) => expect((SECTION_TYPES as Any)[s.type], m.id).toBeTruthy());
      expect(secs.some((s) => s.type === 'heroCarousel')).toBe(false);
    }
  });
  it('never invents figures: the numbers band starts at the founding year, the rest at zero', () => {
    const s: Any = sectionFromTemplate('stats-since');
    expect(s.items[0]).toMatchObject({ value: 2000, year: true });
    s.items.slice(1).forEach((it: Any) => expect(it.value).toBe(0));
  });
});

describe('case study and pricing page starters', () => {
  const words = (o: Any, out: Any[] = []): Any[] => { if (o && typeof o === 'object') { if ('en' in o && 'ar' in o) out.push(o); else Object.values(o).forEach((v) => words(v, out)); } return out; };
  it('are listed with their parts and hero words in English and Arabic', async () => {
    const { starterHero } = await import('../src/studio/blocks');
    for (const id of ['casestudy', 'pricing']) {
      expect(PAGE_STARTERS.some((p: Any) => p.id === id), id).toBe(true);
      const all = [starterHero(id), ...starterSections(id)];
      const w = words(all);
      expect(w.length, id).toBeGreaterThan(10);
      w.forEach((t: Any) => { expect(String(t.en).trim(), id).not.toBe(''); expect(String(t.ar).trim(), id).not.toBe(''); });
    }
    expect(starterHero('thankspage')).toEqual({});
  });
  it('make up no prices or results: facts are placeholders', () => {
    const text = JSON.stringify([...starterSections('casestudy'), ...starterSections('pricing')]);
    expect(text).toContain('[To be supplied by Dorma]');
    expect(text).not.toMatch(/\$|€|£|AED|SAR|QAR|KWD|USD|\d+\s?%/);
  });
});
