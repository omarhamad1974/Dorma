/* ================= OPEN THE EXACT BOX =================
   "Go there" from Writing help → Missing texts (and anything else that knows a box's object and key) opens the
   editor, then the list cards around the box, then scrolls to the box itself, flashes it and puts the cursor in it
   (not on a phone, where the keyboard would cover it; one tap opens it there).
   The studio marks each field it draws (admin.js fieldsFor → markField) and each list card (subCard → markCard),
   so the box is found by the object it edits, not by its label or words. */

const FIELDS = new WeakMap(); // obj → Map(key → the .field element)
const CARDS = new WeakMap();  // list entry → its card (.sub-item with _open)

/** Remembers the element that edits obj[key]. */
export function markField(obj, key, el) {
  if (!obj || typeof obj !== 'object' || !el) return;
  let m = FIELDS.get(obj); if (!m) { m = new Map(); FIELDS.set(obj, m); }
  m.set(key, el);
}
/** Remembers the card of a list entry (a card, a slide, a step…). */
export function markCard(item, card) { if (item && typeof item === 'object' && card) CARDS.set(item, card); }

/** Opens whatever is closed around an element: an Advanced box, a folded group, a closed card or row. */
export function openAround(el) {
  if (!el) return;
  for (let p = el.parentElement; p; p = p.parentElement) { // a closed Advanced box or folding group around it
    if (p.tagName === 'DETAILS' && !p.open) p.open = true;
    if (p.classList && p.classList.contains('card-a') && p.classList.contains('folded') && p._foldBtn) p._foldBtn.click(); // a folded group (comfort.js); more of them start folded on a phone
    if (p.classList && p.classList.contains('is-shut') && p._unshut) p._unshut(); // a row closed to its name on a phone
    if (p.classList && p.classList.contains('sub-item') && p.classList.contains('closed') && p._open) p._open();
  }
}

const live = (el) => !!(el && el.isConnected);
const fieldOf = (obj, key) => { const m = obj && FIELDS.get(obj); const el = m && m.get(key); return live(el) ? el : null; };

/**
 * The element for a box, opening what is closed around it. box: { obj, key, owners?, parent?, pkey? }.
 * owners: the list entries around the box, outermost first. null when it isn't drawn (yet).
 */
export function findBox(box) {
  if (!box) return null;
  (box.owners || []).forEach((it) => { const c = CARDS.get(it); if (live(c) && c.classList.contains('closed') && c._open) c._open(); });
  const el = fieldOf(box.obj, box.key) || (box.parent ? fieldOf(box.parent, box.pkey) : null);
  if (!el) return null;
  openAround(el);
  return el;
}

/**
 * Brings the box into view: tries for a short while (the editor draws in steps). Returns a promise of true when found.
 * @param {{obj:any,key:string,owners?:any[],parent?:any,pkey?:string,lang?:'en'|'ar'}} box
 */
export function revealBox(box, { tries = 12, every = 120, focus = true } = {}) {
  return new Promise((ok) => {
    let n = 0;
    const step = () => {
      const el = findBox(box);
      if (!el) { if (++n < tries) setTimeout(step, every); else ok(false); return; }
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.remove('rv-flash'); void el.offsetWidth; el.classList.add('rv-flash');
      setTimeout(() => el.classList.remove('rv-flash'), 2600);
      const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
      if (focus && !coarse) {
        const want = box.lang === 'ar' ? '.bi-ar' : box.lang === 'en' ? '.bi-en' : '';
        const scope = (want && el.querySelector(want)) || el;
        const inp = scope.querySelector('textarea, input[type=text], [contenteditable=true]');
        if (inp && inp.focus) inp.focus({ preventScroll: true });
      }
      ok(true);
    };
    setTimeout(step, every);
  });
}
