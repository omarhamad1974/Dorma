/* ================= HIDE ALL EYEBROWS (plain helper) =================
   Pages → a page and Modals → a modal: "Hide all eyebrows". The section is copied for drawing with every eyebrow
   and its number emptied, on the section, on each carousel slide and on each card's small label. The saved words are
   never changed, so switching it off shows them again. Used by extras.js hideParts; tested in tests/translate.test.ts. */
export function hideEyebrows(sec){
  const s={...sec,eyebrow:"",num:""};
  if (Array.isArray(s.slides)) s.slides=s.slides.map(sl=>sl&&typeof sl==="object"?{...sl,eyebrow:""}:sl);
  if (Array.isArray(s.items) && s.items.some(it=>it&&it.kicker)) s.items=s.items.map(it=>it&&it.kicker?{...it,kicker:""}:it);
  return s;
}
