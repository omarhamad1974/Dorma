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

/* Design → Spacing and layout → "Eyebrows and pop-up buttons": two site-wide switches kept in cfg.motion.deco.
   eyebrowsOff "hide" = no eyebrows anywhere; modalMore "hide" = no bottom button in any pop-up. Empty = as designed.
   The saved words and buttons are never changed. Pure: tested in tests/sitehide.test.ts. */
export const siteEyebrowsHidden = cfg => !!(cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.eyebrowsOff === "hide");
/** Site-wide "Titles of photo galleries": hides the heading of Photo grid and 3D slider sections (for example "Our work" / من أعمالنا). */
export const GALLERY_TITLE_TYPES = ["gallery", "slider3d"];
export const galleryTitlesHidden = cfg => !!(cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.galleryTitles === "hide");
export const withoutGalleryTitle = (cfg, sec) => galleryTitlesHidden(cfg) && sec && GALLERY_TITLE_TYPES.includes(sec.type) && sec.title ? { ...sec, title: "" } : sec;
export const modalMoreHidden = cfg => !!(cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.modalMore === "hide");
