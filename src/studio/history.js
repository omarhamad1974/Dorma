/* ================= STUDIO › UNDO AND REDO =================
   Every change in the studio is remembered for this visit (not saved anywhere), so Undo and Redo can step
   back and forward through them, and one section can be put back as it was earlier (see pagetools.js sectionVersions).
   Typing is grouped: a pause of about a second makes one step. No DOM here, so it can be tested. */

/**
 * @param {{ read: () => any, write: (cfg: any) => void, now?: () => number, limit?: number }} io
 *   read: the draft now; write: replace the draft's contents with the given settings (keep the same object).
 */
export function makeDraftHistory(io, { limit = 60 } = {}) {
  const now = io.now || (() => Date.now());
  let undo = [], redo = [], last = null, lastAt = 0, quiet = false;
  const snap = () => { const d = io.read(); return d ? JSON.stringify(d) : null; };
  return {
    /** Starts over from the draft as it is (after loading it). */
    reset() { undo = []; redo = []; last = snap(); lastAt = now(); },
    /** Takes a step if the draft changed since the last one. Called a moment after each change. */
    commit() {
      if (quiet) return false;
      const cur = snap(); if (cur == null) return false;
      if (last == null) { last = cur; lastAt = now(); return false; }
      if (cur === last) return false;
      undo.push({ at: lastAt, json: last }); if (undo.length > limit) undo.shift();
      redo = []; last = cur; lastAt = now();
      return true;
    },
    canUndo: () => undo.length > 0,
    canRedo: () => redo.length > 0,
    /** When the change that Undo (or Redo) would step over was made; 0 when there is none. */
    undoAt: () => (undo.length ? lastAt : 0),
    redoAt: () => (redo.length ? redo[redo.length - 1].at : 0),
    get size() { return undo.length; },
    /** One step back. Returns true when it moved. */
    undo() {
      this.commit(); if (!undo.length) return false;
      const s = undo.pop(); redo.push({ at: lastAt, json: last });
      last = s.json; lastAt = s.at; quiet = true; try { io.write(JSON.parse(s.json)); } finally { quiet = false; }
      return true;
    },
    /** One step forward again. */
    redo() {
      if (snap() !== last) { redo = []; return false; } // something new was changed after Undo: Redo no longer applies
      if (!redo.length) return false;
      const s = redo.pop(); undo.push({ at: lastAt, json: last });
      last = s.json; lastAt = s.at; quiet = true; try { io.write(JSON.parse(s.json)); } finally { quiet = false; }
      return true;
    },
    /** After Undo or Redo the studio redraws, and its editors may fill in defaults: that is not a new change. */
    settle() { const cur = snap(); if (cur != null) { last = cur; } },
    /** Earlier states of the draft, oldest first, for "Earlier versions" of one section. */
    snapshots: () => undo.slice(),
  };
}
/* ---------- which change Undo takes back ----------
   The site draft and the social plan are saved apart, so each has its own history. The tab that is open says which one
   Undo and Redo step through: it never takes back something made on another kind of screen. */
const PLAN_TABS = ['social', 'socialCarousel', 'socialVideo', 'socialTemplates', 'socialCal', 'socialSaved', 'socialSet'];
const NO_UNDO = ['contentPlan', 'campaignResults']; // the content plan saves in its own tables, the results are only read
/** 'site', 'plan' (the social plan), 'both' (a campaign makes pages and planned posts) or '' (nothing to undo there). */
export const undoScope = (tab) => (tab === 'campaigns' ? 'both' : PLAN_TABS.includes(tab) ? 'plan' : NO_UNDO.includes(tab) ? '' : 'site');
/**
 * The histories one press steps through. On a 'both' tab: the newest change made since the tab was opened, and the
 * other half of the same action (made within a second and a half of it).
 */
export function undoTargets(scope, { site, plan }, dir = -1, since = 0) {
  const when = (x) => (x ? (dir < 0 ? x.undoAt() : x.redoAt()) : 0);
  if (scope !== 'both') { const x = scope === 'plan' ? plan : scope === 'site' ? site : null; return x && (dir < 0 ? x.canUndo() : x.canRedo()) ? [x] : []; }
  const list = [site, plan].filter((x) => when(x) && when(x) >= since); if (!list.length) return [];
  const first = (dir < 0 ? Math.max : Math.min)(...list.map(when));
  return list.filter((x) => Math.abs(when(x) - first) < 1500);
}
/** The social plan as it was, without unsaying what already happened: a post that went out keeps its record and stays. */
export function planBefore(then, now) {
  const out = then.posts || (then.posts = []);
  (now.posts || []).forEach((e) => {
    if (!e || !(e.externalId || (e.send && e.send.status))) return;
    const old = out.find((x) => x && x.id === e.id);
    if (!old) out.push(e); else ['send', 'externalId', 'postedAt', 'url', 'status'].forEach((k) => { if (e[k] === undefined) delete old[k]; else old[k] = e[k]; });
  });
  return then;
}
/** Replaces the contents of a settings object in place (other parts of the studio keep a reference to it). */
export function replaceInPlace(target, src) {
  Object.keys(target).forEach((k) => { delete target[k]; });
  Object.assign(target, src);
  return target;
}
