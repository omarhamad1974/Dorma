/* Hands the services a visitor chose ("Request a quote", needs.js) to the Project brief form (briefsite.js).
   The form on this page takes them at once (true: nothing else to do); otherwise they wait in this tab's
   sessionStorage and the form takes them when its page opens (false: the button goes on to that page). */
import { PICK_EVENT, PICK_KEY } from './brief';
import { Site, closeModal } from './site';

export function handBrief(cfg, action) {
  const b = action.brief || {}, pick = { services: Array.isArray(b.services) ? b.services : [], occasion: b.occasion || '' };
  const form = Site.page && Site.page.id === action.target ? document.querySelector('#main .brief-sec') : null;
  if (form) {
    dispatchEvent(new CustomEvent(PICK_EVENT, { detail: pick })); closeModal();
    form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    return true;
  }
  try { sessionStorage.setItem(PICK_KEY, JSON.stringify(pick)); } catch { /* storage blocked: the form opens empty */ }
  return false;
}
