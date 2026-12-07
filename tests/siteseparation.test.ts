import { describe, expect, it } from 'vitest';
import { borrowedMedia, makeOwnCopies } from '../src/studio/libtools';
import { filterEnquiries } from '../src/studio/inbox';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
/* same rule as store.ts ownsMediaPath (store.ts needs a browser to import) */
const owns = (site: string) => (p: string) => (site ? p.startsWith(`sites/${site}/`) : !p.startsWith('sites/'));

describe('each site keeps its own picture files', () => {
  const cfg = (): Any => ({ media: [
    { id: 'a', assetId: '2026-11/logo.webp', url: 'u/2026-11/logo.webp' },
    { id: 'b', assetId: '2026-11/logo.webp', url: 'u/2026-11/logo.webp' },
    { id: 'c', assetId: 'sites/shop/2026-12/own.webp', url: 'u/own' },
    { id: 'd', kind: 'scene' },
    { id: 'e', ext: 'https://example.com/x.jpg' },
  ] });
  it('finds files stored outside the site folder, once per file', () => {
    const list = borrowedMedia(cfg(), owns('shop'));
    expect(list.map((b: Any) => b.assetId)).toEqual(['2026-11/logo.webp']);
    expect(list[0].items.map((m: Any) => m.id)).toEqual(['a', 'b']);
    expect(borrowedMedia(cfg(), owns('')).map((b: Any) => b.assetId)).toEqual(['sites/shop/2026-12/own.webp']);
  });
  it('copies each borrowed file once and points every item at the copy', async () => {
    const c = cfg(), seen: string[] = [];
    const r = await makeOwnCopies(c, owns('shop'), async (id: string) => { seen.push(id); return { id: 'sites/shop/2026-12/logo.webp', url: 'u/new' }; });
    expect(r).toEqual({ done: 1, failed: 0 });
    expect(seen).toEqual(['2026-11/logo.webp']);
    expect(c.media[0].assetId).toBe('sites/shop/2026-12/logo.webp');
    expect(c.media[1].url).toBe('u/new');
    expect(c.media[2].assetId).toBe('sites/shop/2026-12/own.webp');
  });
  it('counts a failed copy and leaves the item as it was', async () => {
    const c = cfg();
    const r = await makeOwnCopies(c, owns('shop'), async () => { throw new Error('offline'); });
    expect(r).toEqual({ done: 0, failed: 1 });
    expect(c.media[0].assetId).toBe('2026-11/logo.webp');
  });
});

describe('Inbox site filter', () => {
  const rows: Any[] = [{ id: 1, status: 'new', kind: 'contact', site: null }, { id: 2, status: 'new', kind: 'contact', site: 'the-wayout' }];
  it('shows every site, only Dorma, or one site', () => {
    expect(filterEnquiries(rows, { site: 'all' }).length).toBe(2);
    expect(filterEnquiries(rows, { site: '' }).map((e: Any) => e.id)).toEqual([1]);
    expect(filterEnquiries(rows, { site: 'the-wayout' }).map((e: Any) => e.id)).toEqual([2]);
  });
});
