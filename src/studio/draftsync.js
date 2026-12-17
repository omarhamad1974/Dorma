/* ================= STUDIO › ONE DRAFT, SEVERAL DEVICES (pure rules) =================
   The draft lives in one row of the database. Each time it changes, its revision number goes up (migration 0024).
   This studio remembers the revision it loaded and sends it with every save and Publish; the database refuses
   when someone else has saved since. These rules say what the studio does when it finds out:
   - the same revision: nothing to do;
   - a newer one and nothing unsaved here: load it quietly (this tab was just out of date);
   - a newer one and unsaved changes here: ask (load theirs, keep mine, or download mine first).
   null means the database has no revision column yet (the migration has not run): no checks, as before. */

/** @param {{ local: number|null, server: number|null, dirty: boolean }} o */
export function syncAction({ local, server, dirty }) {
  if (local == null || server == null) return 'skip';
  if (server === local) return 'same';
  return dirty ? 'conflict' : 'load';
}

/** A save or publish refused because the draft moved on (the database's draft_changed, or no row matched the revision). */
export const isDraftChanged = (e) => !!e && (/draft_changed/i.test(String(e.message || '')) || e.code === 'P0409' || e.code === 'DRAFT_CONFLICT');

/** "14:10" or "yesterday 22:05" for a timestamp, in the reader's own clock. */
export function whenText(iso, now = new Date()) {
  const d = new Date(iso); if (!isFinite(+d)) return '';
  const p = (n) => String(n).padStart(2, '0'), hm = p(d.getHours()) + ':' + p(d.getMinutes());
  const same = d.toDateString() === now.toDateString(), y = new Date(now); y.setDate(y.getDate() - 1);
  return same ? hm : d.toDateString() === y.toDateString() ? 'yesterday ' + hm : p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + hm;
}

export const CONFLICT_MSG = 'This draft was changed on another device';

/* ---------- which device saved or published (migration 0025: site_config.device, sites.device) ----------
   A stamp is "<kind>:<browser id>:<window id>": kind is phone, tablet or computer; the browser id stays in this
   browser (localStorage), the window id in this tab (sessionStorage). */

/** phone | tablet | computer, from the browser's own description of itself. */
export function deviceKind(ua = '') {
  const s = String(ua);
  if (/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(s)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(s)) return 'phone';
  return 'computer';
}
export const makeStamp = (kind, browser, tab) => [kind || 'computer', browser || '', tab || ''].join(':');
export function readStamp(s) {
  const [kind, browser, tab] = String(s || '').split(':');
  return { kind: kind || '', browser: browser || '', tab: tab || '' };
}
/** Where a change came from, seen from this window: "in this window", "in another window of this browser", "on your phone"… '' when unknown. */
export function whereText(stamp, mine) {
  const a = readStamp(stamp), b = readStamp(mine);
  if (!a.kind) return '';
  if (a.browser && a.browser === b.browser) return a.tab && a.tab === b.tab ? 'in this window' : 'in another window of this browser';
  return { phone: 'on your phone', tablet: 'on a tablet', computer: 'on a computer' }[a.kind] || 'on another device';
}
/** "on your phone at 08:40" (or "at 08:40" when the device is unknown). */
export function fromText(stamp, mine, iso, now = new Date()) {
  const w = whereText(stamp, mine), t = iso ? whenText(iso, now) : '';
  return [w, t ? 'at ' + t : ''].filter(Boolean).join(' ');
}
/** Came from another window or device (unknown counts as another, to be safe). */
export const fromElsewhere = (stamp, mine) => whereText(stamp, mine) !== 'in this window';

/**
 * What Publish should do, checked the moment it is pressed:
 * - 'nothing': the draft is already live (maybe published from another device): say so, publish nothing;
 * - 'ask':     the draft holds changes saved from another window or device (tookOthers: this window loaded or
 *              combined them since the last Publish), or the live site changed since this window loaded it: show what goes live and where it came from first;
 * - 'go':      only this window's own changes: publish straight away.
 */
export function publishPlan({ draftIsLive, draftStamp, liveChangedElsewhere, tookOthers, mine }) {
  if (draftIsLive) return 'nothing';
  if (liveChangedElsewhere || tookOthers || fromElsewhere(draftStamp, mine)) return 'ask';
  return 'go';
}

/** The studio files on the server are newer than the ones this window runs (version.json from the build). */
export const studioOutdated = (running, onServer) => !!running && !!onServer && running !== 'dev' && onServer !== running;

/** The same address with a new ?fresh=… so no browser or server cache can answer with an older copy. */
export function freshUrl(href, now = Date.now()) {
  const u = new URL(href);
  u.searchParams.set('fresh', String(now));
  return u.href;
}
/** Pure: the copy (its live updated_at) against the live site's time in ms. */
export function lagOf(copyIso, liveAt, now = new Date()) {
  const c = Date.parse(copyIso || '');
  if (!c || !liveAt || liveAt - c < 2000) return null;
  return { copy: whenText(new Date(c).toISOString(), now), live: whenText(new Date(liveAt).toISOString(), now) };
}

/* ---------- a save that never answers, and a merge-and-ask loop (a bad phone connection, or two windows saving at each other) ---------- */

/** Requests to the database (tables and functions) get a time limit; uploads, downloads and AI calls are left alone. */
export const needsTimeout = (url) => /\/rest\/v1\//.test(String(url || ''));
export const REST_TIMEOUT_MS = 25000;

/**
 * Counts how often the studio found "the draft moved on" lately. After `limit` times within `windowMs` it says stop:
 * automatic combining ends, so two windows can no longer keep saving at each other. A change that sticks (a save that works) resets it.
 * @param {number} [limit] @param {number} [windowMs]
 */
export function makeLoopGuard(limit = 3, windowMs = 120000) {
  /** @type {number[]} */ let hits = [];
  return {
    /** Records one more clash; true when there have been too many lately. */
    hit(now = Date.now()) { hits = hits.filter((t) => now - t < windowMs); hits.push(now); return hits.length > limit; },
    clear() { hits = []; },
    get count() { return hits.length; }
  };
}

export const LOOP_MSG = 'The draft keeps changing from another window or device. Close every other studio window (also on your phone and other computers), then press Start fresh from the latest.';
