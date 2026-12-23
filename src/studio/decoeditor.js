import { h } from './core';
import { F, fieldsFor } from './admin';
import { OPT, A } from './data';
import { DECO_DEFAULTS } from './extras';

/* ================= STUDIO: ICON, TEXT, LOGO AND BUTTON =================
   The fields of every section (Pages → section → Text and icons, Cards and buttons, Pictures) and carousel (Hero slides).
   The site defaults are in Design. The site side is extras.js. */
const nameOf=(list,v)=>((list.find(o=>String(o[0])===String(v))||[])[1])||"";
const globalOpt=(list,v)=>[["","Site default ("+(nameOf(list,v)||"none")+")"],...list.filter(o=>o[0]!=="")];
const LOGO_BLOCK=()=>({show:false,version:"auto",size:90,phone:"",align:"start",pos:"top",in:"pop",loop:"none",delay:0,action:A()});
const CTA_BLOCK=()=>({show:false,button:{label:"Get in touch",action:A()},text:"",size:"m",style:"site",align:"start",pos:"bottom",in:"rise",loop:"none",delay:0});

/** Card surface, corners and padding for a section or block, a page (page.deco) and, with G = null, the global defaults' own lists. */
const withOff=l=>[...l,["none","Off here (cards as designed)"]];
const descOpts=G=>[["","Site default ("+(G.cardDesc==="hide"?"hidden":"shown")+")"],["show","Show them"],["hide","Hide them"]];
const CARD_LOOK_FIELDS=G=>[["cardDesc","select","Short descriptions on cards",{options:descOpts(G)}],["cardLook","select","Card look",{options:withOff(globalOpt(OPT.cardLook,G.cardLook))}],["cardRound","select","Card corners",{options:withOff(globalOpt(OPT.cardRound,G.cardRound))}],["cardSpace","select","Card padding",{options:withOff(globalOpt(OPT.cardSpace,G.cardSpace))}],["cardSpacePhone","select","Card padding on phones",{options:[...globalOpt(OPT.cardSpacePhone,G.cardSpacePhone),["none","Off here (as designed on phones)"]],hint:"Phones only. Site default follows Design → Cards and buttons."}],["btnLook","select","Button look",{options:[...globalOpt(OPT.btnLook,G.btnLook),["none","Off here (buttons as designed)"]]}]];
/** Page-wide card look: every section on the page that has none of its own follows it. */
function pageCardLook(p,G,onChange){ p.deco=p.deco||{}; return fieldsFor(p.deco,CARD_LOOK_FIELDS({...DECO_DEFAULTS,...(G||{})}),()=>{ if (!Object.values(p.deco).some(v=>v)) delete p.deco; onChange&&onChange(); }); }

/** What is switched on, in a few words, for the folded summary. */
function decoWords(s){
  const text=[], cards=[], logo=[];
  if (s.headIcon) text.push("icon "+(s.headIconPos||"site default place"));
  if (s.itemIconSize||s.itemIconPhone) text.push("item icon size");
  if (s.groupTitleSize||s.itemTitleSize||s.itemTextSize||s.itemTitleColor||s.itemIconColor||s.itemIconPos) text.push("service list look");
  if (s.itemImagePos||s.itemImageSize||s.itemImagePhone||s.itemImageShade!=null&&s.itemImageShade!=="") cards.push("item pictures");
  const hid=[s.hideSub&&"small line",s.hideTitle&&"title",s.hideText&&"text"].filter(Boolean); if (hid.length) text.push(hid.join(", ")+" hidden");
  if (s.hideButtons) cards.push("buttons hidden");
  if (s.logoBlock&&s.logoBlock.show) logo.push("logo");
  if (!s.hideButtons&&s.ctaBlock&&s.ctaBlock.show&&s.ctaBlock.button&&s.ctaBlock.button.label) cards.push("button");
  if (s.headStyle) text.push(nameOf(OPT.headStyles,s.headStyle).toLowerCase());
  if (s.cardHover) cards.push("card hover");
  if (s.cardLook||s.cardRound||s.cardSpace||s.cardSpacePhone) cards.push("card look");
  if (s.btnLook) cards.push("button look");
  if (s.cardDesc) cards.push(s.cardDesc==="hide"?"card text hidden":"card text shown");
  return {text,cards,logo};
}
function decoSummary(s){ const w=decoWords(s), on=[...w.text,...w.logo,...w.cards];
  return on.length?" · "+on.join(" · "):" · icon by the title, hide parts, logo, button, heading style"; }

/* Section types whose cards, rows, chapters or items can have their own icon, and the one whose items can have a picture. */
const ICON_ITEMS=new Set(["chapters","grid","accordion","division","catalog"]), PICTURE_ITEMS=new Set(["division"]);
const sizeTxt=v=>v===""||v==null?"(same)":String(v);
/** Icons on the items, and pictures on them: defaults for every item in this section (each item can still set its own). */
function itemIconFields(s,G,carousel,upd){
  if (carousel || !ICON_ITEMS.has(s.type)) return [];
  return [h("p",{class:"deco-h",text:"Icons on the items"}),
    h("p",{class:"hint",text:"For every item in this section that has an icon. Open an item to give it its own. Empty follows Design."}),
    fieldsFor(s,[["itemIconSize","number","Item icon size (1 = as tall as the item's title, up to 8)",{optional:true,min:.2,step:.1,placeholder:"Site default "+G.itemIconSize}],
      ["itemIconPhone","number","Item icon size on phones",{optional:true,min:.2,step:.1,placeholder:"Site default "+sizeTxt(G.itemIconPhone),adv:true}]],()=>upd())];
}
function itemPictureFields(s,G,carousel,upd){
  if (carousel || !PICTURE_ITEMS.has(s.type)) return [];
  return [h("p",{class:"deco-h",text:"Pictures on the items"}),
    fieldsFor(s,[["itemImagePos","select","Picture place",{options:globalOpt(OPT.itemImagePos,G.itemImagePos)}],
    ["itemImageSize","number","Picture size in px (width; behind the item: its height)",{optional:true,min:40,step:10,placeholder:"Site default "+G.itemImageSize}],
    ["itemImagePhone","number","Picture size on phones in px",{optional:true,min:40,step:10,placeholder:"Site default "+sizeTxt(G.itemImagePhone),adv:true}],
    ["itemImageShade","number","Dark shade over background pictures (0 to 0.95)",{optional:true,min:0,step:.05,placeholder:"Site default "+G.itemImageShade,adv:true}]],()=>upd())];
}
/* Service lists and item titles: title size, text size, colours and icon place (site side: itemlook.js itemTextLook, extras.js itemTextVars). */
const LIST_TYPES=new Set(["division","features","accordion","grid","catalog","chapters","services"]);
const ITEM_POS=[["before","Before the title"],["after","After the title"],["above","Above the title"],["below","Below the title"]];
/** Field specs for a section or modal (each empty value follows Global style). */
function itemTextFields(G){
  G={...DECO_DEFAULTS,...(G||{})};
  const gl=v=>v===""||v==null?"Site default (usual size)":"Site default "+v;
  return [["groupTitleSize","number","Services: group title size, the company or group name over its services (1 = usual heading size)",{optional:true,min:.5,step:.05,placeholder:gl(G.groupTitleSize)}],
    ["itemTitleSize","number","Item title size (1 = usual, 1.5 = half again bigger)",{optional:true,min:.5,step:.05,placeholder:gl(G.itemTitleSize)}],
    ["itemTextSize","number","Item description size (1 = usual, 0.8 = smaller)",{optional:true,min:.4,step:.05,placeholder:gl(G.itemTextSize)}],
    ["itemTitleColor","color","Item title colour",{optional:true,placeholder:"Site default",globalLabel:"Use site default"}],
    ["itemIconColor","color","Item icon colour",{optional:true,placeholder:"Site default",globalLabel:"Use site default"}],
    ["itemIconPos","select","Item icon place",{options:[["","Site default ("+((ITEM_POS.find(o=>o[0]===G.itemIconPos)||[])[1]||"as set on each item")+")"],...ITEM_POS],preview:false}]];
}
/** The editor for one section or carousel. */
/* Native append would write an empty slot (null) as the word "null" */
const appendAll=(el,...kids)=>el.append(...kids.flat().filter(k=>k!=null&&k!==false));
/** The three groups of fields, drawn into their own boxes. parts: {text, cards, logo} elements; upd: refresh the summaries. */
function drawDeco(s,G,carousel,parts,upd){
  const draw=()=>{ Object.values(parts).forEach(p=>{ p.textContent=""; });
    s.logoBlock={...LOGO_BLOCK(),...(s.logoBlock&&typeof s.logoBlock==="object"?s.logoBlock:{})};
    s.ctaBlock={...CTA_BLOCK(),...(s.ctaBlock&&typeof s.ctaBlock==="object"?s.ctaBlock:{})};
    const L=s.logoBlock, C=s.ctaBlock;
    appendAll(parts.text,
      h("p",{class:"deco-h",text:"Icon by the title"}),
      h("p",{class:"hint",text:carousel?"Shows by every slide's title. A slide can use its own icon (Slides → Icon by the title). Icons are added under Design → Text and icons → Icons. Empty size, place and colour follow Design → Text and icons → Icons.":"Pick an icon to show before, after, above or below this section's title. Empty size, place and colour follow Design → Text and icons → Icons. Cards, rows and items can have their own (open each one). Icons are added under Design → Text and icons → Icons."}),
      fieldsFor(s,[["headIcon","icon","Icon",{wide:true}],["headIconPos","select","Position",{options:globalOpt(OPT.iconPos,G.iconPos)}],
        ["headIconSize","number","Size compared with the title (1 = as tall as the title, up to 8)",{optional:true,min:.2,step:.05,placeholder:"Site default "+G.iconSize}],
        ["headIconColor","color","Colour (this "+(carousel?"carousel":"section")+"'s icons: title, items and flows)",{optional:true,placeholder:"Site default",globalLabel:"Use site default"}],
        ["headIconPhone","number","Size on phones (empty = same)",{optional:true,min:.2,step:.05,placeholder:G.iconPhone!==""&&G.iconPhone!=null?"Site default "+G.iconPhone:"Same",adv:true}],["headIconAnim","select","Animation",{options:globalOpt(OPT.iconAnim,G.iconAnim),adv:true}]],()=>upd()),
      ...itemIconFields(s,G,carousel,upd),
      ...(!carousel&&LIST_TYPES.has(s.type)?[h("p",{class:"deco-h",text:"Service list: item titles and descriptions"}),
        h("p",{class:"hint",text:"Make the item names bigger, the descriptions smaller, and give titles and icons their own colour. Empty follows Design → Text and icons, and Cards and buttons."}),
        fieldsFor(s,itemTextFields(G),()=>upd())]:[]),
      carousel?h("p",{class:"hint",text:"Hide the small line above the title or the paragraph on every slide in Words on the slides above, or on one slide (open it under Slides)."}):
        [h("p",{class:"deco-h",text:"Hide parts (they stay saved, so you can bring them back)"}),
        fieldsFor(s,[["hideSub","toggle","Hide the small line above the title (and small labels)",{aka:["eyebrow","subtitle"]}],["hideTitle","toggle","Hide the title"],["hideText","toggle","Hide the text (paragraph)"]],()=>{ upd(); draw(); }),
        h("p",{class:"hint",text:"Each card, accordion row, chapter or item has its own switches to hide its small line, text and button."})],
      h("p",{class:"deco-h",text:carousel?"Title style":"Heading style"}),
      fieldsFor(s,[["headStyle","select",carousel?"Title style":"Heading style",{options:globalOpt(OPT.headStyles,G.headStyle)}],
        ...(carousel?[]:[["headIn","select","Heading entrance",{options:[["","Site default ("+(nameOf(OPT.headIn,G.headIn)||"as designed")+")"],...OPT.headIn.filter(o=>o[0]!=="").concat([["keep","As designed (the block rises)"]])],adv:true}]])],()=>upd()));
    appendAll(parts.logo,h("p",{class:"deco-h",text:"Logo in this "+(carousel?"carousel":"section")}),
      F(L,"show","toggle","Show the logo here",{},()=>{ upd(); draw(); }),
      L.show?fieldsFor(L,[["version","logoVersion","Version"],["sizeName","select","Size",{options:[["","Exact height (below)"],["s","Small"],["m","Medium"],["l","Large"]]}],["size","number","Height in px (when Size is Exact)",{min:12,step:2}],["pos","select","Place",{options:OPT.logoPos,preview:false}],["align","select","Align",{options:OPT.blockAlign}],
        ["phone","number","Height on phones (empty = same)",{optional:true,min:12,step:2}],["dx","number","Move sideways in px (minus = left, plus = right)",{optional:true,step:2,placeholder:"0"}],["dy","number","Move up or down in px (minus = up, plus = down)",{optional:true,step:2,placeholder:"0"}],
        ["inset","number","Distance from the corner in px (pinned to a corner)",{optional:true,min:0,step:2,placeholder:"24",adv:true}],["in","select","Entrance",{options:OPT.blockIn,adv:true}],["loop","select","Keeps moving",{options:OPT.blockLoop,adv:true}],["delay","number","Starts after (seconds)",{min:0,step:.1,adv:true}],["action","action","On click (optional)",{adv:true}]]):null);
    appendAll(parts.cards,
      ...(carousel?[]:[h("p",{class:"deco-h",text:"Cards"}),
        fieldsFor(s,[...CARD_LOOK_FIELDS(G).filter(f=>f[0]!=="btnLook"),["cardHover","select","Card hover (cards, rows, items, chapters)",{options:globalOpt(OPT.cardHover,G.cardHover),adv:true}]],()=>upd()),
        ...itemPictureFields(s,G,carousel,upd),
        h("p",{class:"deco-h",text:"Buttons"}),
        fieldsFor(s,CARD_LOOK_FIELDS(G).filter(f=>f[0]==="btnLook"),()=>upd())]),
      fieldsFor(s,[["hideButtons","toggle",carousel?"Hide the buttons (the button block below and the buttons under every slide)":"Hide the buttons (e.g. Request a quote, Get in touch: this section's buttons, the button block below and the buttons on its cards)",{aka:["hide button","hide call to action","hide cta"]}]],()=>{ upd(); draw(); }),
      h("p",{class:"deco-h",text:"Button (call to action)"}),
      s.hideButtons?h("p",{class:"hint",text:"Hidden for now: Hide the buttons is on (above). Its settings stay saved."}):null,
      F(C,"show","toggle","Show a button here",{},()=>{ upd(); draw(); }),
      C.show?fieldsFor(C,[["button","button","Button"],["text","text","Short line above it (optional)",{wide:true}],["size","select","Size",{options:OPT.ctaSizes}],["style","select","Style",{options:OPT.ctaStyles}],
        ["pos","select","Place",{options:OPT.blockPos}],["align","select","Align",{options:OPT.blockAlign}],["in","select","Entrance",{options:OPT.blockIn,adv:true}],["loop","select","Keeps moving",{options:OPT.blockLoop,adv:true}],["delay","number","Starts after (seconds)",{min:0,step:.1,adv:true}]],()=>upd()):null);
  };
  draw();
}
/** One section's fields as three boxes, for the folds Text and icons, Cards and buttons, and Pictures (admin.js sectionExtras).
    on(cb): called with {text, cards, logo} words whenever a summary changes. */
function decoParts(s,{G=DECO_DEFAULTS}={}){
  const mk=()=>h("div",{class:"deco-body"}), parts={text:mk(),cards:mk(),logo:mk()}; let cb=()=>{};
  drawDeco(s,{...DECO_DEFAULTS,...G},false,parts,()=>cb(decoWords(s)));
  return {...parts,words:()=>decoWords(s),on:f=>{ cb=f; }};
}
/** A carousel's fields in one box. */
function decoEditor(s,{G=DECO_DEFAULTS}={}){
  const sum=h("span",{text:decoSummary(s)}), body=h("div",{class:"deco-body"}), mk=()=>h("div",{class:"deco-body"}), parts={text:mk(),logo:mk(),cards:mk()};
  const box=h("details",{class:"sec-more sec-deco"},h("summary",{},h("b",{text:"Icon, text, logo and button"}),sum),body);
  body.append(parts.text,parts.logo,parts.cards);
  drawDeco(s,{...DECO_DEFAULTS,...G},true,parts,()=>{ sum.textContent=decoSummary(s); });
  return box;
}
export { pageCardLook, decoEditor, decoParts, decoSummary, itemTextFields, ITEM_POS };
