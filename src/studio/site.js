import { styleKind } from './secstyle';
import { slidePlaces, titleHidden } from './herowords';
import './herowords.css';
import { applyEdges } from './edgesite';
import { applyCardGroup } from './cardgroup';
import { applyDeskLayout } from './desklayout';
import { rhythmSec, rhythmLook } from './rhythm';
import './rhythm.css';
import { mountSubs } from './subsite';
import { applyShapes } from './shapesite';
import { smoothScroll, smoothTop } from './smoothscroll';
import { paragraphsIn } from './textsplit';
import { slider3dSection } from './slider3d';
import { lottieSection, lottieCleanup } from './lottiesite';
import { hero3dSection } from './hero3d';
import { turn3dSection } from './turn3dsite';
import { modelSection } from './modelsite';
import { MODEL_SECTIONS } from './modelsections';
import { postLive, byNewest, sectionShows } from './schedule';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from 'gsap';
import { $, $$, richText, ARROW_SVG, applyTheme, buttonEl, captionEl, captionFor, categoryLabel, ease, emphasize, esc, eyebrowEl, fmtDate, h, ioEase, isMoving, mediaBox, mediaNode, overlayEl, pad, reduce, renderFlow, renderProse, revealTitle, runAction, cue, NUM, accentVars, headerVars, setVar, slideLook, hexOk, pn, LANGS, siteLangs, setLang, localize, ui, iconSvg, rgba, siteMode, setSiteMode, logoNode, SHOWN, mediaUrl } from './core';
import { waIcon } from './waicon';
import { mediaJsonLd } from './libtools';
import { Store, submitEnquiry } from './store';
import { A, SECTION_TYPES } from './data';
import { hideButtons, slideFlowHidden } from './hidebuttons';
import { applySmart } from './smartfill';
import { applyMarkedOnly } from './markfill';
import { applyServiceLooks } from './servicelook';
import { applyServicesOff } from './serviceoff';
import { applyServicesTree } from './servicesfill';
import { applyBankLines } from './sentencebank'; // carousel slides that take their words from a category's sentence bank // Services sections that follow the services tree + their automatic pop-ups // services switched to Hidden for now (Pages and content → Services and categories) // one icon and colour per service (Pages and content → Services) // pictures set to Auto from a category (Pages and content → Services and categories)
import { setReduce } from './core';
import { applyLevel, maxWait } from './motionlevel';
import { contentFirst } from './motionlevelsite';
import { applyBackdrops } from './backdropsite';
import { applyQuickBg } from './quickbgsite';
import { applyFresh } from './freshsite';
import { freeLayoutSection, setInner } from './freelayoutsite';
import { applyFrames } from './frames'; // picture frames: pill, arch, circle, blob, leaf (sec.imgfx.frame)
import './frames.css';
import { picLabel } from './piclabelsite'; // editors only: each carousel picture's category (Design → Carousels)
import { heroSideOpts, barsPlan, cutoutFor, counterStyle } from './heroside'; // hero carousel: picture beside the words, slide bars, swipe button
import './heroside.css';
import { flowShow } from './flowshow'; // the big, moving look of a flow
import { changeOf, stepsStay, stepScene, nextMoment, STEP_TIMES } from './stepslides'; // hero carousel: steps that stay on the slide
import { objectFor, objectSettings, poseFor } from './carouselobject';
import { hallSettings } from './walkhall';
import { hallWalk } from './walksite'; // hero carousel: a walk through a hall of its pictures
import { canDraw } from './modelstage';
import { toneVars } from './quickbg';
import { carouselObject } from './carouselobjectsite'; // hero carousel: a 3D object that moves with the slides
import { dotsOn, readable, ready, snapshot } from './dotschange'; // printed dots between pictures
import './stepslides.css';
import { briefSection, plannerSection } from './briefsite';
import { finderSection } from './findersite';
import { PRESS_SECTIONS, pressContact } from './presssite'; // the On press look (stylekit.js)
import { STREET_SECTIONS, streetContact } from './streetsite'; // the On the street look (stylekit.js)
import { darkOpening } from './openings';
import { STYLE_OPENERS, footTone, styleOf } from './stylekit';
import { SCREEN_SECTIONS, screenContact } from './screensite'; // On screen
import { SHOW_SECTIONS, showContact } from './showsite'; // On show
import { WALL_SECTIONS, wallContact } from './wallsite'; // On the wall
import { COVER_SECTIONS, coverContact } from './coversite'; // On the cover
import { VIDEO_SHOW } from './videoshow'; // a video in a phone, dots that become a video
import { PRINT_EFFECTS } from './printrevealsite'; import { ART_EFFECTS } from './effectart'; import { SCENES } from './digiscenesite'; import { STORIES } from './digistories'; // print effects over real content
import { MOTION_SECTIONS } from './motionsite'; // opening made of dots, device screens, printed cards
import { styleSlides } from './slidesite'; // the carousel that follows the page's style
import { TABLE_SECTIONS, tableContact, paintNumbers, applySkin } from './tablesite'; // the On the table look (tablemodel.js)
import { branchesSection } from './branchsite'; // company branches (branches.js)
import { pinBranches } from './branches';
import { printFormsSection } from './printformsite';
import { relatedSection, materialsSection } from './relatedsite';
import { checklistSection } from './checklistsite';
import { hotspotsSection, magnifierSection } from './photodetailsite';
import { scratchSection } from './scratchsite';
import { canvasSection, bigTypeSection, tunnelSection, glassSection } from './openingsite';
import { specsSection } from './specssite';
import { bundlesSection } from './bundlesite';
import { siteSearchSection } from './sitesearchsite';
import { paperSizesSection } from './papersizesite'; // paper sizes guide (papersizes.js)
import { flowBlock, sectionVars, modalLook, loadFonts, mediaItem, plain } from './core';
import { filterCategories, inCategory } from './libcats';
import { applyTextVars, pageText, modalText } from './textlook';
import { JUMP, arrive, jumpTo, labelKey } from './jump';
import { sectionFx } from './fx';
import { imageFx, sectionMotion, modalIn, modalOut } from './motionfx';
import { applyPhotoLooks, lookForSlide } from './photolooksite'; // photo looks: blend, glows, frosted frame, black and white, duotone, cut-out (photolook.js)
import { fxPreview } from './fx';
import { siteEyebrowsHidden, modalMoreHidden, withoutGalleryTitle } from './eyebrows';
import { cardDescHidden, hideParts, sectionExtras, photoSection, logoSection, ctaSection, decoFor, itemTextVars, iconSpec, iconHolder } from './extras';
import { itemImage, itemTextLook } from './itemlook';
import { decoForScale } from './typescale';
import { BLOCK_SECTIONS, faqJsonLd } from './blocksite';
import { MORE_SECTIONS } from './moresections';
import { expandBlocks, resolvePlacement } from './blocks';
import { withInside, takeInside, fitsInside } from './insidebox';
import { picSplit, videoSection, servicesSection } from './mediasections';
import { newsSlider, newsMagazine, articleExtras } from './newsviews';
import { SHOP_SECTIONS, shopHooks, wishMount, shopData, closeDrawer } from './shopsite';
import { crumbTrail } from './crumbs';
import { applyLook } from './davincistyle';
import { crumbsNav } from './crumbsite';
import { bannerHeight, isLight, carouselHeight } from './banner';
import { pageLabels, modalLabels } from './namelabelsite';
import { bottomBar } from './bottombarsite';
import { waButton } from './wabuttonsite';
import { isTest, withoutTest } from './testpage';
import { insteadNow, isSpot, hiddenBy, coverIn } from './spotlight'; // Spotlight pages: a temporary page instead of the site or before it
import { spotCover, spotBars } from './spotsite';
import { isStylePage, styleGuideCfg } from './styleguide';
import { adById, plainCarousel, adPreviewId, adName, adShape, slideSound, slideVolume } from './adcarousels';
import { SG_SECTIONS, sgLabel } from './styleguidesite';
import { fitHeader } from './headfit';

/** A slide or hero without a picture: the dark mode page colour, so its light words stay readable in light mode too. */
const noPicBg=cfg=>hexOk(cfg.theme.bg)&&!isLight(cfg.theme.bg)?cfg.theme.bg:"#0b1b33";

/* ================= SITE RENDERER ================= */
const Site = { /** @type {{id:string,msg:string}[]} sections that could not be drawn (debug mode tells the editor) */ faults:[], cfg:null, page:null, preview:false, goSec:"", disposers:[], triggers:[], forDecorate:null, forOpen:null, /** @type {null|(() => void)} go on from a Spotlight page to the site (store.ts route) */ leaveSpot:null, heroStart:0, heroStay:false, /** @type {any} */ heroGo:null, /** @type {any} */ onHero:null };
function disposePage(){
  Site.disposers.splice(0).forEach(f=>{ try{ f(); }catch(e){} });
  if (ScrollTrigger) ScrollTrigger.getAll().forEach(t=>t.kill());
  lottieCleanup();
  gsap.globalTimeline.getChildren(true,true,true).forEach(t=>t.kill());
}
function onWin(type,fn,opts){ addEventListener(type,fn,opts); Site.disposers.push(()=>removeEventListener(type,fn,opts)); }

function renderSite(cfg,pageId){
  if (!Site.preview) cfg=withoutTest(cfg); // the Test page is for the studio's previews only (testpage.js)
  disposePage(); closeModal(true); closeDrawer(true); SHOWN.clear(); Site.faults=[];
  if (Site.preview&&isStylePage(pageId)) cfg=styleGuideCfg(cfg); // Studio → "How your site looks": sample page, draft preview only (styleguide.js)
  /* My carousels: the studio's draft preview shows one on its own (#_ad/<id>), filled like on a page */
  const adId=Site.preview?adPreviewId(pageId):null, ad=adId?adById(cfg,adId):null;
  if (adId) cfg={...cfg,pages:[...(cfg.pages||[]),{id:pageId,title:ad?adName(ad):"",nav:false,layout:"cinematic",hideCrumbs:true,sections:ad?[{...plainCarousel(ad),hidden:false}]:[]}]};
  cfg=takeInside(localize(pinBranches(applyServiceLooks(applyServicesOff(applyMarkedOnly(applySmart(applyBankLines(applyServicesTree(withInside(expandBlocks(cfg))))))))))); // saved sections inside Free layout boxes: insidebox.js
  NUM.on=cfg.site.showNumbers===true; // linked saved sections (Saved sections) show as their saved section
  Site.cfg=cfg; applyTheme(cfg,{mode:siteMode(cfg)}); gsap.globalTimeline.timeScale(+cfg.motion.speed||1); watchDeviceMode();
  smoothScroll(cfg,{preview:Site.preview}); // Design → Motion → Smooth scrolling (smoothscroll.js, Lenis)
  // "#page/label" opens the page and travels to the section with that label
  // (page ids can hold "/" themselves, e.g. a proposal's "for/acme-k7p2/packaging": the longest matching page id wins)
  /* Studio → Saved sections: the live preview shows one on its own (#_blk/<id>, draft preview only), without the header, menus and footer */
  const bm=Site.preview&&/^_blk\/(.+)$/.exec(pageId||""); document.documentElement.classList.toggle("blk-only",!!bm);
  if (bm){ const b=(cfg.blocks||[]).find(x=>x&&x.id===bm[1]); cfg={...cfg,pages:[...(cfg.pages||[]),{id:pageId,title:b?b.name:"",nav:false,layout:"cinematic",sections:b?[resolvePlacement(cfg,{id:"_bp",type:"block",blockId:b.id})].filter(Boolean):[]}]}; Site.cfg=cfg; }
  /* in an ad's shape (Preview shape) only the carousel shows: no header, menu, footer or breadcrumbs */
  document.documentElement.classList.toggle("ad-shape",!!(adId&&adShape(ad)[0]!=="site"));
  const pages=cfg.pages||[];
  if (pageId && !/^post\//.test(pageId) && pageId.includes("/") && !pages.some(p=>p.id===pageId)){
    const base=pages.map(p=>p.id).filter(id=>pageId.startsWith(id+"/")).sort((a,b)=>b.length-a.length)[0];
    const k=base?base.length:pageId.indexOf("/"); JUMP.pending=decodeURIComponent(pageId.slice(k+1))||null; pageId=pageId.slice(0,k); }
  if (!cfg.__proposal){ const rb=document.querySelector('meta[name="robots"][data-for]'); if (rb) rb.remove(); }
  let page=postPage(cfg,pageId)||pages.find(p=>p.id===pageId)||pages.find(p=>p.id===cfg.site.homePage)||pages[0];
  /* Motion level (Design → Motion, or this page's own; motionlevel.js): Static = no entrances at all, as for reduced motion */
  if (page){ const L=applyLevel(cfg,page); cfg=L.cfg; page=L.page; Site.cfg=cfg; setReduce(L.level==="static"); page=applyLook(cfg,page); } // a Da Vinci page style: the sections take its colours in turn (davincistyle.js)
  const app=$("#app"); app.textContent=""; scrollTo(0,0); smoothTop();
  if (!page){ app.append(h("div",{class:"denied"},h("div",{},h("p",{class:"lede",text:ui("This site has no pages yet.")})))); return; }
  applySkin(cfg,page); // Pages → a page → Page theme → On the table: the page's header and pop-ups (tablesite.js)
  Site.page=page; document.title=(page.title?page.title+" · ":"")+(cfg.site.brand||"Site");
  const sections=page.sections.filter(s=>!s.hidden && (!s.previewOnly || Site.preview)); // hidden in the studio = not shown to visitors; preview-only = draft preview only
  const first=sections[0], heroFirst=first && (first.type==="heroCarousel"||first.type==="hero"||first.type==="hero3d"||first.type==="forCover"||first.type==="pageBanner"||first.type==="spotCover"||first.type==="tableHero"||first.type==="tableAsk"||first.type==="modelHero"||STYLE_OPENERS.has(first.type)||darkOpening(first));
  /* Pages → a Spotlight page: no header, menu, breadcrumbs or footer; a cover needs the dark colours for its pictures and silver logo */
  const spot=isSpot(page)&&!cfg.__proposal?spotBars(cfg,page):null; if (spot&&coverIn(page)) applyTheme(cfg,{mode:"dark"});
  const lightTop=!!first&&first.type==="pageBanner"&&!first.media&&isLight(first.bg); // a banner in a light colour: dark header and breadcrumbs over it
  if (!spot){ const hd=siteHeader(cfg,page,{overHero:!!heroFirst&&!lightTop}); app.append(hd); Site.disposers.push(fitHeader(hd)); }
  /* Breadcrumbs under the header (Pages and content → Site basics → Breadcrumbs; a page can hide them) */
  const crumbs=spot?null:crumbsNav(cfg,crumbTrail(cfg,page,{blogHome:blogHome(cfg),homeWord:ui("Home")}),{cls:"crumbs-page"});
  if (crumbs) app.append(h("div",{class:"crumbs-bar"+(heroFirst&&!lightTop?" over":"")+(page.layout==="console"?" in-console":"")},h("div",{class:"wrap"},crumbs)));
  const main=h("main",{id:"main"});
  { const pt=pageText(page); if (pt) loadFonts(applyTextVars(main,pt)); } // Pages → page → Text and icons on this page
  if (page.layout==="console"){
    const wrap=h("div",{class:"wrap console"}), rail=h("aside",{class:"rail","aria-label":ui("On this page")}), ol=h("ol"), body=h("div",{class:"console-main"});
    let n=0;
    sections.forEach(sec=>{
      const el=buildSection(cfg,sec,page); if (!el) return; el.id="sec-"+sec.id; body.append(el);
      if (sec.eyebrow && sec.type!=="hero" && sec.type!=="heroCarousel"){ n++; const a=h("a",{href:"#"+page.id,"data-sec":sec.id,html:`${NUM.on?`<span>${pad(n)}</span>`:""}${esc(sec.eyebrow)}`});
        a.addEventListener("click",e=>{ e.preventDefault(); el.scrollIntoView({behavior:reduce?"auto":"smooth"}); }); ol.append(h("li",{},a)); }
    });
    rail.append(ol); wrap.append(rail,body); main.append(wrap);
  } else {
    const built=[];
    sections.forEach((sec,i)=>{ if (sec._sg&&Site.preview) main.append(sgLabel(sec._sg,{first:i===0})); const el=buildSection(cfg,sec,page); if (el){ el.id="sec-"+sec.id; main.append(el); built.push({sec,el}); } });
    try { applyBackdrops(cfg,built,page,{rtl:document.documentElement.dir==="rtl"}); } catch(e){ console.error("section backgrounds",e); } // Design → Sections → Section backgrounds (backdropsite.js)
    try { applyEdges(cfg,built,{rtl:document.documentElement.dir==="rtl"}); } catch(e){ console.error("section edges",e); } // Design → Sections → Section edges (edgesite.js)
    try { Site.disposers.push(applyShapes(cfg,built,{rtl:document.documentElement.dir==="rtl",reduce,ST:ScrollTrigger})); } catch(e){ console.error("moving shapes",e); } // Design → Sections → Moving shapes and lines (shapesite.js)
  }
  if (!heroFirst && page.layout!=="console"){ if (first&&first.dv==="open"&&!crumbs) main.classList.add("dv-first"); else if (first&&first.type==="turn3d"&&!crumbs) main.classList.add("t3-first"); else if (first&&["printReveal","cmykReveal","sceneFactory","sceneHub","sceneEcosystem","scenePhysical","sceneUpdate"].includes(first.type)&&first.size==="opening"&&!crumbs) main.classList.add("pw-lead"); else main.style.paddingTop=crumbs?"150px":"110px"; } // an opening made by Da Vinci: its own background runs up behind the header (freelayout.css)
  if (crumbs) main.classList.add("has-crumbs");
  const fp=((cfg.site.logos||{}).places||{}).footer, footLogo=fp&&fp.show?logoNode(cfg,"footer",footTone(cfg.theme,page.skin,siteMode(cfg)==="light"),{alt:cfg.site.brand||"",cls:"foot-logo"}):null;
  if (spot){
    app.append(h("div",{class:"spot-page"+(sections.length===1&&first.type==="spotCover"?" spot-solo":""),"data-spot":page.id},spot.top,main,spot.foot,spot.cont));
    if (hiddenBy({pages:[page]})&&!Site.preview&&!document.querySelector('meta[name="robots"]')) document.head.append(h("meta",{name:"robots",content:"noindex","data-for":"spotlight"})); // the next page takes it away again
  } else {
    app.append(main, h("footer",{class:"wrap site-foot"},footLogo,h("span",{class:"mono",text:cfg.site.footer||""}),h("span",{class:"mono",html:`<b>${esc(page.title||"")}</b>`})));
    bottomBar(cfg,page,app,{proposal:!!cfg.__proposal,disposers:Site.disposers}); // Design → Header, logo and menus → Phone bottom menu (bottombarsite.js)
    waButton(cfg,page,app,{proposal:!!cfg.__proposal,disposers:Site.disposers}); // Design → Header, logo and menus → WhatsApp button (wabuttonsite.js)
  }
  if (Site.preview) app.append(studioPill(cfg));
  if (Site.preview&&isTest(page)&&Site.testBar&&!document.documentElement.classList.contains("dpreview")) Site.disposers.push(Site.testBar(app)); // testpagebar.js, set by the studio
  if (cfg.__proposal && Site.forDecorate) Site.forDecorate(cfg,app,page); // client proposal: header band and footer link (proposalsite.js)
  requestAnimationFrame(()=>{ afterRender(cfg,page); goToSection(); });
  Site.disposers.push(contentFirst(main,maxWait(cfg))); // never let words or pictures wait for an animation (motionlevelsite.js)
}
/* Studio phone Preview → Full page: start the draft preview at the section being edited (Site.goSec, once) */
function goToSection(){
  const id=Site.goSec; Site.goSec=""; if (!id||!Site.preview) return;
  const el=document.getElementById("sec-"+id); if (!el) return;
  const head=$(".site-head"), off=head?head.getBoundingClientRect().height:0;
  scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-off),behavior:"auto"});
}
/* ================= MENU =================
   Design → Menu (cfg.theme.menu). The header links (style of the current page mark, letter case, size,
   spacing, hover) and the full-screen menu opened by the menu button: its background, blur, an optional animated effect,
   how it opens, how its links arrive, numbers, alignment, and the logo and a line of text at the bottom.
   "Menu button on every screen" uses the full-screen menu on computers too. */
const MENU_DEFAULTS={ mode:"auto", linkStyle:"underline", hover:"fade", upper:false, size:1, gap:30, open:"fade", items:"rise", align:"start", itemSize:1, numbers:false,
  bg:"", bgAlpha:.96, blur:12, fx:"none", logoBottom:true, logo:"", note:"" };
const menuFor=cfg=>({...MENU_DEFAULTS,...((cfg.theme&&cfg.theme.menu)||{})});
function menuOverlay(cfg,page,{links}){
  const M=menuFor(cfg), ov=h("div",{class:`menu-ov al-${M.align==="center"?"center":"start"}`,role:"dialog","aria-modal":"true","aria-label":ui("Menu"),hidden:true});
  if (hexOk(M.bg)) ov.style.setProperty("--menu-bg",rgba(M.bg,Math.max(0,Math.min(1,+M.bgAlpha))));
  else ov.style.setProperty("--menu-a",String(Math.round(Math.max(0,Math.min(1,+M.bgAlpha||0))*100))+"%");
  ov.style.setProperty("--menu-blur",Math.max(0,Math.min(30,+M.blur||0))+"px"); ov.style.setProperty("--menu-size",String(Math.max(.5,Math.min(2,+M.itemSize||1))));
  const close=h("button",{class:"menu-x",type:"button","aria-label":ui("Close"),html:'<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg>',onclick:()=>Site.closeMenu&&Site.closeMenu()});
  const list=h("nav",{class:"menu-links","aria-label":ui("Main")});
  links.forEach((l,i)=>{ const a=h("a",{href:l.href,"aria-current":l.current?"page":null},M.numbers?h("span",{class:"mono menu-n",text:pad(i+1)}):null,h("span",{class:"menu-t",text:l.text}));
    a.addEventListener("click",()=>Site.closeMenu&&Site.closeMenu(true)); list.append(a); });
  const foot=h("div",{class:"menu-foot"});
  if (M.logoBottom) foot.append(logoNode(cfg,"menu","dark",{alt:cfg.site.brand||"",cls:"menu-logo"})); // its tone follows the header (toneHeader)
  if (M.note) foot.append(h("p",{class:"mono menu-note",text:M.note}));
  ov.append(h("div",{class:"menu-top"},close),list); if (foot.children.length) ov.append(foot); // append(null) would print the word "null"
  return ov;
}
function wireMenu(cfg,head,ov,btn){
  const M=menuFor(cfg); let fxStop=null, tl=null;
  const links=()=>$$(".menu-links a",ov), extra=()=>$$(".menu-foot > *",ov);
  const open=()=>{ if (!ov.hidden) return; ov.hidden=false; btn.setAttribute("aria-expanded","true"); document.documentElement.classList.add("menu-open");
    if (M.fx&&M.fx!=="none"){ fxStop=fxPreview(ov,{...(((cfg.theme||{}).sections||{}).bgfx||{}),type:M.fx,opacity:.35}); }
    tl&&tl.kill(); tl=gsap.timeline();
    if (!reduce){ const o=btn.getBoundingClientRect(), at=`${Math.round(o.left+o.width/2)}px ${Math.round(o.top+o.height/2)}px`;
      const from={fade:{autoAlpha:0},slide:{xPercent:document.documentElement.dir==="rtl"?-100:100},drop:{yPercent:-100},circle:{clipPath:`circle(0% at ${at})`},curtain:{clipPath:"inset(0% 50% 0% 50%)"},wipe:{clipPath:"inset(0% 0% 100% 0%)"}}[M.open];
      const to={fade:{autoAlpha:1},slide:{xPercent:0},drop:{yPercent:0},circle:{clipPath:`circle(150% at ${at})`},curtain:{clipPath:"inset(0% 0% 0% 0%)"},wipe:{clipPath:"inset(0% 0% 0% 0%)"}}[M.open];
      if (M.open==="cmyk"){ const bars=["#00aeef","#ed0677","#ffcb08","#0072bc"].map((c,i)=>{ const b=h("i",{class:"md-bar",style:`background:${c};z-index:${30-i}`}); ov.append(b); return b; });
        tl.fromTo(bars,{scaleX:0},{scaleX:1,transformOrigin:"100% 50%",duration:.35,ease:"expo.in",stagger:.06}).set(bars,{transformOrigin:"0% 50%"}).to(bars,{scaleX:0,duration:.45,ease:"expo.out",stagger:.06,onComplete:()=>bars.forEach(b=>b.remove())}); }
      else if (from) tl.fromTo(ov,from,{...to,duration:M.open==="fade"?.4:.7,ease:"expo.inOut",clearProps:"clipPath,transform"});
      const it={rise:[{y:40,autoAlpha:0},{y:0}],fade:[{autoAlpha:0},{}],slide:[{x:document.documentElement.dir==="rtl"?60:-60,autoAlpha:0},{x:0}],scale:[{scale:.7,autoAlpha:0},{scale:1}],blur:[{filter:"blur(12px)",autoAlpha:0},{filter:"blur(0px)"}]}[M.items];
      if (it) tl.fromTo(links(),it[0],{...it[1],autoAlpha:1,duration:.6,ease:"power3.out",stagger:.06},M.open==="cmyk"?.45:.2);
      tl.fromTo(extra(),{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.5,stagger:.08},"-=.3"); }
    setTimeout(()=>{ const c=$(".menu-x",ov); c&&c.focus({preventScroll:true}); },50); };
  const close=(now)=>{ if (ov.hidden) return; btn.setAttribute("aria-expanded","false"); document.documentElement.classList.remove("menu-open");
    const done=()=>{ ov.hidden=true; if (fxStop){ fxStop(); fxStop=null; } gsap.set(ov,{clearProps:"all"}); };
    tl&&tl.kill(); if (now===true||reduce){ done(); return; }
    tl=gsap.timeline({onComplete:done}).to(links(),{autoAlpha:0,y:-10,duration:.2,stagger:.02}).to(ov,M.open==="circle"||M.open==="curtain"||M.open==="wipe"?{clipPath:M.open==="curtain"?"inset(0% 50% 0% 50%)":M.open==="wipe"?"inset(0% 0% 100% 0%)":"circle(0% at 100% 0%)",duration:.5,ease:"expo.in"}:M.open==="slide"?{xPercent:100,duration:.45,ease:"expo.in"}:M.open==="drop"?{yPercent:-100,duration:.45,ease:"expo.in"}:{autoAlpha:0,duration:.3},.1);
    btn.focus({preventScroll:true}); };
  btn.addEventListener("click",()=>ov.hidden?open():close());
  ov.addEventListener("keydown",e=>{ if (e.key==="Escape") close(); if (e.key==="Tab"){ const f=$$("a,button",ov); const a=f[0], z=f[f.length-1]; if (e.shiftKey&&document.activeElement===a){ e.preventDefault(); z.focus(); } else if (!e.shiftKey&&document.activeElement===z){ e.preventDefault(); a.focus(); } } });
  Site.closeMenu=close; Site.openMenu=open;
  Site.disposers.push(()=>{ close(true); document.documentElement.classList.remove("menu-open"); });
}
const SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON='<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
/** Light or dark tone for the header and its logo: dark mode, or a header over a hero, keeps the dark look. */
function toneHeader(cfg,head){
  /* in light mode the header over a hero stays dark unless Design → Colours → Light mode → "Header over a hero" is Light */
  const light=siteMode(cfg)==="light", heroLight=((cfg.theme||{}).light||{}).heroHeader!=="dark", overDark=head._overHero&&!(light&&heroLight), dark=!light||overDark;
  head.classList.toggle("tone-dark",light&&dark); head.classList.toggle("tone-light",!dark);
  /* Design → Header, logo and menus → Logo: each place has its own version for dark pages, light pages and (header) over a hero */
  const bl=head.querySelector(".brand-logo"); if (bl) bl.replaceChildren(logoNode(cfg,"header",skinLogo()?skinLogo():!dark?"light":overDark?"hero":"dark",{alt:cfg.site.brand||""}));
  const ml=head.querySelector(".menu-logo"); if (ml) ml.replaceWith(logoNode(cfg,"menu",dark?"dark":"light",{alt:cfg.site.brand||"",cls:"menu-logo"}));
  const fl=$(".site-foot .foot-logo"); if (fl) fl.replaceWith(logoNode(cfg,"footer",footTone(cfg.theme,skinOf(),light),{alt:cfg.site.brand||"",cls:"foot-logo"}));
  const b=head.querySelector(".mode-pill"); if (b){ const l=ui(light?"Switch to dark mode":"Switch to light mode"); b.innerHTML=light?MOON:SUN; b.setAttribute("aria-label",l); b.title=l; }
}
/** Switches the site between dark and light in place (no reload) and remembers the visitor's choice. */
function switchMode(cfg,mode){
  setSiteMode(mode); applyTheme(cfg,{mode});
  if (skinOf()){ renderSite(cfg,Site.page.id); return; } // a page style takes its colours as it is drawn: draw it again
  const head=$(".site-head"); if (head) toneHeader(cfg,head);
  if (ScrollTrigger) ScrollTrigger.refresh();
}
let deviceWatch=false;
function watchDeviceMode(){ if (deviceWatch||typeof matchMedia==="undefined") return; deviceWatch=true;
  matchMedia("(prefers-color-scheme: light)").addEventListener("change",()=>{ const cfg=Site.cfg; if (!cfg||location.hash.slice(1)==="admin") return; applyTheme(cfg,{mode:siteMode(cfg)}); if (skinOf()){ renderSite(cfg,Site.page.id); return; } const head=$(".site-head"); if (head) toneHeader(cfg,head); }); }
function siteHeader(cfg,page,{overHero=false}={}){
  const nav=h("nav",{class:"site-nav","aria-label":ui("Main")});
  (cfg.pages||[]).filter(p=>p.nav&&!isSpot(p)).forEach(p=>{ const a=h("a",{href:"#"+p.id,text:p.title}); if (p.id===page.id || (page.isPost && p.id===blogHome(cfg))) a.setAttribute("aria-current","page"); a.addEventListener("click",()=>nav.classList.remove("open")); nav.append(a); });
  const home=cfg.site.logoMode==="text"
    ? h("a",{class:"brand",href:"#"+(cfg.site.homePage||"home")},h("span",{class:"mark"}),cfg.site.brand||"")
    : h("a",{class:"brand brand-logo",href:"#"+(cfg.site.homePage||"home"),"aria-label":cfg.site.brand||"Home"},logoNode(cfg,"header","dark",{alt:cfg.site.brand||""}));
  const menu=h("button",{class:"menu-btn",type:"button","aria-label":ui("Menu"),"aria-expanded":"false","aria-haspopup":"dialog",html:'<svg viewBox="0 0 16 16"><path d="M2 5h12M2 11h12"/></svg>'});
  const cta=cfg.site.cta&&cfg.site.cta.label?h("button",{class:"pill cta-pill",type:"button",html:waIcon(cfg,cfg.site.cta.action)+esc(cfg.site.cta.label),onclick:()=>runAction(cfg,cfg.site.cta.action)}):null;
  const sp=Site.preview?null:studioPill(cfg);
  const langs=siteLangs(cfg), other=langs.find(l=>l!==cfg.__lang);
  const lang=langs.length>1&&other?h("button",{class:"pill lang-pill",type:"button",lang:other,"aria-label":other==="ar"?"عرض الموقع بالعربية":"View the site in English",text:LANGS[other],onclick:()=>{ setLang(other); dispatchEvent(new HashChangeEvent("hashchange")); }}):null;
  const modeBtn=(cfg.colorMode||{}).toggle!==false?h("button",{class:"pill mode-pill",type:"button",onclick:()=>switchMode(cfg,siteMode(cfg)==="light"?"dark":"light")}):null;
  const head=h("header",{class:"site-head"},h("div",{class:"wrap"},home,nav,h("div",{class:"head-tools"},lang,modeBtn,sp,cta,menu)));
  /* menu: header link style and the full-screen menu */
  const MN=menuFor(cfg);
  head.classList.add("menu-"+(MN.mode==="overlay"?"overlay":"auto"),"ls-"+(MN.linkStyle||"underline"),"lh-"+(MN.hover||"fade")); if (MN.upper) head.classList.add("nav-upper");
  head.style.setProperty("--nav-size",String(Math.max(.6,Math.min(1.8,+MN.size||1)))); head.style.setProperty("--nav-gap",Math.max(6,Math.min(80,+MN.gap||30))+"px");
  const ov=menuOverlay(cfg,page,{links:[...nav.querySelectorAll("a")].map(a=>({href:a.getAttribute("href"),text:a.textContent,current:a.hasAttribute("aria-current")}))});
  head.append(ov); wireMenu(cfg,head,ov,menu);
  head._overHero=overHero; toneHeader(cfg,head);
  // A page can have its own header colours (Pages → Header on this page); empty values follow the global header.
  const ph=page&&page.header&&page.header.custom?page.header:null;
  if (ph){ const g=cfg.theme.header||{}, m={}; ["bg","bgAlpha","text","link","accent"].forEach(k=>{ m[k]=(k==="bgAlpha"?(ph[k]!==""&&ph[k]!=null):hexOk(ph[k]))?ph[k]:g[k]; }); headerVars(head.style,m); }
  head._base=head.style.getPropertyValue("--head-fg"); head._baseLink=head.style.getPropertyValue("--head-link");
  return head;
}
function studioPill(cfg){
  const box=h("div",{class:"studio-pill"+(Site.preview?" floating":"")});
  if (Site.preview){
    box.append(h("span",{class:"draft-flag",text:ui("Draft preview")}), h("button",{class:"pill",type:"button",text:ui("Back to studio"),onclick:()=>{ location.hash="admin"; }}));
  } else {
    const sp=Store.canEdit?insteadNow(Store.live):null;
    if (sp) box.append(h("a",{class:"pill hold-flag",href:"#"+sp.id,title:ui("Visitors see a Spotlight page instead. Only the signed-in team sees this."),text:ui("Hidden from visitors")}));
    if (Store.canEdit && cfg.site.showStudioLink!==false)
    // Only editors signed in on this browser see it; visitors never do. Small, no animation.
    box.append(h("a",{class:"pill studio-go",href:"#admin",title:ui("Open studio"),"aria-label":ui("Open studio"),
      html:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 13.5l.6-2.8 7.6-7.6 2.2 2.2-7.6 7.6zM9.6 4.2l2.2 2.2"/></svg><span>'+esc(ui("Studio"))+'</span>'}));
  }
  return box;
}

/* ---------- sections ---------- */
function buildSection(cfg,sec,page){
  const f=SECTIONS[sec.type]; if (!f) return null;
  const rhythmBase=sec; sec=rhythmSec(page,sec); // Pages → a page → Page rhythm (Editorial: heading column on alternating sides)
  if (sec.mediaHidden) sec={...sec,media:""}; // Pages → section → image → Hide on the site
  sec=hideButtons(sec,SECTION_TYPES); // Icon, text, logo and button → Hide the buttons (section, each card or item, each slide): the words stay saved
  sec=withoutGalleryTitle(cfg,sec); // Design → Sections → "Titles of photo galleries"
  sec=hideParts(sec,{eyebrows:!!(page&&page.hideEyebrows)||siteEyebrowsHidden(cfg),cardDesc:cardDescHidden(cfg,sec,page)}); // Pages → section → Cards and buttons → Hide the subtitle / title / text (also per card, row and slide); the page's or modal's "Hide all eyebrows"
  let el; try { el=f(cfg,sec,page); } catch(e){ console.error("section",sec.type,e); Site.faults.push({id:sec.id,msg:String(e&&e.message||e)}); return null; }
  if (el) try { decorateSection(cfg,sec,el,page); } catch(e){ console.error("section extras",sec.type,e); }
  if (el&&page){ const rl=rhythmLook(page,rhythmBase); rl.classes.forEach(c=>el.classList.add(c)); Object.entries(rl.vars).forEach(([k,v])=>el.style.setProperty(k,v)); }
  if (el) el.dataset.sid=sec.id; // name labels (namelabelsite.js) find the section by it
  return el;
}
/* A section inside a Free layout box (freelayoutsite.js): drawn like any other, but a tap in Edit on page picks the Free layout around it. */
setInner((cfg,sec)=>{ if (!fitsInside(sec)) return null; const el=buildSection(cfg,sec,null); if (el) delete el.dataset.sid; return el; });
/* Things every section can have, whatever its type (Pages → section → Label, Flow under this section, Look, Background effect). */
function decorateSection(cfg,sec,el,page){
  el.dataset.label=labelKey(sec.anchor)||sec.id; el.dataset.type=sec.type;
  if (hexOk(sec.headIconColor)) el.style.setProperty("--icon-c",sec.headIconColor); // section icon colour: its title icon, items and flow icons
  if (sec.style&&sec.style.custom){ sectionVars(el.style,sec.style,{own:true}); el.classList.add("sec-own"); el.classList.toggle("sub-c",hexOk(sec.style.sub)); el.classList.toggle("tx-c",hexOk(sec.style.text)); }
  const fu=sec.flowUnder;
  if (fu&&fu.flowId&&sec.type!=="heroCarousel"){
    const fo={display:fu.display||""}, fl=flowShow(cfg,fu.flowId,fo)||flowBlock(cfg,fu.flowId,fo);
    if (fl){ const host=el.querySelector(".inner")||el.querySelector(".wrap")||el; const box=h("div",{class:"flow-under al-"+(fu.align||"start")},fl.el); host.append(box); el._flow=fl; }
  }
  if (sec.type!=="heroCarousel"&&sec.type!=="hero"&&sec.type!=="forCover"){ const start=sectionFx(cfg,sec,el); if (start) el._fx=start;
    el._motion=(opts)=>{ try { imageFx(cfg,sec,el,opts); sectionMotion(cfg,sec,el,opts); } catch(e){ console.error("section animation",sec.type,e); } }; }
  sectionExtras(cfg,sec,el,page); // heading icons, logo and button blocks, heading style and entrance, card hover (extras.js)
  try { applyCardGroup(sec,el); } catch(e){ console.error("card group",sec.type,e); } // where several cards sit and how tall they are (cardgroup.js)
  try { applyFrames(sec,el); } catch(e){ console.error("frames",sec.type,e); }
  applyPhotoLooks(cfg,sec,el); // Library picture → section → Design → Pictures (heroes and banners: picture and section only)
  try { applyFresh(cfg,sec,el,page); } catch(e){ console.error("modern design",sec.type,e); } // sec.fresh: the modern design of an ordinary section (freshsite.js)
  try { applyQuickBg(cfg,sec,el); } catch(e){ console.error("background",sec.type,e); } // the Background box: section picture, card colours and pictures (quickbgsite.js)
  applyDeskLayout(sec,el,page&&page.sections); // Pages → section → Layout (split, bento, tablet columns)
  if (sec.previewOnly) el.prepend(h("p",{class:"preview-only mono",text:ui("Preview only: fictional sample, not shown to visitors")}));
}

/* A linked item's picture (Pages → Division → Linked items → Picture): beside the text, under it or behind the whole row.
   Its own colour filter replaces the one set in the Library; behind the row a shade keeps the text readable. */
function itemPicture(cfg,im){
  const bg=im.pos==="bg", ph=mediaBox(cfg,im.id,{ratio:bg?3:im.pos==="below"||im.pos==="title"?16/9:4/3,res:bg?1400:Math.min(1600,Math.round(im.size*2))});
  if (im.overlay){ $$(".img-ov",ph).forEach(n=>n.remove()); const ov=im.overlay.mode==="none"?null:overlayEl(cfg,im.id,im.overlay); if (ov) ph.append(ov); }
  return bg?h("span",{class:"dv-bg","aria-hidden":"true"},ph,h("span",{class:"dv-shade"})):h("span",{class:"dv-img","aria-hidden":"true"},ph);
}
function itemPictureVars(row,im){
  row.style.setProperty("--dv-w",im.size+"px"); if (im.phone) row.style.setProperty("--dv-wp",im.phone+"px");
  if (im.pos==="bg") row.style.setProperty("--dv-shade",String(im.shade));
}
/** The page's site style, if it has one (stylekit.js): its pop-ups stand on that style's own ground, whatever the mode. */
const skinOf=()=>(Site.page&&Site.page.skin)||"";
/** The logo a site style needs in its header and pop-ups: the dark-page one, or the one for white paper. */
const skinLogo=()=>{ const st=styleOf(skinOf()); return st?(st.base==="paper"||document.documentElement.classList.contains("mode-light")?"light":"dark"):""; };
/** The short form inside a contact part of the site styles. */
const shortForm=(cfg,sec,page)=>SECTIONS.quote(cfg,{id:sec.id,type:"quote",form:sec.form==="contact"?"contact":"quote",eyebrow:"",title:"",text:"",service:"",hint:sec.hint||""},page);
const SECTIONS={
  heroCarousel(cfg,sec){
    const slides=(sec.slides||[]).filter(s=>s&&!s.hidden); if (!slides.length) return null; // hidden slides are skipped
    const M=cfg.motion, root=h("section",{class:"hc","aria-roledescription":"carousel","aria-label":ui("Featured")});
    { const ch=carouselHeight(sec); if (ch){ root.style.height=ch; root.style.minHeight="0"; root.classList.add("hc-short"); } } // Pages → hero carousel → Height
    if (sec._low===false) root.classList.add("hc-lowfull"); // a video that uses its whole height (carouselfilmplan.js filmedCarousel)
    const stage=h("div",{class:"stage"}), wipe=h("div",{class:"wipe"});
    root.append(stage,wipe,h("div",{class:"shade-hero"}));
    if (cfg.theme.grain) root.append(h("div",{class:"grain"}));
    // Colours and filter: slide → carousel → global slide style.
    const LK=slides.map(s=>slideLook(cfg,sec,s)); loadFonts(LK.map(L=>L.titleFont).filter(Boolean));
    /* Picture beside the words (heroside.js): a big colour circle behind each slide's picture; a cut-out stands in front of it */
    const SO=heroSideOpts(sec);
    if (SO.side){ root.classList.add("hc-side","hs-"+SO.circle,"hs-"+SO.size); if (SO.color) root.style.setProperty("--hs-c",SO.color); if (SO.bg) root.style.setProperty("--hs-bg",SO.bg); }
    const OB=SO.side?null:objectSettings(sec), OBC=OB&&OB.behind==="colour"; if (OB) root.classList.add("hc-obj"); if (OB&&OB.behind) root.classList.add("co-"+OB.behind); if (OBC&&OB.bg) root.style.setProperty("--co-c",OB.bg);
    const T=changeOf(M,sec), WALK=T==="walk"&&!SO.side&&!OBC&&slides.length>0&&canDraw(), dotted=T==="dots"&&!SO.side, STAY=stepsStay(sec);
    const makeSlide=(s,i)=>{ const el=h("div",{class:"slide","aria-hidden":"true"}), par=h("div",{class:"par"}); const mid=OBC||WALK?"":s.media||sec.defaultMedia||"";
      const cut=cutoutFor(mid?mediaItem(cfg,mid):null,SO);
      if (SO.side) el.append(h("span",{class:"hs-circle","aria-hidden":"true"}));
      if (cut){ el.classList.add("is-cut"); const img=h("img",{src:cut,alt:"",decoding:"async"}); par.append(img); el.append(par); stage.append(el); return {el,par,node:img,ov:null}; }
      const raw=mediaNode(cfg,mid,{w:1920,hh:1080}); if (raw) par.append(raw); const node=raw?lookForSlide(cfg,sec,mid,par)||raw:null; el.append(par);
      if (!raw&&!SO.side&&!OBC&&!WALK) el.style.background=noPicBg(cfg);
      const pmid=OBC||WALK?"":s.mobileMedia||sec.defaultMobileMedia||""; // a tall picture for phones (CSS swaps the two at the phone width)
      if (raw&&pmid&&pmid!==mid){ const pn=mediaNode(cfg,pmid,{w:1080,hh:1920}); if (pn&&pn.tagName==="IMG"){ raw.classList.add("pic-desk"); pn.classList.add("pic-phone"); par.append(pn); } }
      if (dotted) readable(par);
      const L=LK[i]; let ov=null; if (L.intensity!=null) el.style.setProperty("--ov-int",String(L.intensity));
      if (node&&!SO.side){ ov=L.overlay?(L.overlay.mode==="none"?null:overlayEl(cfg,mid,L.overlay)):overlayEl(cfg,mid); if (ov) el.append(ov); } stage.append(el); return {el,par,node,ov}; };
    const S=slides.map(makeSlide);
    const head=()=>$(".site-head");
    /* Where the words and the flow sit (herowords.js): the slide's own choice, else the carousel's */
    const PL=slides.map(s=>{ const id=s.flowId||sec.flowId; return slidePlaces(sec,s,{hasFlow:!slideFlowHidden(sec,s)&&!!id&&(cfg.flows||[]).some(f=>f.id===id),hasWords:!!(plain(s.eyebrow)||plain(s.lede)||(plain(s.title)&&!titleHidden(sec,s)))}); });
    const place=i=>{ const p=PL[i]; ["start","center","end"].forEach(k=>{ root.classList.toggle("hcw-"+k,p.words===k); root.classList.toggle("hcf-"+k,p.flow===k); }); ["middle","top"].forEach(k=>root.classList.toggle("hcv-"+k,p.height===k)); root.classList.toggle("hcb",!!p.beside); root.classList.toggle("hcb-before",p.beside==="before");
      if (p.words==="start") title.style.removeProperty("text-align"); else title.style.setProperty("text-align",p.words,"important"); }; // stronger than "Arabic titles always on the right"
    const applyLook=i=>{ const L=LK[i], st=root.style; place(i);
      setVar(st,"--heading",L.title||null); setVar(st,"--slide-text",L.text||null); accentVars(st,L.accent); setVar(st,"--ov",L.shade!=null?String(L.shade):null);
      setVar(st,"--title-font",L.titleFont?`"${L.titleFont}","IBM Plex Sans Arabic",system-ui,sans-serif`:null); setVar(st,"--ts-title",L.titleSize!=null?String(L.titleSize):null); setVar(st,"--fw-title",L.titleWeight!=null?String(L.titleWeight):null);
      const hd=head(); if (hd){ setVar(hd.style,"--head-fg",L.headerText||hd._base||null); setVar(hd.style,"--head-link",L.headerText?L.headerText:(hd._baseLink||null)); } };
    const eyeIdx=h("span",{text:"01",style:"color:var(--accent)"}), eyeTxt=h("span",{class:"txt"}), rule=h("span",{style:"width:56px;height:1px;background:var(--faint);transform-origin:left;display:inline-block"});
    const eyebrow=h("p",{class:"eyebrow",style:"--x:0"},eyeIdx,rule,eyeTxt); eyebrow.classList.add("no-after"); eyebrow.style.setProperty("gap","14px");
    const title=h("h1",{class:"title"}), lede=h("p",{class:"lede"});
    const content=h("div",{class:"content","aria-live":"polite"},h("div",{class:"hc-words"},eyebrow,title,lede));
    let cur=Site.preview&&Site.heroStart<S.length?Site.heroStart:0, busy=false, prog=null, t0=performance.now();
    // Timing: each slide can override the section's reveal times (seconds after the slide's text starts) and its duration.
    const timing=i=>{ const st=(slides[i]||{}).timing, T=sec.timing, G=M.slideTiming||{}, c=(k,d)=>cue(st,k,cue(T,k,cue(G,k,d)));
      // Slide → carousel → global slide timing (Design). Default story order: title, paragraph 0.5s later, then the flow item by item.
      return { eyebrow:c("eyebrow",.05), title:c("title",0), text:c("text",.5), flow:c("flow",1.5), stagger:c("stagger",.2), duration:cue(st,"duration",0)||(+M.slideDuration||7), first:c("first",STEP_TIMES.first), step:c("step",STEP_TIMES.step), change:c("change",STEP_TIMES.change) }; };
    // Each slide has its own flow (or the section's default flow). Flows open modals, pages or links; they never move the slides.
    const byId={}, FL=slides.map(s=>{ const id=slideFlowHidden(sec,s)?"":s.flowId||sec.flowId||""; if (!id) return null; if (byId[id]!==undefined) return byId[id];
      const c=renderFlow(cfg,id,{onItem:(j,it)=>{ if (STAY&&c.scenes.length&&stp!==j) go(cur,1,j); else runAction(cfg,it.action,{flow:c.flow,index:j,goSlide:go}); }}); return byId[id]=c; });
    /* Steps that stay on the slide (stepslides.js): each flow button has a picture, a line and a button of its own. Their big pictures load when their turn is near. */
    let stp=-1; const lines=h("div",{class:"hc-say"}), goBox=h("div",{class:"hc-go"}), scenesOf=i=>(STAY&&FL[i]&&FL[i].scenes)||[], made={};
    if (STAY){ const words=content.querySelector(".hc-words"); words.append(lines,goBox); lines.append(lede);
      Object.values(byId).forEach(c=>{ if (!c) return; c.scenes=c.flow.items.map(it=>stepScene(cfg,it)); c.el.classList.add("hc-steps");
        c.btns.forEach((b,j)=>{ const x=c.scenes[j], pic=x.media?mediaNode(cfg,x.media,{w:120,hh:120,thumb:true}):null, ic=b.querySelector(".ic"); if (b.matches(".k-button,.k-text")&&(pic||ic)){ if (pic&&pic.alt) pic.alt=""; b.prepend(h("span",{class:"th","aria-hidden":"true"},pic||h("span",{html:ic.innerHTML}))); } }); }); }
    const scene=(i,j)=>{ const x=j>=0&&scenesOf(i)[j]; if (OBC||WALK||!x||!x.media||x.media===(slides[i].media||sec.defaultMedia)) return S[i]; const k=i+":"+j; return made[k]||(made[k]=makeSlide({...slides[i],media:x.media,mobileMedia:""},i)); };
    /* A walk through a hall (walkhall.js): every slide and step is a print, and changing slide is walking to it */
    let HALL=null, hallVars=null; if (WALK){ const hs=hallSettings(sec), ink=getComputedStyle(document.documentElement).getPropertyValue("--ink").trim(), bg=hs.bg||hexOk(ink)&&!isLight(ink)&&ink||hexOk(cfg.theme.ink)&&cfg.theme.ink||"#0b1630"; root.classList.add("hc-walk"); root.style.setProperty("--hall",bg);
      if (hs.bg){ const tv=toneVars(cfg.theme,bg); root.classList.toggle("hc-lighthall",tv.light); hallVars={...tv.vars,"--slide-text":tv.vars["--fg"]}; }
      const pm=(i,j,ph)=>{ const x=j>=0&&scenesOf(i)[j], s=slides[i]; return (x&&x.media)||(ph&&(s.mobileMedia||(!s.media&&sec.defaultMobileMedia)))||s.media||sec.defaultMedia||""; };
      HALL=hallWalk(cfg,{set:hs,bg,counts:slides.map((_,i)=>scenesOf(i).length),pic:pm,words:i=>PL[i].words,text:content.querySelector(".hc-words"),onFail(){ HALL=null; root.classList.remove("hc-walk"); S.forEach((x,i)=>{ const n=mediaNode(cfg,pm(i,-1,false),{w:1920,hh:1080}); if (n) x.par.append(n); }); }});
      stage.append(HALL.el); Site.disposers.push(HALL.stop); }
    /* The 3D object over the pictures (carouselobject.js): a pose for every slide and step */
    const thing=(i,j)=>({ ...objectFor(cfg,sec,slides[i],j>=0?scenesOf(i)[j]:null), pose:poseFor(OB,slides[i],j,slides.slice(0,i).reduce((a,_,k)=>a+1+scenesOf(k).length,0)+j+1,PL[i].words) });
    const OBJ=OB?carouselObject(cfg,{set:OB,first:thing(0,-1),words:content.querySelector(".hc-words")}):null; if (OBJ){ root.insertBefore(OBJ.el,root.querySelector(".grain")); Site.disposers.push(OBJ.stop); }
    const drawLines=i=>{ if (!STAY) return; [...lines.children].forEach(x=>{ if (x!==lede) x.remove(); }); scenesOf(i).forEach(x=>lines.append(h("p",{class:"hc-step"},x.label?h("b",{text:x.label+(/[.!?؟]$/.test(x.label)?"":".")}):null,x.line))); goBox.style.display=scenesOf(i).some(x=>x.action)?"":"none"; };
    const showStep=(i,j,anim)=>{ if (!STAY) return; const list=scenesOf(i), x=list[j], ps=[...lines.querySelectorAll(".hc-step")]; ps.forEach((p,k)=>p.classList.toggle("on",k===j)); lede.style.visibility=x?"hidden":"";
      goBox.textContent=""; if (x&&x.action) goBox.append(h("button",{class:"more",type:"button",html:waIcon(cfg,x.action)+esc(x.more||plain(sec.linkLabel)||ui("Explore"))+ARROW_SVG,onclick:()=>runAction(cfg,x.action,{goSlide:go})}));
      if (FL[i]){ FL[i].setActive(j); const b=FL[i].btns[j], box=FL[i].el; if (b&&box.scrollWidth>box.clientWidth+4){ const B=b.getBoundingClientRect(), R=box.getBoundingClientRect(); box.scrollBy({left:B.left+B.width/2-R.left-R.width/2,behavior:reduce?"auto":"smooth"}); } }
      if (x&&anim&&!reduce) gsap.fromTo([ps[j],goBox.firstChild].filter(Boolean),{y:12,opacity:0},{y:0,opacity:1,duration:.5,ease:"power3.out",stagger:.08,clearProps:"transform,opacity"}); };
    const flowBox=h("div",{class:"hc-flow"}); content.append(flowBox);
    if (plain(sec.nextLabel)) content.append(h("button",{class:"hc-swipe",type:"button",onclick:()=>next.click()},h("span",{class:"hs-ar",html:ARROW_SVG}),h("span",{text:plain(sec.nextLabel)})));
    const showFlow=i=>{ flowBox.textContent=""; const c=FL[i]; if (c) flowBox.append(c.el); };
    const playFlow=(i,base)=>{ const c=FL[i]; if (!c) return; const T=timing(i); c.play(0,base+T.flow,T.stagger); };
    const curEl=h("b",{text:"01"}), tc=h("span",{text:"00:00:00:00"}), scn=h("span",{text:"SC 01"});
    const prev=h("button",{class:"arrow hc-prev",type:"button","aria-label":ui("Previous slide"),html:'<svg viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"/></svg>'});
    const next=h("button",{class:"arrow hc-next",type:"button","aria-label":ui("Next slide"),html:'<svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg>'});
    const dots=h("div",{class:"hc-dots",role:"tablist","aria-label":ui("Featured")});
    S.forEach((_,i)=>dots.append(h("button",{type:"button",role:"tab","aria-label":String(i+1)+" / "+S.length,onclick:()=>go(i)})));
    /* Video sound (Carousels → Sound of video slides): muted unless the carousel or slide is set to "With sound".
       Browsers only autoplay muted videos, so a slide with sound starts muted until the visitor has used the page
       or presses the speaker button; turning it off is remembered while they stay. Only the slide on screen plays sound. */
    const SND=slides.map(s=>slideSound(sec,s)), VOL=slides.map(s=>slideVolume(sec,s));
    const vidOf=i=>{ const n=S[i]&&S[i].node; return n&&n.tagName==="VIDEO"?n:null; };
    const SPK_ON='<svg viewBox="0 0 16 16"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9"/></svg>', SPK_OFF='<svg viewBox="0 0 16 16"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11 6l4 4M15 6l-4 4"/></svg>';
    let soundWanted=null; // null: not chosen by the visitor yet; true/false: their choice
    const sndBtn=h("button",{class:"arrow hc-sound",type:"button",hidden:true});
    const drawSnd=v=>{ const on=!!v&&!v.muted; sndBtn.innerHTML=on?SPK_ON:SPK_OFF; sndBtn.setAttribute("aria-pressed",String(on)); sndBtn.setAttribute("aria-label",ui(on?"Turn the sound off":"Turn the sound on")); sndBtn.title=sndBtn.getAttribute("aria-label"); };
    const setSound=i=>{ S.forEach((_,j)=>{ const v=vidOf(j); if (v&&j!==i) v.muted=true; });
      const v=vidOf(i), on=!!v&&SND[i]==="on"; sndBtn.hidden=!on; if (!on) return;
      try { v.volume=VOL[i]; } catch { /* some phones fix the volume */ }
      const active=!!(navigator.userActivation&&navigator.userActivation.hasBeenActive);
      if (soundWanted===false || (soundWanted===null && !active)){ v.muted=true; drawSnd(v); return; }
      v.muted=false; drawSnd(v); const pl=v.play(); if (pl&&pl.catch) pl.catch(()=>{ v.muted=true; drawSnd(v); v.play().catch(()=>{}); }); };
    sndBtn.addEventListener("click",()=>{ const v=vidOf(cur); if (!v) return; soundWanted=v.muted; setSound(cur); });
    /* Slide counter: the older numbers, bars with numbers (02 ━ ─ ─ 05, the current bar fills while the slide plays), or none */
    const CS=counterStyle(sec), barNow=h("b",{text:"01"}), segs=h("span",{class:"segs","aria-hidden":"true"},S.map(()=>h("i")));
    const setBars=i=>{ barNow.textContent=pad(i+1); barsPlan(S.length,i).forEach((st,j)=>{ const el=segs.children[j]; el.className=st; el.style.removeProperty("--p"); }); };
    const barP=p=>{ const el=segs.children[cur]; if (el&&CS==="bars") el.style.setProperty("--p",String(Math.max(0,Math.min(1,p)))); };
    const counterEl=CS==="bars"?h("div",{class:"hc-bars"},barNow,segs,h("span",{text:pad(S.length)})):CS==="none"||!NUM.on?h("span"):h("div",{class:"counter"},curEl,h("span",{text:"/ "+pad(S.length)}));
    const foot=h("div",{class:"foot"},counterEl,
      sec.hud?h("div",{class:"tc mono"},h("span",{class:"rec"}),scn," · ",tc," · 2.39:1"):h("span"), h("div",{class:"arrows"},sndBtn,prev,dots,next));
    /* Arrows and dots (Carousels → Arrows and dots): over the picture on the sides (default), over the picture at the bottom,
       or the older bar under the text with a line above it. Phones always put side arrows at the bottom, beside the dots. */
    const ctl=["sides","bottom","bar","none"].includes(sec.controls)?sec.controls:"sides";
    root.classList.add("hc-ctl-"+ctl); if (sec.arrowsPhone===false) root.classList.add("hc-no-ph-arrows");
    root.append(h("div",{class:"chrome"},h("div",{class:"wrap"},content,foot)));
    if (hallVars) Object.entries(hallVars).forEach(([k,v])=>v&&$(".chrome",root).style.setProperty(k,v)); // words that stay readable on the hall's colour
    const SRC=slides.map(s=>picLabel(cfg,s.media||sec.defaultMedia||"",{preview:Site.preview,phone:SO.side?"":s.mobileMedia||sec.defaultMobileMedia||""})); SRC.forEach(el=>{ if (el){ el.hidden=true; root.append(el); } });
    $(".eyebrow",root).style.cssText+=";";
    const style=document.createElement("style"); style.textContent=".hc .eyebrow::after{display:none}"; root.append(style);

    const kb=(i,sc=S[i])=>{ const n=sc.node; if (!n || reduce || !M.kenBurns || SO.side) return; const z=+M.kbZoom||1.18, dirs=[[-1.5,1],[1.5,0],[1,-1],[0,1]][i%4];
      gsap.fromTo(n,{scale:i%2?1.03:z,xPercent:dirs[0],yPercent:dirs[1]},{scale:i%2?z:1.03,xPercent:-dirs[0],yPercent:-dirs[1],duration:+M.kbDuration||10,ease:"sine.inOut",overwrite:true}); };
    const setActive=i=>{ SRC.forEach((el,j)=>{ if (el) el.hidden=j!==i; }); curEl.textContent=pad(i+1); if (CS==="bars") setBars(i); scn.textContent=NUM.on?"SC "+pad(i+1):"SC"; [...dots.children].forEach((d,j)=>{ d.classList.toggle("on",j===i); d.setAttribute("aria-selected",j===i?"true":"false"); }); };
    // A slide stays until the visitor moves on when the carousel does not autoplay or the slide is set to stay.
    const holds=i=>!Site.filming&&(sec.autoplay===false || !!(slides[i]||{}).hold); // a film always goes on
    const startProg=i=>{ prog&&prog.kill(); prog=null; if (holds(i)){ barP(1); return; } const n=scenesOf(i).length, Q=timing(i), dur=(n?(stp<0?Q.first:Q.step):Q.duration)*(reduce?1.6:1);
      const pp={p:0}; prog=gsap.to(pp,{p:1,duration:dur,ease:"none",onUpdate:()=>barP((stp+1+pp.p)/(n+1)),onComplete:()=>{ const nx=nextMoment(cur,stp,S.map((_,k)=>scenesOf(k).length)); if (Site.preview&&Site.heroStay&&nx.slide!==cur) return; go(nx.slide,1,nx.step); }});
      if (modalIsOpen()) prog.pause(); };
    Site.pauseHero=()=>{ prog&&prog.pause(); const v=vidOf(cur); if (v&&!v.muted) v.pause(); }; Site.resumeHero=()=>{ prog&&prog.resume(); const v=vidOf(cur); if (v&&v.paused&&!reduce) v.play().catch(()=>{}); };
    /* Two columns: a title with a word wider than its column shrinks until it fits, so it never runs into the flow */
    const fitTitle=()=>{ title.style.removeProperty("--hc-fit"); if (!PL[cur].beside) return; const w=title.clientWidth, sw=title.scrollWidth; if (w&&sw>w+1) title.style.setProperty("--hc-fit",String(Math.max(.3,w/sw*.98))); };
    onWin("resize",fitTitle);
    const textIn=(delay=0)=>{ const s=slides[cur]; eyeIdx.textContent=pn(cur+1); eyeIdx.hidden=rule.hidden=!NUM.on; eyeTxt.textContent=s.eyebrow||""; lede.textContent=s.lede||"";
      if (root._onSlide) root._onSlide(s); // this slide's icon by the title (extras.js)
      // lines that are empty or hidden take no room, so the rest sits exactly where it was placed
      eyebrow.style.display=plain(s.eyebrow)||NUM.on?"":"none"; lede.style.display=plain(s.lede)?"":"none"; (title.closest(".hi")||title).classList.toggle("hc-no-title",titleHidden(sec,s)||!plain(s.title));
      const T=timing(cur), tl=gsap.timeline({delay});
      if (!reduce){ gsap.set([eyeIdx,eyeTxt],{yPercent:100,autoAlpha:0}); gsap.set(lede,{y:18,autoAlpha:0}); gsap.set(title,{autoAlpha:0}); }
      tl.add(()=>{ gsap.set(title,{autoAlpha:1}); title.style.removeProperty("--hc-fit"); revealTitle(cfg,title,s.title||"",0); fitTitle(); },T.title);
      if (!reduce){ tl.fromTo(rule,{scaleX:0},{scaleX:1,duration:.9,ease:ease(cfg)},Math.max(0,T.eyebrow-.05)).fromTo([eyeIdx,eyeTxt],{yPercent:100,autoAlpha:0},{yPercent:0,autoAlpha:1,duration:.7,ease:"power3.out",stagger:.08},T.eyebrow)
        .fromTo(lede,{y:18,autoAlpha:0,filter:"blur(8px)"},{y:0,autoAlpha:1,filter:"blur(0px)",duration:1,ease:"power3.out"},T.text); }
      tl.to({},{duration:reduce?0:1.1},Math.max(T.title,T.text,T.eyebrow));
      return tl; };
    const textOut=()=>reduce?gsap.timeline():gsap.timeline().to(title.children.length?$$(".c,.wi,.ln",title):title,{yPercent:-115,autoAlpha:title.classList.contains("split-chars")?1:0,duration:.55,ease:"power3.in",stagger:.01})
      .to([eyeIdx,eyeTxt],{yPercent:-100,autoAlpha:0,duration:.4,ease:"power2.in"},0).to(lede.style.visibility==="hidden"?[...lines.querySelectorAll(".hc-step.on"),...goBox.children]:lede,{y:-12,autoAlpha:0,duration:.45,ease:"power2.in"},.05); // a step on screen: its line leaves, not the hidden paragraph
    /* The printed dots: both pictures are painted as they stand, the dots run between them, and the real slide is under them at the end. */
    let DOTS=null, dotCv=null;
    const dotsTween=(a,b,n,j,D)=>{ if (!dotCv){ dotCv=h("canvas",{class:"hc-dotcv","aria-hidden":"true"}); stage.append(dotCv); DOTS=dotsOn(dotCv,{size:+sec.dotSize||1}); Site.disposers.push(()=>DOTS&&DOTS.end()); }
      if (!DOTS||DOTS.lost) return null; const A=snapshot(a.par,stage), B=A&&snapshot(b.par,stage); if (!B) return null;
      let at=[.5,.5]; const bt=j>=0&&FL[n]&&FL[n].btns[j]; if (bt&&bt.isConnected){ const R=bt.getBoundingClientRect(), F=stage.getBoundingClientRect(), w=Math.min(R.width/2,30); at=[((document.documentElement.dir==="rtl"?R.right-w:R.left+w)-F.left)/F.width,(R.top+Math.min(R.height/2,30)-F.top)/F.height]; }
      try { DOTS.set(A,B,at); DOTS.draw(0); } catch { return null; }
      dotCv.style.filter=b.node?getComputedStyle(b.node).filter:""; const ovs=h("div",{class:"hc-ovs"}), oa=a.ov&&a.ov.cloneNode(), ob=b.ov&&b.ov.cloneNode(); if (oa) ovs.append(oa); if (ob) ovs.append(ob); stage.append(ovs);
      gsap.set(dotCv,{visibility:"visible",opacity:1}); gsap.set(b.el,{opacity:1}); const o={p:0}, t=gsap.timeline({onComplete(){ gsap.set(dotCv,{visibility:"hidden"}); ovs.remove(); }});
      t.to(o,{p:1,duration:D,ease:"power1.inOut",onUpdate:()=>DOTS.draw(o.p)},0); if (oa) t.fromTo(oa,{opacity:1},{opacity:0,duration:D},0); if (ob) t.fromTo(ob,{opacity:0},{opacity:1,duration:D},0);
      return t.to(dotCv,{opacity:0,duration:.25},D); };
    let want=null;
    /* My carousels: the timeline follows the preview, and a tap on it jumps here (embed.js) */
    const told=()=>{ if (Site.preview&&Site.onHero) Site.onHero(cur,stp); };
    if (Site.preview) Site.heroGo=(n,st=-1)=>{ if (n===cur&&st===stp){ told(); startProg(cur); } else go(n,1,st); };
    const near=()=>{ if (!STAY&&!OBJ) return; const x=nextMoment(cur,stp,S.map((_,k)=>scenesOf(k).length)); if (STAY) scene(x.slide,x.step); if (OBJ) OBJ.ready(thing(x.slide,x.step)); }; // the next picture loads while this one is on screen
    async function go(n,dir,st=-1){
      if (!S[n]||(n===cur&&st===stp)) return; if (busy){ if (STAY) want=[n,dir,st]; return; } busy=true; prog&&prog.kill(); dir=dir??(n>cur?1:-1);
      const from=cur, a=scene(cur,stp), b=scene(n,st), same=n===cur, D=timing(n).change||.01, E=ioEase(cfg);
      if (a!==b&&(dotted||STAY)&&!reduce){ Site.heroWait=true; await ready(b.par); Site.heroWait=false; if (!root.isConnected) return; }
      if (a!==b) gsap.set(b.el,{zIndex:2,visibility:"visible",clipPath:"inset(0% 0% 0% 0%)",opacity:1,scale:1,xPercent:0}); if (a!==b) gsap.set(a.el,{zIndex:1});
      a.el.setAttribute("aria-hidden","true"); b.el.setAttribute("aria-hidden","false");
      cur=n; stp=st; told(); if (!same) setActive(n); setSound(st<0?n:-1); const dots=a!==b&&dotted&&!reduce?dotsTween(a,b,n,st,D):null; if (a!==b) kb(n+st+1,b);
      const tl=gsap.timeline({onComplete(){ if (a!==b) gsap.set(a.el,{visibility:"hidden",zIndex:0,opacity:1,scale:1,xPercent:0}); gsap.set(a.par,{xPercent:0}); busy=false; if (want){ const w=want; want=null; if (w[0]!==cur||w[2]!==stp){ go(...w); return; } } near(); startProg(cur); }});
      if (HALL) HALL.show(n,st,D);
      if (OBJ) OBJ.show(thing(n,st),{time:Math.max(.9,D),slide:!same});
      if (!same) tl.add(textOut(),0);
      if (HALL||a===b) tl.to({},{duration:HALL?D:.5},0);
      else if (dots) tl.add(dots,0);
      else if (reduce || T==="fade" || T==="dots") tl.fromTo(b.el,{opacity:0},{opacity:1,duration:reduce?.6:D-.1>0?D-.1:D,ease:"power1.inOut"},0);
      else if (T==="slide") tl.fromTo(b.el,{xPercent:100*dir},{xPercent:0,duration:D,ease:E},0).to(a.el,{xPercent:-35*dir,duration:D,ease:E},0);
      else if (T==="zoom") tl.fromTo(b.el,{opacity:0,scale:1.25},{opacity:1,scale:1,duration:D,ease:E},0).to(a.el,{scale:.9,opacity:0,duration:D,ease:E},0);
      else tl.fromTo(b.el,{clipPath:dir>0?"inset(0% 0% 0% 100%)":"inset(0% 100% 0% 0%)"},{clipPath:"inset(0% 0% 0% 0%)",duration:D,ease:E},0)
            .fromTo(b.par,{xPercent:12*dir},{xPercent:0,duration:D,ease:E},0).to(a.par,{xPercent:-8*dir,duration:D,ease:E},0)
            .fromTo(wipe,{left:dir>0?"100%":"0%",opacity:1},{left:dir>0?"0%":"100%",duration:D,ease:E},0).to(wipe,{opacity:0,duration:.3},Math.max(0,D-.25));
      if (same){ showStep(n,st,true); return; }
      if ((FL[from]!==FL[n]||PL[from].flow!==PL[n].flow||PL[from].height!==PL[n].height||PL[from].beside!==PL[n].beside) && !reduce) tl.to(flowBox,{autoAlpha:0,y:-8,duration:.35,ease:"power2.in"},0);
      tl.add(()=>{ const changed=FL[from]!==FL[n]; applyLook(n); showFlow(n); drawLines(n); showStep(n,st,false); gsap.set(flowBox,{autoAlpha:1,y:0}); textIn(); t0=performance.now(); if (changed||sec.replayFlow) playFlow(n,0); },Math.min(.75,D/2));
    }
    prev.addEventListener("click",()=>go((cur-1+S.length)%S.length,-1));
    next.addEventListener("click",()=>go((cur+1)%S.length,1));
    onWin("keydown",e=>{ if (modalIsOpen()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const rtl=document.documentElement.dir==="rtl"; if (e.key==="ArrowRight") (rtl?prev:next).click(); if (e.key==="ArrowLeft") (rtl?next:prev).click(); });
    let sx=null; root.addEventListener("pointerdown",e=>{ if (e.pointerType!=="mouse") sx=e.clientX; });
    root.addEventListener("pointerup",e=>{ if (sx===null) return; const dx=e.clientX-sx; sx=null; if (Math.abs(dx)>50) (dx<0?next:prev).click(); });
    const tick=()=>{ const t=(performance.now()-t0)/1000; tc.textContent=`00:${pad(Math.floor(t/60)%60)}:${pad(Math.floor(t)%60)}:${pad(Math.floor(t*24)%24)}`; };
    gsap.ticker.add(tick); Site.disposers.push(()=>gsap.ticker.remove(tick));
    if (!reduce && M.parallax && matchMedia("(pointer:fine)").matches){
      const qx=gsap.quickTo(stage,"x",{duration:1.2,ease:"power3.out"}), qy=gsap.quickTo(stage,"y",{duration:1.2,ease:"power3.out"});
      onWin("pointermove",e=>{ qx((e.clientX/innerWidth-.5)*-18); qy((e.clientY/innerHeight-.5)*-12); });
    }
    root._after=()=>{
      told();
      gsap.set(S[cur].el,{visibility:"visible"}); S[cur].el.setAttribute("aria-hidden","false"); setActive(cur); kb(cur); applyLook(cur); setSound(cur);
      if (!reduce&&!Site.filming) gsap.from(S[cur].el,{opacity:0,duration:1.6,ease:"power2.out"});
      showFlow(cur); drawLines(cur); showStep(cur,-1,false); near(); playFlow(cur,.35);
      textIn(.35).eventCallback("onComplete",()=>startProg(cur));
    };
    return root;
  },
  /* Banner: a shorter band at the top of a page instead of the hero (banner.js; Pages → a page → Top of the page) */
  pageBanner(cfg,sec){
    const light=!sec.media&&isLight(sec.bg), root=h("section",{class:"bn al-"+(sec.align||"start")+(sec.media?" has-media":"")+(light?" bn-light":"")});
    root.style.setProperty("--bn-h",bannerHeight(sec)+"px");
    if (hexOk(sec.bg)) root.style.setProperty("--bn-bg",sec.bg);
    if (hexOk(sec.fg)) root.style.setProperty("--bn-fg",sec.fg);
    const sh=sec.shade===""||sec.shade==null||isNaN(+sec.shade)?.45:Math.max(0,Math.min(.95,+sec.shade)); root.style.setProperty("--bn-shade",String(sh));
    if (sec.media){ const box=mediaBox(cfg,sec.media,{ratio:3,bleed:true,res:1920}); box.classList.add("bn-media"); root.append(box,h("div",{class:"bn-shade","aria-hidden":"true"})); }
    if (cfg.theme.grain&&sec.media) root.append(h("div",{class:"grain"}));
    const inner=h("div",{class:"wrap inner"});
    const eb=eyebrowEl(sec.num,sec.eyebrow); if (eb) inner.append(eb);
    inner.append(h("h1",{class:"bn-title",text:sec.title||""}));
    if (sec.lede) inner.append(richText("p",{class:"lede bn-sub"},sec.lede));
    const b=buttonEl(cfg,sec.button); if (b){ b.classList.add("bn-btn"); inner.append(b); }
    root.append(inner);
    root._after=()=>{ const n=$(".bn-media > *",root); if (n && !reduce && cfg.motion.kenBurns) gsap.fromTo(n,{scale:1.08},{scale:1,duration:(+cfg.motion.kbDuration||10)*1.2,ease:"sine.out"});
      if (!reduce) gsap.fromTo([...inner.children],{y:22,autoAlpha:0},{y:0,autoAlpha:1,duration:.9,ease:ease(cfg),stagger:.12,delay:.1}); };
    return root;
  },
  hero(cfg,sec,page){
    const root=h("section",{class:"hs h-"+(sec.height||"tall")});
    const box=mediaBox(cfg,sec.media,{ratio:16/9,bleed:true,res:1920}); root.append(box,h("div",{class:"shade-hero"}));
    if (!mediaItem(cfg,sec.media)) root.style.background=box.style.background=noPicBg(cfg);
    if (cfg.theme.grain) root.append(h("div",{class:"grain"}));
    const inner=h("div",{class:"wrap inner"});
    const eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.dataset.in=""; inner.append(eb); }
    const t=h("h1",{class:"display"}); t.textContent=sec.title||""; inner.append(t);
    if (sec.lede) inner.append(richText("p",{class:"lede","data-in":""},sec.lede));
    const hb=buttonEl(cfg,sec.button); if (hb){ hb.classList.add("hero-btn"); inner.append(hb); }
    const fl=sec.flowId?flowBlock(cfg,sec.flowId):null; if (fl) inner.append(fl.el);
    root.append(inner);
    root._after=()=>{
      const n=box.firstElementChild; if (n && !reduce && cfg.motion.kenBurns) gsap.fromTo(n,{scale:+cfg.motion.kbZoom||1.16},{scale:1.02,xPercent:-1.5,duration:(+cfg.motion.kbDuration||10)*1.4,ease:"sine.inOut",repeat:-1,yoyo:true});
      const T=sec.timing;
      revealTitle(cfg,t,sec.title||"",cue(T,"title",.15));
      if (!reduce){ if (eb) gsap.fromTo(eb,{y:24,autoAlpha:0},{y:0,autoAlpha:1,duration:1,ease:ease(cfg),delay:cue(T,"eyebrow",.1)});
        const ld=$(".lede",inner); if (ld) gsap.fromTo(ld,{y:24,autoAlpha:0},{y:0,autoAlpha:1,duration:1,ease:ease(cfg),delay:cue(T,"text",.2)});
        if (hb) gsap.fromTo(hb,{y:18,autoAlpha:0},{y:0,autoAlpha:1,duration:.9,ease:ease(cfg),delay:cue(T,"more",.35)}); }
      if (fl){ const at=cue(T,"flow",null); if (at==null) fl.play(.4); else fl.play(0,at); }
    };
    return root;
  },
  chapters(cfg,sec){
    const w=h("div",{class:"wrap"});
    (sec.items||[]).forEach((c,i)=>{
      const fig=h("figure",{"data-rv":""},mediaBox(cfg,c.media,{ratio:1.6,badge:pad(i+1),cls:"kb-scrub"}),captionFor(cfg,c.media,c.caption));
      const txt=h("div",{class:"txt","data-rv":""},NUM.on?h("p",{class:"mono",html:`<b>${pad(i+1)}</b> / ${pad(sec.items.length)}`}):null,h("h2",{class:"h2",text:c.title||""}),richText("p",{class:"lede"},c.text||""));
      if ((c.bullets||[]).length) txt.append(h("ul",{class:"blist"},c.bullets.map((b,j)=>h("li",{},NUM.on?h("span",{text:pad(j+1)}):h("span",{class:"dot","aria-hidden":"true"}),b))));
      const mb=buttonEl(cfg,c.more); if (mb) txt.append(mb);
      w.append(h("article",{class:"chapter"+(i%2?" flip":"")+picSplit(sec.split)},fig,txt));
    });
    return h("section",{class:"sec"},w);
  },
  stats(cfg,sec){
    const w=h("div",{class:"wrap"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.style.marginBottom="28px"; w.append(eb); }
    const style=styleKind(sec)||"band", grid=h("div",{class:"st-"+style});
    (sec.items||[]).forEach(it=>{
      const num=h("span",{class:"count","data-to":it.value,"data-dec":it.decimals||0,"data-year":it.year?"1":null,text:fmtNum(it.value,it.decimals,it.year)});
      const strong=h("strong",{},num, style==="band"&&it.suffix?h("sup",{text:it.suffix}):(it.suffix||""));
      const cell=h("div",{class:style==="hud"?"hud":"","data-rv":""},h("span",{class:"mono",text:it.label||""}),strong);
      if (style==="hud") cell.append(h("div",{class:"meter"},h("i",{style:`width:${Math.max(0,Math.min(100,+it.meter||0))}%`})));
      if (style==="meters"){ const segs=h("div",{class:"segs"}); const on=Math.round((+it.meter||0)/5); for (let k=0;k<20;k++) segs.append(h("i",{class:k<on?"on":""})); cell.append(segs); }
      grid.append(cell);
    });
    w.append(grid); const s=h("section",{class:"sec"},w); return style==="shapes"?paintNumbers(cfg,sec,s):s;
  },
  blog(cfg,sec){
    if (sec.hideEmpty&&!visiblePosts(cfg).some(p=>sectionShows(sec,p,cfg))){ const s=h("section",{class:"sec"}); s.hidden=true; return s; }
    if (styleKind(sec)==="slider") return newsSlider(cfg,sec,visiblePosts(cfg).filter(p=>sectionShows(sec,p,cfg)),{onDispose:f=>Site.disposers.push(f),blogHome:newsPage(cfg,Site.page),preview:Site.preview});
    if (styleKind(sec)==="magazine"){ const posts=visiblePosts(cfg).filter(p=>sectionShows(sec,p,cfg)); const lim=+sec.limit||0; return newsMagazine(cfg,sec,lim>0?posts.slice(0,lim):posts,{flowFilter:sec.category?null:box=>magazineFilter(cfg,box)}); }
    const all=visiblePosts(cfg).filter(p=>sectionShows(sec,p,cfg)).slice(0,Math.max(1,+sec.limit||12));
    const w=h("div",{class:"wrap"}), head=h("div",{class:"head-row","data-rv":""},h("h2",{class:"h2",text:sec.title||""}));
    const count=h("span",{class:"mono"}); head.append(count); w.append(head);
    if (!all.length){ w.append(h("p",{class:"lede",text:ui("New posts are on the way.")})); return h("section",{class:"sec"},w); }
    const list=h("div",{class:styleKind(sec)==="list"?"post-list":"grid-cards post-grid"});
    const cards=all.map(p=>{ const a=h("a",{class:"card post-card",href:"#post/"+encodeURIComponent(p.slug||p.id),"data-cat":p.category||"","data-rv":""},
        styleKind(sec)==="list"?null:mediaBox(cfg,p.cover,{ratio:16/10,res:800}),
        captionEl([fmtDate(p.date),categoryLabel(cfg,p.category)].filter(Boolean)),
        h("h3",{class:"h3",text:p.title||""}),h("p",{class:"post-ex",text:p.excerpt||""}));
      list.append(a); return a; });
    const setCount=n=>count.innerHTML=`<b>${n}</b> ${ui("posts")}`; setCount(all.length);
    if (sec.filters){ // with "Only this category", the buttons are its sub-categories; each also takes the posts under it
      const cats=filterCategories(cfg,all.map(p=>p.category),{base:sec.category||""});
      if (cats.length>1){
        const labels=["All",...cats.map(c=>categoryLabel(cfg,c)||c)];
        const fake={id:"_bf",name:"Filter",separator:"dots3",size:"s",anim:{mode:"items",preset:"rise",duration:.6,stagger:.05,delay:0},items:labels.map((t,i)=>({id:"c"+i,kind:i?"text":"button",label:t,showIndex:false,action:A()}))};
        const fc=renderFlow({...cfg,flows:[fake]},"_bf",{onItem:(i)=>{ fc.setActive(i,{fill:true}); const show=cards.filter(c=>i===0||inCategory(cfg,c.dataset.cat,cats[i-1])); setCount(show.length);
          gsap.to(cards,{autoAlpha:0,y:10,duration:.25,ease:"power2.in",onComplete(){ cards.forEach(c=>c.hidden=!show.includes(c)); gsap.fromTo(show,{autoAlpha:0,y:20},{autoAlpha:1,y:0,duration:.6,ease:"power3.out",stagger:.06}); }}); }});
        fc.setActive(0,{fill:true}); fc.el.style.marginTop="24px"; w.append(fc.el);
      }
    }
    w.append(list); return h("section",{class:"sec"},w);
  },
  article(cfg,sec){
    const w=h("div",{class:"wrap article"}); const eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.dataset.rv=""; w.append(eb); }
    if (sec.title) w.append(h("h2",{class:"h2","data-rv":"",text:sec.title}));
    const body=renderProse(cfg,sec.body); body.dataset.rv=""; w.append(body);
    if (sec.post){ const p=sec.post, nav=h("div",{class:"post-nav","data-rv":""});
      const back=blogHome(cfg); nav.append(h("a",{class:"more",href:"#"+back,html:ui("All posts")+ARROW_SVG}));
      if (p.tags&&p.tags.length) nav.append(captionEl(p.tags));
      w.append(nav);
      const home=blogSection(cfg), n=home&&home.related!=null&&home.related!==""?+home.related:3; // Pages → News page's Blog posts section → Related posts on each article
      w.append(...articleExtras(cfg,p,visiblePosts(cfg),{related:n}));
    }
    return h("section",{class:"sec"},w);
  },
  about(cfg,sec){
    const left=h("div",{class:"txt","data-rv":""}); const eb=eyebrowEl(sec.num,sec.eyebrow); if (eb) left.append(eb);
    left.append(richText("p",{class:"big"},sec.text||"",{emph:true}));
    if (sec.link&&sec.link.label){ left.append(h("button",{class:"arrow-link",type:"button",html:waIcon(cfg,sec.link.action)+esc(sec.link.label)+ARROW_SVG,onclick:()=>runAction(cfg,sec.link.action)})); }
    const g=h("div",{class:"wrap about"+(sec.media?picSplit(sec.split):" no-media")},left);
    if (sec.media){ const b=mediaBox(cfg,sec.media,{ratio:.75,cls:"kb-scrub",res:900}); b.dataset.rv=""; g.append(b); }
    return h("section",{class:"sec"},g);
  },
  clients(cfg,sec){
    const w=h("div",{class:"wrap"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.dataset.rv=""; eb.style.marginBottom="28px"; w.append(eb); }
    const items=sec.items||[], wm=(c,i)=>h("span",{class:"wm v"+(i%4),text:c.name||""});
    const s=h("section",{class:"sec"},w);
    if (styleKind(sec)==="marquee"){
      [1,-1].forEach((d,row)=>{ const t=h("div",{class:"track"}); const list=row?[...items].reverse():items; for (let k=0;k<2;k++) list.forEach((c,i)=>t.append(wm(c,i+row)));
        s.append(h("div",{class:"marquee"},t)); t._dir=d; });
    } else if (styleKind(sec)==="table"){
      w.append(h("div",{class:"tablewrap","data-rv":""},h("table",{},h("thead",{},h("tr",{},["Client","Sector","Since","Work"].map(x=>h("th",{scope:"col",text:x})))),
        h("tbody",{},items.map(c=>h("tr",{},h("td",{text:c.name||""}),h("td",{class:"m",text:c.sector||""}),h("td",{text:c.since||""}),h("td",{class:"m",text:c.work||""})))))));
    } else w.append(h("div",{class:"cl-grid","data-rv":""},items.map(wm)));
    return s;
  },
  grid(cfg,sec){
    const w=h("div",{class:"wrap"}), head=h("div",{class:"head-row","data-rv":""},h("h2",{class:"h2",text:sec.title||""}));
    const count=h("span",{class:"mono"}); head.append(count); w.append(head);
    const grid=h("div",{class:"grid-cards"}), items=sec.items||[];
    const cards=items.map(c=>{ const b=h("button",{class:"card",type:"button","data-tag":c.tag||"","data-rv":""},mediaBox(cfg,c.media,{ratio:4/3,res:800}),captionEl(c.hideSub?[]:[c.code,c.tag]),h("h3",{class:"h3",text:c.title||""}),richText("p",{},c.text||""));
      b.addEventListener("click",()=>runAction(cfg,c.action)); grid.append(b); return b; });
    const setCount=n=>count.innerHTML=`<b>${n}</b> ${ui("items")}`; setCount(items.length);
    if (sec.filters){
      const tags=["All",...new Set(items.map(c=>c.tag).filter(Boolean))];
      const fake={id:"_f",name:"Filter",separator:"dots3",size:"s",anim:{mode:"items",preset:"rise",duration:.6,stagger:.05,delay:0},items:tags.map((t,i)=>({id:"t"+i,kind:i?"text":"button",label:t,showIndex:false,action:A()}))};
      const fc=renderFlow({...cfg,flows:[fake]},"_f",{onItem:(i)=>{ fc.setActive(i,{fill:true}); const tag=tags[i]; const show=cards.filter(c=>i===0||c.dataset.tag===tag); setCount(show.length);
        gsap.to(cards,{autoAlpha:0,y:10,duration:.25,ease:"power2.in",onComplete(){ cards.forEach(c=>c.hidden=!show.includes(c)); gsap.fromTo(show,{autoAlpha:0,y:20},{autoAlpha:1,y:0,duration:.6,ease:"power3.out",stagger:.06}); }}); }});
      fc.setActive(0,{fill:true}); fc.el.style.marginTop="24px"; w.append(fc.el);
    }
    w.append(grid); return h("section",{class:"sec"},w);
  },
  accordion(cfg,sec){
    const w=h("div",{class:"wrap"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.dataset.rv=""; eb.style.marginBottom="28px"; w.append(eb); }
    const acc=h("div",{class:"acc"});
    (sec.items||[]).forEach((it,i)=>{
      const row=h("div",{class:"acc-row"+(i===0?" open":""),"data-rv":""}), pid="acc-"+sec.id+"-"+i;
      const btn=h("button",{class:"acc-btn",type:"button","aria-expanded":i===0?"true":"false","aria-controls":pid},NUM.on?h("span",{class:"mono",html:`<b>${pad(i+1)}</b>`}):null,h("span",{class:"h3",text:it.title||""}),
        h("span",{class:"tags"},(it.tags||[]).map(t=>h("span",{text:t}))),h("span",{class:"plus",html:'<svg viewBox="0 0 12 12"><path d="M6 1v10M1 6h10"/></svg>'}));
      const left=h("div",{},richText("p",{},it.text||"")); const mb=buttonEl(cfg,it.more); if (mb) left.append(mb);
      const panel=h("div",{class:"acc-panel",id:pid,role:"region"},h("div",{class:"acc-in"},left,mediaBox(cfg,it.media,{ratio:1.6,res:900})));
      btn.addEventListener("click",()=>{
        const open=!row.classList.contains("open");
        $$(".acc-row.open",acc).forEach(r=>{ if (r!==row){ r.classList.remove("open"); $(".acc-btn",r).setAttribute("aria-expanded","false"); const p=$(".acc-panel",r); gsap.fromTo(p,{height:p.scrollHeight},{height:0,duration:reduce?0:.6,ease:ioEase(cfg),clearProps:"height"}); } });
        row.classList.toggle("open",open); btn.setAttribute("aria-expanded",open);
        gsap.fromTo(panel,{height:open?0:panel.scrollHeight},{height:open?panel.scrollHeight:0,duration:reduce?0:.65,ease:ioEase(cfg),clearProps:"height",onComplete:()=>ScrollTrigger&&ScrollTrigger.refresh()});
      });
      row.append(btn,panel); acc.append(row);
    });
    w.append(acc); return h("section",{class:"sec"},w);
  },
  timeline(cfg,sec){
    const w=h("div",{class:"wrap"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.dataset.rv=""; eb.style.marginBottom="28px"; w.append(eb); }
    const detail=h("div",{class:"detail","aria-live":"polite"});
    const right=h("div",{class:"txt"});
    const fl=sec.flowId?renderFlow(cfg,sec.flowId,{onItem:(i,it)=>{ show(i,true); runAction(cfg,it.action,{flow:fl.flow,index:i}); }}):null;
    const show=(i,anim)=>{ if (!fl) return; fl.setActive(i,{fill:true}); const it=fl.flow.items[i]; detail.innerHTML=`<small class="mono"><b>${esc(it.label)}</b>${NUM.on?` · ${pad(i+1)} / ${pad(fl.flow.items.length)}`:""}</small><p>${esc(it.detail||"")}</p>`;
      if (anim && !reduce) gsap.fromTo($("p",detail),{autoAlpha:0,y:8},{autoAlpha:1,y:0,duration:.45,ease:"power3.out"}); };
    if (fl){ right.append(fl.el,detail); show(fl.flow.items.length-1,false); }
    const stmt=h("p",{class:"about",style:"display:block"},h("span",{class:"big",style:"display:block;margin:0;font-family:var(--display);font-size:clamp(1.3rem,2.3vw,2rem);line-height:1.3;letter-spacing:-.02em",html:emphasize(sec.text||"")}));
    w.append(h("div",{class:"tl"},stmt,right));
    const s=h("section",{class:"sec"},w);
    s._seq={timing:sec.timing,parts:[["eyebrow",eb,0],["text",stmt,.1],["flow",fl,.2],["detail",fl?detail:null,.5]]}; return s;
  },
  flowStrip(cfg,sec){
    const w=h("div",{class:"wrap txt"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb) w.append(eb);
    const t=sec.title?h("h2",{class:"h2",text:sec.title}):null; if (t) w.append(t);
    const fo={display:sec.display||""}, fl=sec.flowId?flowShow(cfg,sec.flowId,fo)||flowBlock(cfg,sec.flowId,fo):null; if (fl) w.append(fl.el);
    const s=h("section",{class:"sec"},w); s._seq={timing:sec.timing,parts:[["eyebrow",eb,0],["title",t,.1],["flow",fl,.2]]}; return s;
  },
  banner(cfg,sec){
    return h("section",{class:"sec",style:"padding-block:0"},h("div",{class:"wrap banner","data-rv":""},mediaBox(cfg,sec.media,{ratio:2.39,res:1920,cls:"kb-scrub"}),captionFor(cfg,sec.media,sec.caption)));
  },
  /* Division: image, short paragraph, an optional button (e.g. open the Agency services modal) and linked items (e.g. service pages). */
  division(cfg,sec){
    const txt=h("div",{class:"txt"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb) txt.append(eb);
    const t=sec.title?h("h2",{class:"h2",text:sec.title}):null, p=sec.text?richText("p",{class:"lede"},sec.text):null, b=buttonEl(cfg,sec.button);
    txt.append(...[t,p,b].filter(Boolean));
    const items=(sec.items||[]).filter(it=>it&&!it.hidden);
    let list=null;
    if (items.length){
      const ul=h("ul",{class:"dv-items"});
      const G=decoFor(cfg);
      items.forEach((it,i)=>{ const act=it.action&&it.action.type&&it.action.type!=="none", im=itemImage(G,sec,it), pic=im?itemPicture(cfg,im):null, at=p=>im&&im.pos===p?pic:null;
        const inner=[NUM.on?h("span",{class:"mono",text:pad(i+1)}):null,at("before"),h("span",{class:"dv-t"},h("b",{text:it.title||""}),at("title"),it.text?richText("small",{},it.text):null,at("below")),at("after"),act?h("span",{class:"dv-go",html:waIcon(cfg,it.action)||ARROW_SVG}):null];
        const cls="dv-row"+(im?" has-img img-"+im.pos:"");
        const row=act?h("button",{type:"button",class:cls,onclick:()=>runAction(cfg,it.action)},...inner):h("div",{class:cls},...inner);
        if (im) itemPictureVars(row,im);
        if (at("bg")) row.prepend(pic);
        ul.append(h("li",{},row)); });
      txt.append(ul);
      list={el:ul,play:(_,at)=>{ const st=cue(sec.timing,"stagger",.08); gsap.fromTo(ul.children,{y:18,autoAlpha:0},{y:0,autoAlpha:1,duration:.8,ease:ease(cfg),delay:at,stagger:st}); }};
    }
    const fig=h("figure",{"data-rv":""},mediaBox(cfg,sec.media,{ratio:1.6,res:1200,cls:"kb-scrub"}));
    const s=h("section",{class:"sec division"},h("div",{class:"wrap"},h("article",{class:"chapter"+(sec.flip?" flip":"")+picSplit(sec.split)},sec.media?fig:null,txt)));
    if (!sec.media) s.querySelector(".chapter").classList.add("no-media");
    s._seq={timing:sec.timing,parts:[["eyebrow",eb,0],["title",t,.1],["text",p,.2],["more",b,.3],["flow",list,.4]]};
    return s;
  },
  /* Feature list: a grid of short items (e.g. the subsections of a service page). */
  features(cfg,sec){
    const w=h("div",{class:"wrap"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.dataset.rv=""; w.append(eb); }
    if (sec.title) w.append(h("h2",{class:"h2 ft-title","data-rv":"",text:sec.title}));
    if (sec.text) w.append(richText("p",{class:"lede","data-rv":""},sec.text));
    const items=(sec.items||[]).filter(it=>it&&!it.hidden), grid=h("ul",{class:"ft-grid c"+Math.max(2,Math.min(4,+sec.cols||3))});
    items.forEach((it,i)=>{ const ic=it.icon?iconSvg(cfg,it.icon):"";
      grid.append(h("li",{class:"ft-item"},h("span",{class:"ft-mark",html:ic||`<b>${NUM.on?pad(i+1):""}</b>`}),h("div",{},h("h3",{class:"h3",text:it.title||""}),it.text?richText("p",{},it.text):null))); });
    w.append(grid);
    const s=h("section",{class:"sec features"},w);
    s._seq={timing:sec.timing,parts:[["flow",{el:grid,play:(_,at)=>gsap.fromTo(grid.children,{y:22,autoAlpha:0},{y:0,autoAlpha:1,duration:.8,ease:ease(cfg),delay:at,stagger:.06})},.15]]};
    return s;
  },
  /* Testimonials */
  quotes(cfg,sec){
    const w=h("div",{class:"wrap"}), eb=eyebrowEl(sec.num,sec.eyebrow); if (eb){ eb.dataset.rv=""; eb.style.marginBottom="28px"; w.append(eb); }
    const g=h("div",{class:"qt-grid"});
    (sec.items||[]).filter(q=>q&&!q.hidden).forEach(q=>g.append(h("figure",{class:"qt","data-rv":""},h("blockquote",{text:q.quote||""}),h("figcaption",{},h("b",{text:q.name||""}),q.role?h("span",{class:"mono",text:q.role}):null))));
    w.append(g); return h("section",{class:"sec quotes"},w);
  },
  /* Quote request and contact forms. By default (Messages → Contact form settings) a message is saved to Clients and messages → Messages through
     submit_enquiry(); bots are dropped by a hidden field and a minimum fill-in time, and the database limits how many
     messages one sender can send. If the Inbox can't be reached, or forms are set to "email app", the visitor's email
     app opens with the message filled in (or it can be copied). On a client proposal the proposal goes along. */
  quote(cfg,sec){
    const kind=sec.type==="contact"||sec.form==="contact"?"contact":"quote";
    const w=h("div",{class:"wrap qf-wrap"}), head=h("div",{class:"txt","data-rv":""}), eb=eyebrowEl("",sec.eyebrow); if (eb) head.append(eb);
    if (sec.title) head.append(h("h2",{class:"h2",text:sec.title})); if (sec.text) head.append(richText("p",{class:"lede"},sec.text));
    const fid=k=>"q-"+sec.id+"-"+k, F=(k,label,type="text",val="",req=false)=>{ const i=type==="area"?h("textarea",{id:fid(k),name:k,rows:kind==="contact"?6:4,maxlength:"5000"}):h("input",{id:fid(k),name:k,type,value:val,maxlength:k==="phone"?"60":"200",autocomplete:k==="name"?"name":k==="email"?"email":k==="phone"?"tel":k==="company"?"organization":"off"}); if (type==="area") i.value=val; if (req) i.required=true;
      return h("label",{class:"qf-f"+(type==="area"?" wide":""),for:fid(k)},h("span",{class:"mono",text:label+(req?" *":"")}),i); };
    const trap=h("label",{class:"qf-trap","aria-hidden":"true"},"Website",h("input",{name:"website",type:"text",tabindex:"-1",autocomplete:"off"}));
    const form=kind==="contact"
      ?h("form",{class:"qf","data-rv":"",novalidate:true},F("name",ui("Your name"),"text","",true),F("email",ui("Email"),"email"),F("phone",ui("Phone"),"tel"),F("company",ui("Company")),F("details",ui("Your message"),"area"),trap)
      :h("form",{class:"qf","data-rv":"",novalidate:true},F("name",ui("Your name"),"text","",true),F("company",ui("Company")),F("email",ui("Email"),"email"),F("phone",ui("Phone"),"tel"),
        F("service",ui("Service"),"text",sec.service||""),F("quantity",ui("Quantity")),F("deadline",ui("Deadline"),"date"),F("details",ui("Tell us what you need"),"area"),trap);
    const status=h("p",{class:"qf-status mono",role:"status","aria-live":"polite"}), send=h("button",{class:"more",type:"submit",html:esc(ui(kind==="contact"?"Send message":"Send request"))+ARROW_SVG});
    form.append(h("div",{class:"qf-go wide"},send,status));
    if (sec.hint) form.append(h("p",{class:"qf-hint wide",text:sec.hint}));
    const t0=Date.now(), v=k=>(form.elements[k]&&form.elements[k].value||"").trim();
    const body=()=>[[ui("Service"),v("service")],[ui("Your name"),v("name")],[ui("Company"),v("company")],[ui("Email"),v("email")],[ui("Phone"),v("phone")],[ui("Quantity"),v("quantity")],[ui("Deadline"),v("deadline")],[ui("Proposal"),cfg.__proposal?cfg.__proposal.slug:""],["",v("details")]].filter(x=>x[1]).map(([k,x])=>k?k+": "+x:"\n"+x).join("\n");
    const viaEmail=()=>{ const mail=String(Site.cfg.site.quoteEmail||"").trim(), subject=ui(kind==="contact"?"Message":"Quote request")+(v("service")?" · "+v("service"):"");
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){ location.href="mailto:"+encodeURIComponent(mail)+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body()); status.textContent=ui("Your email app opens with the request ready to send."); }
      else { const t=subject+"\n"+body(); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{ status.textContent=ui("Copied"); }).catch(()=>{ status.textContent=t; }); } };
    let busy=false;
    form.addEventListener("submit",async e=>{ e.preventDefault(); if (busy) return;
      if (!reduce) gsap.fromTo(send,{scale:.94},{scale:1,duration:.6,ease:"elastic.out(1,.4)"});
      if (!v("name")||(!v("email")&&!v("phone"))){ status.textContent=ui("Please add your name and an email or phone number."); return; }
      if (v("email")&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))){ status.textContent=ui("Please check the email address."); return; }
      const forms=(Site.cfg.site&&Site.cfg.site.forms)||{};
      if (forms.mode==="email"){ viaEmail(); return; }
      busy=true; send.disabled=true; status.textContent=ui("Sending…");
      const r=await submitEnquiry({ kind, name:v("name"), email:v("email"), phone:v("phone"), company:v("company"), service:v("service"), quantity:v("quantity"), deadline:v("deadline"),
        message:v("details"), lang:cfg.__lang||"", page:location.hash.slice(1), proposal:cfg.__proposal?cfg.__proposal.slug:"", website:form.elements.website.value, elapsed:Date.now()-t0 });
      busy=false; send.disabled=false;
      if (r.ok){ status.textContent=forms.thanks||ui("Thank you. Your message has reached us and we'll get back to you soon."); form.querySelectorAll("input:not([name=website]),textarea").forEach(i=>{ if (i.name!=="service") i.value=""; }); return; }
      if (r.code==="busy"){ status.textContent=ui("Too many messages were sent just now. Please try again later, or email us."); return; }
      if (r.code==="missing"||r.code==="email"){ status.textContent=ui("Please add your name and an email or phone number."); return; }
      viaEmail(); });
    // a catalog item's "Request a quote" fills in the details
    onWin("dorma:quote",e=>{ const d=e.detail||{}; if (d.section&&d.section!==sec.id) return; const t=form.elements.details; if (t&&d.text&&!t.value.includes(d.text)) t.value=(t.value?t.value+"\n":"")+d.text; });
    w.append(head,form); return h("section",{class:"sec quote-sec"},w);
  },
  contact(cfg,sec,page){ return SECTIONS.quote(cfg,sec,page); },
  /* Catalog: items with up to three filters (item type, package type, price range). Each item's button travels to the quote form. */
  catalog(cfg,sec,page){
    const w=h("div",{class:"wrap"}), head=h("div",{class:"head-row","data-rv":""},h("h2",{class:"h2",text:sec.title||""})), count=h("span",{class:"mono"}); head.append(count); w.append(head);
    if (sec.text) w.append(richText("p",{class:"lede","data-rv":""},sec.text));
    const items=(sec.items||[]).filter(x=>x&&!x.hidden), keys=["itemType","packageType","price"], names=sec.filters||[], sel={};
    const setCount=n=>count.innerHTML=`<b>${n}</b> ${ui("items")}`; setCount(items.length);
    if (!items.length){ w.append(h("p",{class:"lede cat-empty","data-rv":"",text:ui("Items are on the way.")})); return h("section",{class:"sec catalog"},w); }
    const bar=h("div",{class:"cat-filters","data-rv":""});
    keys.forEach((k,i)=>{ const vals=[...new Set(items.map(x=>x[k]).filter(Boolean))]; if (!vals.length||!names[i]) return;
      const s=h("select",{"aria-label":names[i]},h("option",{value:"",text:names[i]+" · "+ui("All")}),...vals.map(v=>h("option",{value:v,text:v}))); s.addEventListener("change",()=>{ sel[k]=s.value; apply(); }); bar.append(s); });
    if (bar.children.length) w.append(bar);
    const grid=h("div",{class:"grid-cards"}), quoteId=((page&&page.sections)||[]).find(x=>x.type==="quote"&&!x.hidden);
    const cards=items.map(it=>{ const c=h("div",{class:"card cat-card","data-rv":""},mediaBox(cfg,it.media,{ratio:4/3,res:800}),captionEl(it.hideSub?[]:[it.itemType,it.packageType,it.price].filter(Boolean)),h("h3",{class:"h3",text:it.title||""}),it.text?richText("p",{},it.text):null);
      c._it=it; if (quoteId) c.append(h("button",{class:"arrow-link",type:"button",html:esc(ui("Request a quote for this item"))+ARROW_SVG,onclick:()=>{ dispatchEvent(new CustomEvent("dorma:quote",{detail:{section:quoteId.id,text:it.title}})); jumpTo(quoteId.anchor||quoteId.id); }}));
      grid.append(c); return c; });
    const apply=()=>{ const show=cards.filter(c=>keys.every(k=>!sel[k]||c._it[k]===sel[k])); setCount(show.length);
      gsap.to(cards,{autoAlpha:0,y:10,duration:.2,ease:"power2.in",onComplete(){ cards.forEach(c=>c.hidden=!show.includes(c)); gsap.fromTo(show,{autoAlpha:0,y:20},{autoAlpha:1,y:0,duration:.55,ease:"power3.out",stagger:.05}); }}); };
    w.append(grid); return h("section",{class:"sec catalog"},w);
  },
  /* Call to action: heading, an optional line and a button with its own size, style and animation (extras.js). */
  cta(cfg,sec){ return ctaSection(cfg,sec); },
  /* Photo only: one picture with a mask, opacity and filters. Logo: the logo at any size with an animation. */
  photo(cfg,sec){ return photoSection(cfg,sec); },
  video(cfg,sec){ return videoSection(cfg,sec,{preview:Site.preview}); },
  services(cfg,sec){ return servicesSection(cfg,sec); },
  logo(cfg,sec){ return logoSection(cfg,sec); },
  /* Reusable block types: photo grid, cards, image and text, questions, team, logo wall, steps (blocksite.js) */
  ...BLOCK_SECTIONS,
  /* Shop: products with filters and a wish list, and the product pop-up (shopsite.js) */
  ...SHOP_SECTIONS,
  ...SG_SECTIONS,
  /* Tabs, Before and after, Moving strip, Tile grid (moresections.js) */
  ...MORE_SECTIONS,
  /* 3D slider (Swiper), Lottie animation, 3D hero (OGL): their libraries load only on pages that use them */
  slider3d(cfg,sec){ return slider3dSection(cfg,sec,{posts:visiblePosts(cfg),dispose:f=>Site.disposers.push(f),preview:Site.preview}); },
  turn3d(cfg,sec){ return turn3dSection(cfg,sec,{dispose:f=>Site.disposers.push(f)}); },
  lottie(cfg,sec){ return lottieSection(cfg,sec,{h,eyebrowEl,emphasize,buttonEl,mediaItem,mediaUrl,plain}); },
  hero3d(cfg,sec){ return hero3dSection(cfg,sec,{dispose:f=>Site.disposers.push(f)}); },
  /* Free layout: boxes anywhere on a grid, per screen size (freelayoutsite.js) */
  freeLayout(cfg,sec){ return freeLayoutSection(cfg,sec,{dispose:f=>Site.disposers.push(f)}); },
  brief:briefSection,
  planner:plannerSection,
  finder:finderSection,
  branches(cfg,sec){ return branchesSection(cfg,sec,{preview:Site.preview}); },
  /* On the table look: choices, doors, photos to move, conversation, piled cards, chat contact… (tablesite.js) */
  ...Object.fromEntries(MODEL_SECTIONS.map(t=>[t,(cfg,sec,page)=>modelSection(cfg,sec,{page,dispose:f=>Site.disposers.push(f)})])),
  ...TABLE_SECTIONS, ...PRESS_SECTIONS, ...STREET_SECTIONS, ...SCREEN_SECTIONS, ...Object.fromEntries(Object.entries(SHOW_SECTIONS).map(([t,draw])=>[t,(cfg,sec,page)=>draw(cfg,sec,page,{dispose:f=>Site.disposers.push(f)})])), ...WALL_SECTIONS, ...COVER_SECTIONS, ...MOTION_SECTIONS, ...Object.fromEntries(Object.entries({...VIDEO_SHOW, ...PRINT_EFFECTS, ...ART_EFFECTS, ...SCENES, ...STORIES}).map(([t,draw])=>[t,(cfg,sec,page)=>draw(cfg,sec,page,{preview:Site.preview})])), styleSlides,
  tableContact(cfg,sec,page){ return tableContact(cfg,sec,{form:()=>shortForm(cfg,sec,page)}); },
  pressContact(cfg,sec,page){ return pressContact(cfg,sec,{form:()=>shortForm(cfg,sec,page)}); },
  streetContact(cfg,sec,page){ return streetContact(cfg,sec,{form:()=>shortForm(cfg,sec,page)}); },
  screenContact(cfg,sec,page){ return screenContact(cfg,sec,{form:()=>shortForm(cfg,sec,page)}); },
  showContact(cfg,sec,page){ return showContact(cfg,sec,{form:()=>shortForm(cfg,sec,page)}); },
  wallContact(cfg,sec,page){ return wallContact(cfg,sec,{form:()=>shortForm(cfg,sec,page)}); },
  coverContact(cfg,sec,page){ return coverContact(cfg,sec,{form:()=>shortForm(cfg,sec,page)}); },
  printForms:printFormsSection,
  /* You may also like + Materials and finishes explorer (relatedsite.js) */
  siteSearch(cfg,sec,page){ return siteSearchSection(cfg,sec,page,{posts:visiblePosts(cfg),preview:Site.preview}); },
  related(cfg,sec,page){ return relatedSection(cfg,sec,page,{posts:visiblePosts(cfg),preview:Site.preview}); },
  materials:materialsSection,
  checklist:checklistSection, // services to tick, then an enquiry (checklistsite.js)
  specs:specsSection,
  /* Look closer at a photo: points to tap, magnifying glass (photodetailsite.js) */
  hotspots:hotspotsSection, magnifier:magnifierSection, scratch:scratchSection,
  /* The four website openings (openingsite.js) */
  infiniteCanvas:canvasSection, bigType:bigTypeSection, tunnel:tunnelSection, glassNav:glassSection,
  bundles:bundlesSection,
  /* Paper sizes guide: to-scale drawing of A4, A5, A3… (papersizesite.js) */
  paperSizes:paperSizesSection,
  /* Spotlight pages → the cover (spotsite.js) */
  spotCover
};
function fmtNum(v,dec,year){ v=+v||0; dec=+dec||0; return dec?v.toFixed(dec):year?String(Math.round(v)):Math.round(v).toLocaleString("en-US"); }

/** Plays a section's pieces at their timing (seconds from when the section comes into view). */
function playSequence(cfg,sec,seq,ST){
  const parts=seq.parts.filter(p=>p[1]);
  if (reduce) return;
  const node=(k,el)=>k==="flow"?el.el:el;
  const run=()=>parts.forEach(([k,el,def])=>{ const at=cue(seq.timing,k,def);
    if (k==="flow"){ gsap.set(el.el,{autoAlpha:1}); el.play(0,at); }
    else gsap.fromTo(el,{y:24,autoAlpha:0},{y:0,autoAlpha:1,duration:1,ease:ease(cfg),delay:at}); });
  parts.forEach(([k,el])=>gsap.set(node(k,el),{autoAlpha:0}));
  if (!ST || sec.getBoundingClientRect().top<innerHeight*.9){ run(); return; }
  ST.create({trigger:sec,start:"top 85%",once:true,onEnter:run});
}
/* Pictures on this page as schema.org ImageObject / VideoObject (names, captions, descriptions from Library › SEO). */
function pictureData(cfg){
  let el=document.getElementById("media-ld");
  const list=mediaJsonLd(cfg,[...SHOWN],m=>{ const u=mediaUrl(m); try { return u?new URL(u,location.href).href:""; } catch { return ""; } });
  if (!list.length){ if (el) el.remove(); return; }
  if (!el){ el=document.createElement("script"); el.type="application/ld+json"; el.id="media-ld"; document.head.append(el); }
  el.textContent=JSON.stringify({"@context":"https://schema.org","@graph":list}).replace(/</g,"\\u003c");
}
/* Questions and answers on this page as schema.org FAQPage, for rich results in search (Questions section → "Tell search engines…"). */
function faqData(page){
  let el=document.getElementById("faq-ld"); const ld=faqJsonLd((page.sections||[]).filter(s=>!s.hidden));
  if (!ld){ if (el) el.remove(); return; }
  if (!el){ el=document.createElement("script"); el.type="application/ld+json"; el.id="faq-ld"; document.head.append(el); }
  el.textContent=JSON.stringify(ld).replace(/</g,"\\u003c");
}
function afterRender(cfg,page){
  const main=$("#main"); if (!main) return;
  pictureData(cfg);
  faqData(page);
  try { shopData(cfg,page,id=>{ const m=id&&(cfg.media||[]).find(x=>x&&x.id===id); const u=m&&m.kind==="image"?mediaUrl(m):""; try { return u?new URL(u,location.href).href:""; } catch { return ""; } }); wishMount(cfg,page); } catch(e){ console.error("shop",e); }
  $$("section",main).forEach(s=>{ if (s._after) s._after(); });
  $$("section",main).forEach(s=>{ if (s._fx) s._fx(); });
  $$("section",main).forEach(s=>{ if (s._motion) s._motion(); });
  const M=cfg.motion, ST=ScrollTrigger;
  // scroll reveals: only for things below the first screen, so the page is complete at rest
  if (!reduce && M.scrollReveal!=="none" && ST) $$("[data-rv]",main).forEach(el=>{
    if (el.getBoundingClientRect().top<innerHeight*.9) return;
    gsap.set(el,M.scrollReveal==="fade"?{autoAlpha:0}:{y:36,autoAlpha:0});
    ST.create({trigger:el,start:"top 90%",once:true,onEnter:()=>gsap.to(el,{y:0,autoAlpha:1,duration:1,ease:ease(cfg)})});
  });
  if (!reduce && M.kenBurns && ST) $$(".kb-scrub > canvas,.kb-scrub > img,.kb-scrub > video",main).forEach(n=>gsap.fromTo(n,{scale:1.2},{scale:1,ease:"none",scrollTrigger:{trigger:n.parentNode,start:"top bottom",end:"bottom top",scrub:true}}));
  $$("section",main).forEach(s=>{ if (s._seq) playSequence(cfg,s,s._seq,ST); });
  try { Site.disposers.push(paragraphsIn(cfg,main,ST,{reduce})); } catch(e){ console.error("paragraphs",e); } // Design → Motion → Paragraphs arrive (textsplit.js)
  $$("section",main).forEach(s=>{ if (s._flow && ST){ const fl=s._flow; if (s.getBoundingClientRect().top<innerHeight*.9) fl.play(.2); else { gsap.set(fl.el,{autoAlpha:0}); ST.create({trigger:fl.el,start:"top 92%",once:true,onEnter:()=>{ gsap.set(fl.el,{autoAlpha:1}); fl.play(0); }}); } } });
  $$(".count",main).forEach(el=>{ if (reduce || !M.counters || !ST) return; const to=+el.dataset.to, dec=+el.dataset.dec, yr=!!el.dataset.year;
    ST.create({trigger:el,start:"top 92%",once:true,onEnter:()=>{ const o={v:yr?Math.max(0,to-25):0}; gsap.to(o,{v:to,duration:1.8,ease:"expo.out",onUpdate:()=>el.textContent=fmtNum(o.v,dec,yr)}); }}); });
  $$(".meter i",main).forEach(el=>{ if (reduce||!ST) return; ST.create({trigger:el,start:"top 95%",once:true,onEnter:()=>gsap.fromTo(el,{scaleX:0},{scaleX:1,duration:1.6,ease:"expo.out"})}); });
  $$(".track",main).forEach(t=>{ if (reduce) return; gsap.fromTo(t,{xPercent:t._dir<0?0:-50},{xPercent:t._dir<0?-50:0,duration:36,ease:"none",repeat:-1}); });
  if (page.layout==="console" && ST) $$(".rail a[data-sec]").forEach((a,i)=>{ const s=$("#sec-"+a.dataset.sec); if (!s) return; if (i===0) a.classList.add("on");
    ST.create({trigger:s,start:"top 45%",end:"bottom 45%",onToggle:self=>{ if (self.isActive){ $$(".rail a.on").forEach(x=>x.classList.remove("on")); a.classList.add("on"); } }}); });
  if (ST) ST.refresh();
  try { mountSubs(cfg,main); } catch(e){ console.error("subtitles",e); } // Library video → Subtitles from speech (subsite.js)
  try { pageLabels(cfg,page,main,{preview:Site.preview,faults:Site.faults}); } catch(e){ console.error("name labels",e); } // signed-in editors who switched on name labels
  arrive();
}

/* ================= MODALS ================= */
/* ---------- blog routes: #post/<slug> ---------- */
/* the full page preview shows every post; visitors see published posts whose time has come (and not passed: schedule.js). */
function visiblePosts(cfg){ return (cfg.posts||[]).filter(p=>p&&(Site.preview||postLive(p))).slice().sort(byNewest); }
/** The Blog posts section of the news page (the one a visitor goes back to), for its article settings. */
function blogSection(cfg){ const pg=(cfg.pages||[]).find(p=>p.id===blogHome(cfg)); return pg?pg.sections.find(s=>s.type==="blog"&&!s.hidden&&styleKind(s)!=="slider")||pg.sections.find(s=>s.type==="blog"):null; }
/** Where a slider's "See all" goes: the page with a full Blog posts list (not this one). */
function newsPage(cfg,here){ const pg=(cfg.pages||[]).find(p=>p!==here&&p.sections.some(s=>s.type==="blog"&&!s.hidden&&styleKind(s)!=="slider")); return pg?pg.id:""; }
/** The category buttons above a news page: they narrow its category rows. */
function magazineFilter(cfg,box){
  const rows=[...box.querySelectorAll(".nw-group")], cats=rows.map(r=>r.dataset.cat).filter(c=>c&&c!=="*");
  if (cats.length<2) return null;
  const labels=[ui("All"),...cats.map(c=>categoryLabel(cfg,c)||c)];
  const fake={id:"_nf",name:"Filter",separator:"dots3",size:"s",anim:{mode:"items",preset:"rise",duration:.6,stagger:.05,delay:0},items:labels.map((t,i)=>({id:"c"+i,kind:i?"text":"button",label:t,showIndex:false,action:A()}))};
  const fc=renderFlow({...cfg,flows:[fake]},"_nf",{onItem:i=>{ fc.setActive(i,{fill:true}); const show=rows.filter(r=>i===0||r.dataset.cat===cats[i-1]);
    gsap.to(rows,{autoAlpha:0,y:10,duration:.25,ease:"power2.in",onComplete(){ rows.forEach(r=>r.hidden=!show.includes(r)); gsap.fromTo(show,{autoAlpha:0,y:20},{autoAlpha:1,y:0,duration:.6,ease:"power3.out",stagger:.08}); }}); }});
  fc.setActive(0,{fill:true}); fc.el.style.marginTop="40px"; return fc.el;
}
function blogHome(cfg){ const has=f=>(cfg.pages||[]).find(p=>p.sections.some(s=>s.type==="blog"&&f(s))); const pg=has(s=>!s.hidden&&styleKind(s)!=="slider")||has(()=>true); return pg?pg.id:(cfg.site.homePage||"home"); }
function postPage(cfg,pageId){
  const m=/^post\/(.+)$/.exec(pageId||""); if (!m) return null;
  let slug=m[1]; try { slug=decodeURIComponent(slug); } catch(e){}
  const p=visiblePosts(cfg).find(x=>(x.slug||x.id)===slug);
  if (!p) return { id:"post-missing", title:ui("Post not found"), nav:false, layout:"cinematic", sections:[
    { id:"pm", type:"hero", num:"", eyebrow:ui("Blog"), title:ui("This post isn't available"), lede:ui("It may have been moved or unpublished."), media:"", height:"compact", flowId:"" },
    { id:"pm2", type:"cta", title:ui("Browse the other posts"), button:{ label:ui("All posts"), action:A("page",blogHome(cfg)) } } ] };
  return { id:"post/"+slug, title:p.title, nav:false, layout:"cinematic", isPost:true, postId:p.id, sections:[
    { id:"ph", type:"hero", num:fmtDate(p.date), eyebrow:[categoryLabel(cfg,p.category),p.author].filter(Boolean).join(" · "), title:p.title||"", lede:p.excerpt||"", media:p.cover||"", height:"tall", flowId:"" },
    { id:"pb", type:"article", num:"", eyebrow:"", title:"", body:p.body||"", post:p } ] };
}
const MS={ open:false, tl:null, tweens:[], seq:[], idx:0, opener:null, cfg:null };
const modalIsOpen=()=>MS.open;
function openModal(cfg,id,ctx={}){
  cfg=takeInside(localize(pinBranches(withInside(expandBlocks(cfg))))); NUM.on=cfg.site.showNumbers===true;
  const md=(cfg.modals||[]).find(m=>m.id===id); if (!md) return;
  MS.cfg=cfg; MS.opener=document.activeElement;
  MS.seq = ctx.flow ? ctx.flow.items.filter(it=>it.action&&it.action.type==="modal"&&(cfg.modals||[]).some(m=>m.id===it.action.target)).map(it=>it.action.target) : [id];
  if (!MS.seq.includes(id)) MS.seq=[id];
  MS.idx=MS.seq.indexOf(id);
  const root=$("#modalRoot");
  if (!MS.open){
    root.textContent="";
    const panel=h("div",{class:"panel",role:"dialog","aria-modal":"true"});
    const scrim=h("div",{class:"scrim",onclick:()=>closeModal()});
    root.append(h("div",{class:"modal"},scrim,panel));
    MS.open=true; Site.pauseHero&&Site.pauseHero();
    fillModal(md,panel);
    animateModalIn(cfg,panel,scrim);
    if (ctx.section) MS.tl.add(()=>jumpTo(ctx.section,{root:panel,scroller:panel}),"+=0.05");
  } else { const panel=$(".panel",root); fillModal(md,panel); if (ctx.section) setTimeout(()=>jumpTo(ctx.section,{root:panel,scroller:panel}),reduce?0:350); }
}
function fillModal(md,panel){
  if (md.hideEyebrows||siteEyebrowsHidden(MS.cfg)) md={...md,kicker:""}; // Modals → a modal → "Hide all eyebrows in this modal" (the words stay saved)
  const cfg=MS.cfg; MS.md=md; panel.dataset.modal=md.id; MS.tweens.forEach(t=>t.kill()); MS.tweens=[];
  const LK=modalLook(cfg,md); MS.look=LK;
  panel.className="panel t"+md.type+(LK.corners===false?" no-corners":"")+(LK.scan===false?" no-scan":""); panel.textContent=""; panel.setAttribute("aria-label",(md.kicker?md.kicker+": ":"")+(md.title||""));
  panel.style.cssText=""; if (md.look&&md.look.custom){ const n=x=>x===""||x==null||isNaN(+x)?null:+x;
    if (n(md.look.width)!=null) panel.style.setProperty("--md-w",Math.max(420,Math.min(1600,n(md.look.width)))+"px");
    if (hexOk(md.look.bg)) panel.style.setProperty("--md-bg",rgba(md.look.bg,Math.max(0,Math.min(1,n(md.look.bgAlpha)??.88))));
    if (n(md.look.titleSize)!=null) panel.style.setProperty("--md-ts",String(n(md.look.titleSize))); }
  { const mt=modalText(md); if (mt) loadFonts(applyTextVars(panel,mt)); else panel.classList.remove("sub-c","tx-c"); } // Modals → Look: text and icon colours, sizes, fonts
  panel.append(h("span",{class:"scan"}),...["a","b","c","d"].map(c=>h("span",{class:"corner "+c})));
  const multi=MS.seq.length>1;
  /* The Dorma logo in every modal header (Design → Header, logo and menus → Logo → Modal header); a modal can switch it off for itself */
  const mlp=((cfg.site.logos||{}).places||{}).modal, mLogo=(!mlp||mlp.show!==false)&&!md.hideLogo?logoNode(cfg,"modal",skinOf()!=="table"&&skinLogo()?skinLogo():siteMode(cfg)==="light"?"light":"dark",{alt:cfg.site.brand||"",cls:"m-logo"}):null;
  panel.append(h("header",{class:"m-head","data-anim":""},h("span",{class:"m-brand"},mLogo,h("span",{html:multi&&NUM.on?`${ui("Step")} <b>${pad(MS.idx+1)}</b> / ${pad(MS.seq.length)}`:`<b>${esc(md.kicker||"")}</b>`})),
    h("span",{class:"m-kind",text:ui(["","Media","Gallery","Flow","Services"][md.type]||"")}),
    h("button",{class:"m-close",type:"button","aria-label":ui("Close"),html:'<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg>',onclick:()=>closeModal()})));
  /* Breadcrumbs: Home › the page › this modal (Pages and content → Site basics → Breadcrumbs; a modal can hide them) */
  { const cn=crumbsNav(cfg,crumbTrail(cfg,Site.page||{id:cfg.site.homePage},{modal:md,blogHome:blogHome(cfg),homeWord:ui("Home")}),{cls:"m-crumbs",onPage:(id,e)=>{ e.preventDefault(); const here=Site.page&&Site.page.id===id; closeModal(); if (!here) setTimeout(()=>{ location.hash=id; },reduce?0:400); }});
    if (cn){ cn.dataset.anim=""; panel.append(cn); } }
  const body=h("div",{class:"m-body"});
  const head=[md.kicker?h("p",{class:"eyebrow","data-anim":"","data-part":"eyebrow",text:md.kicker}):null,h("h2",{class:"m-title","data-anim":"","data-part":"title",text:md.title||""})];
  const text=md.text?richText("p",{class:"lede","data-anim":"","data-part":"text"},md.text):null;
  const more=md.more&&md.more.label&&!modalMoreHidden(cfg)?h("button",{class:"more","data-anim":"","data-part":"more",type:"button",style:"margin-top:6px",html:waIcon(cfg,md.more.action)+esc(md.more.label)+ARROW_SVG,onclick:()=>{ const a=md.more.action; closeModal(); setTimeout(()=>runAction(cfg,a),reduce?0:500); }}):null;
  const media=md.media||[];
  if (md.type===5){
    // Sections: any page sections stacked inside the modal, each with its own label for buttons that travel to it
    const intro=h("div",{class:"m-main m-intro5"},...head.filter(Boolean),text); if (md.kicker||md.title||md.text) body.append(intro);
    modalSections(cfg,md,body);
    if (more) body.append(more);
    MS.subflow=null;
  } else if (md.type===2){
    body.append(h("div",{class:"m-intro"},h("div",{class:"m-main"},head),h("div",{class:"m-main"},text,more)));
    const g=h("div",{class:"m-gallery"});
    media.slice(0,3).forEach((mid,k)=>g.append(modalFigure(cfg,mid,[pn(k+1),(md.caption||[])[k]].filter(Boolean),{ratio:.8,res:640,badge:pad(k+1)})));
    body.append(g);
  } else {
    const cols=md.type===4&&md.servicesLayout==="columns";
    const fig=cols?null:modalFigure(cfg,media[0],md.caption,{ratio:1.6,res:1280,badge:pad(MS.idx+1)});
    const main=h("div",{class:"m-main"},...head,text);
    if (md.type===3 && md.flowId){
      const det=h("div",{class:"detail","data-anim":"","data-part":"detail","aria-live":"polite"});
      const fl=renderFlow(cfg,md.flowId,{onItem:(i,it)=>{ show(i,true); if (it.action&&it.action.type!=="none"&&it.action.type!=="modal") runAction(cfg,it.action); }});
      const show=(i,anim)=>{ fl.setActive(i,{fill:true}); const it=fl.flow.items[i]; det.innerHTML=`<small class="mono">${NUM.on?`<b>${pad(i+1)}</b> / ${pad(fl.flow.items.length)} · `:""}${esc(it.label)}</small><p>${esc(it.detail||"")}</p>`;
        if (anim && !reduce) gsap.fromTo(det,{autoAlpha:0,y:8},{autoAlpha:1,y:0,duration:.45,ease:"power3.out"}); };
      if (fl){ fl.el.dataset.anim=""; fl.el.dataset.part="flow"; main.append(fl.el,det); show(0,false); MS.subflow=fl; }
    } else MS.subflow=null;
    if (md.type===4){
      // Service list: each service (or category) has a brief and a link that closes the modal and opens its page.
      // A service can also carry a picture under its title and a list of services under it, each a link of its own.
      // "Columns" puts the categories side by side, each with its picture, instead of a list beside the modal's picture.
      const go=a=>a&&a.type&&a.type!=="none"?()=>{ closeModal(); setTimeout(()=>runAction(cfg,a),reduce?0:500); }:null;
      const ul=h("ul",{class:"m-services"+(cols?" m-svc-cols":"")});
      const svs=(md.services||[]).filter(sv=>sv&&!sv.hidden);
      if (cols) ul.style.setProperty("--svc-n",String(Math.max(1,Math.min(4,svs.length))));
      svs.forEach((sv,i)=>{ const L=sv.link||{}, open=go(L.action);
        const title=open?h("button",{class:"svc-link",type:"button",text:sv.title||"",onclick:open}):(sv.title||"");
        const img=sv.image&&!sv.imageHidden?mediaBox(cfg,sv.image,{ratio:16/10,res:900,cls:"svc-img"}):null;
        if (img&&open){ img.classList.add("svc-img-go"); img.setAttribute("role","link"); img.tabIndex=-1; img.addEventListener("click",open); }
        const subs=(sv.subs||[]).filter(x=>x&&!x.hidden&&(x.title||"")!=="");
        const subList=subs.length?h("ul",{class:"svc-subs"},...subs.map(x=>{ const o=go(x.action);
          return h("li",{},o?h("button",{class:"arrow-link",type:"button",html:waIcon(cfg,x.action)+esc(x.title)+ARROW_SVG,onclick:o}):h("span",{text:x.title})); })):null;
        ul.append(h("li",{"data-anim":"","data-label":labelKey(sv.anchor||sv.title)},NUM.on?h("span",{class:"mono",text:pad(i+1)}):null,h("div",{},h("h3",{class:"h3"},title),img,sv.text?richText("p",{},sv.text):null,subList,
          open&&L.label?h("button",{class:"arrow-link",type:"button",html:waIcon(cfg,L.action)+esc(L.label)+ARROW_SVG,onclick:open}):null))); });
      (cols?body:main).append(ul);
      itemTextVars(ul,itemTextLook(decoForScale(cfg,decoFor(cfg)),md)); ul.classList.add("it-look");
      $$(":scope > li .h3",ul).forEach((hd,i)=>{ const spec=iconSpec(cfg,svs[i],md,true); if (spec) iconHolder(hd).set(spec); });
      if (cols){ panel.classList.add("svc-cols"); if (more) main.append(more); body.prepend(main); }
    }
    if (!cols){ if (more) main.append(more);
    if (md.type===3||md.type===4){ body.append(main,fig); } else body.append(fig,main); }
  }
  panel.append(body);
  /* the pop-up's title icon (a service's icon, Pages and content → Services) */
  if (md.titleIcon){ const t=$(".m-title",body), spec=t&&iconSpec(cfg,{headIcon:md.titleIcon,headIconColor:md.titleIconColor}); if (spec) iconHolder(t).set(spec); }
  /* Types 1 to 4 can also carry sections built from the same blocks as pages: they show below the modal's own content */
  if (md.type!==5){ const extra=h("div",{class:"m-body m-extra"}); modalSections(cfg,md,extra); if (extra.childElementCount) panel.append(extra); }
  if (multi){
    const track=h("div",{class:"m-track","aria-hidden":"true"}); MS.seq.forEach((_,k)=>track.append(h("i",{class:k<=MS.idx?"on":""})));
    panel.append(h("footer",{class:"m-foot","data-anim":""},
      h("button",{class:"m-nav",type:"button","aria-label":ui("Previous"),html:'<svg viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"/></svg><span class="lbl">'+esc(ui("Previous"))+'</span>',onclick:()=>stepModal(-1)}),track,
      h("button",{class:"m-nav",type:"button","aria-label":ui("Next"),html:'<span class="lbl">'+esc(ui("Next"))+'</span><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg>',onclick:()=>stepModal(1)})));
  }
  try { modalLabels(cfg,md,panel,{preview:Site.preview,faults:Site.faults}); } catch(e){ console.error("name labels",e); }
  setTimeout(()=>{ const c=$(".m-close",panel); c&&c.focus({preventScroll:true}); },reduce?30:700);
}
/** A modal's own sections (any page section or block), stacked in order. */
function modalSections(cfg,md,into){
  (Array.isArray(md.sections)?md.sections:[]).filter(x=>x&&!x.hidden&&x.type!=="heroCarousel"&&(!x.previewOnly||Site.preview)).forEach(x=>{ const el=buildSection(cfg,x,{id:"modal-"+md.id,sections:md.sections,hideEyebrows:!!md.hideEyebrows}); if (el){ el.classList.add("m-sec"); into.append(el); } });
}
function modalFigure(cfg,mid,caption,{ratio,res,badge}){
  const fig=h("figure",{class:"m-fig","data-anim":"","data-part":"media"});
  const box=mediaBox(cfg,mid,{ratio,res,badge,cls:"m-media"}); { const cap=captionFor(cfg,mid,caption); fig.append(box); if (cap) fig.append(cap); }
  const n=box.firstElementChild;
  if (n && isMoving(cfg,mid)){
    const PLAY='<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>', PAUSE='<svg viewBox="0 0 16 16"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg>';
    const btn=h("button",{class:"play",type:"button","aria-label":ui("Pause video"),html:PAUSE}), bar=h("span",{class:"vbar"},h("i"));
    box.append(btn,bar);
    let playing=!reduce;
    if (n.tagName==="VIDEO"){ const upd=()=>{ if (n.duration) gsap.set($("i",bar),{scaleX:n.currentTime/n.duration}); }; n.addEventListener("timeupdate",upd); }
    else { const kb=gsap.fromTo(n,{scale:1},{scale:1.14,xPercent:-2,duration:6,ease:"sine.inOut",repeat:-1,yoyo:true}), pb=gsap.fromTo($("i",bar),{scaleX:0},{scaleX:1,duration:12,ease:"none",repeat:-1}); MS.tweens.push(kb,pb); if (reduce){ kb.pause(); pb.pause(); } n._ctl=[kb,pb]; }
    if (!playing) btn.innerHTML=PLAY;
    btn.addEventListener("click",()=>{ playing=!playing; btn.innerHTML=playing?PAUSE:PLAY; btn.setAttribute("aria-label",playing?ui("Pause video"):ui("Play video"));
      if (n.tagName==="VIDEO") playing?n.play():n.pause(); else n._ctl.forEach(t=>t.paused(!playing)); });
  }
  return fig;
}
function animateModalIn(cfg,panel,scrim){
  const items=$$("[data-anim]",panel), style=(MS.md&&MS.md.anim&&MS.md.anim.open)||cfg.motion.modalOpen||"line", LK=MS.look||{};
  MS.tl&&MS.tl.kill(); const tl=MS.tl=gsap.timeline();
  if (reduce){ tl.fromTo([scrim,panel],{autoAlpha:0},{autoAlpha:1,duration:.3}); return; }
  const n=(v,d)=>v===""||v==null||isNaN(+v)?d:+v, dim=Math.max(0,Math.min(1,n(LK.dim,.3))), blur=Math.max(0,Math.min(20,n(LK.blur,4)));
  const app=$("#app"); tl.to(app,{autoAlpha:dim,filter:`blur(${blur}px)`,duration:.8,ease:"power3.out"},0).fromTo(scrim,{autoAlpha:0},{autoAlpha:1,duration:.6},0);
  const base=modalIn(cfg,tl,panel,style);
  /* pictures inside the modal (and in its sections) use the image reveal and shape */
  imageFx(cfg,MS.md,panel,{now:base+.1});
  try { applyPhotoLooks(cfg,MS.md,panel,{ownOnly:true}); } catch(e){ console.error("photo looks",e); }
  try { mountSubs(cfg,panel); } catch(e){ console.error("subtitles",e); }
  // Timing values count from when the modal starts opening; the defaults keep the original stagger.
  const shift=base-.75, T=MS.md&&MS.md.timing;
  items.forEach((el,i)=>{ const k=el.dataset.part, at=k?cue(T,k,null):null;
    tl.fromTo(el,{y:18,autoAlpha:0},{y:0,autoAlpha:1,duration:.7,ease:"power3.out"},at==null?base+i*.06:Math.max(0,at+shift)); });
  if (MS.subflow){ const at=cue(T,"flow",null); tl.add(()=>MS.subflow.play(0),at==null?base+.25:Math.max(0,at+shift)); }
}
function stepModal(dir){
  if (MS.seq.length<2) return;
  MS.idx=(MS.idx+dir+MS.seq.length)%MS.seq.length;
  const md=MS.cfg.modals.find(m=>m.id===MS.seq[MS.idx]), panel=$("#modalRoot .panel"); if (!md||!panel) return;
  if (reduce){ fillModal(md,panel); return; }
  gsap.to(panel,{autoAlpha:0,x:-24*dir,duration:.25,ease:"power2.in",onComplete(){ fillModal(md,panel); gsap.set(panel,{clipPath:"none"});
    gsap.fromTo(panel,{autoAlpha:0,x:24*dir},{autoAlpha:1,x:0,duration:.45,ease:"power3.out"}); gsap.fromTo($$("[data-anim]",panel),{y:12,autoAlpha:0},{y:0,autoAlpha:1,duration:.5,ease:"power3.out",stagger:.04}); if (MS.subflow) MS.subflow.play(.1); }});
}
function closeModal(instant){
  if (!MS.open) return;
  const root=$("#modalRoot"), panel=$(".panel",root), scrim=$(".scrim",root);
  const done=()=>{ MS.tweens.forEach(t=>t.kill()); root.textContent=""; MS.open=false; gsap.set("#app",{clearProps:"filter,opacity,visibility"}); Site.resumeHero&&Site.resumeHero(); if (MS.opener&&MS.opener.focus) MS.opener.focus({preventScroll:true}); };
  MS.tl&&MS.tl.kill();
  if (instant || reduce || !panel){ done(); return; }
  const cfg=MS.cfg||{motion:{}}, A=(MS.md&&MS.md.anim)||{};
  MS.tl=gsap.timeline({onComplete:done}).to($$("[data-anim]",panel),{y:-10,autoAlpha:0,duration:.3,ease:"power2.in",stagger:.02},0);
  modalOut(cfg,MS.tl,panel,A.close||cfg.motion.modalClose||"auto",A.open||cfg.motion.modalOpen||"line");
  MS.tl.to(scrim,{autoAlpha:0,duration:.45},.3).to("#app",{autoAlpha:1,filter:"blur(0px)",duration:.6,ease:"power3.out"},.35);
}
addEventListener("keydown",e=>{
  if (!MS.open) return;
  if (e.key==="Escape") closeModal();
  else if (e.key==="ArrowRight") stepModal(1);
  else if (e.key==="ArrowLeft") stepModal(-1);
  else if (e.key==="Tab"){ const p=$("#modalRoot .panel"); if (!p) return; const f=$$("button,a[href]",p); if (!f.length) return; const a=f[0], z=f[f.length-1];
    if (e.shiftKey && document.activeElement===a){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement===z){ e.preventDefault(); a.focus(); } }
});

shopHooks({ openModal, closeModal, Site });
export { visiblePosts, blogHome, postPage, Site, disposePage, onWin, renderSite, siteHeader, studioPill, buildSection, SECTIONS, fmtNum, afterRender, MS, modalIsOpen, openModal, fillModal, modalFigure, animateModalIn, stepModal, closeModal };
