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
