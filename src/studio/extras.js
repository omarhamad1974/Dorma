import { styleKind } from './secstyle';
import './cardlook.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, h, esc, richText, ARROW_SVG, iconSvg, hexOk, reduce, revealTitle, runAction, logoFor, logoHtml, siteMode, captionEl, captionFor, mediaBox, mediaItem, mediaUrl, overlayEl, LOGO_SIZES } from './core';
import { waIcon } from './waicon';
import { SHAPES } from './motionfx';
import { hideEyebrows } from './eyebrows';
import { ITEM_LOOK_DEFAULTS, itemIconSize, titleIconPhone, itemTextLook } from './itemlook';
import { decoForScale } from './typescale';
import { cardPadPlan } from './cardpad';

/* ================= SECTION EXTRAS =================
   Things the admin can add to any section without code (studio: Pages → section → "Icon, text, logo and button"):
   - an icon before, after or above the section's title, and on each card, accordion row, chapter, linked item or slide;
   - hide the subtitle (eyebrow, caption, tags), the title or the text of a section, card or row, without deleting it;
   - a logo and a call-to-action button placed above or below the section's content, with size and animation;
   - heading styles (gradient, shimmer, glow, outline, marker, underline, CMYK offset), heading entrances
     (letters, words, blur, typewriter) and card hover effects.
   Two section types live here too: "Photo only" (mask shapes, opacity, filters) and "Logo".
   Every choice left empty follows Design → Headings, icons and cards (cfg.motion.deco). */

const DECO_DEFAULTS={ headStyle:"none", headIn:"", cardHover:"none", cardLook:"", cardRound:"", cardSpace:"", cardSpacePhone:"", cardDesc:"", eyebrowsOff:"", picsMarked:"", postCovers:"", galleryTitles:"", modalMore:"", popCta:"", btnLook:"", iconAnim:"pop", iconSize:.9, iconPhone:"", iconPos:"before", iconColor:"", ...ITEM_LOOK_DEFAULTS };
const ICON_POS=["before","after","above","below"];
const decoFor=cfg=>({...DECO_DEFAULTS,...((cfg&&cfg.motion&&cfg.motion.deco)||{})});
const pick=(own,glob)=>own===undefined||own===null||own===""||own==="default"?glob:own;

/* ---------- hiding parts ----------
   The section is copied with the hidden parts emptied, so every section type simply has nothing to draw there.
   Grid and catalog cards keep their tag and type values for the filters; their renderers check hideSub themselves. */
const ITEM_SUB={ chapters:["caption"], accordion:["tags"], quotes:["role"] };
/* opts.eyebrows: the page or modal says "Hide all eyebrows" (Pages → a page → Page, Modals → a modal → Content).
   Every eyebrow and its number go, on the section, on each carousel slide and each card's small label; the words stay saved. */
/* Short descriptions on cards: this section → its page (page.deco) → Design → Cards and rows. "hide" or "show"; empty follows the next level. */
const CARD_DESC_TYPES=["grid","cards","features","steps","services","blog"]; // blog: the news and blog cards' excerpt (CSS: .cd-off, cardlook.css)
function cardDescHidden(cfg,sec,page){
  if (!sec||!CARD_DESC_TYPES.includes(sec.type)) return false;
  return pick(sec.cardDesc,pick(((page&&page.deco)||{}).cardDesc,decoFor(cfg).cardDesc))==="hide";
}
/* The cards' own short line goes (the words stay saved): each card's text, and for Services the short line of every service and group. */
function hideCardDesc(s){
  const wipe=it=>it&&typeof it==="object"&&it.text?{...it,text:""}:it;
  if (Array.isArray(s.items)) s.items=s.items.map(wipe);
  if (Array.isArray(s.groups)) s.groups=s.groups.map(g=>g&&typeof g==="object"?{...g,text:"",items:Array.isArray(g.items)?g.items.map(wipe):g.items}:g);
  if (s.type==="services") s.showText=false;
  return s;
}
function hideParts(sec,opts={}){
  if (!sec || typeof sec!=="object") return sec;
  if (Array.isArray(sec.groups)&&sec.groups.some(g=>g&&Array.isArray(g.items)&&g.items.some(i=>i&&i.hideText))) // a hand-typed service hides its own short line
    sec={...sec,groups:sec.groups.map(g=>g&&Array.isArray(g.items)&&g.items.some(i=>i&&i.hideText)?{...g,items:g.items.map(i=>i&&i.hideText?{...i,text:""}:i)}:g)};
  if (opts.eyebrows) sec=hideEyebrows(sec);
  if (opts.cardDesc) sec=hideCardDesc({...sec});
  const items=Array.isArray(sec.items)&&sec.items.some(it=>it&&(it.hideSub||it.hideText));
  const slides=Array.isArray(sec.slides)&&(sec.hideSlideSub||sec.hideSlideText||sec.slides.some(s=>s&&(s.hideSub||s.hideText)));
  if (!sec.hideSub && !sec.hideTitle && !sec.hideText && !items && !slides) return sec;
  const s={...sec};
  if (s.hideSub){ s.eyebrow=""; s.num=""; if (s.type==="banner"||s.type==="photo") s.caption=[]; }
  if (s.hideTitle) s.title="";
  if (s.hideText){ s.text=""; s.lede=""; if (s.type==="article") s.body=""; }
  if (items) s.items=s.items.map(it=>{ if (!it||!(it.hideSub||it.hideText)) return it; const c={...it};
    if (c.hideSub) (ITEM_SUB[s.type]||[]).forEach(k=>{ c[k]=Array.isArray(c[k])?[]:""; });
    if (c.hideText){ c.text=""; if (s.type==="chapters") c.bullets=[]; }
    return c; });
  if (slides) s.slides=s.slides.map(sl=>{ if (!sl) return sl; const hs=sec.hideSlideSub||sl.hideSub, ht=sec.hideSlideText||sl.hideText; return hs||ht?{...sl,eyebrow:hs?"":sl.eyebrow,lede:ht?"":sl.lede}:sl; });
  return s;
}

/* ---------- seeing things arrive ----------
   One observer for every entrance below: .in is added when the element scrolls into view (once). */
let IO=null;
function whenSeen(el,fn){
  if (reduce || typeof IntersectionObserver==="undefined"){ fn(); return; }
  if (!IO) IO=new IntersectionObserver(es=>es.forEach(e=>{ if (e.isIntersecting){ IO.unobserve(e.target); const fs=e.target._seen||[]; e.target._seen=null; fs.forEach(f=>f()); } }),{rootMargin:"0px 0px -8% 0px"});
  (el._seen=el._seen||[]).push(fn); IO.observe(el);
}
const arrive=(el,delay=0)=>{ if (delay) el.style.setProperty("--fx-delay",(+delay||0)+"s"); el.classList.add("fx-wait"); whenSeen(el,()=>el.classList.add("in")); };

/* ---------- icons by a title ----------
   The title is wrapped with its icon (the title element itself is untouched, so letter reveals keep working).
   The icon is sized from the title's own font size, measured as it changes with the window. */
/* Items (cards, rows, chapters, linked items) take their size from the item, then the section's "Icons on the items",
   then the global item icon size; section titles and carousel slides from the slide, the section, then the global icon size. */
function iconSpec(cfg,o,base={},asItem=false){
  const D=decoFor(cfg), id=o&&o.headIcon; if (!id) return null;
  const svg=iconSvg(cfg,id); if (!svg) return null;
  /* section titles and carousel slides end at the global title icon settings (Global style → Titles and title icons: iconSize, iconPhone, iconPos, iconColor) */
  const sz=asItem?itemIconSize(D,base,o):{ size:Math.max(.2,Math.min(8,+pick(o.headIconSize,pick(base.headIconSize,D.iconSize))||.9)), phone:titleIconPhone(o,base)??titleIconPhone(D.iconPhone!==""&&D.iconPhone!=null?{headIconPhone:D.iconPhone}:null,null) };
  const pos=(asItem?[o.headIconPos,base.itemIconPos,D.itemIconPos,base.headIconPos,"before"]:[o.headIconPos,base.headIconPos,D.iconPos]).find(p=>ICON_POS.includes(p))||"before";
  return { svg, pos,
    size:sz.size, phone:sz.phone,
    color:hexOk(o.headIconColor)?o.headIconColor:(hexOk(base.headIconColor)?base.headIconColor:(!asItem&&hexOk(D.iconColor)?D.iconColor:"")),
    anim:pick(o.headIconAnim,pick(base.headIconAnim,D.iconAnim)) };
}
let RO=null;
const sizeOf=head=>{ const fs=parseFloat(getComputedStyle(head).fontSize)||32; return fs+"px"; };
function measure(wrap,head){
  const set=()=>wrap.style.setProperty("--hfs",sizeOf(head));
  if (typeof ResizeObserver==="undefined"){ requestAnimationFrame(set); return; }
  if (!RO) RO=new ResizeObserver(es=>es.forEach(e=>{ const w=e.target._hiWrap; if (w&&w.isConnected) w.style.setProperty("--hfs",sizeOf(e.target)); else RO.unobserve(e.target); }));
  head._hiWrap=wrap; RO.observe(head); requestAnimationFrame(set);
}
/** Wraps a title so an icon can sit before, after or above it. Returns {set(spec)} to change the icon later (carousel slides). */
function iconHolder(head){
  let wrap=null, ic=null;
  const ensure=()=>{ if (wrap) return; wrap=h("div",{class:"hi"}); ic=h("span",{class:"hi-ic","aria-hidden":"true"});
    if (head.hasAttribute("data-rv")){ head.removeAttribute("data-rv"); wrap.setAttribute("data-rv",""); }
    head.replaceWith(wrap); wrap.append(ic,head); measure(wrap,head); };
  return { set(spec){
    if (!spec){ if (wrap) wrap.classList.add("hi-off"); return; }
    ensure(); wrap.classList.remove("hi-off","hi-before","hi-after","hi-above","hi-below"); wrap.classList.add("hi-"+spec.pos);
    wrap.style.setProperty("--hi-s",String(spec.size)); if (spec.phone) wrap.style.setProperty("--hi-sp",String(spec.phone)); else wrap.style.removeProperty("--hi-sp"); if (spec.color) wrap.style.setProperty("--hi-c",spec.color); else wrap.style.removeProperty("--hi-c");
    const fresh=ic.cloneNode(false); fresh.innerHTML=spec.svg; ic.replaceWith(fresh); ic=fresh;
    if (spec.anim==="draw") $$("path,circle,line,polyline,polygon,rect,ellipse",ic).forEach(n=>n.setAttribute("pathLength","1"));
    ic.className="hi-ic hi-a-"+(spec.anim||"none"); arrive(ic);
  } };
}
/* Where each section type draws its item titles (in the same order as its visible items). */
const ITEM_HEADS={ chapters:[".chapter .h2",false], grid:[".card .h3",false], accordion:[".acc-btn .h3",false], division:[".dv-t b",true], catalog:[".cat-card .h3",true] };
const ITEM_BOX=".card,.acc-row,.ft-item,.qt,.dv-items,.cat-card,.post-card,.chapter:not(.division .chapter)";
function mainHeading(el,type){
  if (type==="chapters") return null;
  if (type==="heroCarousel") return $(".content .title",el);
  const heads=$$("h1,h2",el).filter(n=>!n.closest(ITEM_BOX)&&!n.closest(".flow-under,.lb,.cb"));
  return heads[0]||$(".big",el)||$$(".eyebrow",el).find(n=>!n.closest(ITEM_BOX))||null;
}

/* ---------- heading styles and entrances ---------- */
function styleHeading(cfg,sec,head){
  const D=decoFor(cfg), st=pick(sec.headStyle,D.headStyle), how=pick(sec.headIn,D.headIn);
  if (st&&st!=="none"){ head.classList.add("hst","hst-"+st); if (st==="cmyk") head.dataset.text=head.textContent; if (st==="marker"||st==="underline") arrive(head); }
  if (!how || how==="keep" || reduce || head.closest(".hc,.hs,.tb-ask,.ps-hero,.ps-state,.ps-pick,.ss-gate,.ss-say")) return; // hero titles already have their own reveal (Design → Animation); "I need help with…" changes with the choice
  const text=head.textContent; if (!text.trim()) return;
  gsap.set(head,{autoAlpha:0});
  whenSeen(head,()=>{ gsap.set(head,{autoAlpha:1});
    if (how==="type"){ typewriter(head,text); return; }
    const mode=how==="chars"||how==="words"||how==="lines"||how==="blur"||how==="fade"?how:"words";
    revealTitle({...cfg,motion:{...cfg.motion,titleReveal:mode}},head,text,0).eventCallback("onComplete",()=>{ if (st&&st!=="none"&&mode!=="fade"&&mode!=="blur"){ head.textContent=text; head.classList.remove("split-chars"); } }); });
}
function typewriter(el,text){
  el.textContent=""; el.setAttribute("aria-label",text); el.classList.add("tw");
  const chars=[...text].map(ch=>h("span",{class:"tw-c","aria-hidden":"true",text:ch})); el.append(...chars,h("span",{class:"tw-caret","aria-hidden":"true"}));
  gsap.set(chars,{display:"none"});
  gsap.to(chars,{display:"inline",duration:0,stagger:Math.max(.018,Math.min(.07,1.6/chars.length)),ease:"none",onComplete(){ setTimeout(()=>{ el.textContent=text; el.classList.remove("tw"); el.removeAttribute("aria-label"); },1600); }});
}
/* Card hover: lift, glow, tilt, zoom, border, shine on cards, rows, chapters and items. */
const CARDS=".card,.ft-item,.qt,.dv-row,.acc-row,.chapter figure,.post-card,.cat-card,.photo-box";
/** Card surface, corners and padding. Order: this section (or block) → its page (page.deco) → Design. Empty = as designed. */
const CARD_LOOK_SEL=".card,.ft-item,.qt,.post-card,.cat-card,.bk-card";
function cardLook(cfg,sec,el,page){
  if (cardDescHidden(cfg,sec,page)) el.classList.add("cd-off"); // news and blog cards: their excerpt goes (cardlook.css)
  const G=decoFor(cfg), P=(page&&page.deco)||{}, get=k=>pick(sec[k],pick(P[k],G[k]));
  const look=get("cardLook"), round=get("cardRound"), space=get("cardSpace"), btn=get("btnLook");
  if (look&&look!=="none"){ el.classList.add("cl","cl-"+look); }
  if (round&&round!=="none"){ el.classList.add("cr"); el.style.setProperty("--cl-r",({sharp:"0px",soft:"10px",round:"22px",pill:"34px"})[round]||""); }
  if (btn&&btn!=="none") el.classList.add("bl","bl-"+btn);
  const pad=cardPadPlan(space,get("cardSpacePhone")); // computers and phones each get their own factor (cardpad.js)
  if (pad&&pad.desk!=null){ el.classList.add("cp"); el.style.setProperty("--cl-p",String(pad.desk)); }
  if (pad&&pad.phone!=null){ el.classList.add("cpp"); el.style.setProperty("--cl-pp",String(pad.phone)); }
}
function cardHover(cfg,sec,el){
  const kind=pick(sec.cardHover,decoFor(cfg).cardHover); if (!kind||kind==="none") return;
  el.classList.add("chv","chv-"+kind);
  if (kind!=="tilt" || reduce || typeof matchMedia==="undefined" || !matchMedia("(pointer:fine)").matches) return;
  $$(CARDS,el).forEach(c=>{ const rx=gsap.quickTo(c,"rotationX",{duration:.6,ease:"power3.out"}), ry=gsap.quickTo(c,"rotationY",{duration:.6,ease:"power3.out"});
    gsap.set(c,{transformPerspective:900});
    c.addEventListener("pointermove",e=>{ const r=c.getBoundingClientRect(); ry(((e.clientX-r.left)/r.width-.5)*9); rx(-((e.clientY-r.top)/r.height-.5)*7); });
    c.addEventListener("pointerleave",()=>{ rx(0); ry(0); }); });
}

/* ---------- logo and button blocks ---------- */
const ALIGNS=new Set(["start","center","end"]), PINS=new Set(["tl","tr","bl","br"]);
const toneOf=(cfg,host)=>host&&host.closest&&host.closest(".hc,.hs")?"hero":(siteMode(cfg)==="light"?"light":"dark");
/** A logo of any version at any size, with an entrance and an optional movement that keeps going. */
function logoBlock(cfg,o,{tone="dark",cls="lb"}={}){
  o=o||{}; const v=o.version||"auto", size=LOGO_SIZES.block[o.sizeName]||Math.max(12,Math.min(800,+o.size||120)), phone=Math.max(0,Math.min(800,+o.phone||0));
  const L=(cfg.site&&cfg.site.logos)||{}, places={...(L.places||{}),header:{dark:v,light:v,hero:v,height:size,phone}};
  const spec=logoFor({...cfg,site:{...cfg.site,logos:{...L,places}}},"header",tone);
  const t=document.createElement("template"); t.innerHTML=logoHtml(spec,{alt:(cfg.site&&cfg.site.brand)||""}); const mk=t.content.firstElementChild;
  if (o.loop==="shine"&&!mk.classList.contains("is-silver")){ mk.style.setProperty("--logo-mask",`url("${String(spec.src||"").replace(/"/g,"%22")}")`); mk.classList.add("lb-shine"); }
  const act=o.action&&o.action.type&&o.action.type!=="none";
  const inner=act?h("button",{type:"button",class:"lb-mk lb-go","aria-label":(cfg.site&&cfg.site.brand)||"Logo",onclick:()=>runAction(cfg,o.action)},mk):h("span",{class:"lb-mk"},mk);
  const box=h("div",{class:cls+" al-"+(ALIGNS.has(o.align)?o.align:"center")},h("span",{class:"fx-b fx-in-"+(o.in||"pop")+" fx-loop-"+(o.loop||"none")},inner));
  /* fine position: move it sideways or up and down by a few pixels (Omar 2026-11-30) */
  const dx=Math.max(-800,Math.min(800,+o.dx||0)), dy=Math.max(-800,Math.min(800,+o.dy||0)); if (dx||dy) box.style.translate=dx+"px "+dy+"px";
  arrive(box.firstElementChild,o.delay);
  return box;
}
/** A call-to-action button with its size, style, entrance and movement, and an optional line of text above it. */
function ctaBlock(cfg,o,{cls="cb"}={}){
  o=o||{}; const btn=o.button||{}; if (!btn.label) return null;
  const style=o.style||"site", size=o.size||"m";
  const b=h("button",{type:"button",class:(style==="link"?"arrow-link":"more")+" cta-b cta-"+style+" cta-"+size,html:waIcon(cfg,btn.action)+esc(btn.label)+ARROW_SVG,onclick:()=>runAction(cfg,btn.action)});
  const wrap=h("span",{class:"fx-b fx-in-"+(o.in||"rise")+" fx-loop-"+(o.loop||"none")},b);
  const box=h("div",{class:cls+" al-"+(ALIGNS.has(o.align)?o.align:"start")},o.text?richText("p",{class:"cb-t"},o.text):null,wrap);
  arrive(wrap,o.delay);
  return box;
}
/** Where a section's own content is, for the logo and button blocks. */
const hostOf=el=>$(".hc .content",el)||$(".inner",el)||$(".wrap",el)||el;
function placeBlocks(cfg,sec,el){
  const host=hostOf(el), put=(node,pos)=>{ if (!node) return; if (pos==="top") host.prepend(node); else if (sec.type==="heroCarousel") host.append(node); else host.append(node); };
  const LB=sec.logoBlock, CB=sec.ctaBlock;
  if (LB&&LB.show){ const lb=logoBlock(cfg,LB,{tone:toneOf(cfg,el.matches(".hc,.hs")?el:host)});
    /* pinned to a corner of the section (top-left, top-right, bottom-left, bottom-right) */
    if (PINS.has(LB.pos)){ lb.classList.add("lb-pin","pin-"+LB.pos); if (LB.inset!==""&&LB.inset!=null&&!isNaN(+LB.inset)) lb.style.setProperty("--lb-inset",Math.max(0,Math.min(400,+LB.inset))+"px"); el.classList.add("lb-host-pin"); el.append(lb); }
    else put(lb,LB.pos||"top"); }
  if (CB&&CB.show) put(ctaBlock(cfg,CB),CB.pos||"bottom");
}

/* ---------- service lists and item titles ----------
   Title size, text size and the colour of item titles and icons (Global style → Service lists and item titles, or the
   section's own). Only what is set is applied, through CSS variables on the section (styles.css: .it-look). */
const LIST_TYPES=new Set(["division","features","accordion","grid","catalog","chapters","services"]);
function itemTextVars(el,L){
  const v=(k,val)=>{ if (val!=null&&val!=="") el.style.setProperty(k,String(val)); else el.style.removeProperty(k); };
  v("--it-gs",L.group); v("--it-ts",L.title); v("--it-xs",L.text); v("--it-tc",L.titleColor); v("--it-ic",L.iconColor);
  el.classList.toggle("it-gs",L.group!=null); el.classList.toggle("it-ts",L.title!=null); el.classList.toggle("it-xs",L.text!=null); el.classList.toggle("it-tc",!!L.titleColor); el.classList.toggle("it-ic",!!L.iconColor);
  el.classList.toggle("it-above",L.iconPos==="above");
}
/** Everything above, for one rendered section (called from site.js decorateSection). */
function sectionExtras(cfg,sec,el,page){
  try {
    const head=mainHeading(el,sec.type);
    if (head){ const spec=iconSpec(cfg,sec); const hold=spec||sec.type==="heroCarousel"?iconHolder(head):null;
      if (hold){ if (spec) hold.set(spec);
        if (sec.type==="heroCarousel") el._onSlide=sl=>hold.set(iconSpec(cfg,sl,sec)||iconSpec(cfg,sec)); }
      if (sec.type!=="heroCarousel") styleHeading(cfg,sec,head); else if (pick(sec.headStyle,decoFor(cfg).headStyle)!=="none") head.classList.add("hst","hst-"+pick(sec.headStyle,decoFor(cfg).headStyle)); }
    const IH=ITEM_HEADS[sec.type];
    if (IH){ const items=(sec.items||[]).filter(it=>it&&(!IH[1]||!it.hidden)), heads=$$(IH[0],el);
      heads.forEach((hd,i)=>{ const spec=iconSpec(cfg,items[i],sec,true); if (spec) iconHolder(hd).set(spec); }); }
    if (LIST_TYPES.has(sec.type)) itemTextVars(el,itemTextLook(decoForScale(cfg,decoFor(cfg)),sec));
    placeBlocks(cfg,sec,el);
    cardHover(cfg,sec,el); cardLook(cfg,sec,el,page);
  } catch(e){ console.error("section extras",sec.type,e); }
}

/* ---------- Photo only section ----------
   One picture with a mask (shapes from Global style's picture masks, fades, wave, stripes, halftone dots, or the photo inside a word),
   opacity, width, height, blur, black and white, a colour filter, slow zoom and parallax. */
const FADES={
  fadeBottom:"linear-gradient(to bottom,#000 45%,transparent 100%)", fadeTop:"linear-gradient(to top,#000 45%,transparent 100%)",
  fadeSides:"linear-gradient(to right,transparent 0%,#000 20%,#000 80%,transparent 100%)", soft:"radial-gradient(ellipse 70% 65% at 50% 50%,#000 45%,transparent 100%)",
  stripes:"repeating-linear-gradient(115deg,#000 0 26px,transparent 26px 36px)", halftone:"radial-gradient(circle at 50% 50%,#000 58%,transparent 62%) 0 0/12px 12px",
  wave:`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0H100V84C84 96 68 74 50 86S16 98 0 84Z"/></svg>')}") 0 0/100% 100% no-repeat`
};
const RATIOS=new Set(["21/9","16/9","3/2","4/3","1/1","4/5","screen"]);
function photoSection(cfg,sec){
  const id=sec.media||"", ratio=RATIOS.has(sec.ratio)?sec.ratio:"16/9", width=["full","page","narrow","medium","small"].includes(sec.width)?sec.width:"page";
  const op=Math.max(0,Math.min(1,sec.opacity==null||sec.opacity===""?1:+sec.opacity));
  const r=ratio==="screen"?16/9:ratio.split("/").reduce((a,b)=>+a/+b);
  const own=sec.overlay&&typeof sec.overlay==="object"&&sec.overlay.mode&&sec.overlay.mode!=="default"?sec.overlay:null;
  const box=h("div",{class:"photo-box al-"+(ALIGNS.has(sec.align)?sec.align:"center")+" pw-"+width+(sec.phoneFull===false?"":" ph-full")});
  if (hexOk(sec.bg)) box.style.background=sec.bg;
  let frame;
  if (sec.mask==="word"){
    const m=mediaItem(cfg,id); let url=m&&m.kind==="image"?mediaUrl(m):"";
    if (!url){ const ph=mediaBox(cfg,id,{ratio:r,res:1600}), c=ph.querySelector("canvas"); try { url=c?c.toDataURL("image/jpeg",.82):""; } catch { url=""; } }
    frame=h("div",{class:"photo-word",role:"img","aria-label":sec.maskWord||""},h("span",{text:sec.maskWord||"DORMA"}));
    if (url) frame.firstElementChild.style.backgroundImage=`url("${url.replace(/"/g,"%22")}")`;
  } else {
    const ph=mediaBox(cfg,id,{ratio:r,res:width==="full"?2400:1800,cls:"photo-ph"+(sec.zoom?" kb-scrub":"")});
    if (own){ $$(".img-ov",ph).forEach(n=>n.remove()); const ov=own.mode==="none"?null:overlayEl(cfg,id,own); if (ov) ph.append(ov); }
    ph.style.aspectRatio=ratio==="screen"?"auto":ratio; if (ratio==="screen") ph.style.height="100svh";
    if (sec.fit==="contain") ph.classList.add("fit-contain");
    frame=h("div",{class:"photo-mask"},ph);
    if (SHAPES[sec.mask]) frame.style.clipPath=SHAPES[sec.mask];
    else if (FADES[sec.mask]){ frame.style.webkitMask=FADES[sec.mask]; frame.style.mask=FADES[sec.mask]; }
    if (sec.mask&&sec.mask!=="none") ph.classList.add("shaped");
  }
  const filt=[+sec.blur>0?`blur(${Math.min(20,+sec.blur)}px)`:"",sec.gray?"grayscale(1)":""].filter(Boolean).join(" ");
  if (filt) frame.style.setProperty("--ph-filter",filt);
  frame.style.opacity=String(op);
  const act=sec.action&&sec.action.type&&sec.action.type!=="none";
  if (act){ frame.classList.add("photo-link"); frame.setAttribute("role","link"); frame.tabIndex=0; const go=()=>runAction(cfg,sec.action);
    frame.addEventListener("click",go); frame.addEventListener("keydown",e=>{ if (e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } }); }
  box.append(frame);
  const cap=(sec.caption||[]).length?captionFor(cfg,id,sec.caption):null;
  const s=h("section",{class:"sec photo-sec"+(width==="full"?" photo-full":"")},width==="full"?h("div",{class:"photo-bleed"},box,cap?h("div",{class:"wrap"},cap):null):h("div",{class:"wrap"},box,cap));
  if (+sec.parallax>0 && !reduce) s._after=()=>{ const n=frame.querySelector(".ph > img,.ph > canvas,.ph > video,.photo-word span"); if (!n||!ScrollTrigger) return; const amt=Math.min(30,+sec.parallax);
    gsap.set(n,{scale:1+amt/60}); gsap.fromTo(n,{yPercent:-amt/2},{yPercent:amt/2,ease:"none",scrollTrigger:{trigger:s,start:"top bottom",end:"bottom top",scrub:true}}); };
  return s;
}
/* ---------- Logo section ---------- */
function logoSection(cfg,sec){
  const s=h("section",{class:"sec logo-sec"}), w=h("div",{class:"wrap"}); s.append(w);
  w.append(logoBlock(cfg,sec,{tone:siteMode(cfg)==="light"?"light":"dark",cls:"lb lb-sec"}));
  return s;
}
/* ---------- Call to action section: heading, optional line and a button with size, style and animation ---------- */
function ctaSection(cfg,sec){
  const al=ALIGNS.has(sec.align)?sec.align:"start";
  const w=h("div",{class:"wrap cta cta-al-"+al,"data-rv":""});
  const txt=h("div",{class:"cta-txt"}); if (sec.title) txt.append(h("h2",{class:"display",text:sec.title})); if (sec.text) txt.append(richText("p",{class:"lede"},sec.text));
  if (!sec.bare || txt.childElementCount) w.append(txt); // bare = only a button (automatic pop-ups), so it starts where the text starts
  const b=ctaBlock(cfg,{button:sec.button,size:sec.size||"m",style:styleKind(sec)||"site",align:al,in:sec.in||"none",loop:sec.loop||"none",delay:sec.delay},{cls:"cb cb-sec"}); if (b) w.append(b);
  return h("section",{class:"sec"},w);
}

export { itemTextVars, DECO_DEFAULTS, decoFor, hideParts, cardDescHidden, hideEyebrows, iconSpec, iconHolder, sectionExtras, logoBlock, ctaBlock, photoSection, logoSection, ctaSection, FADES, whenSeen };
