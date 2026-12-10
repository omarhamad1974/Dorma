/* ================= STUDIO › SOCIAL › ONE CLICK =================
   Pick a news post, blog post, project or page and press "Make everything": the pictures for each network, the
   captions (with AI, or from the site's words) and a short video are made together, then saved to the Library and
   Social › Saved, ready to post. What it makes is set on the same screen ("What one click makes").
   Logic and defaults: quickpost.js. Drawing: makerart.js. Captions: social.js and socialai.js. */
import { h, esc, plain, mediaItem, mediaUrl } from './core';
import { Store, Social, scheduleSocialSave } from './store';
import { IC, card, toast, openPanel, mediaPicker } from './admin';
import { copyText, saveNote, withSocial, LANG_NAME, PLAT_IC } from './socialpanel';
import { PLATFORMS, PLATFORM_NAME, FORMATS, buildCaption, newEntry, nextRhythmDate } from './social';
import { LAYOUTS, LOGO_SPOTS, STYLE_LIST, VIDEO_SIZES, VIDEO_LAYOUTS, SLIDE_ANIMS, LIMITS, styleColors, normalizeVideo, videoTimeline, videoBitrate, pickVideoType, archiveItem, makerFileName } from './maker';
import { drawableFor, focusOf, loadLogos, loadFontsFor, lookFrom, overlayOf, drawCard, recordVideo, loadAudio, canvasBlob } from './makerart';
import { addToLibrary, buildVideo, MK, modeOf, choice, chips, slider, colourRow, logoOptions, download, audioItems, fmtS } from './makerpanel';
import { EYEBROWS, CAPTION_WAYS, VIDEO_LANGS, QUICK_DEFAULTS, normalizeQuick, quickSources, quickWords, quickPlan, quickVideo, videoLangs } from './quickpost';
import { SPARK, aiCaptionsReady, writeAiCaptions } from './socialaipanel';
import './maker.css';

const save = () => scheduleSocialSave();
const SS = () => Social.data;
const QQ = () => { const S=SS(); if (!S.quick||!S.quick._ok){ S.quick=normalizeQuick(S.quick); Object.defineProperty(S.quick,"_ok",{value:true,enumerable:false}); } return S.quick; };
const siteLangs = () => { const l=Store.draft&&Store.draft.site.languages; return l==="ar"?["ar"]:l==="both"?["en","ar"]:["en"]; };

/** The screen's state while the studio is open (the results are not saved: the files are, in the Library). */
const QS = { key:"", q:"", busy:false, signal:null, result:null, settings:false };
/** Opens One click on this post or page (from the Blog editor's "Make social posts" button). */
function openQuick(key){ QS.key=key; QS.result=null; openPanel("socialQuick"); }

function panelQuick(body){
  withSocial(body,()=>{
    const D=Store.draft, S=SS(), Q=QQ(), langs=siteLangs(), sources=quickSources(D);
    body.append(h("p",{class:"adm-intro",text:"Pick a news post, blog post, project or page, then press Make everything. You get a picture for each network at its own size, a caption for each network in "+langs.map(l=>LANG_NAME[l]).join(" and ")+" and a short video, all together. They're saved to the Library and Social › Saved, ready to post. Nothing is posted for you."}),saveNote());
    const list=h("div",{class:"list soc-src",role:"list"}), det=h("div",{class:"soc-det"});
    body.append(h("div",{class:"cols soc-cols"},list,det));
    const q=h("input",{type:"search",placeholder:"Search news, posts and pages","aria-label":"Search",value:QS.q}), items=h("div",{class:"soc-src-items"});
    list.append(h("div",{class:"soc-filters"},q),items);
    const drawList=()=>{ items.textContent=""; const qq=QS.q.trim().toLowerCase(); let grp="";
      const found=sources.filter(s=>!qq||(s.label+" "+(s.title.ar||"")+" "+s.group).toLowerCase().includes(qq));
      found.forEach(s=>{ if (s.group!==grp){ grp=s.group; items.append(h("p",{class:"soc-grp mono",text:grp})); }
        items.append(h("button",{class:"li"+(s.key===QS.key?" on":""),type:"button",onclick:()=>{ if (QS.busy) return; QS.key=s.key; QS.result=null; drawList(); drawDet(); }},
          h("span",{class:"soc-li-t"},h("span",{text:s.label}),s.page?h("em",{text:plain(s.page.en||s.page.ar)}):null),
          h("small",{text:[s.date?String(s.date).slice(0,10):"",s.draft?"Draft":""].filter(Boolean).join(" · ")||null}))); });
      if (!found.length) items.append(h("p",{class:"hint",text:sources.length?"Nothing matches.":"The site has no posts or pages to post about yet."})); };
    q.addEventListener("input",()=>{ QS.q=q.value; drawList(); });
    const drawDet=()=>{ det.textContent="";
      let src=sources.find(s=>s.key===QS.key); if (!src&&sources.length){ src=sources[0]; QS.key=src.key; drawList(); }
      if (!src){ det.append(settingsCard(D,Q,langs,drawDet)); return; }
      det.append(makeCard(D,S,Q,src,langs,drawDet),settingsCard(D,Q,langs,drawDet));
      if (QS.result&&QS.result.key===src.key) det.append(...resultCards(D,S,Q,src,langs,QS.result,drawDet));
    };
    drawList(); drawDet();
  });
}

/* ---------- the button ---------- */
function makeCard(D,S,Q,src,langs,redraw){
  const plan=quickPlan(Q,langs), plats=PLATFORMS.map(p=>p[0]).filter(p=>S.platforms[p].on);
  const vType=typeof MediaRecorder!=="undefined"?pickVideoType(t=>MediaRecorder.isTypeSupported(t)):null;
  const vLangs=Q.video.on&&vType?videoLangs(Q,langs):[];
  const vSecs=vLangs.length?videoTimeline(quickVideo(D,S,Q,src,vLangs[0])).total:0;
  const what=[plan.length+(plan.length===1?" picture":" pictures"),
    plats.length?plats.length*langs.length+" captions"+(Q.captions==="ai"?" written with AI":" from the site's words"):"",
    vLangs.length?vLangs.length+(vLangs.length===1?" video":" videos")+" of about "+fmtS(vSecs):Q.video.on?"no video (this browser can't record; use Chrome, Edge or Safari on a computer)":"",
    Q.save?"saved to the Library and Social › Saved":"", Q.plan?"planned in the calendar":""].filter(Boolean);
  const warn=[];
  if (src.draft) warn.push("This post isn't published yet, so its link won't open for visitors until it is.");
  if (!src.image) warn.push("It has no picture, so the pictures use big words on the colour.");
  if (langs.includes("ar")&&!src.title.ar) warn.push("It has no Arabic title yet, so the Arabic picture and caption are empty. Add the Arabic on the site first.");
  const go=h("button",{class:"btn primary",type:"button",html:"● Make everything",disabled:QS.busy});
  const stop=h("button",{class:"btn sm",type:"button",text:"Stop",hidden:!QS.busy,onclick:()=>{ if (QS.signal) QS.signal.aborted=true; }});
  const steps=h("ol",{class:"q-steps",role:"status"}), prog=h("div",{class:"mk-prog",hidden:true},h("i"));
  go.addEventListener("click",()=>runAll(D,S,Q,src,langs,{ go, stop, steps, prog, redraw, vType, vLangs }));
  return card(h("span",{class:"grow"},src.label),h("span",{class:"mono",text:src.group}),
    h("p",{class:"q-what",text:"Makes "+what.join(", ")+"."}),
    ...warn.map(w=>h("p",{class:"q-warn",text:w})),
    h("div",{class:"mk-row"},go,stop,h("button",{class:"btn sm",type:"button",html:IC.eye+"See it on the site",onclick:()=>{ location.hash=src.link; }})),prog,steps,
    vLangs.length?h("p",{class:"hint",text:"The video plays through once in real time while it records. Keep this tab open and in front until it's done."}):null);
}

/* ---------- making everything ---------- */
async function runAll(D,S,Q,src,langs,ui){
  if (QS.busy) return;
  QS.busy=true; QS.signal={ aborted:false }; ui.go.disabled=true; ui.stop.hidden=false; ui.steps.textContent="";
  const step=txt=>{ const li=h("li",{class:"busy",text:txt}); ui.steps.append(li); return { done:(t,cls="ok")=>{ li.textContent=t||txt; li.className=cls; } }; };
  const R={ key:src.key, pictures:[], captions:{}, capWay:"site", capNotes:[], videos:[], saved:false, planned:false };
  try {
    /* 1. pictures */
    const s1=step("Drawing the pictures…");
    const colors=styleColors(D,Q.style,Q.custom); await loadFontsFor(colors);
    const look=lookFrom(colors,await loadLogos(D,Q.logo,{accent:colors.accent}),Q.logoSize);
    const img=src.image?await drawableFor(D,src.image,2000,2000):null, f=focusOf(D,src.image);
    for (const p of quickPlan(Q,langs)){
      const w=quickWords(D,Q,src,p.lang), cv=document.createElement("canvas"); cv.width=p.w; cv.height=p.h;
      drawCard(cv.getContext("2d"),p.w,p.h,{ layout:p.layout, img, fx:f.fx, fy:f.fy, overlay:overlayOf(D,src.image,Q.overlays), ...w, rtl:p.lang==="ar", logoSpot:p.logoSpot },look);
      R.pictures.push({ ...p, canvas:cv, media:"" });
    }
    s1.done("Pictures: "+R.pictures.length+" ✓");
    /* 2. captions: the site's words at once, then AI over them when it's ready */
    const plats=PLATFORMS.map(p=>p[0]).filter(p=>S.platforms[p].on);
    plats.forEach(p=>{ R.captions[p]={}; langs.forEach(l=>{ R.captions[p][l]=buildCaption(D,S,{...src,draft:false},p,l).text; }); });
    if (Q.captions==="ai"&&plats.length){
      const s2=step("Writing the captions with AI…");
      const why=await aiCaptionsReady();
      if (why) s2.done("Captions from the site's words ("+why.replace(/\.$/,"")+")","warn");
      else { const r=await writeAiCaptions(src,{ plats, langs, S });
        Object.entries(r.caps).forEach(([p,v])=>langs.forEach(l=>{ if (v[l]) R.captions[p][l]=v[l]; }));
        R.capWay=Object.keys(r.caps).length?"ai":"site"; R.capNotes=[...Object.entries(r.errors).map(([p,m])=>PLATFORM_NAME[p]+": "+m+" (the site's words are used)"),...r.notes];
        s2.done(Object.keys(r.caps).length?"Captions written with AI ✓"+(Object.keys(r.errors).length?" (some from the site's words)":""):"Captions from the site's words (AI didn't answer)",Object.keys(r.errors).length?"warn":"ok"); }
    } else step("").done("Captions from the site's words ✓");
    /* 3. video */
    if (ui.vLangs.length){
      let audio=null; const mu=Q.video.music?mediaItem(D,Q.video.music):null;
      if (mu&&mu.kind==="audio"){ try { audio=await loadAudio(mediaUrl(mu)); } catch { toast("The music didn't load, so the video is silent."); } }
      for (const lang of ui.vLangs){
        if (QS.signal.aborted) break;
        const s3=step("Recording the video"+(ui.vLangs.length>1?" ("+LANG_NAME[lang]+")":"")+"…");
        const v=normalizeVideo(quickVideo(D,S,Q,src,lang)), RV=await buildVideo(D,v,[]);
        ui.prog.hidden=false;
        const rec=await recordVideo(RV,{ mode:modeOf({ record:"" }), onNote:m=>toast(m), audio, volume:v.volume, musicStart:0, fadeOut:true, type:ui.vType, bitrate:videoBitrate(RV.tl.total,{audio:!!audio}), signal:QS.signal,
          onProgress:t=>{ ui.prog.firstChild.style.width=(t/RV.tl.total*100).toFixed(1)+"%"; } });
        ui.prog.hidden=true; ui.prog.firstChild.style.width="0";
        if (!rec){ s3.done("Video stopped","warn"); break; }
        R.videos.push({ ...rec, w:RV.w, h:RV.h, seconds:RV.tl.total, lang, settings:v, media:"" });
        s3.done("Video"+(ui.vLangs.length>1?" ("+LANG_NAME[lang]+")":"")+": "+fmtS(RV.tl.total)+", "+(rec.blob.size/1048576).toFixed(1)+" MB ✓");
      }
    }
    QS.result=R;
    /* 4. save and plan */
    if (Q.save&&!QS.signal.aborted){ const s4=step("Saving to the Library…"); const n=await saveAll(D,S,src,R); s4.done(n?"Saved "+n+(n===1?" file":" files")+" to the Library and Social › Saved ✓":"Not saved (sign in online to save to the Library)",n?"ok":"warn"); }
    if (Q.plan&&!QS.signal.aborted){ const day=planAll(S,src,R,plats,langs); step("").done("Planned for "+day+" in the calendar ✓"); }
  } catch(e){ step("").done("Stopped: "+(e&&e.message||"something went wrong. Try again."),"warn"); }
  finally { QS.busy=false; ui.go.disabled=false; ui.stop.hidden=true; }
  if (QS.result) ui.redraw();
}

/** Uploads every picture and video to the Library and adds each to Social › Saved with its caption. Returns how many. */
async function saveAll(D,S,src,R){
  const M=MK(), base=src.title.en||src.title.ar||"Post"; let n=0;
  for (const p of R.pictures){ if (p.media) continue;
    const blob=await canvasBlob(p.canvas,"image/jpeg",.92);
    const file=makerFileName(["dorma",base,p.net,p.formatName,p.lang==="ar"?"ar":"",p.w+"x"+p.h])+".jpg";
    const m=await addToLibrary(new File([blob],file,{type:"image/jpeg"}),{kind:"image",label:base+" · "+PLATFORM_NAME[p.net]+" "+p.formatName.toLowerCase()+(p.lang==="ar"?" · AR":""),category:M.categories.image});
    if (!m) return n; m.w=p.w; m.h=p.h; p.media=m.id; n++;
    M.archive.unshift(archiveItem({ kind:"image", name:base, media:m.id, net:p.net, format:p.format, w:p.w, h:p.h, lang:p.lang, caption:R.captions[p.net]||null, source:src.key }));
  }
  for (const v of R.videos){ if (v.media) continue;
    const file=makerFileName(["dorma",base,"video",v.lang==="ar"?"ar":"",new Date().toISOString().slice(0,10)])+"."+v.ext;
    const m=await addToLibrary(new File([v.blob],file,{type:v.blob.type}),{kind:"video",label:base+" · video"+(v.lang==="ar"?" · AR":""),category:M.categories.video});
    if (!m) return n; v.media=m.id; n++;
    M.archive.unshift(archiveItem({ kind:"video", name:base+" · video", media:m.id, net:"instagram", format:v.settings.size, w:v.w, h:v.h, seconds:v.seconds, lang:v.lang, settings:v.settings, caption:R.captions.instagram||R.captions.facebook||null, source:src.key }));
  }
  R.saved=true; save(); return n;
}
/** One drafted calendar entry per platform on the next rhythm day for this topic, with its caption and picture. */
function planAll(S,src,R,plats,langs){
  const day=nextRhythmDate(S,[src.topic,...(src.cats||[])]);
  plats.forEach(p=>{ const pic=R.pictures.find(x=>x.net===p&&x.lang===langs[0]&&x.media)||R.pictures.find(x=>x.net===p);
    S.posts.push(newEntry({ date:day, platform:p, status:"drafted", source:src.key, label:src.label, topic:src.topic,
      en:langs.includes("en")?(R.captions[p]||{}).en||"":"", ar:langs.includes("ar")?(R.captions[p]||{}).ar||"":"", image:pic&&pic.media||"", format:pic?pic.format:"" })); });
  R.planned=true; save(); return day;
}

/* ---------- what was made ---------- */
function resultCards(D,S,Q,src,langs,R,redraw){
  const out=[], base=src.title.en||src.title.ar||"Post";
  /* pictures */
  const grid=h("div",{class:"q-pics"});
  R.pictures.forEach(p=>{ const k=Math.min(1,300/Math.max(p.w,p.h)), cv=h("canvas",{class:"q-pic-cv",width:Math.round(p.w*k),height:Math.round(p.h*k),"aria-label":PLATFORM_NAME[p.net]+" "+p.formatName});
    cv.getContext("2d").drawImage(p.canvas,0,0,cv.width,cv.height);
    grid.append(h("div",{class:"q-pic"},cv,h("b",{html:PLAT_IC[p.net]+esc(PLATFORM_NAME[p.net])}),h("small",{class:"mono",text:p.formatName+" · "+p.w+"×"+p.h+(langs.length>1?" · "+LANG_NAME[p.lang]:"")+(p.media?" · saved":"")}),
      h("button",{class:"btn sm",type:"button",html:IC.down+"JPG",onclick:async()=>download(await canvasBlob(p.canvas,"image/jpeg",.92),makerFileName(["dorma",base,p.net,p.formatName,p.lang==="ar"?"ar":""])+".jpg")}))); });
  out.push(card(h("span",{class:"grow"},"Pictures"),h("span",{class:"mono",text:String(R.pictures.length)}),grid));
  /* captions */
  Object.keys(R.captions).forEach(p=>{
    const cols=h("div",{class:"soc-caps"+(langs.length>1?" two":"")});
    langs.forEach(l=>{ const t=h("textarea",{class:"soc-text",rows:9,"aria-label":PLATFORM_NAME[p]+" caption "+LANG_NAME[l]}); t.value=R.captions[p][l]||""; if (l==="ar"){ t.dir="rtl"; t.lang="ar"; }
      const count=h("span",{class:"soc-count mono"}), max=+S.platforms[p].max||2200, sync=()=>{ const n=[...t.value].length; count.textContent=n+" / "+max; count.classList.toggle("over",n>max); };
      t.addEventListener("input",()=>{ R.captions[p][l]=t.value; sync(); }); sync();
      cols.append(h("div",{class:"soc-cap"},h("div",{class:"soc-cap-head"},h("b",{text:LANG_NAME[l]}),count,h("span",{class:"grow"}),h("button",{class:"btn sm",type:"button",html:IC.copy+"Copy",onclick:()=>copyText(t.value,PLATFORM_NAME[p]+" caption copied")})),t)); });
    out.push(card(h("span",{class:"grow soc-plat",html:PLAT_IC[p]+esc(PLATFORM_NAME[p])+" caption"}),h("span",{class:"mono",text:R.capWay==="ai"?"written with AI":"from the site's words"}),cols));
  });
  if (R.capNotes.length) out.push(h("p",{class:"q-warn",text:R.capNotes.join(" ")}));
  /* video */
  R.videos.forEach(v=>{ const url=v.url||(v.url=URL.createObjectURL(v.blob));
    out.push(card(h("span",{class:"grow"},"Video"+(R.videos.length>1?" · "+LANG_NAME[v.lang]:"")),h("span",{class:"mono",text:v.w+"×"+v.h+" · "+fmtS(v.seconds)+(v.media?" · saved":"")}),
      h("video",{src:url,controls:true,playsinline:true,class:"mk-video q-video"}),
      h("div",{class:"mk-row"},h("button",{class:"btn sm",type:"button",html:IC.down+"Download "+v.ext.toUpperCase(),onclick:()=>download(v.blob,makerFileName(["dorma",base,"video",v.lang==="ar"?"ar":""])+"."+v.ext)}),
        h("button",{class:"btn sm",type:"button",text:"Change it in Video maker",title:"Opens these video settings in Social › Video maker to change slides, music or timing and make it again",onclick:()=>{ MK().video=normalizeVideo(v.settings); save(); openPanel("socialVideo"); }})),
      v.ext==="webm"?h("p",{class:"hint",text:"Saved as WebM: Instagram doesn't take WebM, so make Instagram videos in Chrome 126+ or Safari, which save MP4."}):null)); });
  /* save and plan */
  const plats=Object.keys(R.captions);
  const saveB=h("button",{class:"btn primary sm",type:"button",html:IC.up+(R.saved?"Saved ✓":"Save all to the Library"),disabled:R.saved,onclick:async()=>{ saveB.disabled=true; const n=await saveAll(D,S,src,R); toast(n?"Saved "+n+" files to the Library and Social › Saved.":"Nothing saved."); redraw(); }});
  const planB=h("button",{class:"btn sm",type:"button",html:IC.plus+(R.planned?"Planned ✓":"Plan it in the calendar"),disabled:R.planned||!plats.length,title:"A drafted post for each platform on the next rhythm day, with its caption and picture",onclick:()=>{ const day=planAll(S,src,R,plats,langs); toast("Planned for "+day+". Open the calendar to change the day."); redraw(); }});
  out.push(card("Next",h("div",{class:"mk-row"},saveB,planB,h("button",{class:"btn sm",type:"button",text:"Open Saved",onclick:()=>openPanel("socialSaved")}),h("button",{class:"btn sm",type:"button",text:"Open the calendar",onclick:()=>openPanel("socialCal")}))));
  return out;
}

/* ---------- what one click makes (its settings) ---------- */
function settingsCard(D,Q,langs,redraw){
  const box=h("details",{class:"q-set",open:QS.settings}); box.addEventListener("toggle",()=>{ QS.settings=box.open; });
  box.append(h("summary",{text:"What one click makes"}));
  if (!QS.settings){ box.addEventListener("toggle",()=>{ if (box.open) redraw(); },{once:true}); return card(box); }
  /* pictures */
  const pics=h("div",{class:"q-set-pics"});
  Q.pictures.forEach((p,i)=>{
    pics.append(h("div",{class:"q-set-pic"},
      h("label",{class:"toggle"},h("input",{type:"checkbox",checked:p.on,onchange:e=>{ p.on=e.target.checked; save(); redraw(); }}),h("span",{html:PLAT_IC[p.net]+esc(PLATFORM_NAME[p.net])})),
      choice(p,"format","Size",FORMATS[p.net].map(([k,l,w,hh])=>[k,l+" "+w+"×"+hh]),{onChange:redraw}),
      choice(p,"layout","Template",LAYOUTS),
      choice(p,"logoSpot","Logo spot",LOGO_SPOTS),
      h("button",{class:"x",type:"button",title:"Remove this picture","aria-label":"Remove this picture",html:IC.x,onclick:()=>{ Q.pictures.splice(i,1); save(); redraw(); }})));
  });
  const addPic=h("div",{class:"mk-row"}); PLATFORMS.forEach(([n,l])=>addPic.append(h("button",{class:"btn sm",type:"button",html:IC.plus+esc(l),onclick:()=>{ Q.pictures.push({ id:"q-"+Date.now().toString(36), on:true, net:n, format:FORMATS[n][0][0], layout:"full", logoSpot:"tr" }); QS.settings=true; save(); redraw(); }})));
  addPic.append(h("button",{class:"btn sm",type:"button",text:"Back to the suggested pictures",onclick:()=>{ Q.pictures=JSON.parse(JSON.stringify(QUICK_DEFAULTS.pictures)); save(); redraw(); }}));
  const V=Q.video, tracks=audioItems(D);
  box.append(
    h("h4",{text:"Pictures"}),pics,addPic,
    h("div",{class:"fields"},
      choice(Q,"style","Colours",STYLE_LIST,{onChange:redraw,hint:Q.style==="site"?"From Design › Colours and type.":""}),
      Q.style==="custom"?h("div",{class:"field wide"},colourRow(Q.custom,()=>{})):null,
      choice(Q,"logo","Logo",logoOptions(D)),
      slider(Q,"logoSize","Logo size",{min:.4,max:2.5,step:.1,fmt:x=>Math.round(x*100)+"%"}),
      choice(Q,"eyebrow","Small line above the title",EYEBROWS),
      h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:Q.textOn,onchange:e=>{ Q.textOn=e.target.checked; save(); }}),"Put the first sentence on the picture")),
      h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:Q.overlays,onchange:e=>{ Q.overlays=e.target.checked; save(); }}),"Use the Library's colour overlay")),
      ...langs.map(l=>biLine(Q,"cta",l,"Button on the picture · "+LANG_NAME[l]+" (empty: no button)"))),
    h("h4",{text:"Captions"}),
    h("div",{class:"fields"},choice(Q,"captions","Captions",CAPTION_WAYS,{hint:"Each platform's style, hashtags and link come from Social settings."})),
    h("h4",{text:"Video"}),
    h("div",{class:"fields"},
      h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:V.on,onchange:e=>{ V.on=e.target.checked; save(); redraw(); }}),"Make a short video too")),
      V.on?choice(V,"size","Video size",VIDEO_SIZES.map(([k,l])=>[k,l]),{onChange:redraw}):null,
      V.on?choice(V,"layout","Slide layout",VIDEO_LAYOUTS):null,
      V.on?choice(V,"anim","How slides arrive",SLIDE_ANIMS):null,
      V.on?slider(V,"slides","Most slides",{min:1,max:10,step:1,fmt:x=>String(x),onChange:redraw,hint:"The title first, then the post's headings or the page's points."}):null,
      V.on?slider(V,"perSlide","Seconds per slide",{min:LIMITS.slideMin,max:LIMITS.slideMax,step:.5,unit:" s",onChange:redraw}):null,
      V.on&&langs.length>1?choice(V,"langs","Language",VIDEO_LANGS,{onChange:redraw}):null,
      V.on?h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:V.intro,onchange:e=>{ V.intro=e.target.checked; save(); redraw(); }}),"Open with the logo")):null,
      V.on?choice(V,"music","Music",[["","No music"],...tracks.map(m=>[m.id,plain(m.label)])],{hint:tracks.length?"Only music you uploaded to the Library.":"No music in the Library yet: add it in Social › Video maker."}):null,
      ...(V.on?langs.map(l=>biLine(V,"outro",l,"Closing message · "+LANG_NAME[l])):[])),
    h("h4",{text:"When it's made"}),
    h("div",{class:"fields"},
      h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:Q.save,onchange:e=>{ Q.save=e.target.checked; save(); redraw(); }}),"Save everything to the Library and Social › Saved")),
      h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:Q.plan,onchange:e=>{ Q.plan=e.target.checked; save(); redraw(); }}),"Plan a drafted post for each platform on the next rhythm day"))));
  return card(box);
}
function biLine(obj,key,lang,label){
  const i=h("input",{type:"text",value:(obj[key]||{})[lang]||"","aria-label":label}); if (lang==="ar"){ i.dir="rtl"; i.lang="ar"; }
  i.addEventListener("input",()=>{ obj[key]={...(obj[key]||{}),[lang]:i.value}; save(); });
  return h("div",{class:"field"},h("label",{text:label}),i);
}

export { panelQuick, openQuick };
