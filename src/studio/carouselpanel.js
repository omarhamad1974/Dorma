/* ================= STUDIO › SOCIAL › SWIPE PICTURES =================
   A swipe post made from a flow, a slider, a blog post's headings or a section's items: a cover, one slide per step and
   an end slide, drawn at 4:5 or square. Download the slides as pictures (Instagram and Facebook carousels) or as one
   PDF (a LinkedIn document post), or save both to the Library and Social › Saved.
   Logic: carousel.js. Drawing: makerart.js drawCard, plus the slide number, dots and swipe hint drawn here. */
import { h, esc, plain } from './core';
import { Store, Social, scheduleSocialSave } from './store';
import { IC, card, toast, openPanel, mediaPicker } from './admin';
import { slidesText, PLATFORMS } from './social';
import { saveNote, withSocial, LANG_NAME } from './socialpanel';
import { LAYOUTS, LOGO_SPOTS, STYLE_LIST, styleColors, archiveItem, makerFileName, edgeMargins } from './maker';
import { drawableFor, focusOf, loadLogos, loadFontsFor, lookFrom, overlayOf, drawCard, canvasBlob } from './makerart';
import { addToLibrary, MK, choice, chips, slider, colourRow, logoOptions, download, fileBrand } from './makerpanel';
import { CAROUSEL_SIZES, PICTURE_USE, NUMBERS, normalizeCarousel, keepSwipe, putSwipe, emptySwipe, bringBackSwipe, swipeLabel, carouselSources, captionSource, slidesFor, slideNumber, slideImage, layoutFor, jpegPdf } from './carousel';
import { TEXT_X, TEXT_Y } from './maker';
import { wordsAndDay } from './wordsday';
import { linkTo, unlink } from './planlink';
import { askConfirm } from './confirmdlg';
import './maker.css';

const save = () => scheduleSocialSave();
const CC = () => { const M=MK(); if (!M.carousel||!M.carousel._ok){ M.carousel=normalizeCarousel(M.carousel); Object.defineProperty(M.carousel,"_ok",{value:true,enumerable:false}); CS.saved=""; CS.files=[]; } return M.carousel; };
const siteLangs = () => { const l=Store.draft&&Store.draft.site.languages; return l==="ar"?["ar"]:l==="both"?["en","ar"]:["en"]; };
const debounce = (fn,ms) => { let t=0; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; };
const CS = { q:"", picking:false, cache:new Map(), saved:"", files:[], want:"", open:0 };
/** Opens Swipe pictures made from this source (Make a post's "Make it a swipe post instead"). */
function openCarousel(key){ CS.want=key; openPanel("socialCarousel"); }
/** Keeps the slides that are open, so they can be brought back, and says so. */
function keep(C){ if (keepSwipe(MK(),Social.data,C,carouselSources(Store.draft).find(s=>s.key===C.source))) toast("“"+swipeLabel(C)+"” is kept: Bring back the ones before."); }
/** Opens slides saved earlier (Social › Saved work). */
function openSavedSwipe(settings,entry=null){ const C=CC(); keep(C); CS.open=0; CS.saved=""; CS.picking=false; putSwipe(C,settings); unlink(C.post); if (entry) linkTo(C.post,[entry],PLATFORMS.map(p=>p[0])); save(); openPanel("socialCarousel"); }
/** Opens a calendar entry made here, with its own caption; planning again changes that entry. */
function openSwipeEntry(e,settings){ if (Object.values((CC().post||{}).links||{}).some(l=>l.id===e.id)){ openPanel("socialCarousel"); return; } openSavedSwipe(settings,e); }
function takeWanted(C){ const key=CS.want; CS.want=""; const src=key?carouselSources(Store.draft).find(s=>s.key===key):null; if (src&&(C.source!==key||!C.slides.length)) useSource(C,src); }
/** Opens planned swipe pictures (Campaign builder) with the slides, captions, network and day it already has. */
function openPlannedCarousel(e,title){ const C=CC(), steps=Array.isArray(e.slides)?e.slides:[]; if (C.source!==e.source){
    useSource(C,{ key:e.source, label:{en:e.label||"",ar:""}, title:title||{en:e.label||"",ar:""}, summary:{en:"",ar:""}, image:e.image||"", link:"", steps:steps.map(s=>({ title:s.title||{}, text:s.text||{}, image:s.image||"" })) });
    linkTo(C.post,[e],PLATFORMS.map(p=>p[0])); save(); }
  openPanel("socialCarousel"); }
function useSource(C,src){ CS.open=0; if (C.source!==src.key){ keep(C); C.post={ captions:{}, nets:(C.post||{}).nets||{}, date:"", time:"" }; unlink(C.post); } C.source=src.key; C.name=src.label.en||src.label.ar||""; C.slides=slidesFor(Social.data,src,{cover:C.cover,end:C.end}); CS.saved=""; save(); }

/** Draws one slide at full size. */
function drawSlide(g,W,H,C,slides,i,look,img,f,D,lang){
  const s=slides[i], rtl=lang==="ar", num=slideNumber(C,slides,i,lang), id=slideImage(C,slides,i);
  const swipe=s.role==="cover"&&slides.length>1?(C.swipe[lang]||"").trim():"";
  drawCard(g,W,H,{ layout:layoutFor(C,s.role), img, fx:f.fx, fy:f.fy, overlay:overlayOf(D,id,C.overlays), eyebrow:num, title:(s.title[lang]||"").trim(), text:(s.text[lang]||"").trim(), cta:"", rtl, logoSpot:C.logoSpot, foot:swipe?Math.min(W,H)*.09:0 },look);
  const m=Math.min(W,H), edge=edgeMargins(W,H,look.edgeSpace);
  /* dots: one per slide, this one long */
  if (C.dots&&slides.length>1){ const d=m*.012, gap=d*1.4, long=d*3.2, total=(slides.length-1)*(d+gap)+long, y=H-m*.045;
    let x=(W-total)/2; g.save(); g.fillStyle="rgba(3,7,18,.35)"; const pad=d*1.2; roundRectPath(g,x-pad,y-d/2-pad*.6,total+pad*2,d+pad*1.2,(d+pad*1.2)/2); g.fill();
    const order=rtl?slides.map((_,k)=>slides.length-1-k):slides.map((_,k)=>k);
    order.forEach(k=>{ const w=k===i?long:d; g.fillStyle=k===i?look.accent:"rgba(255,255,255,.75)"; roundRectPath(g,x,y-d/2,w,d,d/2); g.fill(); x+=w+gap; }); g.restore(); }
  /* swipe hint on the cover */
  if (swipe){ g.save(); const fs=m*.03; g.font=`600 ${Math.round(fs)}px "${rtl?look.arabic:look.body}", system-ui, sans-serif`;
    const t=swipe+(rtl?"  ‹‹":"  ››"), tw=g.measureText(t).width, ph=fs*2, pw=tw+fs*1.6, x=rtl?edge.x:W-edge.x-pw, y=H-edge.y-ph;
    g.fillStyle=look.accent; roundRectPath(g,x,y,pw,ph,ph/2); g.fill(); g.fillStyle=look.onAccent; g.textBaseline="middle"; g.textAlign="center"; g.direction=rtl?"rtl":"ltr"; g.fillText(t,x+pw/2,y+ph/2); g.restore(); }
}
function roundRectPath(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }

/** Every slide drawn at full size, as canvases. */
async function renderAll(D,C,lang){
  const [,,W,H]=CAROUSEL_SIZES.find(s=>s[0]===C.size)||CAROUSEL_SIZES[0];
  const colors=styleColors(D,C.style,C.custom); await loadFontsFor(colors);
  const look={ ...lookFrom(colors,await loadLogos(D,C.logo,{accent:colors.accent}),C.logoSize,C.edgeSpace), textX:C.textX, textY:C.textY };
  const out=[];
  for (let i=0;i<C.slides.length;i++){
    const id=slideImage(C,C.slides,i), key=id+"@"+W+"x"+H;
    if (id&&!CS.cache.has(key)) CS.cache.set(key,drawableFor(D,id,W,H));
    const img=id?await CS.cache.get(key):null;
    const cv=document.createElement("canvas"); cv.width=W; cv.height=H;
    drawSlide(cv.getContext("2d"),W,H,C,C.slides,i,look,img,focusOf(D,id),D,lang); out.push(cv);
  }
  return { W, H, canvases:out };
}

function panelCarousel(body){
  withSocial(body,()=>{
    const D=Store.draft, C=CC(), langs=siteLangs(), sources=carouselSources(D); takeWanted(C);
    if (!langs.includes(C.lang)) C.lang=langs[0];
    body.append(h("p",{class:"adm-intro",text:"A swipe post made from a flow, a slider, a blog post's headings or a section's items: a cover, one slide per step and an end slide. Download the slides as pictures for an Instagram or Facebook swipe post, or as one PDF for a LinkedIn document post. Change any words or pictures first; the site isn't changed."}),saveNote());
    const left=h("div",{class:"mk-left"}), right=h("div",{class:"mk-right mk-posts"});
    body.append(h("div",{class:"mk-cols car-cols"},left,right));
    const draw2=debounce(()=>drawRight(),250), refresh=()=>{ CS.saved=""; draw2(); }; // changed slides are new pictures

    function drawLeft(){
      left.textContent=""; const lang=C.lang, src=sources.find(s=>s.key===C.source);
      /* 1. start from */
      const pick=h("div");
      const drawPick=()=>{ pick.textContent="";
        if (!CS.picking&&src){ pick.append(h("div",{class:"mk-row"},h("span",{class:"grow"},"From ",h("b",{text:src.label[lang]||src.label.en||src.label.ar})),
          h("button",{class:"btn sm",type:"button",text:"Update from the site",title:"Takes the slides again from the site as it is now (your changes to the slides are replaced)",onclick:()=>askConfirm({ msg:"Replace the slides with the site's words as they are now?", yesLabel:"Replace", noLabel:"Keep mine", yes:()=>{ useSource(C,src); drawLeft(); refresh(); } })}),
          h("button",{class:"btn sm",type:"button",text:"Pick something else",onclick:()=>{ CS.picking=true; drawPick(); }}))); return; }
        const q=h("input",{type:"search",placeholder:"Search flows, sliders and posts",value:CS.q,"aria-label":"Search"}), box=h("div",{class:"mk-src"});
        const fill=()=>{ box.textContent=""; const qq=CS.q.trim().toLowerCase(); let grp="";
          const found=sources.filter(s=>!qq||(s.label.en+" "+s.label.ar+" "+s.group).toLowerCase().includes(qq));
          if (!found.length) box.append(h("p",{class:"hint",text:sources.length?"Nothing matches.":"No flows, sliders or posts with headings on the site yet."}));
          found.forEach(s=>{ if (s.group!==grp){ grp=s.group; box.append(h("p",{class:"soc-grp mono",text:grp})); }
            const titles=s.steps.map(x=>x.title[lang]||x.title.en||x.title.ar).filter(Boolean);
            box.append(h("button",{class:"mk-src-row li"+(s.key===C.source?" on":""),type:"button",onclick:()=>{ useSource(C,s); CS.picking=false; drawLeft(); refresh(); }},
              h("span",{class:"mk-src-t"},h("b",{text:(s.label[lang]||s.label.en||s.label.ar)+" · "+s.steps.length}),h("small",{text:titles.slice(0,5).join(" · ")+(titles.length>5?" …":"")})))); }); };
        q.addEventListener("input",()=>{ CS.q=q.value; fill(); });
        pick.append(h("div",{class:"mk-add-bar"},q,src?h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:()=>{ CS.picking=false; drawPick(); }}):null),box); fill(); };
      drawPick();
      const last=MK().lastCarousel, again=()=>{ CS.open=0; CS.picking=false; save(); drawLeft(); refresh(); };
      const row=h("div",{class:"mk-row"},C.slides.length?h("button",{class:"btn sm primary",type:"button",html:IC.plus+"Start new swipe pictures",title:"Empties the slides and the captions. The look stays.",onclick:()=>{ keep(C); emptySwipe(C); again(); }}):null,
        last?h("button",{class:"btn sm",type:"button",text:"Bring back the ones before",title:swipeLabel(last,lang)+". The slides open now take their place.",onclick:()=>{ const n=swipeLabel(last,lang); if (!bringBackSwipe(MK(),Social.data,C,src)) return; toast("Back to “"+n+"”."); again(); }}):null);
      left.append(card("1. Start from",row.childElementCount?row:null,C.slides.length?h("p",{class:"hint",style:"margin:0",text:"These are the last ones you worked on. Picking something else, or starting new ones, keeps them, so you can bring them back."}):null,pick,h("div",{class:"fields"},
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:C.cover,onchange:e=>{ C.cover=e.target.checked; save(); }}),"Start with a cover slide")),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:C.end,onchange:e=>{ C.end=e.target.checked; save(); }}),"End with the end slide (Social settings › Swipe pictures)")),
        h("span",{class:"hint",text:"These apply the next time you pick or update. The most slides is set in Social settings › Swipe pictures."}))));
      /* 2. slides */
      const list=h("div",{class:"mk-slides"});
      C.slides.forEach((s,i)=>{
        const pic={ image:s.image };
        const open=CS.open===i;
        list.append(h("div",{class:"mk-slide"+(open?"":" shut")},
          h("div",{class:"mk-slide-head"},h("span",{class:"mk-n mono",text:String(i+1).padStart(2,"0")}),h("button",{class:"grow mk-slide-open",type:"button","aria-expanded":String(open),title:open?"Close this slide":"Open this slide",onclick:()=>{ CS.open=open?-1:i; drawLeft(); }},h("b",{text:s.role==="cover"?"Cover":s.role==="end"?"End slide":"Slide"}),h("span",{text:s.title[lang]||s.title.en||s.title.ar||""})),
            h("button",{class:"x",type:"button",title:"Earlier","aria-label":"Move earlier",disabled:i===0,text:"↑",onclick:()=>{ C.slides.splice(i-1,0,C.slides.splice(i,1)[0]); save(); drawLeft(); refresh(); }}),
            h("button",{class:"x",type:"button",title:"Later","aria-label":"Move later",disabled:i===C.slides.length-1,text:"↓",onclick:()=>{ C.slides.splice(i+1,0,C.slides.splice(i,1)[0]); save(); drawLeft(); refresh(); }}),
            h("button",{class:"x",type:"button",title:"Remove","aria-label":"Remove this slide",html:IC.x,onclick:()=>{ C.slides.splice(i,1); save(); drawLeft(); refresh(); }})),
          open?h("div",{class:"fields"},
            txt(s,"title",lang,"Title",false,refresh),
            txt(s,"text",lang,s.role==="end"?"Line under it (the site's address)":"Text",true,refresh),
            C.pictures==="none"||(C.pictures==="cover"&&s.role==="step")?null:h("div",{class:"field wide"},h("label",{text:"Picture"}),mediaPicker(pic,"image",{allowNone:true},()=>{ s.image=pic.image; save(); refresh(); drawLeft(); }),s.image?h("button",{class:"btn sm",type:"button",text:"No picture",onclick:()=>{ s.image=""; save(); drawLeft(); refresh(); }}):null)):null));
      });
      if (!C.slides.length) list.append(h("p",{class:"hint",text:"Pick a flow, slider or post above to start."}));
      left.append(card(h("span",{class:"grow"},"2. Slides"),h("span",{class:"mono",text:C.slides.length+(C.slides.length===1?" slide":" slides")}),list,
        h("div",{class:"mk-row"},h("button",{class:"btn sm",type:"button",html:IC.plus+"Add a slide",onclick:()=>{ const at=C.slides.findIndex(x=>x.role==="end"); CS.open=at<0?C.slides.length:at; C.slides.splice(CS.open,0,{ role:"step", title:{en:"",ar:""}, text:{en:"",ar:""}, image:"" }); save(); drawLeft(); refresh(); }}))));
      /* 3. look */
      left.append(card("3. Look",h("div",{class:"fields"},
        h("div",{class:"field wide"},h("label",{text:"Size"}),chips(C,"size",CAROUSEL_SIZES.map(([k,l])=>[k,l]),refresh)),
        langs.length>1?h("div",{class:"field"},h("label",{text:"Language"}),chips(C,"lang",langs.map(l=>[l,LANG_NAME[l]]),()=>{ drawLeft(); refresh(); })):null,
        choice(C,"coverLayout","Cover template",LAYOUTS,{onChange:refresh}),
        choice(C,"stepLayout","Step template",LAYOUTS,{onChange:refresh}),
        choice(C,"endLayout","End slide template",LAYOUTS,{onChange:refresh}),
        choice(C,"pictures","Pictures on the slides",PICTURE_USE,{onChange:()=>{ drawLeft(); refresh(); }}),
        choice(C,"numbers","Step numbers",NUMBERS,{onChange:refresh}),
        choice(C,"style","Colours",STYLE_LIST,{onChange:()=>{ drawLeft(); refresh(); },hint:C.style==="site"?"From Design › Colours.":""}),
        C.style==="custom"?h("div",{class:"field wide"},colourRow(C.custom,refresh)):null,
        choice(C,"textY","Words: up or down",TEXT_Y,{onChange:refresh}),
        choice(C,"textX","Words: across",TEXT_X,{onChange:refresh}),
        choice(C,"logo","Logo",logoOptions(D),{onChange:refresh}),
        choice(C,"logoSpot","Logo spot",LOGO_SPOTS,{onChange:refresh}),
        slider(C,"edgeSpace","Space around the edges (logo and words)",{min:.5,max:2,step:.1,fmt:x=>Math.round(x*100)+"%",onChange:refresh}),
        slider(C,"logoSize","Logo size",{min:.4,max:2.5,step:.1,fmt:x=>Math.round(x*100)+"%",onChange:refresh}),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:C.dots,onchange:e=>{ C.dots=e.target.checked; save(); refresh(); }}),"Dots showing where you are")),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:C.overlays,onchange:e=>{ C.overlays=e.target.checked; save(); refresh(); }}),"Use the Library's colour overlays")),
        txt(C,"swipe",lang,"Swipe hint on the cover (empty: none)",false,refresh))));
    }

    let tok=0;
    async function drawRight(){
      const my=++tok;
      if (!C.slides.length){ right.textContent=""; right.append(card("Preview",h("p",{class:"hint",text:"The slides appear here."}))); return; }
      if (!right.childElementCount) right.append(h("p",{class:"hint",role:"status",text:"Drawing…"})); // the pictures already there stay until the new ones are ready
      const R=await renderAll(D,C,C.lang); if (my!==tok) return; right.textContent="";
      const strip=h("div",{class:"car-strip"});
      R.canvases.forEach((cv,i)=>{ const k=Math.min(1,260/R.W), sm=h("canvas",{class:"car-cv",width:Math.round(R.W*k),height:Math.round(R.H*k),"aria-label":"Slide "+(i+1)});
        sm.getContext("2d").drawImage(cv,0,0,sm.width,sm.height); strip.append(h("figure",{class:"car-fig"},sm,h("figcaption",{class:"mono",text:String(i+1)}))); });
      const base=()=>makerFileName([fileBrand(),C.name||"swipe",C.lang==="ar"?"ar":"",C.size]);
      const jpgs=async()=>Promise.all(R.canvases.map(cv=>canvasBlob(cv,"image/jpeg",.9)));
      const pdfBlob=async list=>new Blob([jpegPdf(await Promise.all(list.map(async b=>({ bytes:new Uint8Array(await b.arrayBuffer()) }))),{ title:C.name||"Swipe pictures" })],{type:"application/pdf"});
      const savePics=async()=>{
        if (CS.saved&&CS.files.length) return CS.files;
        const list=await jpgs(), M=MK(), ids=[];
        for (let i=0;i<list.length;i++){ const m=await addToLibrary(new File([list[i]],base()+"-"+String(i+1).padStart(2,"0")+".jpg",{type:"image/jpeg"}),{kind:"image",label:(C.name||"Swipe pictures")+" · slide "+(i+1),category:M.categories.image});
          if (!m) return null; m.w=R.W; m.h=R.H; ids.push(m.id); }
        const pdf=await pdfBlob(list), pm=await addToLibrary(new File([pdf],base()+".pdf",{type:"application/pdf"}),{kind:"pdf",label:(C.name||"Swipe pictures")+" · PDF",category:M.categories.image});
        if (pm) pm.pages=list.length;
        M.archive.unshift(archiveItem({ kind:"carousel", name:C.name||"Swipe pictures", media:ids[0]||"", files:ids, pdf:pm?pm.id:"", net:"instagram", format:C.size, w:R.W, h:R.H, lang:C.lang, settings:JSON.parse(JSON.stringify(C)), source:C.source }));
        CS.saved="1"; CS.files=ids; save(); saveB.disabled=true; saveB.innerHTML=IC.up+"Saved ✓"; toast("Saved "+ids.length+" slides"+(pm?" and the PDF":"")+" to the Library and Social › Saved.");
        return ids;
      };
      const saveB=h("button",{class:"btn primary sm",type:"button",html:IC.up+(CS.saved?"Saved ✓":"Save pictures and PDF to the Library"),disabled:!!CS.saved});
      saveB.addEventListener("click",async()=>{ saveB.disabled=true;
        try { if (!await savePics()) saveB.disabled=false; }
        catch(e){ saveB.disabled=false; toast("Couldn't save: "+(e&&e.message||"try again")); } });
      right.append(card(h("span",{class:"grow"},"Preview"),h("span",{class:"mono",text:R.canvases.length+" slides · "+R.W+"×"+R.H}),strip,
        h("div",{class:"mk-row"},saveB,
          h("button",{class:"btn sm",type:"button",text:"Make a video from these slides",onclick:()=>import("./quickvideo").then(q=>q.videoFromCarousel(C))}),
          h("button",{class:"btn sm",type:"button",html:IC.down+"Pictures (JPG)",title:"Downloads each slide as its own picture, numbered in order, for Instagram or Facebook",onclick:async()=>{ const list=await jpgs(); list.forEach((b,i)=>setTimeout(()=>download(b,base()+"-"+String(i+1).padStart(2,"0")+".jpg"),i*350)); }}),
          h("button",{class:"btn sm",type:"button",html:IC.down+"PDF for LinkedIn",title:"All slides in one PDF: on LinkedIn, start a post and add it as a document",onclick:async()=>{ try { download(await pdfBlob(await jpgs()),base()+".pdf"); } catch(e){ toast("Couldn't make the PDF: "+(e&&e.message||"try again")); } }})),
        h("p",{class:"hint",text:"Instagram and Facebook: post the pictures together in one post (Instagram calls it a carousel, up to 20 pictures). LinkedIn: add the PDF as a document; each page becomes a slide. "})),
        wordsAndDay({ cfg:D, src:captionSource(D,C), state:C.post, langs, save,
          media:async()=>{ let ids; try { ids=await savePics(); } catch(e){ toast("Couldn't save the pictures: "+(e&&e.message||"try again")); return null; } if (!ids) return null;
            return { image:ids[0]||"", slides:Object.fromEntries(langs.map(l=>[l,slidesText(C.slides.map(s=>({ title:s.title[l]||"", text:s.text[l]||"" })).filter(s=>s.title))])) }; } }));
    }
    drawLeft(); drawRight();
  });
}
function txt(obj,key,lang,label,area,onChange){
  if (!obj[key]||typeof obj[key]!=="object") obj[key]={en:"",ar:""};
  const el=area?h("textarea",{rows:2}):h("input",{type:"text"}); el.value=obj[key][lang]||""; if (lang==="ar"){ el.dir="rtl"; el.lang="ar"; }
  el.setAttribute("aria-label",label);
  el.addEventListener("input",()=>{ obj[key][lang]=el.value; CS.saved=""; save(); onChange(); });
  return h("div",{class:"field wide"},h("label",{text:label}),el);
}

export { panelCarousel, openCarousel, openPlannedCarousel, openSavedSwipe, openSwipeEntry, renderAll };
