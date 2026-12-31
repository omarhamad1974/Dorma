import { describe, expect, it } from 'vitest';
import { FROM_DORMA, filesIn, folderOn, folderState, fromDorma, linkedView, linksOf, markShared, refreshLinked, setFolder, takeFile, usedElsewhere } from '../src/studio/sharedlib';
import { normalize } from '../src/studio/data';
import { makeOwnCopies } from '../src/studio/libtools';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
it('the choice survives a save and a reload, and Dorma never gets one', () => {
  const libLinks = { folders: ['events'], except: ['booths'] };
  expect((normalize({ media: [], libLinks }) as Any).libLinks).toEqual(libLinks); expect('libLinks' in normalize({ media: [] })).toBe(false);
});
const src = (): Any => ({
  categories: [{ id: 'print', kind: 'service', label: 'Print' }, { id: 'events', parent: 'print', label: 'Events' }, { id: 'booths', parent: 'events', label: 'Booths' }, { id: 'lights', parent: 'events', label: 'Lights' }, { id: 'logos', label: 'Logos' }],
  media: [
    { id: 'a', kind: 'image', category: 'booths', label: 'Booth', assetId: '2026-12/a.webp', url: 'u/a', division: 'print' },
    { id: 'b', kind: 'video', category: 'lights', assetId: '2026-12/b.mp4', url: 'u/b' },
    { id: 'c', kind: 'image', category: 'logos', assetId: '2026-12/c.webp', url: 'u/c' },
    { id: 'd', kind: 'image', category: 'booths', hidden: true, assetId: '2026-12/d.webp' },
    { id: 'e', kind: 'scene', category: 'booths' },
    { id: 'g', kind: 'image', category: 'booths', fromGuest: true, assetId: '2026-12/g.webp' },
  ],
});
const none = { folders: [], except: [] };
const ids = (l: Any[]) => l.map((x) => x.id);

describe('choosing Dorma folders', () => {
  it('takes everything under a folder, and new folders later', () => {
    const s = src(), l = setFolder(s, none, 'events', true);
    expect(l).toEqual({ folders: ['events'], except: [] });
    expect(ids(linkedView(s, l).media)).toEqual(['a', 'b']);
    s.categories.push({ id: 'stages', parent: 'events' }); s.media.push({ id: 'n', kind: 'image', category: 'stages', assetId: 'n' });
    expect(ids(linkedView(s, l).media)).toEqual(['a', 'b', 'n']);
    expect(ids(linkedView(s, l).categories)).not.toContain('print');
  });
  it('leaves a branch out, and takes a folder inside it back in', () => {
    const s = src(); let l = setFolder(s, none, 'print', true); l = setFolder(s, l, 'events', false);
    expect(folderState(s, l, 'print')).toBe('some'); expect(folderOn(s, l, 'booths')).toBe(false);
    l = setFolder(s, l, 'booths', true);
    expect(ids(linkedView(s, l).media)).toEqual(['a']);
    l = setFolder(s, l, 'print', true);
    expect(l).toEqual({ folders: ['print'], except: [] }); expect(folderState(s, l, 'print')).toBe('on');
    expect(setFolder(s, l, 'print', false)).toEqual(none);
  });
  it('never offers hidden files, guests’ uploads or drawn scenes', () => { expect(filesIn(src(), 'booths')).toBe(1); });
  it('reads any saved shape', () => { expect(linksOf({ libLinks: { folders: ['x', 'x', 3] } })).toEqual({ folders: ['x'], except: [] }); expect(linksOf({})).toEqual(none); });
  it('a loop or a folder that is gone shows nothing', () => { expect(linkedView(src(), { folders: ['gone'], except: [] }).media).toEqual([]); });
});

describe('using a file', () => {
  it('makes one record, no matter how often it is picked, and never touches Dorma', () => {
    const s = src(), before = JSON.stringify(s), cfg: Any = { media: [{ id: 'a', assetId: 'sites/x/own.webp' }], categories: [] };
    const m = takeFile(cfg, s.media[0]);
    expect(m).toMatchObject({ id: 'a-2', category: FROM_DORMA, assetId: '2026-12/a.webp', from: { site: 'dorma', id: 'a' } }); expect(m.division).toBeUndefined();
    expect(takeFile(cfg, s.media[0])).toBe(m); expect(cfg.media).toHaveLength(2); expect(ids(cfg.categories)).toEqual([FROM_DORMA]);
    m.label = 'Mine'; expect(JSON.stringify(s)).toBe(before);
  });
  it('follows a renamed file and keeps the site’s own words', () => {
    const s = src(), cfg: Any = { media: [] }, m = takeFile(cfg, s.media[0]); m.alt = 'Ours';
    s.media[0].assetId = '2026-12/new.webp'; s.media[0].url = 'u/new'; s.media[0].alt = 'Theirs';
    expect(refreshLinked(cfg, s)).toBe(1); expect(m).toMatchObject({ assetId: '2026-12/new.webp', url: 'u/new', alt: 'Ours' }); expect(refreshLinked(cfg, s)).toBe(0);
    s.media = []; expect(refreshLinked(cfg, s)).toBe(0); expect(m.url).toBe('u/new');
  });
  it('an own copy no longer follows Dorma', async () => {
    const s = src(), cfg: Any = { media: [] }, m = takeFile(cfg, { ...s.media[0], thumbId: '2026-12/t.webp', thumb: 'u/t' });
    const r = await makeOwnCopies(cfg, (p: string) => p.startsWith('sites/x/'), async (p: string) => ({ id: 'sites/x/' + p, url: 'own/' + p }));
    expect(r.failed).toBe(0); expect(m.thumbId).toBe('sites/x/2026-12/t.webp'); expect(fromDorma(m)).toBe(false);
    s.media[0].assetId = 'z'; expect(refreshLinked(cfg, s)).toBe(0);
  });
  it('a new site made on Dorma’s files says so', () => {
    const cfg: Any = { media: [{ id: 'a', assetId: '2026-12/a.webp' }, { id: 'k', assetId: 'sites/new/k.webp' }, { id: 'p', path: '3d-models/x.glb' }] };
    expect(markShared(cfg)).toBe(1); expect(fromDorma(cfg.media[0])).toBe(true); expect(cfg.media[1].from).toBeUndefined();
  });
});

it('finds which sites show a file, stills and cut-outs included', () => {
  const r = usedElsewhere(['f', 't', 'x'], [{ name: 'Koko', media: [[{ id: 1, assetId: 'f' }], [{ id: 1, assetId: 'f', thumbId: 't' }], null] }, { name: 'B', media: [[{ cutoutId: 'f' }]] }]);
  expect(r.get('f')).toEqual(['Koko', 'B']); expect(r.get('t')).toEqual(['Koko']); expect(r.has('x')).toBe(false);
});
