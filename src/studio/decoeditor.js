import { h } from './core';
import { F, fieldsFor } from './admin';
import { OPT, A } from './data';
import { DECO_DEFAULTS } from './extras';

/* ================= STUDIO: ICON, TEXT, LOGO AND BUTTON =================
   The editor under every section (Pages → section → "Icon, text, logo and button"), carousel (Carousels) and the global
   defaults (Design → Global style → Headings, icons and cards). The site side is extras.js. */
const nameOf=(list,v)=>((list.find(o=>String(o[0])===String(v))||[])[1])||"";
const globalOpt=(list,v)=>[["","Global ("+(nameOf(list,v)||"none")+")"],...list.filter(o=>o[0]!=="")];
const LOGO_BLOCK=()=>({show:false,version:"auto",size:90,phone:"",align:"start",pos:"top",in:"pop",loop:"none",delay:0,action:A()});
const CTA_BLOCK=()=>({show:false,button:{label:"Get in touch",action:A()},text:"",size:"m",style:"site",align:"start",pos:"bottom",in:"rise",loop:"none",delay:0});

/** Card surface, corners and padding for a section or block, a page (page.deco) and, with G = null, the global defaults' own lists. */
const withOff=l=>[...l,["none","Off here (cards as designed)"]];
const descOpts=G=>[["","Global ("+(G.cardDesc==="hide"?"hidden":"shown")+")"],["show","Show them"],["hide","Hide them"]];
const CARD_LOOK_FIELDS=G=>[["cardDesc","select","Short descriptions on cards",{options:descOpts(G)}],["cardLook","select","Card look",{options:withOff(globalOpt(OPT.cardLook,G.cardLook))}],["cardRound","select","Card corners",{options:withOff(globalOpt(OPT.cardRound,G.cardRound))}],["cardSpace","select","Card padding",{options:withOff(globalOpt(OPT.cardSpace,G.cardSpace))}],["btnLook","select","Button look",{options:[...globalOpt(OPT.btnLook,G.btnLook),["none","Off here (buttons as designed)"]]}]];
/** Page-wide card look: every section on the page that has none of its own follows it. */
function pageCardLook(p,G,onChange){ p.deco=p.deco||{}; return fieldsFor(p.deco,CARD_LOOK_FIELDS({...DECO_DEFAULTS,...(G||{})}),()=>{ if (!Object.values(p.deco).some(v=>v)) delete p.deco; onChange&&onChange(); }); }

/** What is switched on, in a few words, for the folded summary. */
function decoSummary(s){
  const on=[];
  if (s.headIcon) on.push("icon "+(s.headIconPos||"global place"));
  if (s.itemIconSize||s.itemIconPhone) on.push("item icon size");
  if (s.groupTitleSize||s.itemTitleSize||s.itemTextSize||s.itemTitleColor||s.itemIconColor||s.itemIconPos) on.push("service list look");
  if (s.itemImagePos||s.itemImageSize||s.itemImagePhone||s.itemImageShade!=null&&s.itemImageShade!=="") on.push("item pictures");
  const hid=[s.hideSub&&"subtitle",s.hideTitle&&"title",s.hideText&&"text",s.hideButtons&&"buttons"].filter(Boolean); if (hid.length) on.push(hid.join(", ")+" hidden");
  if (s.logoBlock&&s.logoBlock.show) on.push("logo");
  if (!s.hideButtons&&s.ctaBlock&&s.ctaBlock.show&&s.ctaBlock.button&&s.ctaBlock.button.label) on.push("button");
  if (s.headStyle) on.push(nameOf(OPT.headStyles,s.headStyle).toLowerCase());
  if (s.cardHover) on.push("card hover");
  if (s.cardLook||s.cardRound||s.cardSpace) on.push("card look");
  if (s.btnLook) on.push("button look");
  if (s.cardDesc) on.push(s.cardDesc==="hide"?"card text hidden":"card text shown");
  return on.length?" · "+on.join(" · "):" · icon by the title, hide parts, logo, button, heading style";
}

/* Section types whose cards, rows, chapters or items can have their own icon, and the one whose items can have a picture. */
const ICON_ITEMS=new Set(["chapters","grid","accordion","division","catalog"]), PICTURE_ITEMS=new Set(["division"]);
const sizeTxt=v=>v===""||v==null?"(same)":String(v);
/** "Icons and pictures on the items": defaults for every item in this section (each item can still set its own). */
function itemLookFields(s,G,carousel,upd){
  if (carousel || !ICON_ITEMS.has(s.type)) return [];
  const out=[h("p",{class:"deco-h",text:"Icons"+(PICTURE_ITEMS.has(s.type)?" and pictures":"")+" on the items"}),
    h("p",{class:"hint",text:"For every item in this section that has an icon"+(PICTURE_ITEMS.has(s.type)?" or a picture":"")+". Open an item to give it its own. Empty follows Design."}),
    fieldsFor(s,[["itemIconSize","number","Item icon size (1 = as tall as the item's title, up to 8)",{optional:true,min:.2,step:.1,placeholder:"Global "+G.itemIconSize}],
      ["itemIconPhone","number","Item icon size on phones",{optional:true,min:.2,step:.1,placeholder:"Global "+sizeTxt(G.itemIconPhone),adv:true}]],()=>upd())];
  if (PICTURE_ITEMS.has(s.type)) out.push(fieldsFor(s,[["itemImagePos","select","Picture place",{options:globalOpt(OPT.itemImagePos,G.itemImagePos)}],
    ["itemImageSize","number","Picture size in px (width; behind the item: its height)",{optional:true,min:40,step:10,placeholder:"Global "+G.itemImageSize}],
    ["itemImagePhone","number","Picture size on phones in px",{optional:true,min:40,step:10,placeholder:"Global "+sizeTxt(G.itemImagePhone),adv:true}],
    ["itemImageShade","number","Dark shade over background pictures (0 to 0.95)",{optional:true,min:0,step:.05,placeholder:"Global "+G.itemImageShade,adv:true}]],()=>upd()));
  return out;
}
/* Service lists and item titles: title size, text size, colours and icon place (site side: itemlook.js itemTextLook, extras.js itemTextVars). */
const LIST_TYPES=new Set(["division","features","accordion","grid","catalog","chapters","services"]);
const ITEM_POS=[["before","Before the title"],["after","After the title"],["above","Above the title"],["below","Below the title"]];
/** Field specs for a section or modal (each empty value follows Global style). */
function itemTextFields(G){
  G={...DECO_DEFAULTS,...(G||{})};
  const gl=v=>v===""||v==null?"Global (usual size)":"Global "+v;
  return [["groupTitleSize","number","Services: group title size, the company or group name over its services (1 = usual heading size)",{optional:true,min:.5,step:.05,placeholder:gl(G.groupTitleSize)}],
    ["itemTitleSize","number","Item title size (1 = usual, 1.5 = half again bigger)",{optional:true,min:.5,step:.05,placeholder:gl(G.itemTitleSize)}],
    ["itemTextSize","number","Item description size (1 = usual, 0.8 = smaller)",{optional:true,min:.4,step:.05,placeholder:gl(G.itemTextSize)}],
    ["itemTitleColor","color","Item title colour",{optional:true,placeholder:"Global",globalLabel:"Use global"}],
    ["itemIconColor","color","Item icon colour",{optional:true,placeholder:"Global",globalLabel:"Use global"}],
    ["itemIconPos","select","Item icon place",{options:[["","Global ("+((ITEM_POS.find(o=>o[0]===G.itemIconPos)||[])[1]||"as set on each item")+")"],...ITEM_POS],preview:false}]];
}
/** The editor for one section or carousel. */
function decoEditor(s,{carousel=false,G=DECO_DEFAULTS}={}){
  G={...DECO_DEFAULTS,...G};
  const sum=h("span",{text:decoSummary(s)});
  const box=h("details",{class:"sec-more sec-deco"},h("summary",{},h("b",{text:"Icon, text, logo and button"}),sum));
  const body=h("div",{class:"deco-body"}); box.append(body);
  const upd=()=>{ sum.textContent=decoSummary(s); };
  const draw=()=>{ body.textContent="";
    s.logoBlock={...LOGO_BLOCK(),...(s.logoBlock&&typeof s.logoBlock==="object"?s.logoBlock:{})};
    s.ctaBlock={...CTA_BLOCK(),...(s.ctaBlock&&typeof s.ctaBlock==="object"?s.ctaBlock:{})};
    const L=s.logoBlock, C=s.ctaBlock;
    body.append(
      h("p",{class:"deco-h",text:"Icon by the title"}),
      h("p",{class:"hint",text:carousel?"Shows by every slide's title. A slide can use its own icon (Slides → Icon by the title). Icons are added under Design → Icons. Empty size, place and colour follow Design → Icons.":"Pick an icon to show before, after, above or below this section's title. Empty size, place and colour follow Design → Icons. Cards, rows and items can have their own (open each one). Icons are added under Design → Icons."}),
      fieldsFor(s,[["headIcon","icon","Icon",{wide:true}],["headIconPos","select","Position",{options:globalOpt(OPT.iconPos,G.iconPos)}],
        ["headIconSize","number","Size compared with the title (1 = as tall as the title, up to 8)",{optional:true,min:.2,step:.05,placeholder:"Global "+G.iconSize}],
        ["headIconColor","color","Colour (this "+(carousel?"carousel":"section")+"'s icons: title, items and flows)",{optional:true,placeholder:"Global",globalLabel:"Use global"}],
        ["headIconPhone","number","Size on phones (empty = same)",{optional:true,min:.2,step:.05,placeholder:G.iconPhone!==""&&G.iconPhone!=null?"Global "+G.iconPhone:"Same",adv:true}],["headIconAnim","select","Animation",{options:globalOpt(OPT.iconAnim,G.iconAnim),adv:true}]],()=>upd()),
      ...itemLookFields(s,G,carousel,upd),
      ...(!carousel&&LIST_TYPES.has(s.type)?[h("p",{class:"deco-h",text:"Service list: item titles and descriptions"}),
        h("p",{class:"hint",text:"Make the item names bigger, the descriptions smaller, and give titles and icons their own colour. Empty follows Design → Text, Icons and Motion."}),
        fieldsFor(s,itemTextFields(G),()=>upd())]:[]),
      h("p",{class:"deco-h",text:"Hide parts (they stay saved, so you can bring them back)"}),
      carousel?h("p",{class:"hint",text:"Hide a slide's eyebrow, paragraph or buttons on that slide (Slides → Hide the eyebrow, Hide the short paragraph, Hide the buttons under the text)."}):null,
      fieldsFor(s,[...(carousel?[]:[["hideSub","toggle","Hide the subtitle (eyebrow and small labels)"],["hideTitle","toggle","Hide the title"],["hideText","toggle","Hide the text (paragraph)"]]),
        ["hideButtons","toggle",carousel?"Hide the buttons (the button block below and the buttons under every slide)":"Hide the buttons (e.g. Request a quote, Get in touch: this section's buttons, the button block below and the buttons on its cards)",{aka:["hide button","hide call to action","hide cta"]}]],()=>{ upd(); draw(); }),
      carousel?null:h("p",{class:"hint",text:"Each card, accordion row, chapter or item has its own Hide the subtitle, Hide the text and Hide the button switches."}),
      h("p",{class:"deco-h",text:"Logo in this "+(carousel?"carousel":"section")}),
      F(L,"show","toggle","Show the logo here",{},()=>{ upd(); draw(); }),
      L.show?fieldsFor(L,[["version","logoVersion","Version"],["sizeName","select","Size",{options:[["","Exact height (below)"],["s","Small"],["m","Medium"],["l","Large"]]}],["size","number","Height in px (when Size is Exact)",{min:12,step:2}],["pos","select","Place",{options:OPT.logoPos,preview:false}],["align","select","Align",{options:OPT.blockAlign}],
        ["phone","number","Height on phones (empty = same)",{optional:true,min:12,step:2}],["dx","number","Move sideways in px (minus = left, plus = right)",{optional:true,step:2,placeholder:"0"}],["dy","number","Move up or down in px (minus = up, plus = down)",{optional:true,step:2,placeholder:"0"}],
        ["inset","number","Distance from the corner in px (pinned to a corner)",{optional:true,min:0,step:2,placeholder:"24",adv:true}],["in","select","Entrance",{options:OPT.blockIn,adv:true}],["loop","select","Keeps moving",{options:OPT.blockLoop,adv:true}],["delay","number","Starts after (seconds)",{min:0,step:.1,adv:true}],["action","action","On click (optional)",{adv:true}]]):null,
      h("p",{class:"deco-h",text:"Button (call to action)"}),
      s.hideButtons?h("p",{class:"hint",text:"Hidden for now: Hide the buttons is on (above). Its settings stay saved."}):null,
      F(C,"show","toggle","Show a button here",{},()=>{ upd(); draw(); }),
      C.show?fieldsFor(C,[["button","button","Button"],["text","text","Short line above it (optional)",{wide:true}],["size","select","Size",{options:OPT.ctaSizes}],["style","select","Style",{options:OPT.ctaStyles}],
        ["pos","select","Place",{options:OPT.blockPos}],["align","select","Align",{options:OPT.blockAlign}],["in","select","Entrance",{options:OPT.blockIn,adv:true}],["loop","select","Keeps moving",{options:OPT.blockLoop,adv:true}],["delay","number","Starts after (seconds)",{min:0,step:.1,adv:true}]],()=>upd()):null,
      h("p",{class:"deco-h",text:"Heading style and cards"}),
      fieldsFor(s,carousel?[["headStyle","select","Title style",{options:globalOpt(OPT.headStyles,G.headStyle)}]]:
        [["headStyle","select","Heading style",{options:globalOpt(OPT.headStyles,G.headStyle)}],["headIn","select","Heading entrance",{options:[["","Global ("+(nameOf(OPT.headIn,G.headIn)||"site default")+")"],...OPT.headIn.filter(o=>o[0]!=="").concat([["keep","Site default (the block rises)"]])],adv:true}],
         ["cardHover","select","Card hover (cards, rows, items, chapters)",{options:globalOpt(OPT.cardHover,G.cardHover),adv:true}],
         ...CARD_LOOK_FIELDS(G)],()=>upd()),
      h("p",{class:"hint",text:"Global means Design → Text, Icons and Motion."})
    );
  };
  draw();
  return box;
}
/** Design → Global style → Headings, icons and cards. */
function decoGlobal(M){
  M.deco={...DECO_DEFAULTS,...(M.deco||{})};
  return fieldsFor(M.deco,[["headStyle","select","Heading style",{options:OPT.headStyles}],["headIn","select","Heading entrance",{options:OPT.headIn,adv:true}],["cardHover","select","Card hover",{options:OPT.cardHover}],
    ["cardDesc","select","Short descriptions on cards",{options:OPT.cardDesc}],["cardLook","select","Card look (surface of cards)",{options:OPT.cardLook}],["cardRound","select","Card corners",{options:OPT.cardRound}],["cardSpace","select","Card padding",{options:OPT.cardSpace}],["btnLook","select","Button look",{options:OPT.btnLook}],
    ["iconAnim","select","Icon animation",{options:OPT.iconAnim}],
    ["groupTitleSize","number","Services: group title size, the company or group name over its services (1 = usual; empty = follows the heading size)",{optional:true,min:.5,step:.05,placeholder:"1"}],
    ["itemTitleSize","number","Service lists: item title size (1 = usual; empty = usual)",{optional:true,min:.5,step:.05,placeholder:"1"}],
    ["itemTextSize","number","Service lists: item description size (1 = usual; empty = usual)",{optional:true,min:.4,step:.05,placeholder:"1"}],
    ["itemTitleColor","color","Service lists: item title colour",{optional:true,placeholder:"Site default",globalLabel:"Site default"}],
    ["itemIconColor","color","Service lists: item icon colour",{optional:true,placeholder:"Site default",globalLabel:"Site default"}],
    ["itemIconPos","select","Service lists: item icon place",{options:[["","As set on each item (before the title)"],...ITEM_POS],preview:false}],
    ["itemIconSize","range","Icon size on cards, rows and linked items (1 = as tall as the item's title)",{min:.3,max:8,step:.05}],
    ["itemIconPhone","number","Item icon size on phones (empty = same)",{optional:true,min:.2,step:.1,placeholder:"Same",adv:true}],
    ["itemImagePos","select","Linked item pictures: place",{options:OPT.itemImagePos}],
    ["itemImageSize","number","Linked item pictures: size in px (width; behind the item: its height)",{min:40,step:10}],
    ["itemImagePhone","number","Linked item pictures: size on phones in px (empty = same)",{optional:true,min:40,step:10,placeholder:"Same",adv:true}],
    ["itemImageShade","range","Linked item pictures: dark shade when behind the item",{min:0,max:.95,step:.05,adv:true}]]);
}
export { pageCardLook, decoEditor, decoGlobal, decoSummary, itemTextFields, ITEM_POS };
