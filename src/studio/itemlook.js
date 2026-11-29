/* ================= ITEM ICONS AND PICTURES =================
   Sizes for the icon by each card, row, chapter or linked item, and an optional picture from the Library on each
   linked item (Division sections, e.g. the service lists).
   Every setting is chosen in this order: the item itself → the section ("Icon, text, logo and button" →
   "Icons and pictures on the items") → Design → Global style → Headings, icons and cards (cfg.motion.deco).
   Pure functions only (no page or library code), so they can be tested on their own. */

/** The global defaults, kept in cfg.motion.deco next to the other icon settings. "" = not set. */
const ITEM_LOOK_DEFAULTS={ itemIconSize:.9, itemIconPhone:"", itemImagePos:"after", itemImageSize:120, itemImagePhone:"", itemImageShade:.55,
  itemIconColor:"", itemTitleColor:"", itemTitleSize:"", itemTextColor:"", itemTextSize:"" };
const SIZE_MIN=.3, SIZE_MAX=4, ICON_MODES=["","all","off"], ICON_POS=["before","after","above"];
const hex=v=>typeof v==="string"&&/^#[0-9a-f]{3,8}$/i.test(v.trim());
const ICON_MIN=.2, ICON_MAX=8, IMG_MIN=40, IMG_MAX=1200;
const IMG_POS=["after","before","below","bg"];

const set=v=>v!==undefined&&v!==null&&v!==""&&v!=="default";
const first=(...vs)=>vs.find(set);
const num=(v,lo,hi)=>{ if (!set(v)) return null; const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):null; };

/** Icon size by an item's title, as a multiple of the title's height, and on phones (null = same as on bigger screens). */
function itemIconSize(G,sec,it){
  G={...ITEM_LOOK_DEFAULTS,...(G||{})}; sec=sec||{}; it=it||{};
  return { size:num(first(it.headIconSize,sec.itemIconSize,G.itemIconSize),ICON_MIN,ICON_MAX)??.9,
    phone:num(first(it.headIconPhone,sec.itemIconPhone,G.itemIconPhone),ICON_MIN,ICON_MAX) };
}
/** Icon size on phones for a section title or carousel slide (null = same). */
function titleIconPhone(o,base){ return num(first(o&&o.headIconPhone,base&&base.headIconPhone),ICON_MIN,ICON_MAX); }

/** The picture on a linked item, or null when it has none or it is hidden.
    pos: after (beside the text, at the end) · before (beside, at the start) · below (under the text) · bg (behind the whole row).
    size/phone: width in px, or the row's height when the picture is behind it. shade: how dark the layer over a background picture is (0–0.95). */
function itemImage(G,sec,it){
  if (!it || !it.image || it.imageHidden) return null;
  G={...ITEM_LOOK_DEFAULTS,...(G||{})}; sec=sec||{};
  const p=first(it.imagePos,sec.itemImagePos,G.itemImagePos);
  const own=it.imageOverlay&&typeof it.imageOverlay==="object"&&it.imageOverlay.mode&&it.imageOverlay.mode!=="default"?it.imageOverlay:null;
  return { id:it.image, pos:IMG_POS.includes(p)?p:"after",
    size:num(first(it.imageSize,sec.itemImageSize,G.itemImageSize),IMG_MIN,IMG_MAX)??120,
    phone:num(first(it.imagePhone,sec.itemImagePhone,G.itemImagePhone),IMG_MIN,IMG_MAX),
    shade:num(first(it.imageShade,sec.itemImageShade,G.itemImageShade),0,.95)??.55,
    overlay:own };
}

/** Which icon an item shows, set once for the whole section ("Items look" → Icons on the items):
    "" each item's own icon · "all" one icon on every item (an item's own icon still wins) · "off" no icons on the items.
    An item can also hide its own icon. Returns {id,pos} or null. */
function itemIconChoice(sec,it){
  sec=sec||{}; it=it||{};
  const mode=ICON_MODES.includes(sec.itemIcons)?sec.itemIcons:"";
  if (mode==="off" || it.headIconHidden) return null;
  const id=it.headIcon || (mode==="all"?sec.itemIcon:"");
  if (!id) return null;
  const pos=first(it.headIconPos,sec.itemIconPos,sec.headIconPos);
  return { id, pos:ICON_POS.includes(pos)?pos:"before" };
}
/** Icon colour on an item: the item → the section's item icon colour → the section's icon colour → Global style (items) → "" (page, then global icon colour). */
function itemIconColor(G,sec,it){
  G=G||{}; sec=sec||{}; it=it||{};
  return [it.headIconColor,sec.itemIconColor,sec.headIconColor,G.itemIconColor].find(hex)||"";
}
/** Title and text of an item: colour ("" = page, then global) and size as a multiple of the designed size (null = as designed).
    Chain: the item → the section ("Items look") → Design → Global style → Headings, icons and cards. */
function itemTextLook(G,sec,it){
  G={...ITEM_LOOK_DEFAULTS,...(G||{})}; sec=sec||{}; it=it||{};
  const col=k=>[it[k],sec["item"+k[0].toUpperCase()+k.slice(1)],G["item"+k[0].toUpperCase()+k.slice(1)]].find(hex)||"";
  const size=k=>num(first(it[k],sec["item"+k[0].toUpperCase()+k.slice(1)],G["item"+k[0].toUpperCase()+k.slice(1)]),SIZE_MIN,SIZE_MAX);
  return { titleColor:col("titleColor"), titleSize:size("titleSize"), textColor:col("textColor"), textSize:size("textSize") };
}

export { ITEM_LOOK_DEFAULTS, ICON_MIN, ICON_MAX, IMG_MIN, IMG_MAX, IMG_POS, SIZE_MIN, SIZE_MAX, itemIconSize, titleIconPhone, itemImage, itemIconChoice, itemIconColor, itemTextLook };
