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

/** What is switched on, in a few words, for the folded summary. */
function decoSummary(s){
  const on=[];
  if (s.headIcon) on.push("icon "+(s.headIconPos||"before"));
  const hid=[s.hideSub&&"subtitle",s.hideTitle&&"title",s.hideText&&"text"].filter(Boolean); if (hid.length) on.push(hid.join(", ")+" hidden");
  if (s.logoBlock&&s.logoBlock.show) on.push("logo");
  if (s.ctaBlock&&s.ctaBlock.show&&s.ctaBlock.button&&s.ctaBlock.button.label) on.push("button");
  if (s.headStyle) on.push(nameOf(OPT.headStyles,s.headStyle).toLowerCase());
  if (s.cardHover) on.push("card hover");
  return on.length?" · "+on.join(" · "):" · icon by the title, hide parts, logo, button, heading style";
}

/* Section types whose cards, rows, chapters or items can have their own icon, and the one whose items can have a picture. */
const ICON_ITEMS=new Set(["chapters","grid","accordion","division","catalog"]), PICTURE_ITEMS=new Set(["division"]);
const sizeTxt=v=>v===""||v==null?"(same)":String(v);
const ITEM_WORD={ chapters:"chapter", grid:"card", accordion:"row", division:"item", catalog:"item" };
const ICON_MODES=[["","Each item's own icon (open an item to pick one)"],["all","Same icon on every item"],["off","No icons on the items"]];
/** What the section's items look like, in a few words, for the folded summary. */
function itemsSummary(s){
  const on=[];
  if (s.itemIcons==="all") on.push("same icon on all"); else if (s.itemIcons==="off") on.push("no icons");
  if (s.itemIconColor) on.push("icon colour");
  if (s.itemIconSize||s.itemIconPhone) on.push("icon size");
  if (s.itemTitleColor||s.itemTitleSize) on.push("title");
  if (s.itemTextColor||s.itemTextSize) on.push("text");
  if (s.itemImagePos||s.itemImageSize||s.itemImagePhone||s.itemImageShade!=null&&s.itemImageShade!=="") on.push("pictures");
  return on.length?" · "+on.join(" · "):" · icons, title and text for every item at once";
}
/** Pages → section → "Items look": icons, title and text (and pictures on linked items) for every item in the section at once.
    Each item can still set its own (open the item → Advanced). Empty follows Design → Global style → Headings, icons and cards,
    then the page's and the global text and icon colours. */
function itemsLookEditor(s,{G=DECO_DEFAULTS}={}){
  if (!s || !ICON_ITEMS.has(s.type)) return null;
  G={...DECO_DEFAULTS,...G};
  const word=ITEM_WORD[s.type]||"item", pics=PICTURE_ITEMS.has(s.type);
  const sum=h("span",{text:itemsSummary(s)});
  const box=h("details",{class:"sec-more sec-items"},h("summary",{},h("b",{text:"Items look"}),sum));
  const body=h("div",{class:"deco-body"}); box.append(body);
  const upd=()=>{ sum.textContent=itemsSummary(s); };
  const glob=v=>v===""||v==null?"As designed":String(v);
  const draw=()=>{ body.textContent="";
    body.append(
      h("p",{class:"hint",text:"Style every "+word+" in this section at once. To change just one, open it and use its Advanced settings. Empty follows Design → Global style → Headings, icons and cards, then the page and global text colours."}),
      h("p",{class:"deco-h",text:"Icons on the "+word+"s"}),
      fieldsFor(s,[["itemIcons","select","Icons",{options:ICON_MODES}]],()=>{ upd(); draw(); }),
      s.itemIcons==="all"?fieldsFor(s,[["itemIcon","icon","Icon for every "+word+" (one with its own icon keeps it)",{wide:true}]],()=>upd()):null,
      s.itemIcons==="off"?null:fieldsFor(s,[["itemIconPos","select","Position",{options:[["","Same as the section title icon"],...OPT.iconPos]}],
        ["itemIconColor","color","Colour",{optional:true,placeholder:"Section icon colour",globalLabel:"Use section"}],
        ["itemIconSize","number","Size (1 = as tall as the "+word+"'s title, up to 8)",{optional:true,min:.2,step:.1,placeholder:"Global "+G.itemIconSize}],
        ["itemIconPhone","number","Size on phones",{optional:true,min:.2,step:.1,placeholder:"Global "+sizeTxt(G.itemIconPhone),adv:true}]],()=>upd()),
      h("p",{class:"deco-h",text:"Title and text of the "+word+"s"}),
      fieldsFor(s,[["itemTitleColor","color","Title colour",{optional:true,placeholder:"Global",globalLabel:"Use global"}],
        ["itemTitleSize","number","Title size (1 = as designed)",{optional:true,min:.3,step:.05,placeholder:glob(G.itemTitleSize)}],
        ["itemTextColor","color","Text colour",{optional:true,placeholder:"Global",globalLabel:"Use global"}],
        ["itemTextSize","number","Text size (1 = as designed)",{optional:true,min:.3,step:.05,placeholder:glob(G.itemTextSize)}]],()=>upd()),
      pics?h("p",{class:"deco-h",text:"Pictures on the items"}):null,
      pics?fieldsFor(s,[["itemImagePos","select","Picture place",{options:globalOpt(OPT.itemImagePos,G.itemImagePos)}],
        ["itemImageSize","number","Picture size in px (width; behind the item: its height)",{optional:true,min:40,step:10,placeholder:"Global "+G.itemImageSize}],
        ["itemImagePhone","number","Picture size on phones in px",{optional:true,min:40,step:10,placeholder:"Global "+sizeTxt(G.itemImagePhone),adv:true}],
        ["itemImageShade","number","Dark shade over background pictures (0 to 0.95)",{optional:true,min:0,step:.05,placeholder:"Global "+G.itemImageShade,adv:true}]],()=>upd()):null
    );
  };
  draw();
  return box;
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
      h("p",{class:"hint",text:carousel?"Shows by every slide's title. A slide can use its own icon (Slides → Icon by the title). Icons are added under Design → Icons.":"Pick an icon to show before, after or above this section's title. Icons on the cards, rows and items are set under Items look (all at once) or in each one. Icons are added under Design → Icons."}),
      fieldsFor(s,[["headIcon","icon","Icon",{wide:true}],["headIconPos","select","Position",{options:OPT.iconPos}],
        ["headIconSize","number","Size (1 = as tall as the title, up to 8)",{optional:true,min:.2,step:.05,placeholder:"Global "+G.iconSize}],
        ["headIconColor","color","Colour (this "+(carousel?"carousel":"section")+"'s icons: title, items and flows)",{optional:true,placeholder:"Global",globalLabel:"Use global"}],
        ["headIconPhone","number","Size on phones (empty = same)",{optional:true,min:.2,step:.05,placeholder:"Same",adv:true}],["headIconAnim","select","Animation",{options:globalOpt(OPT.iconAnim,G.iconAnim),adv:true}]],()=>upd()),
      carousel?h("p",{class:"hint",text:"Hide a slide's eyebrow or paragraph on that slide (Slides → Hide the eyebrow, Hide the short paragraph)."}):h("p",{class:"deco-h",text:"Hide parts (they stay saved, so you can bring them back)"}),
      carousel?null:fieldsFor(s,[["hideSub","toggle","Hide the subtitle (eyebrow and small labels)"],["hideTitle","toggle","Hide the title"],["hideText","toggle","Hide the text (paragraph)"]],()=>upd()),
      carousel?null:h("p",{class:"hint",text:"Each card, accordion row, chapter or item has its own Hide the subtitle and Hide the text switches."}),
      h("p",{class:"deco-h",text:"Logo in this "+(carousel?"carousel":"section")}),
      F(L,"show","toggle","Show the logo here",{},()=>{ upd(); draw(); }),
      L.show?fieldsFor(L,[["version","logoVersion","Version"],["size","number","Height in px",{min:12,step:2}],["pos","select","Place",{options:OPT.blockPos}],["align","select","Align",{options:OPT.blockAlign}],
        ["phone","number","Height on phones (empty = same)",{optional:true,min:12,step:2,adv:true}],["in","select","Entrance",{options:OPT.blockIn,adv:true}],["loop","select","Keeps moving",{options:OPT.blockLoop,adv:true}],["delay","number","Starts after (seconds)",{min:0,step:.1,adv:true}],["action","action","On click (optional)",{adv:true}]]):null,
      h("p",{class:"deco-h",text:"Button (call to action)"}),
      F(C,"show","toggle","Show a button here",{},()=>{ upd(); draw(); }),
      C.show?fieldsFor(C,[["button","button","Button"],["text","text","Short line above it (optional)",{wide:true}],["size","select","Size",{options:OPT.ctaSizes}],["style","select","Style",{options:OPT.ctaStyles}],
        ["pos","select","Place",{options:OPT.blockPos}],["align","select","Align",{options:OPT.blockAlign}],["in","select","Entrance",{options:OPT.blockIn,adv:true}],["loop","select","Keeps moving",{options:OPT.blockLoop,adv:true}],["delay","number","Starts after (seconds)",{min:0,step:.1,adv:true}]],()=>upd()):null,
      h("p",{class:"deco-h",text:"Heading style and cards"}),
      fieldsFor(s,carousel?[["headStyle","select","Title style",{options:globalOpt(OPT.headStyles,G.headStyle)}]]:
        [["headStyle","select","Heading style",{options:globalOpt(OPT.headStyles,G.headStyle)}],["headIn","select","Heading entrance",{options:[["","Global ("+(nameOf(OPT.headIn,G.headIn)||"site default")+")"],...OPT.headIn.filter(o=>o[0]!=="").concat([["keep","Site default (the block rises)"]])],adv:true}],
         ["cardHover","select","Card hover (cards, rows, items, chapters)",{options:globalOpt(OPT.cardHover,G.cardHover),adv:true}]],()=>upd()),
      h("p",{class:"hint",text:"Global means Design → Global style → Headings, icons and cards."})
    );
  };
  draw();
  return box;
}
/** Design → Global style → Headings, icons and cards. */
function decoGlobal(M){
  M.deco={...DECO_DEFAULTS,...(M.deco||{})};
  return fieldsFor(M.deco,[["headStyle","select","Heading style",{options:OPT.headStyles}],["headIn","select","Heading entrance",{options:OPT.headIn,adv:true}],["cardHover","select","Card hover",{options:OPT.cardHover}],
    ["iconAnim","select","Icon animation",{options:OPT.iconAnim}],["iconSize","range","Icon size by section titles (1 = as tall as the title)",{min:.3,max:8,step:.05}],
    ["itemIconSize","range","Icon size on cards, rows and linked items (1 = as tall as the item's title)",{min:.3,max:8,step:.05}],
    ["itemIconPhone","number","Item icon size on phones (empty = same)",{optional:true,min:.2,step:.1,placeholder:"Same",adv:true}],
    ["itemIconColor","color","Icon colour on cards, rows and linked items",{optional:true,placeholder:"Section, then Text and icons",globalLabel:"Use section"}],
    ["itemTitleColor","color","Title colour on cards, rows and linked items",{optional:true,placeholder:"Headings colour",globalLabel:"Use headings colour",adv:true}],
    ["itemTitleSize","number","Title size on cards, rows and linked items (1 = as designed)",{optional:true,min:.3,step:.05,placeholder:"1",adv:true}],
    ["itemTextColor","color","Text colour on cards, rows and linked items",{optional:true,placeholder:"Paragraph colour",globalLabel:"Use paragraph colour",adv:true}],
    ["itemTextSize","number","Text size on cards, rows and linked items (1 = as designed)",{optional:true,min:.3,step:.05,placeholder:"1",adv:true}],
    ["itemImagePos","select","Linked item pictures: place",{options:OPT.itemImagePos}],
    ["itemImageSize","number","Linked item pictures: size in px (width; behind the item: its height)",{min:40,step:10}],
    ["itemImagePhone","number","Linked item pictures: size on phones in px (empty = same)",{optional:true,min:40,step:10,placeholder:"Same",adv:true}],
    ["itemImageShade","range","Linked item pictures: dark shade when behind the item",{min:0,max:.95,step:.05,adv:true}]]);
}
export { decoEditor, decoGlobal, decoSummary, itemsLookEditor, itemsSummary };
