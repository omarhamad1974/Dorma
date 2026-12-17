import { beforeEach, describe, expect, it, vi } from 'vitest';

/* A tiny stand-in for the database row of the draft: it behaves like migration 0024
   (every change to the config raises rev; "update … where rev = X" matches nothing when rev moved on). */
const row = { config: { site: { brand: 'start' } } as unknown, rev: 1, updated_at: '2026-12-15T12:00:00Z' };
const rpcCalls: Array<[string, unknown]> = [];
function table() {
  let filters: Record<string, unknown> = {}; let patch: Record<string, unknown> | null = null; let sel = false;
  const q: Record<string, unknown> = {
    select: (cols?: string) => { sel = true; void cols; return q; },
    update: (p: Record<string, unknown>) => { patch = p; return q; },
    insert: () => q, upsert: () => q,
    eq: (k: string, v: unknown) => { filters[k] = v; return q; },
    maybeSingle: async () => ({ data: { ...row }, error: null }),
    then: (res: (v: unknown) => unknown) => {
      let out: { data: unknown; error: null };
      if (patch) {
        const ok = Object.entries(filters).every(([k, v]) => k === 'id' || (row as Record<string, unknown>)[k] === v);
        if (!ok) out = { data: [], error: null };
        else { row.config = patch.config; row.rev += 1; out = { data: sel ? [{ rev: row.rev }] : null, error: null }; }
      } else out = { data: [{ ...row }], error: null };
      filters = {}; patch = null; sel = false;
      return Promise.resolve(out).then(res);
    },
  };
  return q;
}
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => table(),
    rpc: async (name: string, args: unknown) => { rpcCalls.push([name, args]); if (name === 'publish_draft' && (args as { p_rev?: number }).p_rev !== row.rev) return { data: null, error: { message: 'draft_changed: x', code: 'P0409' } }; return { data: true, error: null }; },
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() { /* none */ } } } }) },
  }),
}));

/* store.ts pulls in the site renderer, which expects a browser: give it just enough of one */
const mem = new Map<string, string>();
vi.stubGlobal('innerWidth', 1200); vi.stubGlobal('innerHeight', 800);
vi.stubGlobal('addEventListener', () => { /* none */ }); vi.stubGlobal('removeEventListener', () => { /* none */ });
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } });
vi.stubGlobal('location', { search: '', hash: '', origin: 'http://x', pathname: '/' });
vi.stubGlobal('document', { addEventListener() { /* none */ }, documentElement: { classList: { add() { /* none */ }, toggle() { /* none */ }, remove() { /* none */ } }, style: { setProperty() { /* none */ } } }, visibilityState: 'visible', createElement: () => ({ style: {}, classList: { add() { /* none */ } }, setAttribute() { /* none */ }, append() { /* none */ } }), querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, head: { append() { /* none */ } }, body: { append() { /* none */ } } });
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() { /* none */ }, addListener() { /* none */ } }));

describe('one draft on two devices', () => {
  beforeEach(async () => {
    await import('../src/studio/site'); // same load order as the app (the site renderer first), because the two import each other
 row.config = { site: { brand: 'start' } }; row.rev = 1; rpcCalls.length = 0; });

  it('saves when this studio holds the newest revision, and moves its revision on', async () => {
    const { Store, saveDraft } = await import('../src/studio/store');
    Store.mode = 'db'; Store.siteId = ''; Store.isOwner = true; Store.draft = { site: { brand: 'mine' } }; Store.savedDraft = { site: { brand: 'start' } }; Store.draftRev = 1; Store.conflict = null;
    await saveDraft();
    expect(Store.status).toBe('saved'); expect(row.rev).toBe(2); expect(Store.draftRev).toBe(2);
    expect((row.config as { site: { brand: string } }).site.brand).toBe('mine');
  });

  it('holds a save back, overwrites nothing and asks, when another device saved first', async () => {
    const { Store, saveDraft } = await import('../src/studio/store');
    const asked = vi.fn(); Store.onConflict = asked;
    Store.mode = 'db'; Store.siteId = ''; Store.isOwner = true; Store.draft = { site: { brand: 'stale pc' } }; Store.savedDraft = { site: { brand: 'start' } }; Store.draftRev = 1; Store.conflict = null;
    row.config = { site: { brand: 'from mobile' } }; row.rev = 2; // the phone saved in between
    await saveDraft();
    expect(Store.status).toBe('conflict'); expect(Store.conflict).not.toBeNull(); expect(asked).toHaveBeenCalled();
    expect((row.config as { site: { brand: string } }).site.brand).toBe('from mobile'); expect(row.rev).toBe(2);
    // later autosaves and Publish stay on hold until a choice is made
    await saveDraft(); expect(row.rev).toBe(2);
    const { publishDraft } = await import('../src/studio/store');
    expect(await publishDraft()).toBe(false); expect(rpcCalls.find((c) => c[0] === 'publish_draft')).toBeUndefined();
  });

  it('loads their version, then saves and publishes normally; "keep mine" replaces theirs', async () => {
    const { Store, saveDraft, useTheirDraft, keepMyDraft, publishDraft } = await import('../src/studio/store');
    Store.onConflict = () => { /* asked */ };
    Store.mode = 'db'; Store.siteId = ''; Store.isOwner = true; Store.draft = { site: { brand: 'stale pc' } }; Store.draftRev = 1; Store.conflict = null; Store.status = 'pending';
    row.config = { site: { brand: 'from mobile' } }; row.rev = 2;
    await saveDraft(); expect(Store.conflict).not.toBeNull();
    expect(await useTheirDraft()).toBe(true);
    expect(Store.conflict).toBeNull(); expect(Store.draftRev).toBe(2); expect((Store.draft as { site: { brand: string } }).site.brand).toBe('from mobile');
    expect(await publishDraft()).toBe(true);
    // Publish saves first (which moves the revision on), then publishes against the newest revision it holds
    expect(rpcCalls.find((c) => c[0] === 'publish_draft')?.[1]).toEqual({ p_rev: row.rev });
    // and the other choice
    Store.draft = { site: { brand: 'mine again' } }; Store.savedDraft = { site: { brand: 'older' } }; Store.draftRev = 1; await saveDraft(); // both changed the brand: a real clash expect(Store.conflict).not.toBeNull();
    expect(await keepMyDraft()).toBe(true);
    expect((row.config as { site: { brand: string } }).site.brand).toBe('mine again');
    expect(rpcCalls.some((c) => c[0] === 'save_snapshot')).toBe(true); // theirs was kept as a version first
  });

  it('combines edits by itself when the two devices changed different things', async () => {
    const { Store, saveDraft } = await import('../src/studio/store');
    const asked = vi.fn(); Store.onConflict = asked;
    Store.mode = 'db'; Store.siteId = ''; Store.isOwner = true; Store.conflict = null;
    Store.savedDraft = { site: { brand: 'start' }, pages: [{ id: 'home', title: 'Home' }, { id: 'about', title: 'About' }] };
    Store.draft = { site: { brand: 'start' }, pages: [{ id: 'home', title: 'Home from PC' }, { id: 'about', title: 'About' }] }; Store.draftRev = 1;
    row.config = { site: { brand: 'from mobile' }, pages: [{ id: 'home', title: 'Home' }, { id: 'about', title: 'About' }, { id: 'new', title: 'New from mobile' }] }; row.rev = 2;
    const home = Store.draft.pages[0];
    await saveDraft();
    await new Promise((r) => setTimeout(r, 0));
    expect(asked).not.toHaveBeenCalled(); expect(Store.conflict).toBeNull(); expect(Store.status).toBe('saved');
    const c = row.config as { site: { brand: string }; pages: Array<{ id: string; title: string }> };
    expect(c.site.brand).toBe('from mobile'); expect(c.pages.map((p) => p.title)).toEqual(['Home from PC', 'About', 'New from mobile']);
    expect(Store.draft.pages[0]).toBe(home); // the open editor keeps working on the same objects
    expect(Store.tookOthers).toBe(true); expect(Store.notice && Store.notice.kind).toBe('merged');
  });

  it('keeps working exactly as before when the database has no revision column yet', async () => {
    const { Store, saveDraft } = await import('../src/studio/store');
    Store.mode = 'local'; Store.siteId = ''; Store.draft = { site: { brand: 'x' } }; Store.draftRev = null; Store.conflict = null;
    await saveDraft(); expect(Store.status).toBe('saved');
  });
});
