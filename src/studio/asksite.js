/* ================= SITE: "ASK ABOUT THIS" (asknote.js) =================
   Used by the paper sizes guide and the materials explorer: the button fills the brief form on this page when there is
   one, else runs its action with the picked size or paper written in. */
import { runAction, reduce } from './core';
import { PICK_EVENT, PICK_KEY } from './brief';
import { withNote, opensForm } from './asknote';

/** 'here' (a brief form on this page), 'action' (its own action) or '' (no button). */
export function askTarget(action, briefHere) {
  if (briefHere && document.querySelector('.brief-sec')) return 'here';
  return action && action.type && action.type !== 'none' ? 'action' : '';
}
export function askAbout(cfg, { action, briefHere = false, note = '', services = [] }) {
  const pick = { services: Array.isArray(services) ? services.slice() : [], notes: note };
  if (askTarget(action, briefHere) === 'here') {
    dispatchEvent(new CustomEvent(PICK_EVENT, { detail: pick }));
    const f = document.querySelector('.brief-sec'); if (f) f.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  if (opensForm(action)) try { sessionStorage.setItem(PICK_KEY, JSON.stringify(pick)); } catch { /* the form opens empty */ }
  runAction(cfg, withNote(action, note));
}
