import { describe, expect, it } from 'vitest';
import { galleryEntries, searchGallery, groupGallery, pushRecentKey, sectionForEntry, insertAt, moveWithin, moveTargets, moveToHost, hostList, editSlots, matchText, matchMedia, locatePick, normText } from '../src/studio/pagetools';
import { SECTION_TYPES, SECTION_BLANK, normalize } from '../src/studio/data';
import { addBlock, placement, shownTemplates } from '../src/studio/blocks';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const fresh = (): Any => normalize(null);
const ids = (l: Any[]) => l.map((s) => s.id);

describe('quick add gallery', () => {
  it('offers saved blocks, every template and every plain section type, never a bare linked block', () => {
    const D = fresh(); const b: Any = addBlock(D, { template: 'faq' }); b.name = 'Our questions';
    const all = galleryEntries(D, SECTION_TYPES);
    expect(all.filter((e) => e.kind === 'block').map((e) => e.id)).toEqual([b.id]);
    expect(all.filter((e) => e.kind === 'template').length).toBe(shownTemplates().length);
    expect(all.some((e) => e.key === 's:block')).toBe(false);
    expect(all.some((e) => e.key === 's:heroCarousel')).toBe(true);
  });
  it('leaves carousels out inside a modal', () => {
    const all = galleryEntries(fresh(), SECTION_TYPES, { inModal: true });
    expect(all.some((e: Any) => e.type === 'heroCarousel')).toBe(false);
  });
  it('search needs every word, best name matches first, and filters by kind', () => {
    const all = galleryEntries(fresh(), SECTION_TYPES);
    const q = searchGallery(all, 'photo grid');
    expect(q[0].key).toBe('t:gallery-filter');
    expect(searchGallery(all, 'zzzz')).toEqual([]);
    expect(searchGallery(all, '', 'section').every((e: Any) => e.kind === 'section')).toBe(true);
    expect(searchGallery(all, 'questions', 'template').map((e: Any) => e.id)).toContain('faq');
  });
  it('groups in gallery order and puts recent picks first', () => {
    const all = galleryEntries(fresh(), SECTION_TYPES);
    const g = groupGallery(all, ['s:hero', 't:faq', 'gone']);
    expect(g[0][0]).toBe('recent');
    expect(g[0][2].map((e: Any) => e.key)).toEqual(['s:hero', 't:faq']);
    expect(g[g.length - 1][0]).toBe('plain');
    expect(g.some((x) => x[0] === 'mine')).toBe(false); // no saved blocks yet
  });
  it('keeps a short recent list without repeats', () => {
    expect(pushRecentKey(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']);
    expect(pushRecentKey(['1', '2', '3', '4', '5', '6'], 'x').length).toBe(6);
    expect(pushRecentKey(null as Any, 'x')).toEqual(['x']);
  });
  it('makes the right section for each kind of entry', () => {
    const D = fresh(); const b: Any = addBlock(D, { template: 'cards-3' });
    const all = galleryEntries(D, SECTION_TYPES);
    const t = sectionForEntry(D, all.find((e) => e.key === 't:steps'), SECTION_BLANK) as Any;
    expect(t.type).toBe('steps'); expect(t.items.length).toBe(4);
    const s = sectionForEntry(D, all.find((e) => e.key === 's:hero'), SECTION_BLANK) as Any;
    expect(s.type).toBe('hero'); expect(s.title).toBe('New hero'); expect(s.id).toMatch(/^s-/);
    const linked = sectionForEntry(D, all.find((e) => e.kind === 'block'), SECTION_BLANK) as Any;
    expect(linked).toMatchObject({ type: 'block', blockId: b.id });
    const copy = sectionForEntry(D, all.find((e) => e.kind === 'block'), SECTION_BLANK, 'copy') as Any;
    expect(copy.type).toBe('cards'); expect(copy.id).not.toBe(b.section.id);
  });
  it('inserts at exactly the spot asked, clamped to the list', () => {
    const l: Any[] = [{ id: 'a' }, { id: 'b' }];
    expect(insertAt(l, 1, { id: 'x' })).toBe(1); expect(ids(l)).toEqual(['a', 'x', 'b']);
    expect(insertAt(l, 0, { id: 'y' })).toBe(0); expect(insertAt(l, 99, { id: 'z' })).toBe(4);
    expect(ids(l)).toEqual(['y', 'a', 'x', 'b', 'z']);
  });
});

describe('reorder', () => {
  it('moves up, down, top, bottom and to an index', () => {
    const l: Any[] = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
    expect(moveWithin(l, 2, 'up')).toBe(1); expect(ids(l)).toEqual(['a', 'c', 'b', 'd']);
    expect(moveWithin(l, 0, 'up')).toBe(0);
    expect(moveWithin(l, 0, 'bottom')).toBe(3); expect(ids(l)).toEqual(['c', 'b', 'd', 'a']);
    expect(moveWithin(l, 3, 'top')).toBe(0); expect(moveWithin(l, 1, 'down')).toBe(2);
    expect(moveWithin(l, 9, 'up')).toBe(-1);
  });
  it('moves a section to another page or a Type 5 modal, but not a carousel into a modal', () => {
    const D = fresh();
    const home = D.pages[0], other = D.pages[1];
    const m = D.modals.find((x: Any) => x.type === 5) || (D.modals.push({ id: 'md-t5', type: 5, name: 'T5', sections: [] }), D.modals[D.modals.length - 1]);
    const s = home.sections[home.sections.length - 1], n = other.sections.length;
    expect(moveTargets(D, s).some((t) => t.key === 'modal:' + m.id)).toBe(true);
    expect(moveToHost(D, home.sections, home.sections.length - 1, 'page:' + other.id)).toBe(s);
    expect(other.sections.length).toBe(n + 1); expect(other.sections[n]).toBe(s);
    const car = { id: 's-car', type: 'heroCarousel', slides: [] }; other.sections.push(car);
    expect(moveTargets(D, car).some((t) => t.kind === 'modal')).toBe(false);
    expect(moveToHost(D, other.sections, other.sections.length - 1, 'modal:' + m.id)).toBe(null);
    expect(hostList(D, 'page:nope')).toBe(null);
  });
  it('lets every modal type hold sections: move to it, find a tapped section in it', () => {
    const D = fresh();
    D.modals.push({ id: 'md-t1', type: 1, name: 'Picture modal', media: ['m-1'] });
    const home = D.pages[0], s = home.sections[home.sections.length - 1];
    expect(moveTargets(D, s).some((t) => t.key === 'modal:md-t1')).toBe(true);
    expect(moveToHost(D, home.sections, home.sections.length - 1, 'modal:md-t1')).toBe(s);
    const m = D.modals.find((x: Any) => x.id === 'md-t1');
    expect(m.sections).toEqual([s]);
    const loc = locatePick(D, { modal: 'md-t1', sec: s.id, part: 'title' }) as Any;
    expect(loc.kind).toBe('section'); expect(loc.host).toBe('modal'); expect(loc.sec).toBe(s);
    expect((locatePick(D, { modal: 'md-t1', sec: 'nope' }) as Any).kind).toBe('modal');
  });
});

describe('edit on page', () => {
  const cards = () => ({ id: 's-c', type: 'cards', ...(SECTION_BLANK as Any).cards(), title: { en: 'What we *offer*', ar: 'ما نقدمه' },
    items: [{ title: 'Print', text: 'Big **banners** and signs', media: 'm-1', button: { label: 'See more', action: {} } }, { title: 'Events', text: 'Stands', media: 'm-2', hidden: true }] });
  it('lists every word and picture box, inside lists too, with where it is', () => {
    const s = cards(); const slots: Any[] = editSlots(s, (SECTION_TYPES as Any).cards.fields);
    const t = slots.find((x) => x.obj === s && x.key === 'title'); expect(t).toBeTruthy();
    const pics = slots.filter((x) => x.media);
    expect(pics.map((x) => x.obj[x.key])).toEqual(['m-1', 'm-2']);
    expect(pics[1].hidden).toBe(true);
    expect(slots.some((x) => x.obj === s.items[0].button && x.key === 'label')).toBe(true);
    expect(pics[0].path[0]).toBe('Print');
  });
  it('matches tapped text the way visitors read it, in English or Arabic', () => {
    const s = cards(); const slots: Any[] = editSlots(s, (SECTION_TYPES as Any).cards.fields);
    expect(normText('What we *offer*')).toBe('what we offer');
    const a: Any = matchText(slots, 'What we offer'); expect(a && a.obj).toBe(s); expect(a && a.key).toBe('title');
    const b: Any = matchText(slots, 'ما نقدمه'); expect(b && b.key).toBe('title');
    const c: Any = matchText(slots, 'Big banners and signs'); expect(c && c.obj).toBe(s.items[0]); expect(c && c.key).toBe('text');
    const d: Any = matchText(slots, 'SEE MORE'); expect(d && d.obj).toBe(s.items[0].button);
    expect(matchText(slots, 'Something not on the page')).toBe(null);
    expect(matchText(slots, '')).toBe(null);
  });
  it('a tapped text clipped to 120 characters still finds its box', () => {
    const long = 'word '.repeat(60).trim();
    const s: Any = { id: 's-a', type: 'about', ...(SECTION_BLANK as Any).about(), text: long };
    const hit: Any = matchText(editSlots(s, (SECTION_TYPES as Any).about.fields), long.slice(0, 120));
    expect(hit && hit.key).toBe('text');
  });
  it('finds the picture box by library id', () => {
    const s = cards(); const slots: Any[] = editSlots(s, (SECTION_TYPES as Any).cards.fields);
    expect(matchMedia(slots, 'm-2')!.obj).toBe(s.items[1]); expect(matchMedia(slots, 'm-9')).toBe(null); expect(matchMedia(slots, '')).toBe(null);
  });
  it('locates a tapped section on a page, a linked block, a modal and a flow item', () => {
    const D = fresh(); const p = D.pages[0], s = p.sections[0];
    const a = locatePick(D, { page: p.id, sec: s.id, part: 'title' }) as Any;
    expect(a).toMatchObject({ kind: 'section', host: 'page', hostId: p.id, index: 0, linked: false }); expect(a.edit).toBe(s);
    const b: Any = addBlock(D, { template: 'faq' }); const pl = placement(b.id); p.sections.push(pl);
    const l = locatePick(D, { page: p.id, sec: pl.id }) as Any; expect(l.linked).toBe(true); expect(l.edit).toBe(b.section); expect(l.sec).toBe(pl);
    const bp = locatePick(D, { page: '_blk/' + b.id, sec: '_bp' }) as Any; expect(bp.host).toBe('block'); expect(bp.edit).toBe(b.section);
    const f = D.flows[0]; const fl = locatePick(D, { part: 'flow', flow: f.id, item: 0 }) as Any; expect(fl.kind).toBe('flow'); expect(fl.item).toBe(f.items[0]);
    const m = D.modals.find((x: Any) => x.type !== 5); if (m) expect(locatePick(D, { modal: m.id })).toMatchObject({ kind: 'modal' });
    expect(locatePick(D, { page: p.id, sec: 'nope' })).toBe(null);
    expect(locatePick(D, { page: '', sec: '' })).toBe(null);
  });
});

describe('edit slots know their list', () => {
  it('each box inside a list entry points at that entry, so it can be added, copied or removed from the preview', () => {
    const card = { title: 'A' }, other = { title: 'B' };
    const obj: Any = { head: 'x', cards: [card, other] };
    const fields: Any = [['head', 'text', 'Heading'], ['cards', 'list', 'Cards', { itemName: 'card', title: 'title', blank: () => ({ title: '' }), fields: [['title', 'text', 'Title']] }]];
    const slots = editSlots(obj, fields);
    expect(slots[0].item).toBeNull();
    expect(slots[1].item.list).toBe(obj.cards);
    expect(slots[1].item.entry).toBe(card);
    expect(slots[2].item.entry).toBe(other);
    expect(slots[1].item.name).toBe('card');
    expect(typeof slots[1].item.blank).toBe('function');
  });
});

describe('ready-made modals and topics in the gallery', () => {
  it('offers ready-made modals only when making a new modal, and builds them', async () => {
    const { galleryEntries, sectionForEntry, galleryTopics, searchGallery } = await import('../src/studio/pagetools');
    const { SECTION_TYPES, SECTION_BLANK, normalize } = await import('../src/studio/data');
    const cfg = normalize(null);
    expect(galleryEntries(cfg, SECTION_TYPES, { inModal: true }).some((e) => e.kind === 'modal')).toBe(false);
    const all = galleryEntries(cfg, SECTION_TYPES, { inModal: true, newModal: true });
    const m = all.find((e) => e.key === 'm:mt-service');
    expect(m).toBeTruthy();
    const secs = sectionForEntry(cfg, m, SECTION_BLANK);
    expect(Array.isArray(secs) && secs.length).toBe(4);
    const topics = galleryTopics(all).map((t) => t[0]);
    expect(topics).toContain('intro'); expect(topics).toContain('offers'); expect(topics).not.toContain('modals'); expect(topics).not.toContain('plain');
    const offers = searchGallery(all, '', 'all', 'offers');
    expect(offers.length).toBeGreaterThan(0); expect(offers.every((e: Any) => e.group === 'offers')).toBe(true);
    expect(searchGallery(all, '', 'modal', 'offers')).toEqual([]);
  });
});
