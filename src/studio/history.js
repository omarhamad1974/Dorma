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
    get size() { return undo.length; },
    /** One step back. Returns true when it moved. */
    undo() {
      this.commit(); if (!undo.length) return false;
      const s = undo.pop(); redo.push({ at: lastAt, json: last });
      last = s.json; lastAt = now(); quiet = true; try { io.write(JSON.parse(s.json)); } finally { quiet = false; }
      return true;
    },
    /** One step forward again. */
    redo() {
      if (snap() !== last) { redo = []; return false; } // something new was changed after Undo: Redo no longer applies
      if (!redo.length) return false;
      const s = redo.pop(); undo.push({ at: lastAt, json: last });
      last = s.json; lastAt = now(); quiet = true; try { io.write(JSON.parse(s.json)); } finally { quiet = false; }
      return true;
    },
    /** After Undo or Redo the studio redraws, and its editors may fill in defaults: that is not a new change. */
    settle() { const cur = snap(); if (cur != null) { last = cur; } },
    /** Earlier states of the draft, oldest first, for "Earlier versions" of one section. */
    snapshots: () => undo.slice(),
  };
}
/** Replaces the contents of a settings object in place (other parts of the studio keep a reference to it). */
export function replaceInPlace(target, src) {
  Object.keys(target).forEach((k) => { delete target[k]; });
  Object.assign(target, src);
  return target;
}
