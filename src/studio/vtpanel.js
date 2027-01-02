/* ================= STUDIO › SOCIAL › VIDEO TEMPLATES =================
   Four steps on one screen, with the preview beside them:
   1. a ready template, 2. what the video is about (all services, one, or a few: the slides fill themselves from the
   Library categories), 3. timing and look (one seconds-per-slide for all, the scene change, a start time for each clip),
   4. one button that makes the wide and portrait files and saves them to the Library and Social › Saved.
   Each video is kept on its own in the social plan (maker.vt), never on the site. Logic: videotemplates.js. */
import { servicePick } from './servicepick';
import { OPEN } from './openstate';
import { putVideo } from './newvideo';
import { depthOr, isFolder, applySavedVoices } from './servicesource';
import { oneRow, tapRow, dockPreview } from './shortphone';
import { h } from './core';
import { Store, scheduleSocialSave } from './store';
import { IC, card, toast, openPanel, mediaPicker, mediaThumb } from './admin';
import { withSocial, LANG_NAME } from './socialpanel';
import { SECOND_PIC, TEXT_ANIMS, TEXT_X, TEXT_Y, SLIDE_ANIMS, STYLE_LIST, LIMITS, VIDEO_SIZES, normalizeVideo, videoTimeline, videoBitrate, pickVideoType, archiveItem, makerFileName } from './maker';
import { TIME_BY, isSampleSub, slideCat, swapSlide, keepPick, unkeepPick, fitTotal, setTotal,
  SCOPES, VT_SIZES, KINDS, templateOf, vtServices, generalDefault, scopeIds, normalizeVt, newProject, applyVtTemplate, fillSlides,
  setAllSeconds, SPEEDS, setSpeed, setTransition, videoForSize, projectName } from './videotemplates';
import { videoLooks } from './videolooks';
import { looksField, aimField, lowField, lowGuide } from './videofxpanel';
import { MK, modeOf, modeHint, recordModeField, buildVideo, scaledPlayer, musicCard, soundOf, clipStartField, line, chips, choice, slider, addToLibrary, download, fileBrand, fmtS } from './makerpanel';
import { drawFrame, recordVideo, smoothOk } from './makerart';
import { voiceCard } from './voicepanel';
import { askConfirm } from './confirmdlg';

const save = () => scheduleSocialSave();
const siteLangs = () => { const l=Store.draft&&Store.draft.site.languages; return l==="ar"?["ar"]:l==="both"?["en","ar"]:["en"]; };
const debounce = (fn,ms) => { let t=0; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; };
const VTS = { player:null, shape:"vertical", results:{}, busy:false, thumbs:{ sig:"", list:new Map() }, hover:0 };
const VT = () => { const M=MK(); if (!M.vt||!M.vt._ok){ M.vt=normalizeVt(M.vt); Object.defineProperty(M.vt,"_ok",{value:true,enumerable:false}); } return M.vt; };
const SIZE_SHORT = { landscape:"wide", vertical:"portrait", portrait:"4:5", square:"square" };

/** Opens Video templates on one saved video (from Social › Saved). */
function openVt(id){ const S=VT(); if (S.projects.some(p=>p.id===id)){ S.cur=id; OPEN.vt=true; } save(); openPanel("socialTemplates"); }

/** Is this video still there? Adds one made elsewhere (Campaign builder) and gives its id. */
const hasVt = id => !!id&&VT().projects.some(p=>p.id===id);
function addVt(p){ VT().projects.unshift(p); save(); return p.id; }

function panelVideoTemplates(body){
  withSocial(body,()=>{
    const D=Store.draft, S=VT(), langs=siteLangs();
    if (!S.projects.length){ const p=newProject(D,{ lang:langs[0] }); S.projects.unshift(p); S.cur=p.id; OPEN.vt=true; save(); }
    if (!OPEN.vt){ setTimeout(()=>openPanel("socialVideo")); return; } // nothing picked: the one Video screen is where videos start
    let p=S.projects.find(x=>x.id===S.cur)||S.projects[0]; S.cur=p.id;
    if (!langs.includes(p.video.lang)) p.video.lang=langs[0];

    body.append(h("p",{class:"adm-intro",text:"The quick way to a video: pick a template, pick what it's about, and the slides fill themselves with your services' names and pictures from their Library categories. Set the seconds and the scene change, then one button makes the wide and portrait files. This never changes the site or its carousels."}));

    /* ---- my videos ---- */
    const mine=h("div",{class:"vt-mine"});
    const drawMine=()=>{ mine.textContent="";
      const sel=h("select",{"aria-label":"Your template videos"});
      S.projects.forEach(x=>sel.append(h("option",{value:x.id,text:projectName(D,x),selected:x.id===p.id})));
      sel.addEventListener("change",()=>{ S.cur=sel.value; save(); openPanel("socialTemplates"); });
      mine.append(h("button",{class:"btn sm",type:"button",text:"‹ All videos",onclick:()=>openPanel("socialVideo")}),h("label",{class:"vt-mine-l",text:"Video"}),sel,
        h("button",{class:"btn sm primary",type:"button",html:IC.plus+"New video",onclick:()=>{ const n=newProject(D,{ lang:p.video.lang }); S.projects.unshift(n); S.cur=n.id; save(); openPanel("socialTemplates"); }}),
        h("button",{class:"btn sm",type:"button",text:"Duplicate",title:"A copy of this video to change",onclick:()=>{ const c=JSON.parse(JSON.stringify(p)); c.id=""; c.name=p.name?p.name+" (copy)":""; c.made=[]; c.created=new Date().toISOString();
          const n=normalizeVt({ projects:[c] }).projects[0]; S.projects.unshift(n); S.cur=n.id; save(); openPanel("socialTemplates"); }}),
        h("button",{class:"btn sm danger",type:"button",text:"Delete",onclick:()=>askConfirm({ msg:"Delete the video “"+projectName(D,p)+"” from Video templates? Files you already made stay in the Library and in Saved.", yesLabel:"Delete",
          yes:()=>{ S.projects.splice(S.projects.indexOf(p),1); S.cur=S.projects[0]?S.projects[0].id:""; OPEN.vt=false; save(); openPanel("socialTemplates"); toast("Video deleted."); } })}));
    };
    drawMine(); body.append(mine);

    const left=h("div",{class:"mk-left"}), right=h("div",{class:"mk-right"});
    body.append(h("div",{class:"mk-cols"},left,right));

    /* ---- preview ---- */
    const stage=h("div",{class:"mk-stage"}), cv=h("canvas",{class:"mk-canvas","aria-label":"Video preview"}), status=h("p",{class:"mk-status mono",role:"status"});
    const playB=h("button",{class:"btn sm primary",type:"button",text:"▶ Play"}), scrub=h("input",{type:"range",min:0,max:1,step:.01,value:0,"aria-label":"Time"}), time=h("span",{class:"mono mk-time"});
    const shapeBox=h("div",{class:"chips"}), drawShape=()=>{ shapeBox.textContent=""; [["vertical","Portrait 9:16"],["landscape","Wide 16:9"]].forEach(([k,l])=>shapeBox.append(h("button",{type:"button",class:"chip"+(VTS.shape===k?" on":""),"aria-pressed":String(VTS.shape===k),text:l,onclick:()=>{ VTS.shape=k; drawShape(); preview(); }}))); };
    drawShape();
    stage.append(cv); const guide=lowGuide(cv,()=>VTS.shape==="vertical"&&p.video.lowFree!==false); right.append(card(h("span",{class:"grow"},"Preview"),shapeBox,stage,h("div",{class:"mk-transport"},playB,scrub,time),status)); dockPreview(right,stage);
    playB.addEventListener("click",()=>{ const pl=VTS.player; if (!pl) return; stopAt=0; if (pl.playing()) pl.pause(); else pl.play(); });
    scrub.addEventListener("input",()=>{ stopAt=0; VTS.player&&VTS.player.seek(+scrub.value); });
    let tok=0, stopAt=0;
    const playScene=(a,b)=>{ const pl=VTS.player; if (!pl) return; pl.pause(); pl.seek(a); stopAt=b-.03; pl.play(); stage.scrollIntoView({block:"nearest",behavior:"smooth"}); };
    async function preview(){
      const my=++tok; guide(); status.textContent="Getting the pictures ready…";
      try {
        const v=videoForSize(p,VTS.shape), R=await buildVideo(D,v,[]); if (my!==tok) return;
        const scale=Math.min(1,720/Math.max(R.w,R.h)); cv.width=Math.round(R.w*scale); cv.height=Math.round(R.h*scale);
        if (VTS.player){ VTS.player.destroy(); VTS.player=null; }
        const notes=[], sound=await soundOf(D,v,R.tl,t=>notes.push(t));
        if (my!==tok) return;
        const off=document.createElement("canvas"); off.width=R.w; off.height=R.h;
        VTS.player=scaledPlayer(cv,off,R,{ ...sound, onTime:t=>{ if (stopAt&&t>=stopAt&&VTS.player&&VTS.player.playing()){ stopAt=0; VTS.player.pause(); } scrub.max=String(R.tl.total); scrub.value=String(t); time.textContent=fmtS(t)+" / "+fmtS(R.tl.total); playB.textContent=VTS.player&&VTS.player.playing()?"❚❚ Pause":"▶ Play"; } });
        const miss=["steps","bold"].includes(v.layout)?0:R.cards.filter(c=>!c.img).length;
        status.textContent=[R.w+"×"+R.h, fmtS(R.tl.total), v.slides.length+(v.slides.length===1?" slide":" slides"), miss?miss+(miss===1?" slide has":" slides have")+" no picture yet (big words instead)":"",...notes].filter(Boolean).join(" · ");
      } catch(e){ status.textContent="Couldn't draw the preview: "+(e&&e.message||"try again"); }
    }
    const refresh=debounce(()=>preview(),300);
    const changed=()=>{ fitTotal(p); save(); drawMine(); drawLeft(); refresh(); };
    const refill=o=>{ fillSlides(D,p,o); changed(); drawThumbs(true); };

    /* ---- the steps ---- */
    const tplCard=card(h("span",{class:"grow"},"1. Pick a template"));
    const thumbs=h("div",{class:"mk-tpls vt-tpls"}); const tplRow=h("div"); tplCard.append(tplRow);
    function drawThumbs(force){
      thumbs.textContent="";
      const sig=p.video.slides.slice(0,2).map(s=>s.image+"|"+s.after).join(",")+"|"+p.video.lang;
      if (force||VTS.thumbs.sig!==sig){ VTS.thumbs.sig=sig; VTS.thumbs.list=new Map(); }
      videoLooks(D).forEach(t=>{
        const c=h("canvas",{class:"mk-tpl-cv",width:108,height:192});
        const b=h("button",{type:"button",class:"mk-tpl"+(p.template===t.id?" on":""),"aria-pressed":String(p.template===t.id),title:t.hint},h("span",{class:"mk-tpl-pv vt-tpl-pv"},c),h("b",{text:t.name}),h("small",{class:"vt-tpl-hint",text:t.hint}));
        b.addEventListener("click",()=>{ const wasPair=!!templateOf(p.template,D).pair; applyVtTemplate(p,t.id,{ cfg:D });
          if (!!t.pair!==wasPair) fillSlides(D,p);
          changed(); drawThumbs(); });
        b.addEventListener("mouseenter",()=>playThumb(t.id,c)); b.addEventListener("focus",()=>playThumb(t.id,c));
        b.addEventListener("mouseleave",()=>stopThumb(t.id,c)); b.addEventListener("blur",()=>stopThumb(t.id,c));
        thumbs.append(h("div",{class:"mk-tpl-w"},b));
        thumbFor(t).then(R=>{ if (R&&c.isConnected) drawThumb(c,R,R.tl.parts[0].dur*.75); });
      });
      tplRow.textContent=""; tplRow.append(oneRow(thumbs,"video-templates"));
    }
    /* each template's small moving picture: the first two slides of this video in that template's look, no opening */
    function thumbFor(t){
      const L=VTS.thumbs.list; if (L.has(t.id)) return L.get(t.id);
      const q=JSON.parse(JSON.stringify(p)); q.video=normalizeVideo(q.video); applyVtTemplate(q,t.id,{ cfg:D });
      const v=videoForSize(q,"vertical"); v.slides=v.slides.slice(0,2).map(s=>({...s,seconds:""})); v.intro.on=false; v.outro.on=false; v.voice.on=false; v.perSlide=1.8; v.auto=true;
      if (!v.slides.length) v.outro.on=true;
      const pr=buildVideo(D,v,[]).catch(()=>null); L.set(t.id,pr); return pr;
    }
    const off=document.createElement("canvas"); off.width=1080; off.height=1920;
    function drawThumb(c,R,t){ const g=off.getContext("2d"); try { drawFrame(g,R,Math.min(t,R.tl.total-.01)); } catch { return; } const cg=c.getContext("2d"); cg.clearRect(0,0,c.width,c.height); cg.drawImage(off,0,0,c.width,c.height); }
    function playThumb(id,c){
      const my=++VTS.hover; thumbFor(templateOf(id,D)).then(R=>{ if (!R||my!==VTS.hover) return; const t0=performance.now();
        const loop=now=>{ if (my!==VTS.hover||!c.isConnected) return; drawThumb(c,R,((now-t0)/1000)%R.tl.total); requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
    }
    function stopThumb(id,c){ VTS.hover++; thumbFor(templateOf(id,D)).then(R=>{ if (R&&c.isConnected) drawThumb(c,R,R.tl.parts[0].dur*.75); }); }

    function drawLeft(){ if (p.video.voice.on&&applySavedVoices(D,p.video.slides,slideCat)) save();
      left.textContent="";
      const lang=p.video.lang, v=p.video, t=templateOf(p.template,D), svc=vtServices(D,p.kinds), byId=new Map(svc.map(s=>[s.id,s]));
      const nm=s=>(s.title[lang]||s.title.en||s.name)+(s.count?"":" (no pictures yet)");
      const sub=s=>s.parent?"  · ":"";

      /* 2. what it's about */
      const about=h("div",{class:"fields"}), pickBox=h("div",{class:"field wide vt-pick"});
      about.append(h("div",{class:"field wide"},h("label",{text:"The video is about"}),chips(p,"scope",SCOPES,()=>refill()),
        t.scope==="one"&&p.scope!=="one"?h("span",{class:"hint",text:"This template looks best with one service."}):null));
      if (p.scope==="one"){
        /* the same two questions as everywhere else (servicepick.js): which one, and how deep */
        const S={ id:p.one, depth:p.depth, n:p.oneCount }, deep=S.id&&!isFolder(D,S.id)?depthOr(D,S.id,p.depth||"1"):"";
        about.append(h("div",{class:"field wide"},servicePick(S,{ words:false, fallback:()=>"1", onChange:()=>{ const was=p.one; p.one=S.id; p.depth=!S.id||isFolder(D,S.id)?"":depthOr(D,S.id,(was===S.id&&S.depth)||"1"); if (S.n) p.oneCount=Math.min(12,S.n); refill(); } })));
        if (deep) about.append(deep==="self"?slider(p,"oneCount","How many slides",{min:1,max:12,step:1,fmt:x=>String(x),onChange:debounce(()=>{ p.depth=deep; refill(); },250)})
          :slider(p,"perService","Slides for each service",{min:1,max:4,step:1,fmt:x=>String(x),onChange:debounce(()=>{ p.depth=deep; refill(); },250)}));
        if (!p.one) about.append(h("p",{class:"hint",text:"Pick a service to fill the slides."}));
      } else {
        const ids=p.scope==="several"?p.several:(Array.isArray(p.general)?p.general:generalDefault(D,p.kinds));
        const list=h("div",{class:"vt-svc"});
        svc.forEach(x=>{ const on=ids.includes(x.id);
          list.append(h("label",{class:"vt-svc-row"+(x.parent?" sub":"")},h("input",{type:"checkbox",checked:on,onchange:e=>{
            const cur=p.scope==="several"?p.several:(Array.isArray(p.general)?p.general:generalDefault(D,p.kinds).slice());
            const next=e.target.checked?(cur.includes(x.id)?cur:[...cur,x.id]):cur.filter(y=>y!==x.id);
            const order=svc.map(s=>s.id), sorted=p.scope==="several"?next:order.filter(id=>next.includes(id));
            if (p.scope==="several") p.several=sorted; else p.general=sorted; refill(); }}),
            h("span",{text:(x.title[lang]||x.title.en||x.name)}),h("small",{class:"mono",text:x.count?x.count+(p.kinds==="video"?" clips":p.kinds==="image"?" pictures":" files"):"none yet"}))); });
        if (p.scope==="several") about.append(h("div",{class:"field wide"},h("label",{text:"Tick the services, in the order you want them"}),list));
        else {
          const names=ids.map(id=>byId.get(id)).filter(Boolean).map(x=>x.title[lang]||x.title.en||x.name);
          const det=h("details",{class:"field wide vt-general"},h("summary",{text:"Which services General takes ("+names.length+")"}),
            h("p",{class:"hint",text:Array.isArray(p.general)?"Your own choice.":"Chosen for you: services with pictures that aren't blog post categories. Untick any (for example backgrounds) and it's remembered for this video."}),list,
            Array.isArray(p.general)?h("button",{class:"btn sm",type:"button",text:"Back to the automatic choice",onclick:()=>{ p.general=null; refill(); }}):null);
          about.append(h("p",{class:"hint wide vt-names",text:names.length?names.join(" · "):"No services with pictures yet. Add pictures to the Library categories, or tick services below."}),det);
        }
        about.append(slider(p,"perService","Slides for each service",{min:1,max:4,step:1,fmt:x=>String(x),onChange:debounce(()=>refill(),250)}));
      }
      about.append(choice(p,"kinds","Use from the Library",KINDS,{onChange:()=>refill()}),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:p.unusedFirst,onchange:e=>{ p.unusedFirst=e.target.checked; refill(); }}),"Pictures not used on the site first")),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:p.showText,onchange:e=>{ p.showText=e.target.checked; refill(); }}),"A subtitle under each title"),h("span",{class:"hint",text:"One of the service's short sentences, else its short description, else a sample line to change."})),
        pickBox);
      function drawPick(){ pickBox.textContent="";
        const mine=Object.keys(p.kept||{}).length, again=all=>{ p.seed=Math.random().toString(36).slice(2,8); refill({ all }); };
        pickBox.append(...[h("button",{class:"btn sm",type:"button",html:IC.refresh?IC.refresh+"Pick other pictures":"↻ Pick other pictures",title:"Fills the slides again with other pictures from the same categories",onclick:()=>again(false)}),
          mine?h("button",{class:"btn sm",type:"button",text:"Also replace the "+mine+" I picked",title:"Pick other pictures for every slide, including the ones you chose by hand",onclick:()=>again(true)}):null,
          h("span",{class:"hint",text:mine?" Pictures you picked by hand ("+mine+") stay, and so do your titles and subtitles.":" Fills every slide again. Your titles and subtitles stay."})].filter(Boolean)); }
      drawPick();
      const bare=v.slides.map((s,i)=>(!s.image||(p.showText&&(isSampleSub(s,"en")&&v.lang!=="ar"||isSampleSub(s,"ar")&&v.lang==="ar")))?i+1:0).filter(Boolean);
      if (bare.length) about.append(h("p",{class:"hint wide",text:"Check slide "+bare.join(", ")+": it has no picture, or only the sample sentence."}));
      about.append(h("div",{class:"field wide"},h("button",{class:"btn sm",type:"button",text:"Reset words and timing to automatic",onclick:()=>{ if (!confirm("Replace your own titles, sentences and slide seconds with the automatic ones?")) return;
        v.slides.forEach(s=>{ s.title={en:"",ar:""}; s.text={en:"",ar:""}; s.seconds=""; }); refill(); }})));

      /* 3. timing and look */
      const fitHint=f=>f.exact?"Shared evenly: "+f.per+" s for each slide, after the logo opening and closing.":"Each slide can be "+LIMITS.slideMin+" to "+LIMITS.slideMax+" s, so with "+v.slides.length+(v.slides.length===1?" slide":" slides")+" the video comes to "+fmtS(f.total)+". Change the number of slides to get closer.";
      let totField=null;
      if (p.timeBy==="total"){ totField=slider(p,"total","Total length",{min:LIMITS.min,max:LIMITS.max,step:1,unit:" s",hint:fitHint(fitTotal(p)),
        onChange:x=>{ const f=setTotal(p,x); save(); if (totField&&totField.lastChild) totField.lastChild.textContent=fitHint(f); drawSlides(); drawLength(); refresh(); }}); }
      const look=h("div",{class:"fields"},
        choice(p,"timeBy","Set the time by",TIME_BY,{onChange:()=>{ if (p.timeBy==="total") setTotal(p,p.total); changed(); }}),
        h("div",{class:"field wide"},h("label",{text:"Speed"}),h("div",{class:"mk-row"},SPEEDS.map(([k,name,sec])=>h("button",{class:"btn sm"+(p.speed===k&&p.timeBy!=="total"?" primary":""),type:"button","aria-pressed":String(p.speed===k&&p.timeBy!=="total"),text:name+" · "+sec+" s",onclick:()=>{ setSpeed(p,k); changed(); }}))),h("span",{class:"hint",text:"Slides with their own seconds keep them."})),
        p.timeBy==="total"
          ? totField
          : slider(v,"perSlide","Seconds for every slide",{min:LIMITS.slideMin,max:LIMITS.slideMax,step:.5,unit:" s",hint:"Applies to all slides. A slide can have its own below.",onChange:x=>{ p.speed=""; setAllSeconds(p,x); save(); drawSlides(); drawLength(); refresh(); }}),
        looksField(v,{ onChange:changed }),
        choice(v,"anim","Scene change between slides",SLIDE_ANIMS,{onChange:x=>{ setTransition(p,x); save(); drawSlides(); refresh(); }}),
        choice(v,"textAnim","How words arrive",TEXT_ANIMS,{onChange:()=>{ v.slides.forEach(s=>{ s.textAnim=""; }); save(); refresh(); }}),
        choice(v,"textY","Words: up or down",TEXT_Y,{onChange:refresh}),
        choice(v,"textX","Words: across",TEXT_X,{onChange:refresh}),
        langs.length>1?h("div",{class:"field"},h("label",{text:"Language"}),chips(v,"lang",langs.map(l=>[l,LANG_NAME[l]]),()=>{ changed(); drawThumbs(true); })):null,
        choice(v,"style","Colours",STYLE_LIST,{onChange:()=>{ changed(); drawThumbs(true); },hint:"The template's colours at first."}),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:v.intro.on,onchange:e=>{ v.intro.on=e.target.checked; changed(); }}),"Logo opening")),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:v.outro.on,onchange:e=>{ v.outro.on=e.target.checked; changed(); }}),"Closing message")),
        v.outro.on?line(v.outro,"title",lang,"Closing words",{onChange:refresh,group:"Video closing"}):null,
        v.outro.on?line(v.outro,"line",lang,"Closing small line",{onChange:refresh,group:"Video closing"}):null);
      const len=h("p",{class:"mk-sum"}), drawLength=()=>{ len.textContent=""; len.append(h("b",{text:fmtS(videoTimeline(v).total)}),document.createTextNode(" in all")); };
      drawLength();

      /* slides */
      const slides=h("div",{class:"mk-slides"});
      function drawSlides(){
        slides.textContent="";
        if (!v.slides.length) slides.append(h("p",{class:"hint",text:"No slides yet. Pick what the video is about above."}));
        v.slides.forEach((s,i)=>{
          const row=h("div",{class:"mk-slide vt-slide"});
          const nm=h("b",{class:"grow",text:(s.title[lang]||s.title.en||"(no title)")});
          const head=h("div",{class:"mk-slide-head"},h("span",{class:"mk-n mono",text:String(i+1).padStart(2,"0")}),s.image?h("span",{class:"slide-th"},mediaThumb(s.image)):null,nm,
            h("button",{class:"x",type:"button",title:"Earlier","aria-label":"Move earlier",disabled:i===0,text:"↑",onclick:()=>{ v.slides.splice(i-1,0,v.slides.splice(i,1)[0]); changed(); }}),
            h("button",{class:"x",type:"button",title:"Later","aria-label":"Move later",disabled:i===v.slides.length-1,text:"↓",onclick:()=>{ v.slides.splice(i+1,0,v.slides.splice(i,1)[0]); changed(); }}),
            h("button",{class:"x",type:"button",title:"Remove","aria-label":"Remove this slide",html:IC.x,onclick:()=>{ v.slides.splice(i,1); changed(); }}));
          const sec=h("input",{type:"number",min:LIMITS.slideMin,max:LIMITS.slideMax,step:.5,value:s.seconds,placeholder:String(v.perSlide),"aria-label":"Seconds for this slide"});
          sec.addEventListener("input",()=>{ s.seconds=sec.value===""?"":Math.max(LIMITS.slideMin,Math.min(LIMITS.slideMax,+sec.value)); fitTotal(p); save(); drawLength(); refresh(); });
          const fx=h("select",{"aria-label":"Scene change into this slide"},h("option",{value:"",text:"Same as the others"}));
          SLIDE_ANIMS.forEach(([k,l])=>fx.append(h("option",{value:k,text:l,selected:s.anim===k})));
          fx.addEventListener("change",()=>{ s.anim=fx.value; save(); refresh(); });
          row.append(head,h("div",{class:"fields"},
            line(s,"title",lang,"Title",{onChange:()=>{ save(); refresh(); },group:"Video slide",ai:false}),
            p.showText?line(s,"text",lang,"Subtitle",{area:true,rows:2,onChange:refresh,group:"Video slide"}):null,
            p.showText&&isSampleSub(s,lang)?h("span",{class:"hint wide vt-sample",text:"Sample subtitle: change it to your own words, or empty it to show none."}):null,
            h("div",{class:"field wide"},h("label",{text:v.layout==="reveal"?"Before picture":"Picture or video clip"}),
              mediaPicker(s,"image",{ cat:slideCat(s), noAuto:true },()=>{ if (s.image) keepPick(p,s); else unkeepPick(p,s); save(); refresh(); drawSlides(); drawThumbs(); drawPick(); }),
              slideCat(s)?h("div",{class:"mk-row vt-swap"},
                h("button",{class:"btn sm",type:"button",html:(IC.refresh||"↻ ")+"Another one",title:"Another random "+(p.kinds==="video"?"clip":p.kinds==="image"?"picture":"picture or clip")+" from this service's Library category",onclick:()=>{
                  if (swapSlide(D,p,i)){ save(); refresh(); drawSlides(); drawThumbs(); drawPick(); } else toast("This category has nothing else to swap in. Add more to it in the Library."); }}),
                p.kept&&p.kept[s.key]?h("span",{class:"hint",text:"Picked by you: stays when you pick other pictures."}):null):null),
            clipStartField(D,s,s.image,refresh),
            SECOND_PIC[v.layout]?h("div",{class:"field wide"},h("label",{text:SECOND_PIC[v.layout]}),mediaPicker(s,"after",{allowNone:true,cat:slideCat(s),noAuto:true},()=>{ keepPick(p,s); save(); refresh(); drawSlides(); drawPick(); })):null,
            aimField(D,s,s.image,()=>{ save(); refresh(); }),
            h("div",{class:"field"},h("label",{text:"Seconds for this slide"}),sec,h("span",{class:"hint",text:"Empty: the same as every slide."})),
            h("div",{class:"field"},h("label",{text:"Scene change into this slide"}),fx)));
          slides.append(tapRow(row,nm,s)); });
      }
      drawSlides();

      left.append(tplCard,
        card(h("span",{class:"grow"},"2. What is it about"),about),
        card(h("span",{class:"grow"},"3. Timing and look"),len,look),
        card(h("span",{class:"grow"},"Slides"),h("span",{class:"mono",text:v.slides.length+(v.slides.length===1?" slide":" slides")}),h("p",{class:"hint",style:"margin:0 0 8px",text:"Change any title, picture, clip start or seconds. These stay until you pick other pictures or change what the video is about."}),slides),
        musicCard(v,{ refresh, redraw:changed }), voiceCard(v,{ refresh, redraw:changed, playScene, pause:()=>{ if (VTS.player) VTS.player.pause(); }, onLength:drawLength, ranges:true }),
        makeCard());
    }

    /* 4. make the videos */
    function makeCard(){
      const box=card(h("span",{class:"grow"},"4. Make the videos"));
      const name=h("input",{type:"text",value:p.name,placeholder:projectName(D,p),"aria-label":"Video name"}); name.addEventListener("input",()=>{ p.name=name.value; save(); drawMine(); });
      const type=typeof MediaRecorder!=="undefined"?pickVideoType(t=>MediaRecorder.isTypeSupported(t)):null;
      const sizesBox=h("div",{class:"chips"});
      const go=h("button",{class:"btn primary",type:"button"}), stop=h("button",{class:"btn sm",type:"button",text:"Stop",hidden:true});
      const label=()=>{ const n=p.sizes.map(s=>SIZE_SHORT[s]); go.textContent="● Make "+(n.length===2&&n.includes("wide")&&n.includes("portrait")?"wide and portrait videos":n.length?n.join(", ")+(n.length===1?" video":" videos"):"videos"); go.disabled=(!type&&!smoothOk())||!p.sizes.length||VTS.busy; };
      const drawSizes=()=>{ sizesBox.textContent=""; VT_SIZES.forEach(([k,l])=>{ const on=p.sizes.includes(k); const [,full,w,hh]=VIDEO_SIZES.find(z=>z[0]===k);
        sizesBox.append(h("button",{type:"button",class:"chip"+(on?" on":""),"aria-pressed":String(on),title:full+" · "+w+"×"+hh,text:l,onclick:()=>{ p.sizes=on?p.sizes.filter(x=>x!==k):VT_SIZES.map(z=>z[0]).filter(x=>x===k||p.sizes.includes(x)); save(); drawSizes(); label(); drawLow(); }})); }); };
      const lowBox=h("div"), drawLow=()=>lowBox.replaceChildren(...(p.sizes.includes("vertical")?[lowField(p.video,()=>{ save(); drawLow(); drawThumbs(true); refresh(); })]:[]));
      drawSizes(); label(); drawLow();
      const keep={ on:true }, keepT=h("label",{class:"toggle"},h("input",{type:"checkbox",checked:true,onchange:e=>{ keep.on=e.target.checked; }}),"Save to the Library and Social › Saved when done");
      const prog=h("div",{class:"mk-prog",hidden:true},h("i")), msg=h("p",{class:"hint",role:"status"}), out=h("div",{class:"vt-out"});
      const hint=()=>{ msg.textContent=modeHint(modeOf(p.video),type,videoTimeline(p.video).total,Math.max(1,p.sizes.length)); };
      box.append(h("div",{class:"mk-row"},name),h("div",{class:"field wide"},h("label",{text:"Sizes"}),sizesBox),lowBox,recordModeField(p.video,()=>{ save(); hint(); }),h("div",{class:"mk-row"},go,stop),keepT,prog,msg,out,
        h("div",{class:"mk-row vt-more"},h("button",{class:"btn sm",type:"button",text:"More settings",title:"Stickers, ad words, end card contacts and every other setting. Your video here stays as it is.",onclick:()=>{ putVideo(MK(),videoForSize(p,p.sizes[0]||"vertical")); save(); openPanel("socialVideo"); toast("Opened a copy with every setting."); }})));
      if (!type&&!smoothOk()){ msg.textContent="This browser can't record video. Use Chrome, Edge or Safari on a computer."; return box; }
      hint();
      (VTS.results[p.id]||[]).forEach(r=>showResult(out,r));
      const signal={ aborted:false };
      stop.addEventListener("click",()=>{ signal.aborted=true; });
      go.addEventListener("click",async()=>{
        if (!p.video.slides.length){ toast("Pick what the video is about first, so it has slides."); return; }
        if (VTS.player) VTS.player.pause();
        VTS.busy=true; label(); stop.hidden=false; prog.hidden=false; signal.aborted=false; out.textContent=""; VTS.results[p.id]=[];
        const nm=projectName(D,p);
        try {
          for (let i=0;i<p.sizes.length;i++){
            const size=p.sizes[i], v=videoForSize(p,size), word=VT_SIZES.find(z=>z[0]===size)[1];
            msg.textContent="Getting the "+word+" video ready…";
            const R=await buildVideo(D,v,[]);
            const sound=await soundOf(D,v,R.tl,toast);
            let mode=modeOf(v), doing=mode==="smooth"?"Making":"Recording";
            const r=await recordVideo(R,{ mode, ...sound, type, bitrate:videoBitrate(R.tl.total,{audio:!!sound.audio}), signal,
              onNote:m=>{ toast(m); mode="live"; doing="Recording"; },
              onProgress:t=>{ const part=(i+t/R.tl.total)/p.sizes.length; prog.firstChild.style.width=(part*100).toFixed(1)+"%"; msg.textContent=doing+" "+word+" ("+(i+1)+" of "+p.sizes.length+")… "+fmtS(t)+" of "+fmtS(R.tl.total); } });
            if (!r){ msg.textContent="Stopped."; break; }
            const res={ ...r, w:R.w, h:R.h, seconds:R.tl.total, lang:v.lang, size, word, settings:v, name:nm+" · "+word, saved:false };
            VTS.results[p.id].push(res); showResult(out,res);
            if (keep.on) await saveResult(res);
          }
          if (!signal.aborted) msg.textContent="Done. "+(keep.on?"Saved to the Library (Social media) and Social › Saved.":"Watch them below, then save or download.");
        } catch(e){ msg.textContent="Couldn't make the video: "+(e&&e.message||"try again"); }
        finally { VTS.busy=false; label(); stop.hidden=true; prog.hidden=true; prog.firstChild.style.width="0"; }
      });
      return box;
    }
    async function saveResult(r){
      if (r.saved) return true;
      const file=makerFileName([fileBrand(),r.name,r.lang==="ar"?"ar":"",new Date().toISOString().slice(0,10)])+"."+r.ext;
      try { const m=await addToLibrary(new File([r.blob],file,{type:r.blob.type}),{kind:"video",label:r.name,category:MK().categories.video});
        if (!m) return false;
        MK().archive.unshift(archiveItem({ kind:"video", name:r.name, media:m.id, format:r.size, w:r.w, h:r.h, seconds:r.seconds, lang:r.lang, settings:r.settings, source:"vt:"+p.id }));
        p.made=[m.id,...p.made].slice(0,12); r.saved=true; save(); if (r.btn){ r.btn.textContent="Saved ✓"; r.btn.disabled=true; } return true;
      } catch(e){ toast("Couldn't save: "+(e&&e.message||"try again")); return false; }
    }
    function showResult(out,r){
      const url=URL.createObjectURL(r.blob), vid=h("video",{src:url,controls:true,playsinline:true,class:"mk-video"});
      const file=makerFileName([fileBrand(),r.name,r.lang==="ar"?"ar":"",new Date().toISOString().slice(0,10)])+"."+r.ext;
      const saveB=h("button",{class:"btn sm primary",type:"button",html:r.saved?"Saved ✓":IC.up+"Save",disabled:r.saved||null}); r.btn=saveB;
      saveB.addEventListener("click",async()=>{ saveB.disabled=true; if (!(await saveResult(r))) saveB.disabled=false; else toast("Saved to the Library and Social › Saved."); });
      out.append(h("div",{class:"vt-res"},h("b",{text:r.word}),vid,h("div",{class:"mk-row"},saveB,h("button",{class:"btn sm",type:"button",html:IC.down+"Download",onclick:()=>download(r.blob,file)})),
        h("span",{class:"hint",text:(r.blob.size/1048576).toFixed(1)+" MB · "+r.w+"×"+r.h+" · "+fmtS(r.seconds)})));
    }

    drawLeft(); drawThumbs(); preview();
    if (p.scope==="general"&&!scopeIds(D,p).length) toast("No services with pictures yet: tick services in step 2, or add pictures to their Library categories.");
  });
}

/** The templates part of the Video screen's start: a new one from a ready template, or a saved one. */
function templateStart(){
  const D=Store.draft, S=VT(), langs=siteLangs();
  const go=id=>{ S.cur=id; OPEN.vt=true; save(); openPanel("socialTemplates"); };
  const pick=S.projects.length?h("select",{"aria-label":"Your template videos"},h("option",{value:"",text:"Open a saved template video…"}),...S.projects.map(x=>h("option",{value:x.id,text:projectName(D,x)}))):null;
  if (pick) pick.addEventListener("change",()=>{ if (pick.value) go(pick.value); });
  return card("From a ready template",h("p",{class:"hint",text:"Pick a look and what it is about; the slides fill themselves."}),
    h("div",{class:"mk-row"},h("button",{class:"btn primary",type:"button",html:IC.plus+"Choose a template",onclick:()=>{ const n=newProject(D,{ lang:langs[0] }); S.projects.unshift(n); go(n.id); }}),pick));
}

export { panelVideoTemplates, openVt, addVt, hasVt, templateStart };
