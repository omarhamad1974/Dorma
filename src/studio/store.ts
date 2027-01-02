/* ================= STORAGE =================
   live  = what visitors see (site_config row 'live')
   draft = what the studio is editing (row 'draft', autosaved), published to live on demand
   Without Supabase (VITE_OFFLINE=1 or no keys), both live in this browser only. */
import { filesFor } from './mediadivision';
import { usedElsewhere } from './sharedlib';
import { withCompany } from './factsheet';
import { SYSTEM_ID, isSystem } from './dormax';
import { FN_TIMEOUT_MS, STOPPED as AI_STOPPED, TIMED_OUT as AI_TIMED_OUT } from './aicall';
import { jobPrice } from './printforms';
import { cleanCosts } from './printcost';
import { syncAction, isDraftChanged, CONFLICT_MSG, deviceKind, makeStamp, fromText, fromElsewhere, publishPlan, needsTimeout, REST_TIMEOUT_MS, makeLoopGuard, LOOP_MSG } from './draftsync';
import { merge3, patchInPlace, same } from './draftmerge';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { MEDIA_BUCKET, SUPABASE_ANON_KEY, SUPABASE_URL, online, siteParam } from '../config';
import { notPublished } from './sitekits';
import { normalize } from './data';
import { normalizeSocial, startSocial } from './social';
import { seoSlug } from './libtools';
export { normalize };
import { clone } from './core';
import { currentTag, rememberTag, tagFromUrl, withoutTag } from './campaigntags';
import { Site, renderSite } from './site';
import { Admin, renderAdmin } from './admin';
import { leaveStudioText } from './comfort';
import { renderProposal } from './proposalsite';
import { dataBytes, addRecord } from './pubtime';
import { renderClientPortal } from './clientsite';
import { withoutTest } from './testpage';
import { insteadNow, isSpot, seenKey, seesSite, spotDue, spotGate, spotOf, spotState } from './spotlight';
import { OWNER_PERMS, loginAddress, cleanPerms, configAreas, missing, refusalText } from './roles';

// The settings object is free-form JSON shaped like STARTER.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Config = any;
export type Status = 'saved' | 'pending' | 'saving' | 'error' | 'published' | 'conflict';

export const Store = {
  mode: 'local' as 'db' | 'local',
  /** '' = Dorma (site_config). Another site made in the studio (table sites, migration 0016) when the address has ?site=<id>. */
  siteId: siteParam(),
  /** The other site's name, kit and last Publish (studio header and Sites and kits). */
  siteInfo: null as null | { id: string; name: string; kind: string; published_at: string | null; hasPrev: boolean },
  session: null as Session | null,
  canEdit: false,
  /** Levels per area for the signed-in account (roles.js). The owner has everything; offline counts as owner. */
  perms: null as Record<string, string> | null,
  isOwner: false,
  /** A temporary guest account (0032): the only thing it opens is its upload page (dishdrop.js renderGuest). */
  guest: null as null | { ok: boolean; name: string; until: string },
  /** The draft as last saved, to tell which areas an unsaved change touches. */
  savedDraft: null as Config,
  /** Called when the database refused a save (role not allowed): the studio reloads the draft. */
  onRefused: null as null | ((msg: string) => void),
  live: null as Config,
  draft: null as Config,
  liveAt: 0,
  /** True while visitors see the copy shipped with the site (Supabase was slow or unreachable). */
  fromCopy: false,
  /** Store.live is only a Spotlight page's part of the settings (spotlight.js spotCopy): never edit or save it. */
  stub: false,
  /** The last rebuild request after a Publish (studio → Pages and content → Site basics → Google and sharing). */
  /** Timings of the last Publishes (pubtime.js), newest last; kept in this browser. */
  pubLog: [] as any[],
  pubStart: 0,
  rebuild: null as null | { at: number; reply: { ok: boolean; code?: string; message?: string } },
  draftAt: 0,
  /** The draft's revision this studio loaded (migration 0024). null = the database has no revision yet: no checks. 0 = no draft saved yet. */
  draftRev: null as number | null,
  /** Set while the draft was changed from another device and this studio has not chosen yet: saving and Publish wait. */
  conflict: null as null | { rev: number; at: string },
  /** The draft keeps moving on from another window: automatic combining is off until Start fresh (draftsync.js makeLoopGuard). */
  loop: false,
  /** Called when that happens (the studio asks what to do). */
  onConflict: null as null | (() => void),
  /** Called after a newer draft from another device was loaded quietly (the studio draws itself again). */
  onRemote: null as null | (() => void),
  /** The database notes which device saved and published (migration 0025). */
  hasDevice: false,
  /** Device stamp of the last save of the draft, and of the last Publish (draftsync.js makeStamp). */
  draftDevice: '',
  liveDevice: '',
  /** This window loaded or combined changes made elsewhere since its last Publish (Publish then shows what goes live). */
  tookOthers: false,
  /** Where both devices changed the same thing (draftmerge.js), shown in the "Changed on another device" window. */
  clashes: [] as string[],
  /** A line for the banner at the top of the studio: the draft or the live site changed elsewhere. */
  notice: null as null | { kind: 'loaded' | 'merged' | 'published'; text: string },
  onNotice: null as null | (() => void),
  saving: false,
  queued: false,
  timer: 0 as ReturnType<typeof setTimeout> | 0,
  status: 'saved' as Status,
  statusMsg: '',
  listeners: [] as Array<() => void>,
};

/** This window's device stamp: phone/tablet/computer, an id kept in this browser, an id for this page load. */
let stampCache = '';
const rnd = (): string => Math.random().toString(36).slice(2, 8);
export function myStamp(): string {
  if (stampCache) return stampCache;
  let b = '';
  try { b = localStorage.getItem('dorma.browserId') || ''; if (!b) { b = rnd(); localStorage.setItem('dorma.browserId', b); } } catch { b = b || rnd(); }
  stampCache = makeStamp(deviceKind(typeof navigator !== 'undefined' ? navigator.userAgent : ''), b, rnd());
  return stampCache;
}
function notice(kind: 'loaded' | 'merged' | 'published', text: string): void {
  Store.notice = { kind, text };
  if (Store.onNotice) Store.onNotice();
}

const LS = {
  get(k: string): unknown {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; }
  },
  set(k: string, v: unknown): void {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ }
  },
};

/** Table and function calls give up after 25 seconds, so a bad connection shows an error and retries instead of "Saving…" for ever. */
const timedFetch: typeof fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
  if (!needsTimeout(url) || typeof AbortController === 'undefined') return fetch(input, init);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), REST_TIMEOUT_MS);
  const outer = init && init.signal;
  if (outer) { if (outer.aborted) ctl.abort(); else outer.addEventListener('abort', () => ctl.abort(), { once: true }); }
  return fetch(input, { ...init, signal: ctl.signal }).finally(() => clearTimeout(t));
};
let client: SupabaseClient | null = null;
export function db(): SupabaseClient {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    global: { fetch: timedFetch },
  });
  return client;
}

function setStatus(s: Status, msg = ''): void {
  Store.status = s; Store.statusMsg = msg; Store.listeners.forEach((f) => f());
}

async function checkEditor(): Promise<void> {
  Store.guest = null;
  if (!Store.session) { Store.canEdit = false; Store.perms = null; Store.isOwner = false; return; }
  const [ed, pm] = await Promise.all([db().rpc('is_editor'), db().rpc('my_perms')]);
  Store.canEdit = !ed.error && ed.data === true;
  if (pm.error) { Store.perms = Store.canEdit ? { ...OWNER_PERMS } : null; Store.isOwner = Store.canEdit; return; } // before migration 0010: every editor is an owner
  const p = pm.data as Record<string, string> | null;
  Store.isOwner = !!p && p.team === 'publish';
  if (!Store.canEdit && (!p || !Object.keys(p).length)) { const g = await db().rpc('dish_guest_me'); Store.guest = g.error ? null : (g.data as typeof Store.guest); }
  Store.perms = p ? (Store.isOwner ? { ...OWNER_PERMS } : cleanPerms(p)) : null;
}
/** May the signed-in account do this? (offline: yes) */
export const allowed = (area: string, need: string): boolean => Store.mode === 'local' || (!!Store.perms && ['none', 'view', 'edit', 'publish'].indexOf(Store.perms[area] || 'none') >= ['none', 'view', 'edit', 'publish'].indexOf(need) && need !== 'none');

/* ---------- the copy of the published site that ships with it (site-data.json) ----------
   Written by the pre-render step after every Publish (scripts/prerender.mjs). Visitors start from it when Supabase is
   slow or unreachable, so the site still opens with its real content if the database is paused or down.
   Studio → Pages and content → Site basics → Google and sharing → "Keep a copy of the content with the site". */
interface Baked { config: Config; updated_at: string; holding?: boolean }
async function bakedCopy(): Promise<Baked | null> {
  try {
    const r = await fetch(new URL('site-data.json', document.baseURI).href, { cache: 'no-cache' });
    if (!r.ok) return null;
    const d = await r.json();
    return d && d.config && typeof d.config === 'object' ? d : null;
  } catch { return null; }
}
const LIVE_WAIT = 1500; // ms to wait for Supabase once the copy is here
type LiveRow = { config: Config; updated_at: string } | null;
async function loadLive(sb: SupabaseClient, signedIn: boolean): Promise<void> {
  const liveP: Promise<LiveRow> = Promise.resolve(sb.from('site_config').select('config, updated_at').eq('id', 'live').maybeSingle())
    .then(({ data, error }) => (error || !data ? null : (data as LiveRow)), () => null);
  const use = (row: { config: Config; updated_at: string }) => { Store.live = normalize(row.config); Store.liveAt = Date.parse(row.updated_at) || 0; Store.stub = !!(row as Baked).holding; };
  if (signedIn) { // the studio compares against the database itself
    const row = await liveP;
    if (row) { use(row); return; }
    const b = await bakedCopy(); Store.live = normalize(b ? b.config : null); Store.liveAt = b ? Date.parse(b.updated_at) || 0 : 0; Store.stub = !!(b && b.holding); return;
  }
  const bakedP = bakedCopy();
  const first = await Promise.race([liveP.then((r) => ({ k: 'live' as const, r })), bakedP.then((b) => ({ k: 'baked' as const, b }))]);
  if (first.k === 'live' && first.r) { use(first.r); return; }
  const baked = first.k === 'baked' ? first.b : await bakedP;
  if (!baked) { const r = first.k === 'live' ? null : await liveP; Store.live = normalize(r ? r.config : null); Store.liveAt = r ? Date.parse(r.updated_at) || 0 : 0; return; }
  const soon = await Promise.race([liveP, new Promise<'late'>((res) => setTimeout(() => res('late'), LIVE_WAIT))]);
  if (soon && soon !== 'late') { use(soon); return; }
  use(baked); Store.fromCopy = true;
  if (soon === 'late') void liveP.then((row) => { // Supabase answered late: take a newer Publish, and show it if the visitor hasn't started reading
    if (!row || Date.parse(row.updated_at) === Store.liveAt) return;
    use(row); Store.fromCopy = false;
    const h = location.hash.slice(1), sp = seesSite(Store) ? null : insteadNow(Store.live), hold = !!sp && !document.querySelector(`[data-spot="${sp.id}"]`); // just switched on: always switch
    if ((hold || scrollY < 40) && (hold || !document.querySelector('#modalRoot .panel')) && h !== 'admin' && !/^(for|client|drop|dish)(\/|$)/.test(h)) route();
  });
}

/** Loads the live config. Returns once the first version is known (or the starter template on failure). */
export async function initStore(): Promise<void> {
  if (!online()) {
    Store.mode = 'local'; Store.canEdit = true; Store.perms = { ...OWNER_PERMS }; Store.isOwner = true;
    if (Store.siteId) { const r = localSites()[Store.siteId]; Store.live = r && r.live ? normalize(r.live) : notPublished(normalize(null), Store.siteId); return; }
    Store.live = normalize(LS.get('dorma.live'));
    return;
  }
  Store.mode = 'db';
  const sb = db();
  const { data: s } = await sb.auth.getSession();
  Store.session = s.session;
  if (Store.siteId) await loadSiteLive(sb); else await loadLive(sb, !!s.session);
  await checkEditor();
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') { Store.session = session; return; }
    const changed = (session?.user?.id || '') !== (Store.session?.user?.id || '');
    Store.session = session;
    // Sign-in or sign-out in another tab: show the right screen here too.
    if (changed) void checkEditor().then(() => { Store.draft = null; route(); });
  });
}

export async function loadDraft(): Promise<Config> {
  if (Store.draft) return Store.draft;
  if (Store.siteId) return loadSiteDraft();
  if (Store.mode === 'db') {
    let q = await db().from('site_config').select('config, updated_at, rev, device').eq('id', 'draft').maybeSingle();
    Store.hasDevice = !q.error;
    if (q.error) q = await db().from('site_config').select('config, updated_at, rev').eq('id', 'draft').maybeSingle(); // before 0025
    const hasRev = !q.error;
    if (q.error) q = await db().from('site_config').select('config, updated_at').eq('id', 'draft').maybeSingle(); // the revision column is not there yet
    const { data, error } = q as { data: { config: Config; updated_at: string; rev?: number; device?: string } | null; error: unknown };
    if (Store.stub && (error || !data)) throw new Error('The database did not answer. Reload in a moment.'); // never start a draft from the Coming soon copy
    Store.draftDevice = (data && data.device) || ''; Store.tookOthers = false;
    Store.draft = !error && data ? normalize(data.config) : clone(Store.live);
    Store.draftAt = data ? Date.parse(data.updated_at) : 0;
    Store.savedDraft = !error && data ? clone(data.config) : null;
    Store.draftRev = hasRev && !error ? (data ? Number(data.rev) || 0 : 0) : null; Store.conflict = null;
  } else {
    Store.draft = normalize(LS.get('dorma.draft') || Store.live);
  }
  return Store.draft;
}

export function scheduleSave(): void {
  if (Store.conflict) { setStatus('conflict', CONFLICT_MSG + '. Tap to choose.'); return; } // changes wait here until the choice is made
  setStatus('pending'); clearTimeout(Store.timer); Store.timer = setTimeout(saveDraft, 900);
}

/** The request timed out or was cut off (a weak connection), as opposed to the database refusing it. */
const isSlow = (e: unknown): boolean => !!e && ((e as { name?: string }).name === 'AbortError' || /abort|timeout|timed out|failed to fetch|networkerror|load failed/i.test(String((e as { message?: string }).message || '')));

function saveError(e: { code?: string; message?: string } | null): string {
  if (!e) return "Couldn't save. Check your connection and try again.";
  if (isSlow(e)) return 'The connection is too slow or cut off. Your changes are kept here; trying again in a moment.';
  const r = refusalText(e.message); if (r) return r;
  if (e.code === '42501' || /row-level security|permission/i.test(e.message || '')) return 'Your account can view the studio but not save changes.';
  if (e.code === 'PGRST301' || /jwt/i.test(e.message || '')) return 'Your sign-in expired. Sign in again to keep saving.';
  return "Couldn't save. Check your connection and try again.";
}

/** The device stamp goes with every save once the database has the column (migration 0025). */
const withDevice = <T extends Record<string, unknown>>(row: T): T => (Store.hasDevice ? { ...row, device: myStamp() } : row);
let mergeTries = 0;
const loopGuard = makeLoopGuard();

export async function saveDraft(): Promise<void> {
  clearTimeout(Store.timer);
  if (Store.conflict) { setStatus('conflict', CONFLICT_MSG + '. Tap to choose.'); return; }
  if (Store.saving) { Store.queued = true; return; }
  Store.saving = true; setStatus('saving');
  let refused = '';
  try {
    if (Store.mode === 'db') {
      const cfg = clone(Store.draft);
      /* Not the owner: check the role before sending, so a refusal can be explained (the database checks again). */
      if (!Store.isOwner && Store.savedDraft) {
        const bad = missing(Store.perms, configAreas(Store.savedDraft, cfg), 'edit');
        if (bad.length) throw { code: '42501', message: 'not allowed: ' + bad.join(', ') };
      }
      if (Store.draftRev == null) { // the database has no revision yet: save as before
        const { error } = Store.siteId
          ? await db().from('sites').update({ draft: cfg }).eq('id', Store.siteId)
          : await db().from('site_config').upsert({ id: 'draft', config: cfg });
        if (error) throw error;
      } else if (Store.draftRev === 0 && !Store.siteId && !Store.savedDraft) { // no draft row yet: make it (a second device that got there first makes this fail). A row that is there with revision 0 is updated below.
        const { data, error } = await db().from('site_config').insert(withDevice({ id: 'draft', config: cfg })).select('rev');
        if (error) throw error.code === '23505' ? { code: 'DRAFT_CONFLICT', message: 'draft_changed' } : error;
        Store.draftRev = Number((data && data[0] && data[0].rev) || 1);
      } else { // save only if nobody saved since this studio loaded it
        const { data, error } = Store.siteId
          ? await db().from('sites').update(withDevice({ draft: cfg })).eq('id', Store.siteId).eq('rev', Store.draftRev).select('rev')
          : await db().from('site_config').update(withDevice({ config: cfg })).eq('id', 'draft').eq('rev', Store.draftRev).select('rev');
        if (error) throw error;
        if (!data || !data.length) throw { code: 'DRAFT_CONFLICT', message: 'draft_changed' };
        Store.draftRev = Number(data[0].rev);
      }
      Store.savedDraft = cfg; mergeTries = 0; loopGuard.clear(); Store.loop = false;
      if (Store.hasDevice) Store.draftDevice = myStamp();
    } else if (Store.siteId) { const all = localSites(); if (all[Store.siteId]) { all[Store.siteId].draft = clone(Store.draft); LS.set(SITES_KEY, all); } }
    else LS.set('dorma.draft', Store.draft);
    Store.draftAt = Date.now(); setStatus('saved');
  } catch (e) {
    if (isDraftChanged(e)) {
      Store.saving = false; Store.queued = false;
      if (loopGuard.hit()) { Store.loop = true; await markConflict(); return; } // clashing again and again: stop combining, ask
      if (mergeTries < 3 && await mergeTheirs()) { mergeTries++; void saveDraft(); return; } // both sets of edits kept: save the combined draft
      await markConflict(); return;
    }
    const msg = saveError(e as { code?: string; message?: string });
    setStatus('error', msg);
    if (isSlow(e)) { clearTimeout(Store.timer); Store.timer = setTimeout(() => { void saveDraft(); }, 15000); } // nothing is lost: try again in a moment
    if (/not allowed/.test((e as Error)?.message || '')) refused = msg;
  }
  Store.saving = false;
  if (refused) { Store.queued = false; Store.draft = null; if (Store.onRefused) Store.onRefused(refused); return; }
  if (Store.queued) { Store.queued = false; void saveDraft(); }
}

const LOGKEY = 'dorma.pubLog';
function readLog(): any[] { try { const v = JSON.parse(localStorage.getItem(LOGKEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
function writeLog(l: any[]) { try { localStorage.setItem(LOGKEY, JSON.stringify(l)); } catch { /* storage blocked */ } }
export async function publishDraft(): Promise<boolean> {
  if (isSystem(Store.siteId)) return false; // Dorma X is not a website: nothing of it is ever live (dormax.js; the database refuses too)
  const t0 = Date.now(), t00 = Store.pubStart && t0 - Store.pubStart < 120000 ? Store.pubStart : t0; Store.pubStart = 0;
  await saveDraft(); const t1 = Date.now();
  if (Store.status === 'error') return false;
  if (Store.conflict) { if (Store.onConflict) Store.onConflict(); return false; }
  try {
    if (Store.siteId) await publishSite();
    else if (Store.mode === 'db') {
      const args: Record<string, unknown> = Store.draftRev == null ? {} : { p_rev: Store.draftRev };
      if (Store.hasDevice) args.p_device = myStamp();
      const { error } = await db().rpc('publish_draft', args);
      if (error) throw error;
    } else LS.set('dorma.live', Store.draft);
    const t2 = Date.now(), rec: any = { at: t2, bytes: dataBytes(Store.draft), checkMs: t0 - t00, saveMs: t1 - t0, liveMs: t2 - t1, totalMs: t2 - t00 };
    Store.pubLog = addRecord(Store.pubLog.length ? Store.pubLog : readLog(), rec); writeLog(Store.pubLog);
    Store.live = clone(Store.draft); Store.liveAt = Date.now(); Store.tookOthers = false; Store.liveDevice = myStamp(); setStatus('published');
    if (Store.notice && Store.notice.kind === 'published') Store.notice = null;
    if (Store.mode === 'db') { const tr = Date.now(); void requestRebuild().then((r) => { Store.rebuild = { at: Date.now(), reply: r }; rec.rebuildMs = Date.now() - tr; writeLog(Store.pubLog); }); }
    return true;
  } catch (e) {
    if (isDraftChanged(e)) { await markConflict(); if (Store.onConflict) Store.onConflict(); return false; }
    const m = (e as Error)?.message || '';
    setStatus('error', refusalText(m) || "Couldn't publish. " + m); return false;
  }
}
/** Checked the moment Publish is pressed (draftsync.js publishPlan): is there anything new, and did it come from elsewhere?
 *  null: the draft could not be saved, or it was changed on another device and the studio is asking what to do. */
export interface PublishCheck { plan: 'nothing' | 'ask' | 'go'; draftFrom: string; liveFrom: string; liveElsewhere: boolean; tookOthers: boolean }
export async function publishCheck(): Promise<PublishCheck | null> {
  const none: PublishCheck = { plan: 'go', draftFrom: '', liveFrom: '', liveElsewhere: false, tookOthers: false };
  if (Store.mode !== 'db' || Store.draftRev == null || !Store.hasDevice) return none;
  await saveDraft();
  if (Store.status === 'error') return null;
  if (Store.conflict) { if (Store.onConflict) Store.onConflict(); return null; }
  const was = Store.liveAt;
  await checkDraftFresh();
  if (Store.conflict) return null;
  const live = await serverLive(true); if (!live) return none;
  if (live.config) Store.live = normalize(clone(live.config));
  Store.liveAt = live.at; Store.liveDevice = live.device;
  const mine = myStamp();
  const liveElsewhere = live.at > was + 1000 && fromElsewhere(live.device, mine);
  const plan = publishPlan({ draftIsLive: same(withoutTest(Store.draft), withoutTest(Store.live)), draftStamp: Store.draftDevice, liveChangedElsewhere: liveElsewhere, tookOthers: Store.tookOthers, mine });
  const took = Store.tookOthers;
  if (plan === 'nothing') { Store.tookOthers = false; Store.listeners.forEach((f) => f()); }
  return { tookOthers: took, plan, draftFrom: fromText(Store.draftDevice, mine, Store.draftAt ? new Date(Store.draftAt).toISOString() : ''), liveFrom: live.at ? fromText(live.device, mine, live.iso) : '', liveElsewhere };
}
/* ---------- one draft, several devices (migration 0024, rules in draftsync.js) ---------- */
interface DraftHead { rev: number; updated_at: string }
async function serverHead(): Promise<DraftHead | null> {
  if (Store.mode !== 'db' || Store.draftRev == null) return null;
  const { data, error } = Store.siteId
    ? await db().from('sites').select('rev, updated_at').eq('id', Store.siteId).maybeSingle()
    : await db().from('site_config').select('rev, updated_at').eq('id', 'draft').maybeSingle();
  return error || !data ? null : { rev: Number((data as DraftHead).rev) || 0, updated_at: (data as DraftHead).updated_at };
}
async function serverDraft(): Promise<{ config: Config; rev: number; updated_at: string; device: string } | null> {
  if (Store.mode !== 'db') return null;
  const dev = Store.hasDevice ? ', device' : '';
  const { data, error } = Store.siteId
    ? await db().from('sites').select('draft, rev, updated_at' + dev).eq('id', Store.siteId).maybeSingle()
    : await db().from('site_config').select('config, rev, updated_at' + dev).eq('id', 'draft').maybeSingle();
  if (error || !data) return null;
  const d = data as unknown as { config?: Config; draft?: Config; rev: number; updated_at: string; device?: string };
  return { config: d.config ?? d.draft, rev: Number(d.rev) || 0, updated_at: d.updated_at, device: d.device || '' };
}
/** The live site as the database has it now, with when and where it was published. */
async function serverLive(withConfig: boolean): Promise<{ config?: Config; at: number; iso: string; device: string } | null> {
  if (Store.mode !== 'db' || !Store.hasDevice) return null;
  if (Store.siteId) {
    const { data, error } = await db().from('sites').select('published_at, published_device' + (withConfig ? ', live' : '')).eq('id', Store.siteId).maybeSingle();
    if (error || !data) return null;
    const d = data as unknown as { published_at: string | null; published_device?: string; live?: Config };
    return { config: d.live ? d.live : notPublished(normalize(null), Store.siteId), at: d.published_at ? Date.parse(d.published_at) || 0 : 0, iso: d.published_at || '', device: d.published_device || '' };
  }
  const { data, error } = await db().from('site_config').select('updated_at, device' + (withConfig ? ', config' : '')).eq('id', 'live').maybeSingle();
  if (error || !data) return null;
  const d = data as unknown as { updated_at: string; device?: string; config?: Config };
  return { config: d.config, at: Date.parse(d.updated_at) || 0, iso: d.updated_at, device: d.device || '' };
}
/** The published copy's own time, as the server has it (pubwatch.js compares it with the built pages). 0 = unknown. */
export async function publishedStamp(): Promise<number> { const l = await serverLive(false); return l ? l.at : 0; }
/** Someone published since this window last looked: take the new live copy (so "Draft differs from live" is right) and say where it came from. */
async function checkLiveFresh(): Promise<void> {
  const head = await serverLive(false);
  if (!head || head.at <= Store.liveAt + 1000) return;
  const row = await serverLive(true); if (!row) return;
  if (row.config) Store.live = normalize(clone(row.config));
  Store.liveAt = row.at; Store.liveDevice = row.device;
  if (fromElsewhere(row.device, myStamp())) notice('published', 'Published ' + fromText(row.device, myStamp(), row.iso) + '. The live site and this draft are compared with that version now.');
  Store.listeners.forEach((f) => f());
}
/** Another device saved the draft: keep both sets of edits when they touch different things (draftmerge.js). */
async function mergeTheirs(): Promise<boolean> {
  Store.clashes = [];
  if (!Store.draft || !Store.savedDraft) return false;
  const row = await serverDraft(); if (!row) return false;
  const base = normalize(clone(Store.savedDraft)), theirs = normalize(clone(row.config));
  const { value, clashes } = merge3(base, clone(Store.draft), theirs);
  if (clashes.length) { Store.clashes = clashes; return false; }
  patchInPlace(Store.draft, value);
  Store.savedDraft = clone(row.config); Store.draftRev = row.rev; Store.draftAt = Date.parse(row.updated_at) || 0; Store.draftDevice = row.device;
  Store.tookOthers = true; Store.conflict = null;
  notice('merged', 'Added the changes made ' + (fromText(row.device, myStamp(), row.updated_at) || 'on another device') + '. Your own changes here are kept too.');
  return true;
}
/** The draft moved on while this studio held an older one: stop saving and Publish until the person chooses. */
async function markConflict(): Promise<void> {
  const h = await serverHead();
  Store.conflict = { rev: h ? h.rev : -1, at: h ? h.updated_at : '' };
  setStatus('conflict', (Store.loop ? LOOP_MSG : CONFLICT_MSG + '. Tap to choose.'));
  if (Store.onConflict) Store.onConflict();
}
/** Compares this studio's revision with the database's. Loads a newer draft quietly when nothing is unsaved here, asks when something is. */
export async function checkDraftFresh(): Promise<'same' | 'loaded' | 'conflict' | 'skip'> {
  if (Store.mode !== 'db' || Store.draftRev == null || Store.saving || Store.conflict || !Store.draft) return 'skip';
  try { await checkLiveFresh(); } catch { /* the draft check below still runs */ }
  const head = await serverHead(); if (!head) return 'skip';
  const act = syncAction({ local: Store.draftRev, server: head.rev, dirty: Store.status === 'pending' || Store.queued });
  if (act === 'load') {
    const was = Store.draftDevice;
    if (await useTheirDraft()) {
      if (!same(Store.draft, Store.live)) Store.tookOthers = true;
      notice('loaded', 'This window was out of date, so it loaded the newer draft saved ' + (fromText(Store.draftDevice || was, myStamp(), Store.draftAt) || 'on another device') + '.');
      if (Store.onRemote) Store.onRemote(); return 'loaded';
    }
    return 'skip';
  }
  if (act === 'conflict') {
    if (loopGuard.hit()) { Store.loop = true; await markConflict(); return 'conflict'; }
    if (await mergeTheirs()) { scheduleSave(); return 'loaded'; }
    await markConflict(); return 'conflict';
  }
  return act === 'same' ? 'same' : 'skip';
}
/** Take the draft that is saved in the database; this studio's own copy is kept in this browser as a safety net. */
export async function useTheirDraft(): Promise<boolean> {
  const row = await serverDraft(); if (!row) return false;
  if (Store.draft && Store.status !== 'saved') LS.set(Store.siteId ? 'dorma.draftMine.' + Store.siteId : 'dorma.draftMine', Store.draft);
  Store.draft = normalize(row.config); Store.savedDraft = clone(row.config); Store.draftRev = row.rev; Store.draftAt = Date.parse(row.updated_at) || 0;
  Store.draftDevice = row.device; Store.clashes = [];
  Store.conflict = null; Store.queued = false; Store.loop = false; loopGuard.clear(); clearTimeout(Store.timer); setStatus('saved');
  return true;
}
/** Start fresh from the latest saved draft: forgets anything waiting or stuck in this window (a copy of unsaved changes stays in this browser), takes the draft from the database, then the studio reloads. */
export async function startFresh(): Promise<boolean> {
  Store.saving = false; Store.queued = false; Store.conflict = null; mergeTries = 0; clearTimeout(Store.timer);
  return useTheirDraft();
}
/** Keep this studio's copy and replace the one in the database. The other copy is saved as a version first, so it can still be restored. */
export async function keepMyDraft(): Promise<boolean> {
  const head = await serverHead(); if (!head) return false;
  if (!Store.siteId) { try { await db().rpc('save_snapshot', { p_label: 'Before keeping the copy from another device', p_kind: 'auto' }); } catch { /* the copy is still in the database until the save below */ } }
  else if (Store.hasDevice) { // other sites have no versions: their copy is kept on the site's row (Site care → Backups: put it back)
    const row = await serverDraft();
    if (row) { const { error } = await db().from('sites').update({ other_copy: row.config, other_copy_at: new Date().toISOString() }).eq('id', Store.siteId); if (error) return false; }
  }
  Store.draftRev = head.rev; Store.conflict = null; Store.clashes = []; Store.tookOthers = false;
  await saveDraft();
  return Store.status !== 'error' && Store.status !== 'conflict';
}
let watching = false;
/** Check for a newer draft when the tab comes back, and now and then while it is open, so an old tab never stays out of date. */
export function startDraftWatch(): void {
  if (watching || typeof document === 'undefined') return; watching = true;
  const run = () => { if (document.visibilityState === 'visible') void checkDraftFresh(); };
  /* a phone puts the tab to sleep when you switch apps: send a waiting change now rather than in a second */
  const flush = () => {
    if (Store.status === 'pending' || Store.queued) void saveDraft();
    if (Social.status === 'pending') void saveSocial();
    Object.values(Proposals.pending).forEach((row) => { void saveProposal(row); });
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); else run(); });
  addEventListener('pagehide', flush); addEventListener('focus', run); addEventListener('online', run);
  setInterval(run, 60000);
}

/** Areas changed since the last Publish that this account may not publish (empty: Publish is allowed). */
export const cantPublish = (): string[] => Store.mode === 'local' || Store.isOwner ? [] : missing(Store.perms, configAreas(Store.live, Store.draft), 'publish');
/** Tells the owner the draft is ready to go live (change log + badge). */
export async function requestApproval(note: string): Promise<boolean> {
  await saveDraft(); if (Store.status === 'error' || Store.status === 'conflict') return false;
  if (Store.mode !== 'db') return true;
  const { error } = await db().rpc('request_approval', { p_note: note || '' });
  return !error;
}

/* ---------- team: members, roles, change log (studio → Team, owner only) ----------
   Accounts are made by the edge function "team" (it holds the service key); roles and the log are plain tables
   guarded by row level security (migration 0010). */
export interface Member { user_id: string; expires_at?: string | null; email: string; name: string; role: string; disabled: boolean; last_sign_in_at?: string | null; created_at?: string | null; me?: boolean }
export interface Role { id: string; name: string; note: string; perms: Record<string, string>; builtin: boolean }
export interface LogRow { id: number; at: string; started_at: string; email: string; kind: 'edit' | 'publish' | 'request' | 'restore'; areas: string[]; saves: number; note: string; version_id: number | null; done: boolean }
export async function teamCall(action: string, body: Record<string, unknown> = {}): Promise<FnReply> {
  if (Store.mode !== 'db') return { ok: false, code: 'offline', message: 'The team is managed in the online studio.' };
  try {
    const { data, error } = await db().functions.invoke('team', { body: { action, ...body } });
    if (!error) return (data as FnReply) || { ok: false, code: 'empty', message: 'No answer came back. Try again.' };
    const status = (error as { context?: Response }).context?.status;
    if (status === 404) return { ok: false, code: 'not_deployed', message: 'The team service is not on Supabase yet. It is set up automatically when this update is merged.' };
    return { ok: false, code: 'unreachable', message: "Couldn't reach the team service. Check your connection and try again." };
  } catch { return { ok: false, code: 'unreachable', message: "Couldn't reach the team service. Check your connection and try again." }; }
}
export async function listRoles(): Promise<Role[]> {
  if (Store.mode !== 'db') return [];
  const { data, error } = await db().from('studio_roles').select('id, name, note, perms, builtin').order('builtin', { ascending: false }).order('name');
  return error ? [] : (data as Role[]);
}
export async function saveRole(r: Role, isNew: boolean): Promise<string | null> {
  const row = { id: r.id, name: r.name, note: r.note || '', perms: cleanPerms(r.perms) };
  const { error } = isNew ? await db().from('studio_roles').insert(row) : await db().from('studio_roles').update(row).eq('id', r.id);
  return error ? error.message : null;
}
export async function deleteRole(id: string): Promise<string | null> {
  const { error } = await db().from('studio_roles').delete().eq('id', id);
  return error ? (/foreign key|violates/i.test(error.message) ? 'Someone still has this role. Give them another role first.' : error.message) : null;
}
export async function changeLog(limit = 200): Promise<LogRow[]> {
  if (Store.mode !== 'db') return [];
  const { data, error } = await db().from('change_log').select('*').order('id', { ascending: false }).limit(limit);
  return error ? [] : (data as LogRow[]);
}
export async function undoChange(id: number): Promise<boolean> {
  const { data, error } = await db().rpc('undo_change', { p_id: id });
  if (error || !data) return false;
  Store.draft = null; await loadDraft(); return true;
}
export async function markRequestDone(id: number): Promise<boolean> {
  const { error } = await db().from('change_log').update({ done: true }).eq('id', id);
  return !error;
}

export const draftDiffers = (): boolean => !isSystem(Store.siteId) && !same(withoutTest(Store.draft), withoutTest(Store.live)); // the Test page is nothing to publish

/* ---------- published versions and backups (studio → Site care → Backups and versions) ----------
   site_versions holds every publish, hand-saved snapshots and the automatic "before restore / import" copies
   (migration 0006). Until 0006 is applied, the older columns still work: the list falls back to id and date. */
export interface Version { id: number; published_at: string; kind?: 'publish' | 'snapshot' | 'auto'; label?: string; pinned?: boolean; bytes?: number; mine?: boolean }
export async function listVersions(): Promise<Version[]> {
  if (Store.mode !== 'db') return [];
  const full = await db().rpc('version_list');
  if (!full.error) return (full.data as Version[]) || [];
  const { data } = await db().from('site_versions').select('id, published_at').order('id', { ascending: false }).limit(100);
  return ((data as Version[]) || []).map((v) => ({ ...v, kind: 'publish' as const }));
}
/** The full settings of one version (for restoring, downloading or comparing). */
export async function versionConfig(id: number): Promise<Config | null> {
  if (Store.mode !== 'db') return null;
  const { data, error } = await db().from('site_versions').select('config').eq('id', id).maybeSingle();
  return error || !data ? null : data.config;
}
/** Saves the current draft as a version without publishing it. kind 'auto' marks the safety copy made before a restore. */
export async function saveSnapshot(label: string, kind: 'snapshot' | 'auto' = 'snapshot'): Promise<boolean> {
  if (Store.mode !== 'db') return false;
  await saveDraft();
  if (Store.status === 'error' || Store.status === 'conflict') return false;
  const { error } = await db().rpc('save_snapshot', { p_label: label.slice(0, 120), p_kind: kind });
  return !error;
}
export async function updateVersion(id: number, label: string, pinned: boolean): Promise<boolean> {
  const { error } = await db().rpc('update_version', { p_id: id, p_label: label.slice(0, 120), p_pinned: pinned });
  return !error;
}
export async function deleteVersion(id: number): Promise<boolean> {
  const { data, error } = await db().rpc('delete_version', { p_id: id });
  return !error && data === true;
}
/** Puts an earlier version (or imported settings) into the draft, keeping a copy of the current draft first. */
export async function replaceDraft(config: Config, safetyLabel: string): Promise<boolean> {
  if (Store.mode === 'db') { const ok = await saveSnapshot(safetyLabel, 'auto'); if (!ok) return false; }
  else LS.set('dorma.draftBefore', Store.draft);
  Store.draft = normalize(config); await saveDraft();
  return Store.status !== 'error' && Store.status !== 'conflict';
}
/** Other sites: the copy that "Keep mine and replace theirs" replaced (migration 0025), or null. */
export async function siteOtherCopy(): Promise<{ config: Config; at: string } | null> {
  if (Store.mode !== 'db' || !Store.siteId || !Store.hasDevice) return null;
  const { data, error } = await db().from('sites').select('other_copy, other_copy_at').eq('id', Store.siteId).maybeSingle();
  const d = data as { other_copy: Config; other_copy_at: string } | null;
  return error || !d || !d.other_copy ? null : { config: d.other_copy, at: d.other_copy_at || '' };
}
/** Puts that copy back in the draft; the draft as it is now takes its place, so this can be swapped back. */
export async function swapSiteOtherCopy(): Promise<boolean> {
  const oc = await siteOtherCopy(); if (!oc) return false;
  await saveDraft(); if (Store.status === 'error' || Store.status === 'conflict') return false;
  const { error } = await db().from('sites').update({ other_copy: clone(Store.draft), other_copy_at: new Date().toISOString() }).eq('id', Store.siteId);
  if (error) return false;
  Store.draft = normalize(oc.config); await saveDraft();
  return !['error', 'conflict'].includes(Store.status as string);
}
export async function restoreVersion(id: number): Promise<boolean> {
  const c = await versionConfig(id);
  return c ? replaceDraft(c, 'Before restoring version ' + id) : false;
}
/** Database size in bytes (Supabase free plan: 500 MB), or 0 when unknown. */
export async function databaseSize(): Promise<number> {
  if (Store.mode !== 'db') return 0;
  const { data, error } = await db().rpc('database_size');
  return error ? 0 : Number(data) || 0;
}

/* ---------- keep-alive (studio → Site care → Health check) ----------
   A GitHub Actions job pings keep_alive() every day so the free Supabase project never pauses from being idle. */
export interface Ping { at: string; source: string; note: string }
export async function keepAliveLog(): Promise<{ ok: boolean; rows: Ping[] }> {
  if (Store.mode !== 'db') return { ok: false, rows: [] };
  const { data, error } = await db().rpc('keepalive_status');
  return { ok: !error, rows: (data as Ping[]) || [] };
}
export async function pingNow(): Promise<boolean> {
  if (Store.mode !== 'db') return false;
  const { error } = await db().rpc('keep_alive', { p_source: 'studio', p_note: 'Ping from the studio' });
  return !error;
}

/** Editors-only data that is not part of the site settings, for the backup file. */
export async function backupExtras(): Promise<{ social: Config; proposals: ProposalRow[] }> {
  const [social, proposals] = await Promise.all([loadSocial().catch(() => null), loadProposals(true).catch(() => [])]);
  return { social: social ? clone(social) : null, proposals: clone(proposals || []) };
}

/* ---------- social plan (studio → Social) ----------
   Templates, hashtags, the weekly rhythm and the calendar live in their own editors-only row (social_plan),
   so they are never published with the site. Until that table exists (or offline) they stay in this browser.
   One plan per site (migration 0039): 'main' = Dorma, 'site:<id>' = another site, which starts from its own name and
   services (social.js startSocial). */
const planId = (): string => (Store.siteId ? 'site:' + Store.siteId : 'main');
const planKey = (end = ''): string => 'dorma.social' + end + (Store.siteId ? '.' + Store.siteId : '');
const planBase = (): Config => (Store.siteId ? startSocial(Store.draft, location.origin + location.pathname + '?site=' + Store.siteId) : null);
export const Social = {
  data: null as Config,
  where: 'local' as 'db' | 'local',
  status: 'saved' as Status,
  timer: 0 as ReturnType<typeof setTimeout> | 0,
  saving: false,
  queued: false,
  listeners: [] as Array<() => void>,
  /** The studio's Undo listens here (admin.js): the plan changed, was redrawn, or came from another device. */
  watch: null as null | ((what: 'change' | 'drawn' | 'elsewhere') => void),
  /** Revision of the plan this studio holds (migration 0025); null = no check. base = the plan as last saved or loaded. */
  rev: null as number | null,
  base: null as Config,
  message: '',
};
function socialStatus(s: Status, msg = ''): void { Social.status = s; Social.message = msg; Social.listeners.forEach((f) => f()); }
export async function loadSocial(): Promise<Config> {
  if (Social.data) return Social.data;
  const local = LS.get(planKey());
  if (Store.mode === 'db') {
    let q = await db().from('social_plan').select('data, rev').eq('id', planId()).maybeSingle();
    const hasRev = !q.error;
    if (q.error) q = await db().from('social_plan').select('data').eq('id', planId()).maybeSingle(); // before 0025
    const { data, error } = q as { data: { data: Config; rev?: number } | null; error: unknown };
    if (!error) {
      Social.where = 'db'; Social.data = normalizeSocial(data ? data.data : local, planBase());
      Social.rev = hasRev ? (data ? Number(data.rev) || 0 : 0) : null; Social.base = data ? clone(Social.data) : null;
      if (!data && local) scheduleSocialSave(); // a plan kept in this browser before the table existed moves in
      return Social.data;
    }
  }
  Social.where = 'local'; Social.data = normalizeSocial(local, planBase());
  return Social.data;
}
export function scheduleSocialSave(): void {
  if (Social.watch) Social.watch('change');
  socialStatus('pending'); clearTimeout(Social.timer); Social.timer = setTimeout(saveSocial, 700);
}
export async function saveSocial(): Promise<void> {
  clearTimeout(Social.timer);
  if (!Social.data) return;
  if (Social.saving) { Social.queued = true; return; }
  Social.saving = true; socialStatus('saving');
  try {
    if (Social.where === 'db') {
      const out = clone(Social.data);
      if (Social.rev == null) { // no revision in the database yet: as before
        const { error } = await db().from('social_plan').upsert({ id: planId(), data: out });
        if (error) throw error;
      } else {
        const { data, error } = Social.rev === 0
          ? await db().from('social_plan').insert({ id: planId(), data: out }).select('rev')
          : await db().from('social_plan').update({ data: out }).eq('id', planId()).eq('rev', Social.rev).select('rev');
        if (error && error.code !== '23505') throw error;
        if (error || !data || !data.length) { // another device saved the plan first
          Social.saving = false;
          if (await socialFromElsewhere()) { void saveSocial(); return; }
          return;
        }
        Social.rev = Number(data[0].rev) || Social.rev + 1;
      }
      Social.base = out;
    }
    LS.set(planKey(), Social.data); // a copy in this browser too, so nothing is lost if the connection drops
    socialStatus('saved');
  } catch {
    LS.set(planKey(), Social.data); socialStatus('error');
  }
  Social.saving = false;
  if (Social.queued) { Social.queued = false; void saveSocial(); }
}

/** The social plan was saved from another device: keep both sets of edits, or load theirs and keep mine in this browser.
 *  true = combined (save again). */
async function socialFromElsewhere(): Promise<boolean> {
  const { data, error } = await db().from('social_plan').select('data, rev').eq('id', planId()).maybeSingle();
  if (error || !data) { socialStatus('error'); return false; }
  const theirs = normalizeSocial((data as { data: Config }).data), rev = Number((data as { rev: number }).rev) || 0;
  const { value, clashes } = merge3(Social.base ? normalizeSocial(clone(Social.base)) : {}, clone(Social.data), theirs);
  if (!clashes.length) { patchInPlace(Social.data, value); Social.rev = rev; Social.base = clone(theirs); if (Social.watch) Social.watch('elsewhere'); return true; }
  LS.set(planKey('Mine'), Social.data);
  patchInPlace(Social.data, theirs); Social.rev = rev; Social.base = clone(theirs); Social.queued = false; if (Social.watch) Social.watch('elsewhere');
  LS.set(planKey(), Social.data);
  socialStatus('error', 'The plan was changed on another device at the same place, so the newer plan is loaded. Your version is kept in this browser.');
  return false;
}

/* ---------- more sites and site kits (studio → Site care → Other sites; migration 0016) ----------
   Dorma stays in site_config. Every other site is one row of the table "sites" (draft, live, the live copy before the
   last Publish) and opens at the same address with ?site=<id>. Kits saved from a site are rows of "site_kits".
   Offline (or before the migration) both stay in this browser. */
const SITES_KEY = 'dorma.sites', KITS_KEY = 'dorma.kits';
interface LocalSite { name: string; kind: string; kit: string; draft: Config; live: Config | null; prev: Config | null; published_at: string | null; created_at: string }
function localSites(): Record<string, LocalSite> { const v = LS.get(SITES_KEY); return v && typeof v === 'object' ? (v as Record<string, LocalSite>) : {}; }
export interface SiteRow { id: string; name: string; kind: string; kit: string; published_at: string | null; created_at: string; updated_at?: string; hasLive: boolean; hasPrev: boolean; kb: number }
export interface KitRow { id: string; name: string; kind: string; note: string; created_at: string; kb: number }
const kb = (v: unknown): number => Math.round(JSON.stringify(v || {}).length / 1024);
/** True once the sites table exists (or offline, where sites live in this browser). */
export let sitesWhere: 'db' | 'local' | 'missing' = 'local';

async function loadSiteLive(sb: SupabaseClient): Promise<void> {
  const { data, error } = await sb.rpc('site_live', { p_id: Store.siteId });
  const row = !error && data && (data as { config?: Config }).config ? (data as { config: Config; updated_at: string }) : null;
  Store.live = row ? normalize(row.config) : notPublished(normalize(null), Store.siteId);
  Store.liveAt = row ? Date.parse(row.updated_at) || 0 : 0;
}
async function loadSiteDraft(): Promise<Config> {
  if (Store.mode === 'db') {
    let q = await db().from('sites').select('id, name, kind, draft, live, prev_live, published_at, updated_at, rev, device, published_device').eq('id', Store.siteId).maybeSingle();
    Store.hasDevice = !q.error;
    if (q.error) q = await db().from('sites').select('id, name, kind, draft, live, prev_live, published_at, updated_at, rev').eq('id', Store.siteId).maybeSingle(); // before 0025
    const hasRev = !q.error;
    if (q.error) q = await db().from('sites').select('id, name, kind, draft, live, prev_live, published_at, updated_at').eq('id', Store.siteId).maybeSingle();
    const { data, error } = q as { data: (Record<string, any> & { rev?: number }) | null; error: { message: string } | null };
    if (error || !data) { Store.siteInfo = null; throw new Error(error ? error.message : 'There is no site called ' + Store.siteId); }
    Store.siteInfo = { id: data.id, name: data.name, kind: data.kind, published_at: data.published_at, hasPrev: !!data.prev_live };
    Store.draft = normalize(data.draft); Store.savedDraft = clone(data.draft); Store.draftAt = Date.parse(data.updated_at) || 0;
    Store.draftRev = hasRev ? Number(data.rev) || 0 : null; Store.conflict = null;
    Store.draftDevice = data.device || ''; Store.liveDevice = data.published_device || ''; Store.tookOthers = false;
    Store.live = data.live ? normalize(data.live) : notPublished(normalize(null), Store.siteId);
    Store.liveAt = data.published_at ? Date.parse(data.published_at) || 0 : 0;
    return Store.draft;
  }
  const r = localSites()[Store.siteId];
  if (!r) { Store.siteInfo = null; throw new Error('There is no site called ' + Store.siteId); }
  Store.siteInfo = { id: Store.siteId, name: r.name, kind: r.kind, published_at: r.published_at, hasPrev: !!r.prev };
  Store.draft = normalize(r.draft);
  return Store.draft;
}
async function publishSite(): Promise<void> {
  if (Store.mode === 'db') {
    const args: Record<string, unknown> = Store.draftRev == null ? { p_id: Store.siteId } : { p_id: Store.siteId, p_rev: Store.draftRev };
    if (Store.hasDevice) args.p_device = myStamp();
    const { error } = await db().rpc('publish_site', args);
    if (error) throw error;
  } else {
    const all = localSites(), r = all[Store.siteId]; if (!r) throw new Error('There is no site called ' + Store.siteId);
    r.prev = r.live; r.live = clone(Store.draft); r.published_at = new Date().toISOString(); LS.set(SITES_KEY, all);
  }
  if (Store.siteInfo) { Store.siteInfo.hasPrev = !!Store.siteInfo.published_at || Store.siteInfo.hasPrev; Store.siteInfo.published_at = new Date().toISOString(); }
}
/** Every extra site, newest first. */
/** The websites. Dorma X is in the same table but is not one of them: it is kept in SystemSite (null = not set up). */
export const SystemSite = { row: null as SiteRow | null };
export async function listSites(): Promise<SiteRow[]> {
  const all = await allSites(); SystemSite.row = all.find((s) => isSystem(s.id)) || null;
  return all.filter((s) => !isSystem(s.id));
}
async function allSites(): Promise<SiteRow[]> {
  if (Store.mode === 'db') {
    const { data, error } = await db().from('sites').select('id, name, kind, kit, published_at, created_at, updated_at, draft, live, prev_live').order('created_at', { ascending: false });
    if (error) { sitesWhere = 'missing'; return []; }
    sitesWhere = 'db';
    return (data || []).map((r) => ({ id: r.id, name: r.name, kind: r.kind, kit: r.kit, published_at: r.published_at, created_at: r.created_at, updated_at: r.updated_at, hasLive: !!r.live, hasPrev: !!r.prev_live, kb: kb(r.draft) }));
  }
  sitesWhere = 'local';
  return Object.entries(localSites()).map(([id, r]) => ({ id, name: r.name, kind: r.kind, kit: r.kit, published_at: r.published_at, created_at: r.created_at, hasLive: !!r.live, hasPrev: !!r.prev, kb: kb(r.draft) }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
/** Makes a site (its draft only; it goes live with its first Publish). Returns an error message or null. */
export async function createSite(id: string, name: string, kind: string, kit: string, draft: Config): Promise<string | null> {
  if (Store.mode === 'db') {
    const { error } = await db().from('sites').insert({ id, name, kind, kit, draft });
    if (!error) return null;
    if (/duplicate|unique/i.test(error.message)) return 'There is already a site with the address "' + id + '". Pick another.';
    if (/row-level|permission/i.test(error.message)) return 'Only the owner can make new sites.';
    if (/relation .* does not exist|schema cache/i.test(error.message)) return 'The database step for extra sites is not on Supabase yet. It is added automatically when this update is merged.';
    return error.message;
  }
  const all = localSites(); if (all[id]) return 'There is already a site with the address "' + id + '". Pick another.';
  all[id] = { name, kind, kit, draft, live: null, prev: null, published_at: null, created_at: new Date().toISOString() }; LS.set(SITES_KEY, all);
  return null;
}
/** Reads Dorma X, lets `change` add to it and saves, only if nobody changed it in between. Returns an error message or null. */
export async function updateSystem(change: (draft: Config) => Config): Promise<string | null> {
  if (Store.mode !== 'db') { const all = localSites(), r = all[SYSTEM_ID]; if (!r) return 'Dorma X is not set up yet.'; r.draft = change(r.draft as Config); LS.set(SITES_KEY, all); return null; }
  for (let turn = 0; turn < 3; turn++) {
    const { data, error } = await db().from('sites').select('draft, rev').eq('id', SYSTEM_ID).maybeSingle();
    if (error || !data) return 'Dorma X could not be read. Nothing was changed.';
    const saved = await db().from('sites').update({ draft: change(data.draft as Config) }).eq('id', SYSTEM_ID).eq('rev', data.rev).select('rev');
    if (saved.error) return 'Not saved. Your role may not change Dorma X.';
    if (saved.data && saved.data.length) return null;
  }
  return 'Dorma X is being edited now. Try again in a moment.';
}
/** A site's draft and live settings, for Download a copy. */
export async function readSite(id: string): Promise<{ draft: Config; live: Config | null } | null> {
  if (Store.mode !== 'db') { const r = localSites()[id]; return r ? clone({ draft: r.draft, live: r.live || null }) : null; }
  const { data, error } = await db().from('sites').select('draft, live').eq('id', id).maybeSingle(); return error || !data ? null : (data as { draft: Config; live: Config | null });
}
/** The settings of Dorma X, to read. */
export async function readSystem(): Promise<Config | null> {
  if (Store.mode !== 'db') { const r = localSites()[SYSTEM_ID]; return r ? (r.draft as Config) : null; }
  const { data } = await db().from('sites').select('draft').eq('id', SYSTEM_ID).maybeSingle(); return data ? (data.draft as Config) : null;
}
/** Dorma X as another site reads it (fromsystem.js). src null and no error = it is not set up yet. */
export const SysLib = { src: null as Config | null, at: 0, error: '' };
export async function loadSystem(force = false): Promise<Config | null> {
  if (isSystem(Store.siteId)) return null;
  if (!force && SysLib.at && Date.now() - SysLib.at < 60000) return SysLib.src;
  try {
    if (Store.mode === 'db') { const { data, error } = await db().from('sites').select('draft').eq('id', SYSTEM_ID).maybeSingle(); if (error) throw error; SysLib.src = data ? (data.draft as Config) : null; }
    else SysLib.src = await readSystem();
    SysLib.at = Date.now(); SysLib.error = '';
  } catch { SysLib.error = 'Dorma X can’t be reached now.'; }
  return SysLib.src;
}
/** The services and folders of every website, for "who uses what" in Dorma X. null = it could not be read. */
export async function siteCategories(): Promise<{ name: string; categories: Config[] }[] | null> {
  if (Store.mode !== 'db') return Object.entries(localSites()).filter(([id]) => !isSystem(id)).map(([id, r]) => ({ name: r.name || id, categories: (r.draft as Config)?.categories || [] }));
  const { data, error } = await db().from('sites').select('id, name, categories:draft->categories'); if (error) return null;
  return ((data || []) as unknown as Config[]).filter((r) => !isSystem(String(r.id))).map((r) => ({ name: String(r.name || r.id), categories: Array.isArray(r.categories) ? r.categories : [] }));
}
export async function renameSite(id: string, name: string): Promise<boolean> {
  if (Store.mode === 'db') { const { error } = await db().from('sites').update({ name }).eq('id', id); return !error; }
  const all = localSites(); if (!all[id]) return false; all[id].name = name; LS.set(SITES_KEY, all); return true;
}
export async function deleteSite(id: string): Promise<boolean> {
  if (Store.mode === 'db') { const { error } = await db().from('sites').delete().eq('id', id); return !error; }
  const all = localSites(); delete all[id]; LS.set(SITES_KEY, all); return true;
}
/** back: the live copy before the last Publish comes back (draft too). Otherwise the site goes off line. */
export async function unpublishSite(id: string, back: boolean): Promise<boolean> {
  if (Store.mode === 'db') { const { data, error } = await db().rpc('unpublish_site', { p_id: id, p_back: back }); return !error && data === true; }
  const all = localSites(), r = all[id]; if (!r) return false;
  if (back) { if (!r.prev) return false; r.live = r.prev; r.draft = clone(r.prev); r.prev = null; } else { r.prev = r.live; r.live = null; }
  LS.set(SITES_KEY, all); return true;
}
interface LocalKit { name: string; kind: string; note: string; config: Config; created_at: string }
function localKits(): Record<string, LocalKit> { const v = LS.get(KITS_KEY); return v && typeof v === 'object' ? (v as Record<string, LocalKit>) : {}; }
export async function listKits(): Promise<KitRow[]> {
  if (Store.mode === 'db') {
    const { data, error } = await db().from('site_kits').select('id, name, kind, note, created_at, config').order('created_at', { ascending: false });
    return error ? [] : (data || []).map((r) => ({ id: r.id, name: r.name, kind: r.kind, note: r.note, created_at: r.created_at, kb: kb(r.config) }));
  }
  return Object.entries(localKits()).map(([id, r]) => ({ id, name: r.name, kind: r.kind, note: r.note, created_at: r.created_at, kb: kb(r.config) })).sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export async function kitConfig(id: string): Promise<Config | null> {
  if (Store.mode === 'db') { const { data } = await db().from('site_kits').select('config').eq('id', id).maybeSingle(); return data ? data.config : null; }
  const r = localKits()[id]; return r ? clone(r.config) : null;
}
export async function saveKit(name: string, kind: string, note: string, config: Config): Promise<string | null> {
  const id = 'kit-' + (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'saved') + '-' + Math.random().toString(36).slice(2, 6);
  if (Store.mode === 'db') {
    const { error } = await db().from('site_kits').insert({ id, name, kind, note, config });
    if (!error) return null;
    if (/row-level|permission/i.test(error.message)) return 'Only the owner can save kits.';
    if (/relation .* does not exist|schema cache/i.test(error.message)) return 'The database step for kits is not on Supabase yet. It is added automatically when this update is merged.';
    return error.message;
  }
  const all = localKits(); all[id] = { name, kind, note, config, created_at: new Date().toISOString() }; LS.set(KITS_KEY, all); return null;
}
export async function deleteKit(id: string): Promise<boolean> {
  if (Store.mode === 'db') { const { error } = await db().from('site_kits').delete().eq('id', id); return !error; }
  const all = localKits(); delete all[id]; LS.set(KITS_KEY, all); return true;
}

/** Copies Library items into another site's draft, each with its own stored file (mediadivision.js filesFor). Nothing is
    published. Items already there are left out. The save only goes in if nobody changed that draft in between. */
export async function copyFilesToSite(site: string, items: Config[]): Promise<{ added: number; failed: number; error?: string }> {
  const none = { added: 0, failed: 0 };
  if (Store.mode !== 'db') {
    const all = localSites(), r = all[site]; if (!r) return { ...none, error: 'That site is not here.' };
    const d = r.draft as Config, add = filesFor(d, items); d.media = [...(d.media || []), ...add]; LS.set(SITES_KEY, all); return { added: add.length, failed: 0 };
  }
  const api = media(); if (!api) return { ...none, error: 'Sign in again to copy files.' };
  const stored: Record<string, { id: string; url: string }> = {}, bad = new Set<string>();
  for (let turn = 0; turn < 3; turn++) {
    const { data, error } = await db().from('sites').select('draft, rev').eq('id', site).maybeSingle();
    if (error || !data) return { ...none, error: 'That site could not be read. Nothing was changed.' };
    const draft = data.draft as Config, add: Config[] = [];
    for (const m of filesFor(draft, items)) {
      if (bad.has(m.copyOf)) continue;
      if (m.assetId) try { const f = stored[m.copyOf] || (stored[m.copyOf] = await api.copy(m.assetId, site)); m.assetId = f.id; m.url = f.url; } catch { bad.add(m.copyOf); continue; }
      add.push(m);
    }
    if (!add.length) return { added: 0, failed: bad.size };
    const saved = await db().from('sites').update({ draft: { ...draft, media: [...(draft.media || []), ...add] } }).eq('id', site).eq('rev', data.rev).select('rev');
    if (saved.error) return { ...none, error: 'Not saved. Your role may not change that site.' };
    if (saved.data && saved.data.length) return { added: add.length, failed: bad.size };
  }
  return { ...none, error: 'That site is being edited now. Try again in a moment.' };
}

/* ---------- Dorma's folders on another site (sharedlib.js) ----------
   Read only: the Library and its folders from Dorma's draft, kept for a minute. Editors may already read that draft. */
export const DormaLib = { src: null as { media: Config[]; categories: Config[] } | null, at: 0, error: '' };
let dormaLibRun: Promise<boolean> | null = null;
/** True when Dorma's Library is here. On a failure the last copy stays and DormaLib.error says why. */
export function loadDormaLib(force = false): Promise<boolean> {
  if (!Store.siteId) return Promise.resolve(false);
  if (dormaLibRun) return dormaLibRun;
  if (!force && DormaLib.src && Date.now() - DormaLib.at < 60000) return Promise.resolve(true);
  const run = async (): Promise<boolean> => {
    let row = null as { media?: Config[]; categories?: Config[] } | null;
    try {
      if (Store.mode === 'db') {
        const { data, error } = await db().from('site_config').select('media:config->media, categories:config->categories').eq('id', 'draft').maybeSingle();
        if (error) throw error;
        row = data as unknown as typeof row;
      } else row = normalize(LS.get('dorma.draft')) as typeof row;
    } catch { row = null; }
    if (!row || !Array.isArray(row.media) || !Array.isArray(row.categories)) { DormaLib.error = 'Dorma’s Library can’t be reached now.'; return false; }
    DormaLib.src = { media: row.media, categories: row.categories }; DormaLib.at = Date.now(); DormaLib.error = '';
    return true;
  };
  dormaLibRun = run().finally(() => { dormaLibRun = null; });
  return dormaLibRun;
}
/** Which stored files of Dorma (or Dorma X) other sites show, in their draft, their live copy or the one before it. null = it could not be checked. */
export async function filesOnOtherSites(files: string[]): Promise<Map<string, string[]> | null> {
  const sys = isSystem(Store.siteId); if ((Store.siteId && !sys) || !files.length) return new Map();
  if (Store.mode !== 'db') return usedElsewhere(files, Object.entries(localSites()).filter(([id]) => id !== Store.siteId).map(([, r]) => r).map((r) => ({ name: r.name, media: [r.draft, r.live, r.prev].map((c) => (c as Config | null)?.media) })));
  try {
    const { data, error } = await db().from('sites').select('id, name, draft:draft->media, live:live->media, prev:prev_live->media');
    if (error) return null;
    return usedElsewhere(files, ((data || []) as unknown as Record<string, unknown>[]).filter((r) => r.id !== Store.siteId).map((r) => ({ name: String(r.name || r.id), media: [r.draft, r.live, r.prev] })));
  } catch { return null; }
}

/* ---------- client hosting (studio → Site care → Client hosting, owner only) ----------
   The client sites the site is built for live in their own owner-only row (delivery_plan, migration 0014), never
   published with the site. Offline, or until the table exists, they stay in this browser. Upload passwords are never
   kept here: the edge function "deliver" saves them as encrypted GitHub secrets. */
export const Delivery = { data: null as Config, where: 'local' as 'db' | 'local' };
export async function loadDelivery(): Promise<Config> {
  const local = LS.get('dorma.delivery');
  if (Store.mode === 'db') {
    const { data, error } = await db().from('delivery_plan').select('data').eq('id', planId()).maybeSingle();
    if (!error) { Delivery.where = 'db'; Delivery.data = data ? data.data : local || { targets: [] }; return Delivery.data; }
  }
  Delivery.where = 'local'; Delivery.data = local || { targets: [] };
  return Delivery.data;
}
export async function saveDelivery(data: Config): Promise<boolean> {
  Delivery.data = data; LS.set('dorma.delivery', data);
  if (Delivery.where !== 'db') return true;
  const { error } = await db().from('delivery_plan').upsert({ id: 'main', data: clone(data) });
  return !error;
}
export async function deliverCall(action: string, body: Record<string, unknown> = {}): Promise<FnReply> {
  if (Store.mode !== 'db' || !Store.session) return { ok: false, code: 'offline', message: 'Client hosting needs the online studio.' };
  try {
    const { data, error } = await db().functions.invoke('deliver', { body: { action, ...body } });
    if (!error) return (data as FnReply) || { ok: false, code: 'empty', message: 'No answer came back.' };
    const status = (error as { context?: Response }).context?.status;
    if (status === 404) return { ok: false, code: 'not_deployed', message: 'The delivery service is not on Supabase yet. It is added by the next merge to main.' };
    return { ok: false, code: 'unreachable', message: "Couldn't reach the delivery service." };
  } catch { return { ok: false, code: 'unreachable', message: "Couldn't reach the delivery service." }; }
}

/* ---------- client proposals (studio → Clients and messages → Presentations; site → #for/<code>) ----------
   Each proposal is a row in its own table (0005_proposals.sql), saved as soon as it changes, like the social plan.
   Visitors never read the table: openProposal() asks the database for one proposal by its code, which also counts
   the open. Offline (or before the table exists) proposals stay in this browser. */
export interface ProposalRow { id: string; slug: string; data: Config; status: 'live' | 'off' | 'archived'; expires_on: string | null; searchable: boolean; client_id?: string | null; access?: 'link' | 'account'; created_at?: string; updated_at?: string; rev?: number }
export interface ProposalStat { opens: number; last: string | null; fresh: number }
export interface ProposalOpen { opened_at: string; lang: string | null; device: string | null }
export const Proposals = {
  rows: null as ProposalRow[] | null,
  stats: {} as Record<string, ProposalStat>,
  where: 'local' as 'db' | 'local',
  status: 'saved' as Status,
  message: '',
  timers: {} as Record<string, ReturnType<typeof setTimeout>>,
  /** Rows waiting to be saved (sent at once when the tab goes to the background). */
  pending: {} as Record<string, ProposalRow>,
  /** Each presentation as last saved or loaded, to combine edits from two devices (migration 0025). */
  base: {} as Record<string, Record<string, unknown>>,
  listeners: [] as Array<() => void>,
};
const PROPOSAL_COLS_REV = 'id, slug, data, status, expires_on, searchable, client_id, access, created_at, updated_at, rev';
const PROPOSAL_COLS = 'id, slug, data, status, expires_on, searchable, client_id, access, created_at, updated_at';
const PROPOSAL_COLS_OLD = 'id, slug, data, status, expires_on, searchable, created_at, updated_at'; // before 0011_clients.sql
let proposalCols = PROPOSAL_COLS_REV;
function proposalStatus(s: Status, msg = ''): void { Proposals.status = s; Proposals.message = msg; Proposals.listeners.forEach((f) => f()); }
const localProposals = (): ProposalRow[] => (LS.get('dorma.proposals') as ProposalRow[]) || [];
export async function loadProposals(force = false): Promise<ProposalRow[]> {
  if (Proposals.rows && !force) return Proposals.rows;
  if (Store.mode === 'db') {
    let { data, error } = await db().from('proposals').select(proposalCols).order('created_at', { ascending: false });
    if (error && proposalCols === PROPOSAL_COLS_REV) { proposalCols = PROPOSAL_COLS; ({ data, error } = await db().from('proposals').select(proposalCols).order('created_at', { ascending: false })); } // before 0025
    if (error && proposalCols === PROPOSAL_COLS) { proposalCols = PROPOSAL_COLS_OLD; ({ data, error } = await db().from('proposals').select(proposalCols).order('created_at', { ascending: false })); }
    if (!error) {
      Proposals.where = 'db'; Proposals.rows = (data as unknown as ProposalRow[]) || [];
      Proposals.base = {}; Proposals.rows.forEach((r) => { Proposals.base[r.id] = proposalRecord(r); });
      const st = await db().rpc('proposal_stats');
      Proposals.stats = {};
      ((st.data as Array<{ proposal_id: string; opens: number; last_opened: string; new_opens?: number }>) || []).forEach((r) => {
        Proposals.stats[r.proposal_id] = { opens: Number(r.opens) || 0, last: r.last_opened, fresh: Number(r.new_opens) || 0 };
      });
      return Proposals.rows;
    }
  }
  Proposals.where = 'local'; Proposals.rows = localProposals();
  return Proposals.rows;
}
/** Saves one proposal shortly after its last change. */
export function scheduleProposalSave(row: ProposalRow): void {
  proposalStatus('pending'); clearTimeout(Proposals.timers[row.id]); Proposals.pending[row.id] = row;
  Proposals.timers[row.id] = setTimeout(() => { void saveProposal(row); }, 700);
}
/** The parts of a presentation that are saved (what two devices can both change). */
function proposalRecord(row: ProposalRow): Record<string, unknown> {
  const rec: Record<string, unknown> = { id: row.id, slug: row.slug, data: clone(row.data), status: row.status, expires_on: row.expires_on || null, searchable: row.searchable };
  if (proposalCols !== PROPOSAL_COLS_OLD) { rec.client_id = row.client_id || null; rec.access = row.access === 'account' ? 'account' : 'link'; }
  return rec;
}
/** A presentation was saved from another device first: combine, or load theirs and keep mine in this browser. true = combined. */
async function proposalFromElsewhere(row: ProposalRow): Promise<boolean> {
  const { data, error } = await db().from('proposals').select(proposalCols).eq('id', row.id).maybeSingle();
  if (error || !data) return false;
  const srv = data as unknown as ProposalRow, theirs = proposalRecord(srv);
  const { value, clashes } = merge3(Proposals.base[row.id] || {}, proposalRecord(row), theirs);
  const use = (v: Record<string, unknown>) => { const keep = row.data; Object.assign(row, v); row.data = patchInPlace(keep, v.data); row.rev = srv.rev; Proposals.base[row.id] = clone(theirs); };
  if (!clashes.length) { use(value as Record<string, unknown>); return true; }
  LS.set('dorma.proposalMine.' + row.id, proposalRecord(row));
  use(theirs);
  proposalStatus('error', 'This presentation was changed on another device at the same place, so the newer one is loaded. Your version is kept in this browser.');
  return false;
}
export async function saveProposal(row: ProposalRow, tries = 0): Promise<boolean> {
  clearTimeout(Proposals.timers[row.id]); delete Proposals.pending[row.id]; proposalStatus('saving');
  try {
    if (Proposals.where === 'db') {
      const rec = proposalRecord(row);
      if (proposalCols === PROPOSAL_COLS_REV && row.rev) { // saved before: only if nobody saved it since
        const { data, error } = await db().from('proposals').update(rec).eq('id', row.id).eq('rev', row.rev).select('rev');
        if (error) throw error;
        if (!data || !data.length) {
          if (tries < 3 && await proposalFromElsewhere(row)) return saveProposal(row, tries + 1);
          if (Proposals.status !== 'error') proposalStatus('error', 'This presentation was changed on another device. Open it again to see the newer version.');
          return false;
        }
        row.rev = Number(data[0].rev) || row.rev + 1;
      } else {
        const { data, error } = await db().from('proposals').upsert(rec).select(proposalCols === PROPOSAL_COLS_REV ? 'rev' : 'id');
        if (error) throw error;
        if (proposalCols === PROPOSAL_COLS_REV && data && data[0]) row.rev = Number((data[0] as { rev?: number }).rev) || 1;
      }
      Proposals.base[row.id] = rec;
    } else LS.set('dorma.proposals', Proposals.rows);
    proposalStatus('saved'); return true;
  } catch (e) {
    const err = e as { code?: string; message?: string };
    proposalStatus('error', err.code === '23505' ? 'That link code is already used by another proposal.' : saveError(err)); return false;
  }
}
export async function deleteProposal(row: ProposalRow): Promise<boolean> {
  clearTimeout(Proposals.timers[row.id]);
  if (Proposals.where === 'db') { const { error } = await db().from('proposals').delete().eq('id', row.id); if (error) return false; }
  Proposals.rows = (Proposals.rows || []).filter((r) => r.id !== row.id);
  if (Proposals.where === 'local') LS.set('dorma.proposals', Proposals.rows);
  return true;
}
/** The latest opens of one proposal (newest first), for the studio. */
export async function proposalOpens(id: string): Promise<ProposalOpen[]> {
  if (Proposals.where !== 'db') return [];
  const { data } = await db().from('proposal_opens').select('opened_at, lang, device').eq('proposal_id', id).order('opened_at', { ascending: false }).limit(25);
  return (data as ProposalOpen[]) || [];
}
export async function clearProposalOpens(id: string): Promise<boolean> {
  if (Proposals.where !== 'db') return false;
  const { error } = await db().from('proposal_opens').delete().eq('proposal_id', id);
  if (!error) delete Proposals.stats[id];
  return !error;
}
export interface OpenedProposal { ok: boolean; code?: string; slug?: string; data?: Config; searchable?: boolean; status?: string; expires_on?: string | null; access?: string; signed_in?: boolean }
/** What the site shows at #for/<code>. count = record one open (sent once per visit). */
export async function openProposal(slug: string, opts: { count?: boolean; lang?: string; device?: string; token?: string } = {}): Promise<OpenedProposal> {
  if (Store.mode !== 'db') {
    const r = localProposals().find((x) => x.slug === slug);
    if (!r) return { ok: false, code: 'missing' };
    const today = new Date().toISOString().slice(0, 10);
    if (r.status !== 'live' && !Store.canEdit) return { ok: false, code: 'off' };
    if (r.expires_on && r.expires_on < today && !Store.canEdit) return { ok: false, code: 'expired' };
    return { ok: true, slug: r.slug, data: r.data, searchable: r.searchable, status: r.status, expires_on: r.expires_on };
  }
  const args: Record<string, unknown> = { p_slug: slug, p_count: !!opts.count, p_lang: opts.lang || null, p_device: opts.device || null };
  if (opts.token) args.p_token = opts.token;
  let { data, error } = await db().rpc('open_proposal', args);
  if (error && opts.token) ({ data, error } = await db().rpc('open_proposal', { ...args, p_token: undefined })); // before 0011_clients.sql
  if (error) return { ok: false, code: 'unreachable' };
  return (data as OpenedProposal) || { ok: false, code: 'missing' };
}

/* ---------- clients and leads (studio → Clients; 0011_clients.sql) ----------
   Rows are saved shortly after each change, like presentations. Logins (username and password for a client or lead)
   are made, reset and turned off through database functions: the password is hashed there and can't be read back. */
export interface ClientRow { id: string; kind: 'client' | 'lead'; status: 'active' | 'talking' | 'paused' | 'past'; name: string; data: Config; created_at?: string; updated_at?: string }
export interface ClientLogin { id: string; client_id: string; username: string; disabled: boolean; failed: number; locked_until: string | null; last_login: string | null; created_at: string }
export const Clients = {
  rows: null as ClientRow[] | null,
  where: 'local' as 'db' | 'local',
  missing: false, // the table isn't there yet (migration not applied)
  status: 'saved' as Status,
  message: '',
  timers: {} as Record<string, ReturnType<typeof setTimeout>>,
  listeners: [] as Array<() => void>,
};
function clientStatus(s: Status, msg = ''): void { Clients.status = s; Clients.message = msg; Clients.listeners.forEach((f) => f()); }
const localClients = (): ClientRow[] => (LS.get('dorma.clients') as ClientRow[]) || [];
export async function loadClients(force = false): Promise<ClientRow[]> {
  if (Clients.rows && !force) return Clients.rows;
  if (Store.mode === 'db' && Store.canEdit) {
    const { data, error } = await db().from('clients').select('id, kind, status, name, data, created_at, updated_at').order('name');
    if (!error) { Clients.where = 'db'; Clients.missing = false; Clients.rows = (data as ClientRow[]) || []; return Clients.rows; }
    Clients.missing = true;
  }
  Clients.where = 'local'; Clients.rows = localClients();
  return Clients.rows;
}
export function scheduleClientSave(row: ClientRow): void {
  clientStatus('pending'); clearTimeout(Clients.timers[row.id]);
  Clients.timers[row.id] = setTimeout(() => { void saveClient(row); }, 700);
}
export async function saveClient(row: ClientRow): Promise<boolean> {
  clearTimeout(Clients.timers[row.id]); clientStatus('saving');
  try {
    if (Clients.where === 'db') {
      const { error } = await db().from('clients').upsert({ id: row.id, kind: row.kind, status: row.status, name: (row.name || '').trim().slice(0, 120) || 'Unnamed', data: clone(row.data) });
      if (error) throw error;
    } else LS.set('dorma.clients', Clients.rows);
    clientStatus('saved'); return true;
  } catch (e) { clientStatus('error', saveError(e as { code?: string; message?: string })); return false; }
}
export async function deleteClient(row: ClientRow): Promise<boolean> {
  clearTimeout(Clients.timers[row.id]);
  if (Clients.where === 'db') { const { error } = await db().from('clients').delete().eq('id', row.id); if (error) return false; }
  Clients.rows = (Clients.rows || []).filter((r) => r.id !== row.id);
  if (Clients.where === 'local') LS.set('dorma.clients', Clients.rows);
  (Proposals.rows || []).forEach((p) => { if (p.client_id === row.id) p.client_id = null; });
  return true;
}
const rpcErr = (e: { code?: string; message?: string } | null): string => (e && e.code === '42501' ? refusalText(e.message) || 'Your role can\'t do that.' : (e && e.message) || 'Couldn\'t reach the database.');
export async function clientLogins(clientId: string): Promise<ClientLogin[]> {
  if (Clients.where !== 'db') return [];
  const { data } = await db().from('client_accounts').select('id, client_id, username, disabled, failed, locked_until, last_login, created_at').eq('client_id', clientId).order('created_at');
  return (data as ClientLogin[]) || [];
}
export async function addClientLogin(clientId: string, username: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (Clients.where !== 'db') return { ok: false, error: 'Logins need the database (they can\'t be made offline).' };
  const { error } = await db().rpc('client_account_create', { p_client: clientId, p_username: username, p_password: password });
  return error ? { ok: false, error: rpcErr(error) } : { ok: true };
}
export async function setClientPassword(id: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await db().rpc('client_account_password', { p_id: id, p_password: password });
  return error ? { ok: false, error: rpcErr(error) } : { ok: true };
}
export async function setClientLoginOff(id: string, off: boolean): Promise<{ ok: boolean; error?: string }> {
  const { error } = await db().rpc('client_account_set', { p_id: id, p_disabled: off });
  return error ? { ok: false, error: rpcErr(error) } : { ok: true };
}
export async function removeClientLogin(id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await db().rpc('client_account_delete', { p_id: id });
  return error ? { ok: false, error: rpcErr(error) } : { ok: true };
}
/** Opens per presentation by each login (who opened what), for a client's detail. */
export async function clientOpens(ids: string[]): Promise<Array<{ proposal_id: string; account_id: string | null; opened_at: string }>> {
  if (Proposals.where !== 'db' || !ids.length) return [];
  const { data } = await db().from('proposal_opens').select('proposal_id, account_id, opened_at').in('proposal_id', ids).order('opened_at', { ascending: false }).limit(100);
  return (data as Array<{ proposal_id: string; account_id: string | null; opened_at: string }>) || [];
}

/* ---------- client sign-in on the site (#client) ----------
   The token lives in this browser only; the database keeps just its hash. */
export interface ClientReply { ok: boolean; code?: string; token?: string; expires_at?: string; name?: string; name_ar?: string | null; username?: string;
  client?: { name: string; name_ar: string | null; logo: string | null; logoBg: string | null };
  items?: Array<{ slug: string; title: unknown; kind: string; date: string | null; updated_at: string; expires_on: string | null }> }
export async function clientLogin(username: string, password: string): Promise<ClientReply> {
  if (Store.mode !== 'db') return { ok: false, code: 'unreachable' };
  const { data, error } = await db().rpc('client_login', { p_username: username, p_password: password });
  if (error) return { ok: false, code: 'unreachable' };
  return data as ClientReply;
}
export async function clientHome(token: string): Promise<ClientReply> {
  if (Store.mode !== 'db') return { ok: false, code: 'unreachable' };
  const { data, error } = await db().rpc('client_home', { p_token: token });
  if (error) return { ok: false, code: 'unreachable' };
  return data as ClientReply;
}
export async function clientLogout(token: string): Promise<void> {
  if (Store.mode !== 'db') return;
  await db().rpc('client_logout', { p_token: token });
}

/** Marks a proposal's opens as seen (the studio's "new opens" badge). */
export async function markOpensSeen(id: string): Promise<boolean> {
  if (Proposals.where !== 'db') return false;
  const { error } = await db().from('proposal_opens').update({ seen: true }).eq('proposal_id', id).eq('seen', false);
  if (error) return false;
  if (Proposals.stats[id]) Proposals.stats[id].fresh = 0;
  return true;
}

/* ---------- studio badges ----------
   Unread messages (Inbox) and proposal opens nobody has looked at yet (Clients and messages → Presentations). */
export const Badges = { unread: 0, newOpens: 0, requests: 0, wishes: 0, dish: 0, at: 0, listeners: [] as Array<() => void> };
export async function loadBadges(): Promise<typeof Badges> {
  if (Store.mode === 'db' && Store.canEdit) {
    const { data, error } = await db().rpc('studio_badges');
    if (!error && data) { const d = data as { unread?: number; new_opens?: number; requests?: number; wishes?: number }; Badges.unread = Number(d.unread) || 0; Badges.wishes = Number(d.wishes) || 0; Badges.newOpens = Number(d.new_opens) || 0; Badges.requests = Number(d.requests) || 0; }
    // each site's Inbox counts only its own unread messages (enquiries.site, empty = Dorma; 0019_enquiry_sites.sql)
    const q = db().from('enquiries').select('id', { count: 'exact', head: true }).eq('status', 'new');
    const { count, error: ce } = await (Store.siteId ? q.eq('site', Store.siteId) : q.is('site', null));
    if (!ce && typeof count === 'number') Badges.unread = count;
  } else { Badges.unread = localEnquiries().filter((e) => e.status === 'new').length; Badges.newOpens = 0; Badges.wishes = localWishlists().filter((w) => w.status === 'new').length; }
  Badges.at = Date.now(); Badges.listeners.forEach((f) => f());
  return Badges;
}

/* ---------- enquiries (site forms → studio → Inbox) ----------
   Visitors send a message through submit_enquiry() (0007_inbox_proposal_alerts.sql), which filters bots and
   limits how many messages one sender can send. Only editors can read the table. Offline, messages stay in this
   browser so the Inbox can still be tried out. */
export interface Enquiry { id: string; created_at: string; kind: 'contact' | 'quote' | 'proposal' | 'brief'; status: 'new' | 'read' | 'archived'; name: string; email: string; phone: string; company: string; service: string; quantity: string; deadline: string; message: string; lang: string | null; page: string; proposal_id: string | null; proposal_slug: string; client: string; replied_at: string | null; site?: string | null; campaign?: string | null; brief?: Config | null }
export interface EnquiryForm { site?: string; brief?: Config; kind: 'contact' | 'quote' | 'brief'; name: string; email: string; phone?: string; company?: string; service?: string; quantity?: string; deadline?: string; message?: string; lang?: string; page?: string; proposal?: string; website?: string; elapsed: number }
const ENQ_COLS = 'id, created_at, kind, status, name, email, phone, company, service, quantity, deadline, message, lang, page, proposal_id, proposal_slug, client, replied_at';
const localEnquiries = (): Enquiry[] => (LS.get('dorma.enquiries') as Enquiry[]) || [];
/** ok = saved (or quietly dropped as a bot); code: missing | email | busy | unreachable | offline. */
export async function submitEnquiry(f: EnquiryForm): Promise<{ ok: boolean; code?: string }> {
  if (Store.mode !== 'db') {
    if (f.website || f.elapsed < 2500) return { ok: true };
    const row: Enquiry = { id: String(Date.now()) + Math.random().toString(16).slice(2), created_at: new Date().toISOString(), kind: f.proposal ? 'proposal' : f.kind,
      status: 'new', name: f.name, email: f.email, phone: f.phone || '', company: f.company || '', service: f.service || '', quantity: f.quantity || '', deadline: f.deadline || '',
      message: f.message || '', lang: f.lang || null, page: f.page || '', proposal_id: null, proposal_slug: f.proposal || '', client: '', replied_at: null, campaign: visitorTag() || null, brief: f.brief || null };
    LS.set('dorma.enquiries', [row, ...localEnquiries()].slice(0, 500));
    return { ok: true, code: 'offline' };
  }
  try {
    const p = Store.siteId ? { ...f, site: Store.siteId } : f;
    const { data, error } = await sendTagged('enquiry', p, 'submit_enquiry');
    if (error) return { ok: false, code: 'unreachable' };
    return (data as { ok: boolean; code?: string }) || { ok: false, code: 'unreachable' };
  } catch { return { ok: false, code: 'unreachable' }; }
}
export async function listEnquiries(): Promise<{ rows: Enquiry[]; where: 'db' | 'local' }> {
  if (Store.mode === 'db') {
    // another site's Inbox reads only its own messages; Dorma's reads every site's and shows its own first (inboxpanel.js)
    const read = (cols: string) => { const q = db().from('enquiries').select(cols); return (Store.siteId ? q.eq('site', Store.siteId) : q).order('created_at', { ascending: false }).limit(1000); };
    let { data, error }: { data: unknown; error: unknown } = await read(ENQ_COLS + ', site, campaign');
    if (error) ({ data, error } = await read(ENQ_COLS + ', site')); // before 0026_sales_pipeline.sql
    if (error && !Store.siteId) ({ data, error } = await read(ENQ_COLS)); // before 0019_enquiry_sites.sql
    if (error && Store.siteId) return { rows: [], where: 'db' }; // never show Dorma's messages on another site
    if (!error) return { rows: (data as Enquiry[]) || [], where: 'db' };
  }
  return { rows: localEnquiries(), where: 'local' };
}
export async function updateEnquiry(ids: string[], patch: Partial<Pick<Enquiry, 'status' | 'replied_at'>>, where: 'db' | 'local'): Promise<boolean> {
  if (!ids.length) return true;
  if (where === 'db') { const { error } = await db().from('enquiries').update(patch).in('id', ids); if (error) return false; }
  else LS.set('dorma.enquiries', localEnquiries().map((e) => ids.includes(e.id) ? { ...e, ...patch } : e));
  void loadBadges(); return true;
}
export async function deleteEnquiries(ids: string[], where: 'db' | 'local'): Promise<boolean> {
  if (!ids.length) return true;
  if (where === 'db') { const { error } = await db().from('enquiries').delete().in('id', ids); if (error) return false; }
  else LS.set('dorma.enquiries', localEnquiries().filter((e) => !ids.includes(e.id)));
  void loadBadges(); return true;
}

/* ---------- wish lists (site shop → studio → Clients and messages → Wish lists) ----------
   Visitors send through wishlist_send(); a signed-in client also keeps the list they are choosing with wishlist_save()
   (0013_shop_wishlists.sql; 0018: a list from another site is checked against that site's products and keeps its id
   in `site`). The database copies names and prices from the published products. Only the studio
   ("clients" area) reads them. Offline, sent lists stay in this browser so the studio tab can be tried out. */
export interface WishLine { id: string; qty: number; moq?: number; title?: unknown; type?: string; unit?: unknown; sku?: string; priceFrom?: unknown; priceTo?: unknown; priceNote?: unknown; media?: string }
export interface Wishlist { id: string; created_at: string; updated_at: string; sent_at: string | null; status: 'draft' | 'new' | 'seen' | 'quoted' | 'closed'; client_id: string | null; account_id: string | null;
  name: string; email: string; phone: string; company: string; note: string; items: WishLine[]; lang: string | null; page: string; staff_note: string; site?: string | null;
  proposal_id?: string | null; catalogue?: string; assigned_to?: string | null; campaign?: string | null }
export interface WishSend { token?: string; items: Array<{ id: string; qty: number }>; name?: string; email?: string; phone?: string; company?: string; note?: string; lang?: string; page?: string; website?: string; elapsed?: number; site?: string; for?: string }
const WISH_COLS = 'id, created_at, updated_at, sent_at, status, client_id, account_id, name, email, phone, company, note, items, lang, page, staff_note, site';
const WISH_COLS_CAT = WISH_COLS + ', proposal_id, catalogue, assigned_to'; // 0022_catalogues.sql
const localWishlists = (): Wishlist[] => (LS.get('dorma.wishlists') as Wishlist[]) || [];
/** ok = saved (or quietly dropped as a bot); code: missing | email | empty | busy | unreachable. */
export async function wishSend(f: WishSend, lines?: WishLine[]): Promise<{ ok: boolean; code?: string; signed_in?: boolean }> {
  if (Store.mode !== 'db') {
    if (f.website || (f.elapsed || 0) < 2500) return { ok: true };
    if (!f.items.length) return { ok: false, code: 'empty' };
    const t = new Date().toISOString();
    const row: Wishlist = { id: String(Date.now()) + Math.random().toString(16).slice(2), created_at: t, updated_at: t, sent_at: t, status: 'new', client_id: null, account_id: null,
      name: f.name || '', email: f.email || '', phone: f.phone || '', company: f.company || '', note: f.note || '', items: lines || f.items, lang: f.lang || null, page: f.page || '', staff_note: '', site: Store.siteId || null,
      campaign: visitorTag() || null, ...(f.for ? { catalogue: 'for/' + f.for } : {}) };
    LS.set('dorma.wishlists', [row, ...localWishlists()].slice(0, 500));
    return { ok: true, code: 'offline' };
  }
  try {
    const { data, error } = await sendTagged('wishlist', Store.siteId ? { ...f, site: Store.siteId } : f, 'wishlist_send');
    if (error) return { ok: false, code: 'unreachable' };
    return (data as { ok: boolean; code?: string }) || { ok: false, code: 'unreachable' };
  } catch { return { ok: false, code: 'unreachable' }; }
}
/** A signed-in client's list in progress and their sent lists. code 'signin' when the sign-in has run out. */
export async function wishGet(token: string): Promise<{ ok: boolean; code?: string; items?: WishLine[]; note?: string; sent?: Array<{ id: string; sent_at: string; status: string; lines: number }> }> {
  if (Store.mode !== 'db' || !token) return { ok: false, code: 'offline' };
  try { const { data, error } = await db().rpc('wishlist_get', { p_token: token }); return error ? { ok: false, code: 'unreachable' } : data; } catch { return { ok: false, code: 'unreachable' }; }
}
export async function wishSave(token: string, items: Array<{ id: string; qty: number }>, note = ''): Promise<{ ok: boolean; code?: string }> {
  if (Store.mode !== 'db' || !token) return { ok: false, code: 'offline' };
  try { const { data, error } = await db().rpc('wishlist_save', Store.siteId ? { p_token: token, p_items: items, p_note: note, p_site: Store.siteId } : { p_token: token, p_items: items, p_note: note }); return error ? { ok: false, code: 'unreachable' } : data; } catch { return { ok: false, code: 'unreachable' }; }
}
export async function listWishlists(): Promise<{ rows: Wishlist[]; where: 'db' | 'local'; missing?: boolean }> {
  if (Store.mode === 'db') {
    const read = (cols: string) => db().from('wishlists').select(cols).order('updated_at', { ascending: false }).limit(1000) as unknown as Promise<{ data: unknown; error: { message?: string } | null }>;
    let { data, error } = await read(WISH_COLS_CAT + ', campaign');
    if (error && /campaign/.test(error.message || '')) ({ data, error } = await read(WISH_COLS_CAT)); // before 0026_sales_pipeline.sql
    // before the catalogues update reaches the database, the newer columns are not there yet
    if (error && /proposal_id|catalogue|assigned_to/.test(error.message || '')) ({ data, error } = await read(WISH_COLS));
    if (!error) return { rows: (data as Wishlist[]) || [], where: 'db' };
    if (/wishlists/.test(error.message || '') && /exist|schema cache/.test(error.message || '')) return { rows: [], where: 'db', missing: true };
  }
  return { rows: localWishlists(), where: 'local' };
}
export async function updateWishlist(id: string, patch: Partial<Pick<Wishlist, 'status' | 'staff_note' | 'client_id'>>, where: 'db' | 'local'): Promise<boolean> {
  if (where === 'db') { const { error } = await db().from('wishlists').update(patch).eq('id', id); if (error) return false; }
  else LS.set('dorma.wishlists', localWishlists().map((w) => (w.id === id ? { ...w, ...patch } : w)));
  void loadBadges(); return true;
}
export async function deleteWishlist(id: string, where: 'db' | 'local'): Promise<boolean> {
  if (where === 'db') { const { error } = await db().from('wishlists').delete().eq('id', id); if (error) return false; }
  else LS.set('dorma.wishlists', localWishlists().filter((w) => w.id !== id));
  void loadBadges(); return true;
}

/* ---------- edge functions (studio → Write with AI) ----------
   Calls a Supabase edge function as the signed-in editor. Always resolves: app-level problems come back as
   { ok: false, code, message } so the studio can explain them in plain words. */
/* ---------- static pages (studio → Pages and content → Site basics → Google and sharing) ----------
   After a Publish the studio asks the "rebuild" edge function to start the GitHub build that pre-renders the pages.
   Without its GitHub token that call says "setup", and the scheduled check picks the Publish up within 15 minutes. */
export async function requestRebuild(action: 'run' | 'status' = 'run'): Promise<FnReply> {
  if (Store.mode !== 'db' || !Store.session) return { ok: false, code: 'offline', message: 'Static pages are built for the online site only.' };
  try {
    const { data, error } = await db().functions.invoke('rebuild', { body: { action } });
    if (!error) return (data as FnReply) || { ok: false, code: 'empty', message: 'No answer came back.' };
    const status = (error as { context?: Response }).context?.status;
    if (status === 404) return { ok: false, code: 'not_deployed', message: 'The rebuild service is not on Supabase yet. It is added by the next merge to main.' };
    return { ok: false, code: 'unreachable', message: "Couldn't reach the rebuild service." };
  } catch { return { ok: false, code: 'unreachable', message: "Couldn't reach the rebuild service." }; }
}
export interface FnReply { ok: boolean; code?: string; message?: string; [k: string]: unknown }
/** Calls an edge function. It never waits for ever: after timeoutMs (FN_TIMEOUT_MS, a little longer than the
 * function itself may run) it answers code 'timeout', and when signal is aborted (a Stop button) code 'stopped'. */
export async function callFunction(name: string, body: Record<string, unknown>, { signal, timeoutMs = FN_TIMEOUT_MS }: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<FnReply> {
  if (Store.mode !== 'db') return { ok: false, code: 'offline', message: 'AI writing needs the online studio (this copy saves in the browser only).' };
  if (!Store.session) return { ok: false, code: 'signed_out', message: 'Sign in to the studio to use AI writing.' };
  if (signal?.aborted) return { ...AI_STOPPED };
  if (name === 'ai-write') body = withCompany(Store.draft, body); // whose website this is, so the AI writes as that company
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, timeoutMs);
  const onStop = (): void => ctl.abort();
  signal?.addEventListener('abort', onStop, { once: true });
  /* answers as soon as the time is up or Stop is pressed, even if the request itself never settles */
  const gaveUp = new Promise<FnReply>((ok) => ctl.signal.addEventListener('abort', () => ok(timedOut ? { ...AI_TIMED_OUT } : { ...AI_STOPPED }), { once: true }));
  const ask = async (): Promise<FnReply> => {
    try {
      const { data, error } = await db().functions.invoke(name, { body, signal: ctl.signal });
      if (!error) return (data as FnReply) || { ok: false, code: 'empty', message: 'No answer came back. Try again.' };
      const status = (error as { context?: Response }).context?.status;
      if (status === 404) return { ok: false, code: 'not_deployed', message: 'The AI writing service is not set up on Supabase yet.' };
      if (status === 546 || status === 504) return { ok: false, code: 'gemini_down', message: 'The AI took too long to answer. Try again in a moment.' };
      return { ok: false, code: 'unreachable', message: "Couldn't reach the AI writing service. Check your connection and try again." };
    } catch {
      return { ok: false, code: 'unreachable', message: "Couldn't reach the AI writing service. Check your connection and try again." };
    }
  };
  try {
    return await Promise.race([ask(), gaveUp]);
  } finally {
    clearTimeout(timer); signal?.removeEventListener('abort', onStop);
  }
}

/* ---------- AI archive (studio → Writing help → Saved AI texts) ----------
   AI texts kept to reuse later on the site or in Social posts. Editors-only table ai_archive (migration 0004);
   offline, or until the table exists, they stay in this browser. Newest first. */
export interface ArchiveItem { id: string; created_at: string; title: string; tags: string[]; en: string; ar: string; meta: Record<string, unknown> }
const ARCH_LS = 'dorma.aiArchive';
const archLocal = (): ArchiveItem[] => (LS.get(ARCH_LS) as ArchiveItem[]) || [];
export async function listArchive(): Promise<{ items: ArchiveItem[]; where: 'db' | 'local' }> {
  if (Store.mode === 'db') {
    const { data, error } = await db().from('ai_archive').select('id, created_at, title, tags, en, ar, meta').order('created_at', { ascending: false }).limit(500);
    if (!error) return { items: (data as ArchiveItem[]) || [], where: 'db' };
  }
  return { items: archLocal(), where: 'local' };
}
export async function addArchive(item: Omit<ArchiveItem, 'id' | 'created_at'>): Promise<ArchiveItem> {
  if (Store.mode === 'db') {
    const { data, error } = await db().from('ai_archive').insert(item).select('id, created_at, title, tags, en, ar, meta').single();
    if (!error && data) return data as ArchiveItem;
    // keep it in this browser only while the table doesn't exist yet; any other problem is reported
    if (!(error && /PGRST205|42P01|does not exist|schema cache/i.test((error.code || '') + ' ' + (error.message || '')))) throw new Error(error?.message || 'Could not save to the archive.');
  }
  const it: ArchiveItem = { ...item, id: 'loc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created_at: new Date().toISOString() };
  LS.set(ARCH_LS, [it, ...archLocal()]); return it;
}
export async function updateArchive(id: string, patch: Partial<ArchiveItem>): Promise<boolean> {
  if (Store.mode === 'db' && !id.startsWith('loc-')) {
    const { error } = await db().from('ai_archive').update(patch).eq('id', id); return !error;
  }
  LS.set(ARCH_LS, archLocal().map((x) => (x.id === id ? { ...x, ...patch } : x))); return true;
}
export async function deleteArchive(id: string): Promise<boolean> {
  if (Store.mode === 'db' && !id.startsWith('loc-')) {
    const { error } = await db().from('ai_archive').delete().eq('id', id); return !error;
  }
  LS.set(ARCH_LS, archLocal().filter((x) => x.id !== id)); return true;
}

/* ---------- sign-in (editors) ---------- */
export async function signIn(email: string, password: string): Promise<string | null> {
  const { error } = await db().auth.signInWithPassword({ email: loginAddress(email), password }); // an email or a username
  if (error) {
    if (/invalid/i.test(error.message)) return 'That sign-in and password don\'t match an account.';
    if (/fetch|network/i.test(error.message)) return 'Couldn\'t reach the server. Check your connection and try again.';
    return error.message;
  }
  const { data } = await db().auth.getSession();
  Store.session = data.session; await checkEditor(); Store.draft = null;
  if (Store.stub) await loadLive(db(), true);
  return null;
}
export async function signOut(): Promise<void> {
  await db().auth.signOut(); Store.session = null; Store.guest = null; Store.canEdit = false; Store.perms = null; Store.isOwner = false; Store.draft = null; Social.data = null; Proposals.rows = null;
}
export const signedInEmail = (): string => Store.session?.user?.email || '';

/* ---------- media uploads (Supabase Storage) ----------
   Files are stored as <year-month>/<readable-name>.<ext> (e.g. 2026-11/dorma-booth-riyadh.webp) so their addresses
   read well for search engines; a name already taken gets -2, -3… Renaming moves the file (Library › SEO). */
export interface MediaApi {
  upload(file: File, name?: string): Promise<{ id: string; url: string }>;
  /** A copy of a stored file (e.g. one another site uses) in this site's own folder (or site's), under the same name. */
  copy(id: string, site?: string): Promise<{ id: string; url: string }>;
  /** True when the stored file belongs to the site being edited, so deleting or renaming it can't break another site. */
  owns(id: string): boolean;
  rename(id: string, to: string): Promise<{ id: string; url: string }>;
  delete(id: string): Promise<void>;
}
/** Each extra site keeps its uploads in its own folder, sites/<id>/<year-month>/…; Dorma's stay at <year-month>/…. */
const siteMediaDir = (site: string = Store.siteId): string => (site ? `sites/${site}/` : '');
/** Who a stored file belongs to: sites/<id>/… is that site's, anything else is Dorma's. */
export const ownsMediaPath = (path: string, site: string): boolean => {
  const p = String(path || '');
  return site ? p.startsWith(`sites/${site}/`) : !p.startsWith('sites/');
};
const taken = (e: { message?: string; statusCode?: string } | null): boolean =>
  !!e && (/exists|duplicate/i.test(e.message || '') || e.statusCode === '409');
/** Upload helper for editors, or null when uploads aren't possible (offline build, signed out). */
export function media(): MediaApi | null {
  if (Store.mode !== 'db' || !Store.canEdit) return null;
  const bucket = () => db().storage.from(MEDIA_BUCKET);
  const url = (path: string) => bucket().getPublicUrl(path).data.publicUrl;
  return {
    async upload(file, name) {
      const ext = (file.name.match(/\.[a-z0-9]{1,5}$/i)?.[0] || '').toLowerCase();
      const base = seoSlug(name || file.name.replace(/\.[^.]+$/, '')) || crypto.randomUUID().slice(0, 8);
      const dir = siteMediaDir() + new Date().toISOString().slice(0, 7);
      for (let n = 1; n < 30; n++) {
        const path = `${dir}/${base}${n > 1 ? '-' + n : ''}${ext}`;
        const { error } = await bucket().upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
        if (!error) return { id: path, url: url(path) };
        if (!taken(error as { message?: string })) throw error;
      }
      throw new Error('Too many files with that name');
    },
    async copy(id, site = Store.siteId) {
      const name = id.split('/').pop() || crypto.randomUUID().slice(0, 8), ext = name.match(/\.[a-z0-9]{1,5}$/i)?.[0] || '', base = ext ? name.slice(0, -ext.length) : name;
      const dir = siteMediaDir(site) + new Date().toISOString().slice(0, 7);
      for (let n = 1; n < 30; n++) {
        const path = `${dir}/${base}${n > 1 ? '-' + n : ''}${ext}`;
        const { error } = await bucket().copy(id, path);
        if (!error) return { id: path, url: url(path) };
        if (!taken(error as { message?: string })) throw error;
      }
      throw new Error('Too many files with that name');
    },
    owns: (id) => ownsMediaPath(id, Store.siteId),
    async rename(id, to) {
      if (id === to) return { id, url: url(id) };
      const ext = to.match(/\.[a-z0-9]{1,5}$/i)?.[0] || '', base = ext ? to.slice(0, -ext.length) : to;
      for (let n = 1; n < 30; n++) {
        const path = n > 1 ? `${base}-${n}${ext}` : to;
        const { error } = await bucket().move(id, path);
        if (!error) return { id: path, url: url(path) };
        if (!taken(error as { message?: string })) throw error;
      }
      throw new Error('Too many files with that name');
    },
    async delete(id) {
      const { error } = await bucket().remove([id]);
      if (error) throw error;
    },
  };
}
/** Public uploads are the only remote media the site shows. */
export const isMediaUrl = (u: unknown): u is string =>
  typeof u === 'string' && online() && u.startsWith(`${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/`);


export interface TeamPerson { user_id: string; name: string; email: string; role: string; role_name: string }
/** Team members a catalogue's selections can go to (0022 team_people). */
export const Team = { people: null as TeamPerson[] | null };
export async function teamPeople(force = false): Promise<TeamPerson[]> {
  if (Team.people && !force) return Team.people;
  if (Store.mode !== 'db') { Team.people = [{ user_id: 'local-me', name: 'You (this browser)', email: '', role: 'owner', role_name: 'Owner' }]; return Team.people; }
  const { data, error } = await db().rpc('team_people');
  Team.people = error ? [] : ((data || []) as TeamPerson[]);
  return Team.people;
}
/** The signed-in editor's own user id ('' offline). */
export async function myUserId(): Promise<string> {
  if (Store.mode !== 'db') return 'local-me';
  try { const { data } = await db().auth.getUser(); return (data && data.user && data.user.id) || ''; } catch { return ''; }
}
/* ---------- campaign tags and results (0026_sales_pipeline.sql, campaigntags.js) ----------
   A visitor who arrives through a link with ?c=<tag> counts once per browser session; the tag is kept in this browser
   for 30 days and a message or wish list sent later carries it (send_tagged). Nothing personal is stored. */
const tagStore = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* blocked */ } } };
/** The campaign tag this visitor came with ('' when none). */
export const visitorTag = (): string => currentTag(tagStore);
/** On the public site: take ?c=<tag> from the address, remember it, count the visit once a session, tidy the address. */
export function catchCampaignTag(): void {
  const tag = tagFromUrl(location.href); if (!tag) return;
  try { history.replaceState(history.state, '', withoutTag(location.href)); } catch { /* the address keeps the tag */ }
  rememberTag(tagStore, tag);
  try { if (sessionStorage.getItem('dorma.cmpSeen.' + tag)) return; sessionStorage.setItem('dorma.cmpSeen.' + tag, '1'); } catch { /* count anyway */ }
  void countVisit(tag);
}
export async function countVisit(tag: string): Promise<boolean> {
  if (Store.mode !== 'db') { const k = 'dorma.cmpVisits', all = (LS.get(k) as Record<string, number>) || {}, key = new Date().toISOString().slice(0, 10) + '|' + tag; all[key] = (all[key] || 0) + 1; LS.set(k, all); return true; }
  try { const { data, error } = await db().rpc('count_visit', { p_tag: tag, p_site: Store.siteId || '' }); return !error && !!data; } catch { return false; }
}
/** A form or wish list with the visitor's tag (send_tagged), or the plain function when there is no tag or 0026 isn't there yet. */
async function sendTagged(what: 'enquiry' | 'wishlist', p: unknown, plain: string): Promise<{ data: unknown; error: unknown }> {
  const tag = visitorTag();
  if (tag) {
    const r = await db().rpc('send_tagged', { p_what: what, p, p_tag: tag });
    if (!r.error) return r;
  }
  return db().rpc(plain, { p });
}
export interface CampaignRow { tag: string; visits: number; messages: number; wishlists: number; deals: number; won: number }
/** Visits, messages, wish lists and deals per tag between two days. missing = the database update isn't there yet. */
export async function campaignResults(from: string, to: string): Promise<{ rows: CampaignRow[]; missing?: boolean; error?: string; where: 'db' | 'local' }> {
  if (Store.mode === 'db' && Store.canEdit) {
    const { data, error } = await db().rpc('campaign_results', { p_from: from, p_to: to, p_site: Store.siteId || '' });
    if (!error) return { rows: (data as CampaignRow[]) || [], where: 'db' };
    if (/campaign_results|schema cache|does not exist/i.test(error.message || '')) return { rows: [], missing: true, where: 'db' };
    return { rows: [], error: rpcErr(error), where: 'db' };
  }
  // offline: this browser's counts, messages and wish lists
  const by = new Map<string, CampaignRow>(); const row = (t: string) => { const r = by.get(t) || { tag: t, visits: 0, messages: 0, wishlists: 0, deals: 0, won: 0 }; by.set(t, r); return r; };
  const inRange = (d: string) => d >= from && d <= to;
  Object.entries((LS.get('dorma.cmpVisits') as Record<string, number>) || {}).forEach(([k, n]) => { const [d, t] = k.split('|'); if (inRange(d)) row(t).visits += n; });
  localEnquiries().forEach((e) => { if (e.campaign && inRange(e.created_at.slice(0, 10))) row(e.campaign).messages++; });
  localWishlists().forEach((w) => { if (w.campaign && inRange((w.sent_at || w.created_at).slice(0, 10))) row(w.campaign).wishlists++; });
  localDeals().forEach((d) => { if (d.campaign && inRange(String(d.created_at || '').slice(0, 10))) { row(d.campaign).deals++; if (d.stage === 'won') row(d.campaign).won++; } });
  return { rows: [...by.values()], where: 'local' };
}

/* ---------- print order forms (0028_print_forms.sql, printforms.js) ----------
   Rates are private: only the studio reads the table; visitors ask print_quote() for the price of one job. */
type PrintJob = { product: string; qty: number | null; picks: Config };
export const PrintRates = { rows: null as Record<string, Config> | null, where: 'local' as 'db' | 'local', missing: false, status: 'saved' as Status, message: '', timers: {} as Record<string, ReturnType<typeof setTimeout>>, listeners: [] as Array<() => void> };
const localRates = (): Record<string, Config> => (LS.get('dorma.printRates') as Record<string, Config>) || {};
function rateStatus(st: Status, msg = ''): void { PrintRates.status = st; PrintRates.message = msg; PrintRates.listeners.forEach((f) => f()); }
export async function loadPrintRates(force = false): Promise<Record<string, Config>> {
  if (PrintRates.rows && !force) return PrintRates.rows;
  PrintRates.missing = false;
  if (Store.mode === 'db' && Store.canEdit) {
    const { data, error } = await db().from('print_rates').select('product, data').eq('site', Store.siteId || '');
    PrintRates.where = 'db'; PrintRates.missing = !!error;
    PrintRates.rows = Object.fromEntries(((data || []) as { product: string; data: Config }[]).map((r) => [r.product, r.data]));
    return PrintRates.rows;
  }
  PrintRates.where = 'local'; PrintRates.rows = localRates(); return PrintRates.rows;
}
/** Saves one product's rates a moment after the last change. They work at once: rates are not part of Publish. */
export function schedulePrintRates(product: string, data: Config): void {
  (PrintRates.rows = PrintRates.rows || {})[product] = data;
  rateStatus('pending'); clearTimeout(PrintRates.timers[product]);
  PrintRates.timers[product] = setTimeout(() => { void savePrintRates(product, data); }, 700);
}
export async function savePrintRates(product: string, data: Config): Promise<boolean> {
  clearTimeout(PrintRates.timers[product]); rateStatus('saving');
  try {
    if (PrintRates.where === 'db') {
      const { error } = await db().from('print_rates').upsert({ site: Store.siteId || '', product, data: clone(data), updated_at: new Date().toISOString() });
      if (error) throw error;
    } else LS.set('dorma.printRates', PrintRates.rows);
    rateStatus('saved'); return true;
  } catch (e) { rateStatus('error', saveError(e as { code?: string; message?: string })); return false; }
}
/** The estimate for one job, or null = "We'll send you a price". */
export async function printQuote(job: PrintJob, product: Config): Promise<number | null> {
  if (Store.mode !== 'db') return jobPrice(product, localRates()[job.product], job);
  try {
    const { data, error } = await db().rpc('print_quote', { p: { ...job, site: Store.siteId || '', ...(Store.canEdit ? { draft: true } : {}) } });
    const n = error || !data ? null : (data as { price: number | null }).price;
    return n == null ? null : Number(n);
  } catch { return null; }
}

/** The product and rates a print request was priced with (0035_print_rules.sql), or null when they weren't kept. */
export async function loadPrintRules(version: string, site = ''): Promise<{ product: Config; rates: Config | null } | null> {
  if (Store.mode !== 'db' || !version) return null;
  const { data, error } = await db().from('print_rules').select('data').eq('site', site).eq('version', version).maybeSingle();
  return error || !data ? null : (data as { data: { product: Config; rates: Config | null } }).data;
}

/* ---------- print price calculator (0034_print_costs.sql, printcost.js) ----------
   What paper, presses and materials cost, and the margin. Never in the site settings; one row per list. */
export const PrintCosts = { data: null as Config | null, history: [] as Config[], where: 'local' as 'db' | 'local', missing: false, status: 'saved' as Status, message: '', timers: {} as Record<string, ReturnType<typeof setTimeout>>, listeners: [] as Array<() => void> };
const localCosts = (): Config => (LS.get('dorma.printCosts') as Config) || {};
function costStatus(st: Status, msg = ''): void { PrintCosts.status = st; PrintCosts.message = msg; PrintCosts.listeners.forEach((f) => f()); }
/** Loads the lists, fresh each time the tab opens unless a change is still being saved. */
export async function loadPrintCosts(): Promise<Config> {
  if (PrintCosts.data && PrintCosts.status !== 'saved') return PrintCosts.data;
  PrintCosts.missing = false; let parts: Config = {};
  if (Store.mode === 'db' && Store.canEdit) {
    const { data, error } = await db().from('print_costs').select('part, data').eq('site', Store.siteId || '');
    PrintCosts.where = 'db'; PrintCosts.missing = !!error;
    parts = Object.fromEntries(((data || []) as { part: string; data: unknown }[]).map((r) => [r.part, r.data]));
  } else { PrintCosts.where = 'local'; parts = localCosts(); }
  PrintCosts.history = Array.isArray(parts.history) ? (parts.history as Config[]) : [];
  PrintCosts.data = cleanCosts(parts); return PrintCosts.data!;
}
/** Saves one list (or 'history') a moment after its last change. */
export function schedulePrintCosts(part: string, wait = 700): void {
  costStatus('pending'); clearTimeout(PrintCosts.timers[part]);
  PrintCosts.timers[part] = setTimeout(() => { delete PrintCosts.timers[part]; void savePrintCosts(part); }, wait);
}
async function savePrintCosts(part: string): Promise<void> {
  costStatus('saving');
  try {
    const data = clone(part === 'history' ? PrintCosts.history : (PrintCosts.data as Config)[part]);
    if (PrintCosts.where === 'db') {
      const { error } = await db().from('print_costs').upsert({ site: Store.siteId || '', part, data, updated_at: new Date().toISOString() });
      if (error) throw error;
    } else LS.set('dorma.printCosts', { ...localCosts(), [part]: data });
    if (!Object.keys(PrintCosts.timers).length) costStatus('saved');
  } catch (e) { costStatus('error', saveError(e as { code?: string; message?: string })); }
}

/* ---------- sales pipeline (studio → Clients and messages → Sales pipeline; 0026_sales_pipeline.sql, pipeline.js) ---------- */
export interface DealRow { id: string; site: string | null; stage: string; title: string; client_id: string | null; source: string; source_id: string; campaign: string | null;
  value: number | null; currency: string; pos: number; data: Config; closed_at: string | null; created_at?: string | null; updated_at?: string | null }
export const Deals = {
  rows: null as DealRow[] | null, where: 'local' as 'db' | 'local', missing: false,
  status: 'saved' as Status, message: '', timers: {} as Record<string, ReturnType<typeof setTimeout>>, listeners: [] as Array<() => void>,
};
const DEAL_COLS = 'id, site, stage, title, client_id, source, source_id, campaign, value, currency, pos, data, closed_at, created_at, updated_at';
function dealStatus(st: Status, msg = ''): void { Deals.status = st; Deals.message = msg; Deals.listeners.forEach((f) => f()); }
const localDeals = (): DealRow[] => (LS.get('dorma.deals') as DealRow[]) || [];
export async function loadDeals(force = false): Promise<DealRow[]> {
  if (Deals.rows && !force) return Deals.rows;
  if (Store.mode === 'db' && Store.canEdit) {
    const q = db().from('deals').select(DEAL_COLS);
    const { data, error } = await (Store.siteId ? q.eq('site', Store.siteId) : q.is('site', null)).order('pos');
    if (!error) { Deals.rows = (data || []) as DealRow[]; Deals.where = 'db'; Deals.missing = false; return Deals.rows; }
    Deals.missing = /does not exist|relation|schema cache/i.test(error.message || '');
  }
  Deals.where = 'local'; Deals.rows = localDeals(); return Deals.rows;
}
export function scheduleDealSave(row: DealRow): void {
  dealStatus('pending'); clearTimeout(Deals.timers[row.id]);
  Deals.timers[row.id] = setTimeout(() => { void saveDeal(row); }, 700);
}
export async function saveDeal(row: DealRow): Promise<boolean> {
  clearTimeout(Deals.timers[row.id]); dealStatus('saving');
  try {
    if (Deals.where === 'db') {
      const { id, site, stage, title, client_id, source, source_id, campaign, value, currency, pos, data, closed_at } = row;
      const { error } = await db().from('deals').upsert({ id, site: Store.siteId || site || null, stage, title: (title || '').slice(0, 200) || 'New deal', client_id, source, source_id, campaign, value, currency, pos, data: clone(data), closed_at });
      if (error) throw error;
    } else LS.set('dorma.deals', Deals.rows);
    dealStatus('saved'); return true;
  } catch (e) { dealStatus('error', saveError(e as { code?: string; message?: string })); return false; }
}
export async function deleteDeal(row: DealRow): Promise<boolean> {
  clearTimeout(Deals.timers[row.id]);
  if (Deals.where === 'db') { const { error } = await db().from('deals').delete().eq('id', row.id); if (error) return false; }
  Deals.rows = (Deals.rows || []).filter((r) => r.id !== row.id);
  if (Deals.where === 'local') LS.set('dorma.deals', Deals.rows);
  return true;
}

/* ================= ROUTER ================= */
/* A pre-rendered page (about/index.html, ar/about/index.html…) says which page it is on <html data-route>.
   Without a "#…" in the address, that is the page to show; links inside the site keep using "#…". */
const START_PATH = typeof location !== 'undefined' ? location.pathname : '';
export const staticRoute = (): string => (location.pathname === START_PATH && document.documentElement.dataset.route) || '';
/* A Spotlight page shown before the site: the address it is showing at, and whether this visitor went on to the site. */
const gate: { id: string | null; passed: boolean } = { id: null, passed: false };
const SEEN = (): string => 'dorma.spot' + (Store.siteId ? '.' + Store.siteId : '');
type Seen = Record<string, number>;
const seenList = (s: Storage): Seen => { try { const v = JSON.parse(s.getItem(SEEN()) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const seenAt = (p: { id: string }, visit = false): number => { try { return +seenList(visit ? sessionStorage : localStorage)[seenKey(p)] || 0; } catch { return 0; } };
function markSeen(p: { id: string }): void {
  for (const k of ['localStorage', 'sessionStorage'] as const) try { const s = window[k]; s.setItem(SEEN(), JSON.stringify({ ...seenList(s), [seenKey(p)]: Date.now() })); } catch { /* storage blocked */ }
}
export function route(): void {
  const id = (location.hash || '').slice(1) || staticRoute();
  document.querySelectorAll('.nm-bar,.dbg-card').forEach((n) => n.remove()); // the bar of the name labels and debug mode (namelabelsite.js, debugsite.js): the site draws it again
  if (id === 'dish' && !Store.siteId) { Admin.panel = 'dish'; Admin.dishOnly = true; Site.preview = false; void renderAdmin(); return; } // the team board alone (dishboard.js)
  if (id === 'admin') { Admin.dishOnly = false; Site.preview = false; void renderAdmin(); return; }
  // presentations and client sign-in are Dorma's: another site's address never opens them
  const dormaOnly = !Store.siteId;
  if (dormaOnly && /^for\//.test(id)) { leaveStudioText(); void renderProposal(id); return; }
  if (dormaOnly && (id === 'client' || /^client\//.test(id))) { leaveStudioText(); renderClientPortal(id); return; }
  if (dormaOnly && /^drop\//.test(id)) { leaveStudioText(); void import('./dishdrop').then((m) => m.renderDrop(id)); return; } // a guest's upload page
  leaveStudioText(); // the studio's text size is for the studio only
  /* Spotlight pages (spotlight.js): visitors see one instead of the site or before it; the team sees the site and
     opens the page itself as a preview */
  const own = ((Store.live && Store.live.pages) || []).concat((Store.canEdit && Store.draft && Store.draft.pages) || []).find((p: { id: string }) => p && p.id === id && isSpot(p));
  if (own && Store.canEdit) { Site.leaveSpot = null; Site.preview = true; renderSite(Store.draft || Store.live || normalize(null), id); return; }
  if (Site.preview && !Store.draft) Site.preview = false; // a Spotlight page's preview is over
  if (gate.id !== null && gate.id !== id) { gate.id = null; gate.passed = true; } // a link on the page led on to the site
  const sp = spotGate(Store.live, { id, team: seesSite(Store), passed: gate.passed, copy: Store.stub, due: (p: { id: string }) => gate.id === id || spotDue(spotOf(p).often, seenAt(p), Date.now(), seenAt(p, true) > 0) });
  if (sp) {
    const before = spotOf(sp).mode === 'before';
    if (before) { if (gate.id === null) markSeen(sp); gate.id = id; }
    (Site as { leaveSpot: null | (() => void) }).leaveSpot = before ? () => { gate.id = null; gate.passed = true; route(); } : null;
    Site.preview = false; renderSite(Store.live, sp.id); return;
  }
  gate.id = null; Site.leaveSpot = null;
  if (own && spotState(own) !== 'live') { renderSite(Store.live, ''); return; } // its time is over (or hasn't come)
  // Remember the page the editor was on, so the studio's "View site" brings them back to it.
  try { sessionStorage.setItem('dorma.lastPage', id); } catch { /* storage blocked */ }
  if (Site.preview && Store.draft) { renderSite(Store.draft, id); return; }
  renderSite(Store.live || normalize(null), id);
}
