/* ================= ITEM ICONS AND PICTURES =================
   Sizes for the icon by each card, row, chapter or linked item, and an optional picture from the Library on each
   linked item (Division sections, e.g. the service lists).
   Every setting is chosen in this order: the item itself → the section ("Icon, text, logo and button" →
   "Icons and pictures on the items") → Design → Global style → Headings, icons and cards (cfg.motion.deco).
   Pure functions only (no page or library code), so they can be tested on their own. */

/** The global defaults, kept in cfg.motion.deco next to the other icon settings. "" = not set. */
const ITEM_LOOK_DEFAULTS={ groupTitleSize:"", itemTitleSize:"", itemTextSize:"", itemTitleColor:"", itemIconColor:"", itemIconPos:"", itemIconSize:.9, itemIconPhone:"", itemImagePos:"title", itemImageSize:120, itemImagePhone:"", itemImageShade:.55 };
const ICON_MIN=.2, ICON_MAX=8, IMG_MIN=40, IMG_MAX=1200;
const IMG_POS=["title","after","before","below","bg"];

const set=v=>v!==undefined&&v!==null&&v!==""&&v!=="default";
const first=(...vs)=>vs.find(set);
const num=(v,lo,hi)=>{ if (!set(v)) return null; const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):null; };

/** Icon size by an item's title, as a multiple of the title's height, and on phones (null = same as on bigger screens). */
function itemIconSize(G,sec,it){
  G={...ITEM_LOOK_DEFAULTS,...(G||{})}; sec=sec||{}; it=it||{};
  return { size:num(first(it.headIconSize,sec.itemIconSize,G.itemIconSize),ICON_MIN,ICON_MAX)??.9,
    phone:num(first(it.headIconPhone,sec.itemIconPhone,G.itemIconPhone),ICON_MIN,ICON_MAX) };
}
/** Service lists and item titles (Division linked items, feature lists, accordions, cards, modal service lists):
    group title size (the company or group name over a Services list), title size and text size as multiples of the usual size, and the colour of the item titles and their icons.
    Section first, then the global setting. Empty values are left out, so the site keeps its usual look. */
const ICON_POS_ITEM=["before","after","above","below"];
function itemTextLook(G,sec){
  G={...ITEM_LOOK_DEFAULTS,...(G||{})}; sec=sec||{};
  const hex=v=>typeof v==="string"&&/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v)?v:"";
  const pos=first(sec.itemIconPos,G.itemIconPos);
  return { group:num(first(sec.groupTitleSize,G.groupTitleSize),.5,4), title:num(first(sec.itemTitleSize,G.itemTitleSize),.5,4), text:num(first(sec.itemTextSize,G.itemTextSize),.4,3),
    titleColor:hex(first(sec.itemTitleColor,G.itemTitleColor)), iconColor:hex(first(sec.itemIconColor,G.itemIconColor)),
    iconPos:ICON_POS_ITEM.includes(pos)?pos:"" };
}
/** Icon size on phones for a section title or carousel slide (null = same). */
function titleIconPhone(o,base){ return num(first(o&&o.headIconPhone,base&&base.headIconPhone),ICON_MIN,ICON_MAX); }

/** The picture on a linked item, or null when it has none or it is hidden.
    pos: title (under the title, before the short line; the default) · after (beside the text, at the end) · before (beside, at the start) · below (under the text) · bg (behind the whole row).
    size/phone: width in px, or the row's height when the picture is behind it. shade: how dark the layer over a background picture is (0–0.95). */
function itemImage(G,sec,it){
  if (!it || !it.image || it.imageHidden) return null;
  G={...ITEM_LOOK_DEFAULTS,...(G||{})}; sec=sec||{};
  const p=first(it.imagePos,sec.itemImagePos,G.itemImagePos);
  const own=it.imageOverlay&&typeof it.imageOverlay==="object"&&it.imageOverlay.mode&&it.imageOverlay.mode!=="default"?it.imageOverlay:null;
  return { id:it.image, pos:IMG_POS.includes(p)?p:"title",
    size:num(first(it.imageSize,sec.itemImageSize,G.itemImageSize),IMG_MIN,IMG_MAX)??120,
    phone:num(first(it.imagePhone,sec.itemImagePhone,G.itemImagePhone),IMG_MIN,IMG_MAX),
    shade:num(first(it.imageShade,sec.itemImageShade,G.itemImageShade),0,.95)??.55,
    overlay:own };
}

export { ITEM_LOOK_DEFAULTS, ICON_MIN, ICON_MAX, IMG_MIN, IMG_MAX, IMG_POS, itemIconSize, titleIconPhone, itemImage, itemTextLook };
