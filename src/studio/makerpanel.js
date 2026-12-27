/* ================= STUDIO › SOCIAL › VIDEO MAKER, POST PICTURES, SAVED =================
   Video maker: a short video from a few services (one slide each), the logo opening, a closing message and music
   uploaded to the Library, drawn and recorded in this browser and saved to the Library.
   Post pictures: one design turned into a picture for each network at its size, with a template and logo spot per
   network, the site's or other colours, and captions written from the site or with AI.
   Saved: every finished video and picture, to open again, download, copy its caption or plan in the calendar.
   The settings and the archive are kept in the social plan (editors only, never published). */
import { oneRow, tapRow, dockPreview } from './shortphone';
import { h, esc, plain, mediaItem, mediaUrl } from './core';
import { Store, Social, scheduleSocialSave } from './store';
import { ensureCategory } from './data';
import { IC, card, toast, openPanel, mediaPicker, confirmInline, assetsApi, touch, mediaThumb, advBox } from './admin';
import { copyText, saveNote, withSocial, LANG_NAME, PLAT_IC } from './socialpanel';
import { sourceSelect } from './sourcepick';
import { PLATFORMS, PLATFORM_NAME, FORMATS, formatOf, socialSources, buildCaption, newEntry, nextRhythmDate } from './social';
import { aiButton } from './ai';
import { VIDEO_SIZES, VIDEO_LAYOUTS, LAYOUTS, SLIDE_ANIMS, LOGO_ANIMS, LOGO_SPOTS, STYLES, STYLE_LIST, LIMITS, styleColors, makerSources,
  normalizeMaker, normalizeVideo, normalizePost, slideFrom, videoTimeline, videoBitrate, pickVideoType, archiveItem, makerFileName,
  STORY_TEXT, storySources, slidesFromStory, POST_TEMPLATES, templateFrom, applyTemplate,
  SECOND_PIC, SLIDE_LAYOUTS, PIC_MOTIONS, TEXT_ANIMS, STICKER_SHAPES, STICKER_SPOTS, STICKER_COLOURS, STICKER_WORDS, normalizeSticker, contactFromSite , RECORD_MODES, recordModeFor } from './maker';
import { AD_TEMPLATES, applyAdTemplate, adTemplateFrom, pairSlides, storiesFor, fmtEnds } from './adtemplates';
import { askConfirm } from './confirmdlg';
import { makerSubs, subsOf, SUB_PLACES, SUB_SIZES } from './subtitles';
import { looksField, aimField } from './videofxpanel';
import { SPARK, aiCaptionsReady, writeAiCaptions } from './socialaipanel';
import { drawableFor, focusOf, loadLogos, loadFontsFor, lookFrom, overlayOf, player, recordVideo, loadAudio, canvasBlob, drawCard, smoothOk } from './makerart';
import { VOICE_CAT, voOf } from './voiceover';
import { videoSound } from './voicesound';
import { voiceCard } from './voicepanel';
import './maker.css';

const MAX_BYTES = 25*1024*1024;
const save = () => scheduleSocialSave();
const SS = () => Social.data;
const MK = () => { const S=SS(); if (!S.maker||!S.maker._ok){ S.maker=normalizeMaker(S.maker); Object.defineProperty(S.maker,"_ok",{value:true,enumerable:false}); } return S.maker; };
const siteLangs = () => { const l=Store.draft&&Store.draft.site.languages; return l==="ar"?["ar"]:l==="both"?["en","ar"]:["en"]; };
const fmtS = s => (Math.round(s*10)/10).toFixed(1).replace(/\.0$/,"")+" s";
const debounce = (fn,ms) => { let t=0; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; };
const audioItems = D => (D.media||[]).filter(m=>m&&m.kind==="audio"&&!m.hidden&&m.category!==VOICE_CAT&&mediaUrl(m));   // voices are kept apart from music

/* ---------- small fields ---------- */
let fid=0;
function choice(obj,key,label,options,{onChange=()=>{},hint=""}={}){
  const id="mk-"+(++fid), s=h("select",{id});
  options.forEach(([v,l])=>s.append(h("option",{value:String(v),text:l,selected:String(obj[key])===String(v)})));
  s.addEventListener("change",()=>{ const o=options.find(x=>String(x[0])===s.value); obj[key]=o?o[0]:s.value; save(); onChange(obj[key]); });
  return h("div",{class:"field"},h("label",{for:id,text:label}),s,hint?h("span",{class:"hint",text:hint}):null);
}
/* ---------- spoken-word subtitles on clips (subtitles.js) ---------- */
/** Show or hide the subtitles of slide clips that have some, where they sit and how big. */
function subsFields(D,v,sources,onChange){
  const byKey=new Map(sources.map(x=>[x.key,x])), n=v.slides.filter(s=>{ const src=byKey.get(s.key); return !!subsOf(D,s.image||(src&&src.image)||""); }).length;
  if (!n) return [h("p",{class:"hint field wide",style:"margin:0",text:"Video clips with speech can show subtitles here: make them first in Library → the video → Subtitles from speech (free)."})];
  return [choice(v,"subs","Subtitles on video clips",[["auto","Show them ("+n+(n===1?" clip has":" clips have")+" subtitles)"],["off","Don't show"]],{onChange,hint:"In the video's language. Edit the words in Library → the video → Subtitles from speech."}),
    v.subs!=="off"?choice(v,"subsAt","Where the subtitles sit",SUB_PLACES,{onChange}):null,
    v.subs!=="off"?choice(v,"subsSize","Subtitle size",[["","As set on each video"],...SUB_SIZES],{onChange}):null].filter(Boolean);
}
/* ---------- "How to make the video": Live recording or Smooth (frame by frame) ---------- */
/** The mode this video will be made with (its own choice, else the studio default; Live where Smooth can't run). */
const modeOf = v => recordModeFor(v,MK().recordMode,smoothOk());
const modeName = k => (RECORD_MODES.find(x=>x[0]===k)||RECORD_MODES[1])[1];
/** The choice for one video, with the studio default in a closed Advanced box. onChange(): redraw hints. */
function recordModeField(v,onChange=()=>{}){
  const can=smoothOk(), wrap=h("div",{class:"mk-mode"});
  const draw=()=>{ wrap.textContent="";
    const opts=RECORD_MODES.map(([k,l])=>[k,k===""?l+" ("+modeName(MK().recordMode)+")":l]);
    const hint=can?(RECORD_MODES.find(x=>x[0]===modeOf(v))||[])[2]||"":"This browser can't make smooth videos, so it records live. Use Chrome or Edge on a computer for Smooth.";
    wrap.append(choice(v,"record","How to make the video",opts,{ hint, onChange:()=>{ draw(); onChange(); } }),
      advBox(["Studio default"],h("div",{class:"fields"},choice(MK(),"recordMode","Studio default for all videos",RECORD_MODES.slice(1).map(([k,l])=>[k,l]),
        { hint:"Used by every video left on \"Studio default\", and by One click.", onChange:()=>{ draw(); onChange(); } })))); };
  draw(); return wrap;
}
/** The line under the button: how long it takes and what file it makes. */
function modeHint(mode,type,seconds,count=1){
  const each=count>1?" each, about "+fmtS(seconds*count)+" for all":"";
  const file=type?" Saved as "+type.ext.toUpperCase()+(type.ext==="webm"?": Instagram doesn't take WebM, so make Instagram videos in Chrome 126+ or Safari, which save MP4.":"."):"";
  return mode==="smooth"
    ? "Smooth: every frame is drawn one by one, so nothing is dropped. It can take longer than the video ("+fmtS(seconds)+each+"), more when slides have video clips. You can use other tabs meanwhile. Saved as MP4 where the browser allows, else WebM."
    : "It plays through once in real time while it records ("+fmtS(seconds)+each+"). Keep this tab open and in front."+file;
}
function chips(obj,key,options,onChange=()=>{}){
  const box=h("div",{class:"chips"}), draw=()=>{ box.textContent=""; options.forEach(([v,l,title])=>box.append(h("button",{type:"button",class:"chip"+(obj[key]===v?" on":""),"aria-pressed":String(obj[key]===v),title:title||null,text:l,onclick:()=>{ obj[key]=v; save(); draw(); onChange(v); }}))); };
  draw(); return box;
}
function slider(obj,key,label,{min,max,step=.1,unit="",onChange=()=>{},hint="",fmt=v=>v+unit}){
  const id="mk-"+(++fid), out=h("output",{class:"mono",for:id,text:fmt(+obj[key])});
  const r=h("input",{id,type:"range",min,max,step,value:obj[key]});
  r.addEventListener("input",()=>{ obj[key]=+r.value; out.textContent=fmt(+r.value); save(); onChange(+r.value); });
  return h("div",{class:"field"},h("label",{for:id},label+" ",out),r,hint?h("span",{class:"hint",text:hint}):null);
}
/** A text box for one language of an {en,ar} value, with the AI button. */
function line(obj,key,lang,label,{area=false,rows=2,placeholder="",onChange=()=>{},wide=true,ai=true,group=""}={}){
  if (!obj[key]||typeof obj[key]!=="object") obj[key]={en:"",ar:""};
  const id="mk-"+(++fid), el=area?h("textarea",{id,rows}):h("input",{id,type:"text"});
  el.value=obj[key][lang]||""; if (placeholder) el.placeholder=placeholder; if (lang==="ar"){ el.dir="rtl"; el.lang="ar"; }
  el.addEventListener("input",()=>{ obj[key][lang]=el.value; save(); onChange(); });
  const wrap=h("div",{class:"field"+(wide?" wide":"")});
  const lab=h("div",{class:"lab-row"},h("label",{for:id,text:label}));
  if (ai) lab.append(aiButton({ label, group:group||"Social", kind:area?"area":"text", key, langs:[lang], root:wrap,
    get:()=>({...obj[key]}), set:v=>{ if (v[lang]!=null){ obj[key][lang]=v[lang]; el.value=v[lang]; save(); onChange(); } }, image:()=>null }));
  wrap.append(lab,el); return wrap;
}
function colourRow(obj,onChange){
  const row=h("div",{class:"mk-colours"});
  [["bg","Background"],["bg2","Second background"],["text","Words"],["accent","Accent"]].forEach(([k,l])=>{
    const i=h("input",{type:"color",value:obj[k]||"#000000","aria-label":l}); i.addEventListener("input",()=>{ obj[k]=i.value; save(); onChange(); });
    row.append(h("label",{class:"mk-col"},i,h("span",{text:l}))); });
  return row;
}
function logoOptions(D){
  const L=(D.site&&D.site.logos)||{}, opts=[["auto","Automatic: white on dark, colour on light"],["white","White logo"],["colour","Colour logo"]];
  (L.versions||[]).forEach(v=>{ if (v&&v.id) opts.push([v.id,(v.name||"Added logo")+(v.svg?" (SVG)":"")]); });
  return opts;
}
const hasSvgLogo = (D,choice) => { const L=(D.site&&D.site.logos)||{}, vs=L.versions||[];
  const ids=choice==="auto"?[L.white,L.colour]:[choice==="white"?L.white:choice==="colour"?L.colour:choice];
  return ids.some(id=>{ const v=vs.find(x=>x&&x.id===id); return v&&typeof v.svg==="string"&&v.svg.trim().startsWith("<"); }); };

/* ---------- the Library: music and finished files ---------- */
/** Uploads a file to the Library (Supabase Storage) and adds it as an item. Returns the item, or null. */
async function addToLibrary(file,{kind,label,category}){
  const api=assetsApi; if (!api){ toast("Sign in to the studio online to save to the Library."); return null; }
  if (file.size>MAX_BYTES){ toast("The file is "+(file.size/1048576).toFixed(1)+" MB, over the Library's 25 MB limit. Make it shorter."); return null; }
  const D=Store.draft, cat=ensureCategory(D,category||"social-media");
  const r=await api.upload(file,label);
  const m={ id:"m-"+Date.now().toString(36)+Math.random().toString(36).slice(2,5), label, kind, assetId:r.id, url:r.url, category:cat, tags:["social"], alt:"", bytes:file.size, added:new Date().toISOString() };
  D.media.push(m); touch(); return m;
}
const audioType = f => f.type||({mp3:"audio/mpeg",m4a:"audio/mp4",aac:"audio/aac",wav:"audio/wav",ogg:"audio/ogg"})[(f.name.split(".").pop()||"").toLowerCase()]||"audio/mpeg";
function musicUpload(onDone){
  const up=h("input",{type:"file",accept:"audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/ogg,audio/webm,.mp3,.m4a,.aac,.wav,.ogg",hidden:true});
  up.addEventListener("change",async()=>{ const f=up.files&&up.files[0]; up.value=""; if (!f) return;
    try { toast("Uploading "+f.name+"…"); const label=f.name.replace(/\.[^.]+$/,"").replace(/[-_]+/g," ").trim()||"Music";
      const m=await addToLibrary(new File([f],f.name,{type:audioType(f)}),{kind:"audio",label,category:MK().categories.music});
      if (m){ toast("Added "+label+" to the Library (Music)."); onDone(m); } }
    catch(e){ toast("Upload failed: "+(e&&e.message||"try again")+(/mime|type/i.test(e&&e.message||"")?". The music file types arrive with this update's database change.":"")); } });
  return [up,h("button",{class:"btn sm",type:"button",html:IC.up+"Upload music",title:"MP3, M4A, WAV or OGG, up to 25 MB. Only music you have the right to use.",onclick:()=>up.click()})];
}
/** "Start the clip at": for a slide whose picture is an uploaded video clip. A small player shows that moment;
    the slider goes up to the clip's length. Empty (null) for pictures and YouTube/Vimeo embeds. */
function clipStartField(D,s,id,onChange=()=>{}){
  const m=id?mediaItem(D,id):null; if (!m||m.kind!=="video"||m.embed||!mediaUrl(m)) return null;
  s.clipStart=Math.max(0,+s.clipStart||0);
  const vid=h("video",{class:"mk-clip",src:mediaUrl(m),muted:true,playsinline:true,preload:"metadata","aria-label":"The clip at its start time"});
  vid.muted=true;
  const fmt=x=>{ const t=Math.max(0,+x||0), mm=Math.floor(t/60), ss=(t-mm*60).toFixed(1).padStart(4,"0"); return mm+":"+ss; };
  const out=h("output",{class:"mono",text:fmt(s.clipStart)}), r=h("input",{type:"range",min:0,max:Math.max(1,s.clipStart),step:.1,value:s.clipStart,"aria-label":"Start the clip at (seconds)"});
  const set=v=>{ s.clipStart=Math.round(Math.max(0,v)*10)/10; out.textContent=fmt(s.clipStart); try { vid.currentTime=s.clipStart; } catch { /* not ready */ } save(); onChange(); };
  vid.addEventListener("loadedmetadata",()=>{ if (vid.duration>0&&isFinite(vid.duration)){ r.max=String(Math.max(.1,vid.duration-.3).toFixed(1)); if (s.clipStart>+r.max) set(+r.max); } try { vid.currentTime=s.clipStart||.05; } catch { /* not ready */ } });
  r.addEventListener("input",()=>set(+r.value));
  return h("div",{class:"field wide mk-clipstart"},h("label",{},"Start the clip at ",out),h("div",{class:"mk-clip-row"},vid,r),h("span",{class:"hint",text:"Drag to the moment the clip should start. If the slide is longer than the rest of the clip, it plays again from this point."}));
}
function download(blob,name){ const a=h("a",{href:URL.createObjectURL(blob),download:name}); document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }

/** The music of a video: track, upload, volume, start and fade (Video maker and Video templates). */
function musicCard(v,{ title="Music", refresh, redraw }){
  const D=Store.draft, tracks=audioItems(D), [up,upBtn]=musicUpload(m=>{ v.music=m.id; save(); redraw(); });
  const listen=h("audio",{controls:true,preload:"none",class:"mk-audio",src:v.music&&mediaItem(D,v.music)?mediaUrl(mediaItem(D,v.music)):null});
  return card(title,h("p",{class:"adm-intro",style:"margin:0",text:"Only music you upload to the Library (Music). Use tracks you have the right to use: social networks mute or remove videos with music they can't clear."}),
    h("div",{class:"fields"},
      choice(v,"music","Track",[["","No music"],...tracks.map(m=>[m.id,plain(m.label)])],{onChange:()=>{ VS.audio={id:"",buf:null}; redraw(); },hint:tracks.length?"":"No music in the Library yet: upload a track."}),
      h("div",{class:"field"},h("label",{text:"Add a track"}),h("div",{class:"mk-row"},upBtn,up)),
      v.music?slider(v,"volume","Volume",{min:0,max:1,step:.05,fmt:x=>Math.round(x*100)+"%",onChange:refresh}):null,
      v.music?h("div",{class:"field"},h("label",{text:"Start the music at (seconds into the track)"}),(()=>{ const n=h("input",{type:"number",min:0,step:.5,value:v.musicStart}); n.addEventListener("input",()=>{ v.musicStart=Math.max(0,+n.value||0); save(); refresh(); }); return n; })()):null,
      v.music?h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:v.fadeOut,onchange:e=>{ v.fadeOut=e.target.checked; save(); refresh(); }}),"Fade out at the end")):null,
      v.music?h("div",{class:"field wide"},listen):null));
}
/** The sound of a video, ready to play or record: the music, and the voices mixed over it (voicesound.js). note(text): something didn't load. */
async function soundOf(D,v,tl,note=()=>{}){
  let music=null; if (v.music){ try { music=await musicBuffer(D,v.music); } catch { note("The music file didn't load, so there is no music."); } }
  return videoSound(D,v,tl,music,{ onMissing:n=>note(n+(n===1?" voice file":" voice files")+" didn't load, so "+(n===1?"that scene is":"those scenes are")+" silent.") });
}

/* ================= VIDEO MAKER ================= */
const VS = { player:null, rendering:null, result:null, adding:false, story:false, adPick:"", startFrom:"", q:"", cache:new Map(), audio:{ id:"", buf:null } };
async function cachedDrawable(D,id,W,H){
  if (!id) return null; const k=id+"@"+W+"x"+H; if (VS.cache.has(k)) return VS.cache.get(k);
  const p=drawableFor(D,id,W,H); VS.cache.set(k,p); const r=await p; if (!r) VS.cache.delete(k); return r;
}
/** Everything the drawing needs for this video: sizes, timing, look, logos, pictures and words. */
async function buildVideo(D,v,sources){
  const [,,W,H]=VIDEO_SIZES.find(s=>s[0]===v.size)||VIDEO_SIZES[0], lang=v.lang, rtl=lang==="ar";
  const colors=styleColors(D,v.style,v.custom);
  await loadFontsFor(colors);
  const logos=await loadLogos(D,v.logo,{frames:v.logoAnim==="draw",accent:colors.accent});
  const look=lookFrom(colors,logos,v.logoSize,v.edgeSpace);
  const byKey=new Map(sources.map(s=>[s.key,s]));
  const steps=v.layout==="steps"?v.slides.map(s=>({ title:(s.title[lang]||"").trim() })):null;
  const stepsTitle=v.layout==="steps"?((v.stepsTitle[lang]||"").trim()||(v.from&&v.from.label[lang])||""):"";
  const cards=await Promise.all(v.slides.map(async (s,i)=>{ const src=byKey.get(s.key)||{}, id=s.image||src.image||"";
    const img=await cachedDrawable(D,id,W,H), f=focusOf(D,id);
    const layout=s.layout&&v.layout!=="steps"?s.layout:v.layout;
    const after=SECOND_PIC[layout]&&s.after?await cachedDrawable(D,s.after,W,H):null, af=focusOf(D,s.after);
    const A=v.ad, w=k=>(A[k]&&A[k][lang]||"").trim(), st=s.sticker;
    return { layout, img, aim:s.aim||null, stepLine:v.stepLine, fx:f.fx, fy:f.fy, overlay:overlayOf(D,id,v.overlays), eyebrow:"", title:(s.title[lang]||"").trim(), text:s.showText&&v.showText?(s.text[lang]||"").trim():"",
      cta:["steps","reveal"].includes(layout)?"":w("cta"), rtl, logoSpot:v.logoSpot, steps, cur:i, stepsTitle,
      after, afx:af.fx, afy:af.fy, afterOverlay:after?overlayOf(D,s.after,v.overlays):null, beforeLabel:w("before"), afterLabel:w("after"),
      badge:layout==="offer"?w("badge"):"", ends:layout==="offer"?fmtEnds(A.ends,lang):"", endsLabel:w("endsLabel"),
      anim:s.anim||"", motion:s.motion||"", ta:s.textAnim||"", clipStart:+s.clipStart||0, subs:makerSubs(D,id,v), vo:voOf(v,s), sticker:st&&st.on?{...st,text:(st.text[lang]||"").trim()}:null }; }));
  const oImg=v.outro.image?await cachedDrawable(D,v.outro.image,W,H):null, of=focusOf(D,v.outro.image);
  return { w:W, h:H, tl:videoTimeline(v), look, cards, rtl, anim:v.anim, motion:v.motion, ta:v.textAnim, logoAnim:v.logoAnim, count:v.ad.count, voice:v.voice.on&&v.voice.caption?v.voice:null, intro:{ line:(v.intro.line[lang]||"").trim(), vo:voOf(v,v.intro) },
    outro:{ title:(v.outro.title[lang]||"").trim(), line:(v.outro.line[lang]||"").trim(), img:oImg, fx:of.fx, fy:of.fy, showLogo:v.outro.showLogo,
      cta:(v.outro.cta[lang]||"").trim(), contact:{...v.outro.contact}, vo:voOf(v,v.outro) } };
}
async function musicBuffer(D,id){
  if (!id) return null; if (VS.audio.id===id&&VS.audio.buf) return VS.audio.buf;
  const m=mediaItem(D,id); if (!m||m.kind!=="audio") return null;
  const buf=await loadAudio(mediaUrl(m)); VS.audio={ id, buf }; return buf;
}

/** Opens Video maker with this carousel or flow (a storySources key): straight in when the video is empty, else it asks first. */
function videoFrom(key){ VS.startFrom=key; openPanel("socialVideo"); }
function panelVideo(body){
  withSocial(body,()=>{
    const D=Store.draft, v=MK().video, sources=makerSources(D), langs=siteLangs();
    if (!langs.includes(v.lang)) v.lang=langs[0];
    body.append(h("p",{class:"adm-intro",text:"Make a short video from a few services: the logo opens it, each service gets a slide with its picture and title, and a closing message ends it. Music comes only from files you upload to the Library. The video is drawn in this browser and saved to the Library, ready to post."}),saveNote());
    const left=h("div",{class:"mk-left"}), right=h("div",{class:"mk-right"});
    body.append(h("div",{class:"mk-cols"},left,right));
    const refresh=debounce(()=>preview(),300), redraw=()=>{ drawLeft(); refresh(); };

    /* ---- the preview ---- */
    const stage=h("div",{class:"mk-stage"}), cv=h("canvas",{class:"mk-canvas","aria-label":"Video preview"}), status=h("p",{class:"mk-status mono",role:"status"});
    const playB=h("button",{class:"btn sm primary",type:"button",text:"▶ Play"}), scrub=h("input",{type:"range",min:0,max:1,step:.01,value:0,"aria-label":"Time"}), time=h("span",{class:"mono mk-time"});
    stage.append(cv); right.append(card(h("span",{class:"grow"},"Preview"),stage,h("div",{class:"mk-transport"},playB,scrub,time),status)); dockPreview(right,stage);
    playB.addEventListener("click",()=>{ const p=VS.player; if (!p) return; stopAt=0; if (p.playing()) p.pause(); else p.play(); });
    scrub.addEventListener("input",()=>{ stopAt=0; VS.player&&VS.player.seek(+scrub.value); });
    let tok=0, stopAt=0;
    const playScene=(a,b)=>{ const p=VS.player; if (!p) return; p.pause(); p.seek(a); stopAt=b-.03; p.play(); stage.scrollIntoView({block:"nearest",behavior:"smooth"}); };
    async function preview(){
      const my=++tok; status.textContent="Getting the pictures ready…";
      try {
        const R=await buildVideo(D,normalizeVideo(v),sources); if (my!==tok) return;
        const scale=Math.min(1,720/Math.max(R.w,R.h)); cv.width=Math.round(R.w*scale); cv.height=Math.round(R.h*scale);
        if (VS.player){ VS.player.destroy(); VS.player=null; }
        const notes=[], sound=await soundOf(D,normalizeVideo(v),R.tl,t=>notes.push(t));
        if (my!==tok) return;
        const off=document.createElement("canvas"); off.width=R.w; off.height=R.h;   // drawn full size, copied smaller
        VS.player=scaledPlayer(cv,off,R,{ ...sound, onTime:t=>{ if (stopAt&&t>=stopAt&&VS.player&&VS.player.playing()){ stopAt=0; VS.player.pause(); } scrub.max=String(R.tl.total); scrub.value=String(t); time.textContent=fmtS(t)+" / "+fmtS(R.tl.total); playB.textContent=VS.player&&VS.player.playing()?"❚❚ Pause":"▶ Play"; } });
        const miss=["steps","bold"].includes(v.layout)?0:R.cards.filter(c=>!c.img).length;
        status.textContent=[VIDEO_SIZES.find(s=>s[0]===v.size)[1].split(" · ")[0]+" · "+R.w+"×"+R.h, fmtS(R.tl.total), miss?miss+(miss===1?" slide has":" slides have")+" no picture that can go in a video (big words instead)":"",...notes].filter(Boolean).join(" · ");
      } catch(e){ status.textContent="Couldn't draw the preview: "+(e&&e.message||"try again"); }
    }

    /* ---- the settings ---- */
    function drawLeft(){
      left.textContent="";
      const lang=v.lang, tl=videoTimeline(v);
      /* 1. services */
      const list=h("div",{class:"mk-slides"});
      v.slides.forEach((s,i)=>{ const src=sources.find(x=>x.key===s.key);
        const row=h("div",{class:"mk-slide"});
        const nm=h("b",{class:"grow",text:src?(src.title[lang]||src.title.en||src.title.ar):"(no longer on the site)"}), th=s.image||(src&&src.image);
        const head=h("div",{class:"mk-slide-head"},h("span",{class:"mk-n mono",text:String(i+1).padStart(2,"0")}),th?h("span",{class:"slide-th"},mediaThumb(th)):null,nm,
          h("button",{class:"x",type:"button",title:"Earlier","aria-label":"Move earlier",disabled:i===0,text:"↑",onclick:()=>{ v.slides.splice(i-1,0,v.slides.splice(i,1)[0]); save(); redraw(); }}),
          h("button",{class:"x",type:"button",title:"Later","aria-label":"Move later",disabled:i===v.slides.length-1,text:"↓",onclick:()=>{ v.slides.splice(i+1,0,v.slides.splice(i,1)[0]); save(); redraw(); }}),
          h("button",{class:"x",type:"button",title:"Remove","aria-label":"Remove this slide",html:IC.x,onclick:()=>{ v.slides.splice(i,1); save(); redraw(); }}));
        const pic={ image:s.image||(src&&src.image)||"" };
        row.append(head,h("div",{class:"fields"},
          line(s,"title",lang,"Slide title (empty: no title)",{onChange:refresh,placeholder:src?(src.title[lang]||""):"",group:"Video slide"}),
          h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:s.showText,onchange:e=>{ s.showText=e.target.checked; save(); redraw(); }}),"Show a line of text")),
          s.showText?line(s,"text",lang,"Text",{area:true,rows:2,onChange:refresh,group:"Video slide"}):null,
          h("div",{class:"field wide"},h("label",{text:"Picture"}),mediaPicker(pic,"image",{},()=>{ s.image=pic.image; save(); refresh(); drawLeft(); }),h("span",{class:"hint",text:"Starts with the service's own picture. Pictures, generated scenes and uploaded video clips can go in a video (clips play silently; YouTube or Vimeo links can't)."})),
          clipStartField(D,s,s.image||(src&&src.image)||"",refresh),
          (()=>{ const lay=s.layout&&v.layout!=="steps"?s.layout:v.layout; return SECOND_PIC[lay]?h("div",{class:"field wide"},h("label",{text:SECOND_PIC[lay]}),mediaPicker(s,"after",{allowNone:true},()=>{ save(); refresh(); drawLeft(); }),
            h("span",{class:"hint",text:lay==="reveal"?"Empty: this slide shows its picture only, no wipe.":lay==="duo"?"Empty: the same picture twice.":"Empty: only the big picture."})):null; })(),
          slideExtras(s,lang),
          v.auto?h("div",{class:"field"},h("label",{text:"Seconds for this slide"}),(()=>{ const n=h("input",{type:"number",min:LIMITS.slideMin,max:LIMITS.slideMax,step:.5,value:s.seconds,placeholder:String(v.perSlide)}); n.addEventListener("input",()=>{ s.seconds=n.value===""?"":+n.value; save(); refresh(); drawLength(); }); return n; })(),h("span",{class:"hint",text:"Empty: the same as the others."})):null));
        list.append(tapRow(row,nm,s)); });
      if (!v.slides.length) list.append(h("p",{class:"hint",text:"No services yet. Add a few below (three to six read well)."}));
      const adder=h("div",{class:"mk-add"});
      const drawAdder=()=>{ adder.textContent=""; if (!VS.adding){ adder.append(h("button",{class:"btn primary sm",type:"button",html:IC.plus+"Add services",onclick:()=>{ VS.adding=true; drawAdder(); }})); return; }
        const q=h("input",{type:"search",placeholder:"Search services, pages and posts",value:VS.q,"aria-label":"Search"}), box=h("div",{class:"mk-src"});
        const fill=()=>{ box.textContent=""; const qq=VS.q.trim().toLowerCase();
          const found=sources.filter(s=>!v.slides.some(x=>x.key===s.key)&&(!qq||(s.title.en+" "+s.title.ar+" "+s.group).toLowerCase().includes(qq)));
          box.append(sourceSelect(found.map(s=>({ key:s.key, group:s.group, label:s.title[lang]||s.title.en||s.title.ar })),
            { label:"Add a service, page or post as a slide", placeholder:"Add a slide from the site…", empty:sources.length?"Everything matching is already a slide.":"Nothing on the site yet.",
              onPick:k=>{ const s=sources.find(x=>x.key===k); if (!s) return; v.slides.push(slideFrom(s)); save(); drawLeft(); refresh(); } })); };
        q.addEventListener("input",()=>{ VS.q=q.value; fill(); });
        adder.append(h("div",{class:"mk-add-bar"},q,h("button",{class:"btn sm",type:"button",text:"Done",onclick:()=>{ VS.adding=false; drawAdder(); }})),box); fill(); };
      drawAdder();
      left.append(adTemplatesCard(lang),storyCard(lang),card(h("span",{class:"grow"},"1. Slides"),h("span",{class:"mono",text:v.slides.length+(v.slides.length===1?" slide":" slides")}),list,adder));

      /* 2. look */
      const look=h("div",{class:"fields"},
        looksField(v,{ onChange:()=>{ save(); redraw(); } }),
        h("div",{class:"field wide"},h("label",{text:"Size"}),chips(v,"size",VIDEO_SIZES.map(([k,l,w,hh])=>[k,l.split(" · ")[0],l+" · "+w+"×"+hh]),redraw)),
        langs.length>1?h("div",{class:"field"},h("label",{text:"Language"}),chips(v,"lang",langs.map(l=>[l,LANG_NAME[l]]),redraw)):null,
        choice(v,"layout","Slide layout",VIDEO_LAYOUTS,{onChange:()=>redraw()}),
        v.layout==="steps"?h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:v.stepLine,onchange:e=>{ v.stepLine=e.target.checked; save(); refresh(); }}),"A line joins the steps as each one lights up")):null,
        v.layout==="steps"?line(v,"stepsTitle",lang,"Heading over the steps (empty: the slider or flow's name)",{onChange:refresh,group:"Video steps",placeholder:v.from?(v.from.label[lang]||""):""}):null,
        choice(v,"anim","Scene change between slides",SLIDE_ANIMS,{onChange:refresh,hint:"For the whole video. A slide can have its own (open the slide's Effects and sticker)."}),
        choice(v,"motion","How pictures move",PIC_MOTIONS,{onChange:refresh}),
        choice(v,"textAnim","How words arrive",TEXT_ANIMS,{onChange:refresh}),
        choice(v,"style","Colours",STYLE_LIST,{onChange:()=>redraw(),hint:v.style==="site"?"From Design › Colours.":""}),
        v.style==="custom"?h("div",{class:"field wide"},colourRow(v.custom,refresh)):null,
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:v.overlays,onchange:e=>{ v.overlays=e.target.checked; save(); refresh(); }}),"Use the Library's colour overlays on pictures")),
        ...subsFields(D,v,sources,redraw));
      left.append(card("2. Look",look),adWordsCard(lang));

      /* 3. logo */
      const svgOk=hasSvgLogo(D,v.logo);
      left.append(card("3. Logo and opening",h("div",{class:"fields"},
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:v.intro.on,onchange:e=>{ v.intro.on=e.target.checked; save(); redraw(); }}),"Open with the logo")),
        choice(v,"logo","Logo",logoOptions(D),{onChange:()=>redraw(),hint:"Versions come from Design › Logo. Add your SVG logo there."}),
        v.intro.on?choice(v,"logoAnim","Logo animation",LOGO_ANIMS,{onChange:()=>redraw(),hint:v.logoAnim==="draw"&&!svgOk?"This needs an SVG logo version (Design › Logo); the logo just appears until then.":""}):null,
        v.intro.on&&v.logoAnim==="countdown"?slider(v.ad,"count","Count down from",{min:1,max:9,step:1,fmt:x=>String(x)+" to 1",onChange:refresh,hint:"About 0.6 s a number, then the logo. A longer opening gives the logo more time."}):null,
        v.intro.on?slider(v.intro,"seconds","Opening length",{min:LIMITS.introMin,max:LIMITS.introMax,step:.5,unit:" s",onChange:()=>{ refresh(); drawLength(); }}):null,
        v.intro.on?line(v.intro,"line",lang,"Line under the logo (optional)",{placeholder:lang==="ar"?"وكالة إعلانية | طباعة وإنتاج":"Agency | Printing & Production",onChange:refresh,group:"Video opening"}):null,
        choice(v,"logoSpot","Small logo on the slides",LOGO_SPOTS,{onChange:refresh}),
        slider(v,"edgeSpace","Space around the edges (logo and words)",{min:.5,max:2,step:.1,fmt:x=>Math.round(x*100)+"%",onChange:refresh}),
        slider(v,"logoSize","Logo size",{min:.4,max:2.5,step:.1,fmt:x=>Math.round(x*100)+"%",onChange:refresh}))));

      /* 4. length */
      const lenBox=h("div");
      function drawLength(){ lenBox.textContent=""; const t=videoTimeline(v), n=t.parts.filter(p=>p.type==="slide");
        const parts=[t.parts.find(p=>p.type==="intro")?"Opening "+fmtS(t.parts.find(p=>p.type==="intro").dur):"", n.length?n.length+(n.length===1?" slide":" slides")+(new Set(n.map(p=>p.dur)).size===1?" × "+fmtS(n[0].dur):" ("+n.map(p=>fmtS(p.dur)).join(", ")+")"):"", t.parts.find(p=>p.type==="outro")?"Closing "+fmtS(t.parts.find(p=>p.type==="outro").dur):""].filter(Boolean);
        lenBox.append(h("p",{class:"mk-sum"},h("b",{text:fmtS(t.total)}),h("span",{text:" · "+parts.join(" · ")}))); }
      drawLength();
      left.append(card("4. Length",h("div",{class:"fields"},
        h("div",{class:"field wide"},h("label",{text:"How long"}),chips(v,"auto",[[true,"From the slides"],[false,"Set the length"]],redraw)),
        v.auto?slider(v,"perSlide","Seconds per slide",{min:LIMITS.slideMin,max:LIMITS.slideMax,step:.5,unit:" s",onChange:()=>{ refresh(); drawLength(); }})
          :slider(v,"length","Video length",{min:LIMITS.min,max:LIMITS.max,step:1,unit:" s",onChange:()=>{ refresh(); drawLength(); },hint:"The slides share the time the opening and closing leave. Instagram Reels and Stories: up to 90 s and 60 s; LinkedIn and Facebook take longer."})),lenBox));

      /* 5. closing */
      const o=v.outro;
      left.append(card("5. Closing message",h("div",{class:"fields"},
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:o.on,onchange:e=>{ o.on=e.target.checked; save(); redraw(); }}),"End with a closing message")),
        o.on?line(o,"title",lang,"Message",{onChange:refresh,group:"Video closing"}):null,
        o.on?line(o,"line",lang,"Second line (website, phone or call to action)",{onChange:refresh,group:"Video closing",placeholder:lang==="ar"?"اطلب عرض سعر":"Request a quote"}):null,
        o.on?line(o,"cta",lang,"Button (optional)",{onChange:refresh,group:"Video closing",ai:false,placeholder:lang==="ar"?"تواصل معنا":"Get in touch"}):null,
        o.on?contactFields(o):null,
        o.on?h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:o.showLogo,onchange:e=>{ o.showLogo=e.target.checked; save(); refresh(); }}),"Show the logo")):null,
        o.on?slider(o,"seconds","Closing length",{min:LIMITS.outroMin,max:LIMITS.outroMax,step:.5,unit:" s",onChange:()=>{ refresh(); drawLength(); }}):null,
        o.on?h("div",{class:"field wide"},h("label",{text:"Picture behind it (optional)"}),mediaPicker(o,"image",{allowNone:true},()=>{ save(); refresh(); drawLeft(); }),o.image?h("button",{class:"btn sm",type:"button",text:"No picture",onclick:()=>{ o.image=""; save(); redraw(); }}):null):null)));

      /* 6. music, 7. voiceover */
      left.append(musicCard(v,{ title:"6. Music", refresh, redraw }), voiceCard(v,{ refresh, redraw, playScene, pause:()=>{ if (VS.player) VS.player.pause(); }, onLength:drawLength }));

      /* 8. make it */
      left.append(makeCard());
    }

    /* ---- one slide's own effects and its sticker ---- */
    function slideExtras(s,lang){
      if (!s.sticker||typeof s.sticker.on!=="boolean") s.sticker=normalizeSticker(s.sticker); ["anim","motion","textAnim","layout"].forEach(k=>{ if (typeof s[k]!=="string") s[k]=""; });
      const st=s.sticker, own=!!(s.anim||s.motion||s.textAnim||s.layout||st.on);
      const d=h("details",{class:"field wide mk-fx",open:own||null},h("summary",{text:"Effects and sticker"+(own?" · "+[s.anim||s.motion||s.textAnim||s.layout?"own effects":"",st.on?"sticker":""].filter(Boolean).join(", "):"")}));
      const same=list=>[["","Same as the video"],...list];
      const stBox=h("div",{class:"fields"});
      const drawSt=()=>{ stBox.textContent="";
        stBox.append(h("div",{class:"field wide"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:st.on,onchange:e=>{ st.on=e.target.checked; save(); refresh(); drawSt(); }}),"Add a sticker (for example New, Offer or -20%)")));
        if (!st.on) return;
        const quick=h("div",{class:"chips"}); STICKER_WORDS.forEach(wd=>quick.append(h("button",{type:"button",class:"chip",text:wd[lang]||wd.en,onclick:()=>{ st.text={...wd}; save(); refresh(); drawSt(); }})));
        stBox.append(line(st,"text",lang,"Sticker words",{onChange:refresh,ai:false,group:"Video sticker",placeholder:lang==="ar"?"خصم ٢٠٪":"-20%"}),
          h("div",{class:"field wide"},h("label",{text:"Quick words"}),quick,h("span",{class:"hint",text:"A discount is yours to type: only offers you really run."})),
          choice(st,"shape","Shape",STICKER_SHAPES,{onChange:refresh}),choice(st,"spot","Where",STICKER_SPOTS,{onChange:refresh,hint:st.spot===v.logoSpot?"The small logo is there too: pick another corner.":""}),
          choice(st,"colour","Colour",STICKER_COLOURS,{onChange:refresh}),slider(st,"size","Size",{min:.5,max:2,step:.1,fmt:x=>Math.round(x*100)+"%",onChange:refresh}),
          h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:st.spin,onchange:e=>{ st.spin=e.target.checked; save(); refresh(); }}),"Gentle wobble"))); };
      drawSt();
      const src=sources.find(x=>x.key===s.key), picId=s.image||(src&&src.image)||"";
      d.append(h("div",{class:"fields"},
        v.layout!=="steps"?choice(s,"layout","Layout of this slide",same(SLIDE_LAYOUTS),{onChange:()=>{ refresh(); drawLeft(); },hint:"For example one split screen or picture in picture slide in the middle of the video."}):null,
        choice(s,"anim","Scene change into this slide",same(SLIDE_ANIMS),{onChange:refresh}),
        choice(s,"motion","How the picture moves",same(PIC_MOTIONS),{onChange:()=>{ refresh(); drawLeft(); }}),
        choice(s,"textAnim","How the words arrive",same(TEXT_ANIMS),{onChange:refresh}),
        aimField(D,s,picId,()=>{ save(); refresh(); drawLeft(); })),stBox);
      return d;
    }
    /* ---- the ad words: button, offer badge and end date, before/after labels ---- */
    function adWordsCard(lang){
      const A=v.ad, f=h("div",{class:"fields"},
        !["steps","reveal"].includes(v.layout)?line(A,"cta",lang,"Button on each slide (optional)",{onChange:refresh,ai:false,group:"Video ad",placeholder:lang==="ar"?"اطلب عرض سعر":"Request a quote"}):null);
      if (v.layout==="offer"){
        const date=h("input",{type:"date",value:A.ends,"aria-label":"Offer end date"}); date.addEventListener("change",()=>{ A.ends=date.value||""; save(); refresh(); });
        f.append(line(A,"badge",lang,"Badge over the title",{onChange:refresh,ai:false,group:"Video ad",placeholder:lang==="ar"?"عرض لفترة محدودة":"Limited offer"}),
          h("div",{class:"field"},h("label",{text:"Offer ends (optional)"}),date,h("span",{class:"hint",text:A.ends?"Shown as "+fmtEnds(A.ends,lang)+" in a round stamp.":"Empty: no date stamp."})),
          line(A,"endsLabel",lang,"Word over the date",{onChange:refresh,ai:false,group:"Video ad"}));
      }
      if (v.layout==="reveal") f.append(line(A,"before",lang,"Before label",{onChange:refresh,ai:false,group:"Video ad"}),line(A,"after",lang,"After label",{onChange:refresh,ai:false,group:"Video ad"}));
      if (!f.childNodes.length) return h("div");
      return card("Ad words",h("p",{class:"adm-intro",style:"margin:0",text:"Words for this video in "+LANG_NAME[lang]+". Switch the language above to write the other one."}),f);
    }
    function contactFields(o){
      const C=o.contact, box=h("div",{class:"field wide"});
      const draw=()=>{ box.textContent="";
        const inp=(k,label,ph)=>{ const i=h("input",{type:k==="web"?"text":"tel",value:C[k],placeholder:ph,dir:"ltr","aria-label":label}); i.addEventListener("input",()=>{ C[k]=i.value; save(); refresh(); }); return h("label",{class:"mk-contact"},h("span",{text:label}),i); };
        box.append(h("div",{class:"lab-row"},h("label",{text:"Contact lines on the end card (empty: not shown)"}),
          h("button",{class:"btn sm",type:"button",text:"Fill from the site",title:"Takes the Call and WhatsApp numbers from the site's buttons and the website from Social settings",onclick:()=>{ const f=contactFromSite(D,SS().siteUrl);
            const got=Object.keys(f).filter(k=>f[k]); got.forEach(k=>{ C[k]=f[k]; }); save(); draw(); refresh(); toast(got.length?"Filled "+got.join(", ")+" from the site.":"No phone, WhatsApp or website found on the site."); }})),
          h("div",{class:"mk-contacts"},inp("phone","Phone","+971 …"),inp("whatsapp","WhatsApp","+971 …"),inp("web","Website","www.example.com"))); };
      draw(); return box;
    }
    /* ---- ad templates ---- */
    function adTemplatesCard(lang){
      const M=MK(), all=[...AD_TEMPLATES,...M.adTemplates], box=h("div"), cur=v.ad.template;
      const grid=h("div",{class:"mk-tpls mk-adtpls"}), thumbs=[];
      all.forEach(t=>{ const cv=h("canvas",{class:"mk-tpl-cv","aria-hidden":"true"});
        const b=h("button",{type:"button",class:"mk-tpl"+(cur===t.id?" on":""),"aria-pressed":String(cur===t.id),title:t.hint||t.name,onclick:()=>{ VS.adPick=t.id; drawPick(); }},
          h("span",{class:"mk-tpl-pv"},cv),h("b",{text:t.name}),h("small",{text:t.hint||"Your ad template"}));
        const wrap=h("div",{class:"mk-tpl-w"},b);
        if (t.own) wrap.append(h("button",{class:"x mk-tpl-x",type:"button",title:"Delete this template","aria-label":"Delete the ad template "+t.name,html:IC.x,onclick:()=>askConfirm({ msg:"Delete the ad template "+t.name+"? Videos made with it stay.", yesLabel:"Delete", yes:()=>{ M.adTemplates=M.adTemplates.filter(x=>x!==t); if (v.ad.template===t.id) v.ad.template=""; save(); drawLeft(); } })}));
        grid.append(wrap); thumbs.push({cv,t}); });
      const pick=h("div");
      function drawPick(){ pick.textContent=""; const t=all.find(x=>x.id===VS.adPick); if (!t) return;
        const stories=storiesFor(t,storySources(D)), list=h("div",{class:"mk-src"}); let grp="";
        const go=st=>{ const fresh=!v.slides.length;
          const run=()=>{ applyAdTemplate(v,t,{replaceWords:fresh});
            if (st){ let sl=slidesFromStory(st,{ text:t.text||"lede", timing:false }); if (t.pair) sl=pairSlides(sl);
              v.slides=sl; v.from={ key:st.key, kind:st.kind, label:{...st.label}, text:t.text||"lede", timing:false }; if (!v.name) v.name=t.name+" · "+(st.label.en||st.label.ar||"");
              if (v.layout==="steps"&&!v.stepsTitle.en&&!v.stepsTitle.ar) v.stepsTitle={...st.label}; }
            VS.adPick=""; save(); redraw(); toast(t.name+(st?" made from "+(st.label.en||st.label.ar)+" ("+v.slides.length+(v.slides.length===1?" slide":" slides")+")":" on your slides")+". Change anything below."); };
          if (st&&v.slides.length) askConfirm({ msg:"Replace the "+v.slides.length+" slides in this video with the "+(t.pair?Math.ceil(st.slides.length/2):st.slides.length)+" from "+(st.label.en||st.label.ar)+"?", yes:run, yesLabel:"Replace", noLabel:"Keep mine" });
          else run(); };
        if (t.shows==="quotes"&&!stories.some(x=>x.kind==="quotes")) list.append(h("p",{class:"hint",text:"No Testimonials section on the site yet. Add one with your clients' real words (Content › a page › ＋ Testimonials), then come back."}));
        if (stories.length) list.append(sourceSelect(stories.map(st=>({ key:st.key, group:st.group, label:(st.label[lang]||st.label.en||st.label.ar)+" · "+st.slides.length+(st.kind==="flow"?" steps":st.kind==="quotes"?" quotes":" slides") })),
          { label:"Pick what the template shows", placeholder:"Pick a slider, flow or section…", onPick:k=>{ const st=stories.find(x=>x.key===k); if (st) go(st); } }));
        pick.append(h("div",{class:"mk-add-bar"},h("span",{class:"grow"},h("b",{text:t.name}),h("span",{class:"hint",text:" · pick what it shows"+(t.pair?" (each two slides become one)":"")})),
          v.slides.length?h("button",{class:"btn sm",type:"button",text:"Use my slides",title:"Keeps the slides you have and puts this template's look on them",onclick:()=>go(null)}):null,
          h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:()=>{ VS.adPick=""; drawPick(); }})),list); }
      drawPick();
      const saveRow=h("div",{class:"mk-row"});
      const drawSave=(open=false)=>{ saveRow.textContent="";
        if (!open){ saveRow.append(h("button",{class:"btn sm",type:"button",html:IC.plus+"Save this look as an ad template",title:"Keeps the layout, scene change, picture motion, words animation, colours, size, logo, timing, closing words and ad words",onclick:()=>drawSave(true)})); return; }
        const name=h("input",{type:"text",placeholder:"Name, for example Ramadan offer","aria-label":"Template name"});
        const ok=()=>{ const t=adTemplateFrom(v,name.value.trim()||"My ad"); M.adTemplates.push(t); v.ad.template=t.id; save(); toast("Saved the ad template "+t.name+"."); drawLeft(); };
        name.addEventListener("keydown",e=>{ if (e.key==="Enter") ok(); });
        saveRow.append(name,h("button",{class:"btn sm primary",type:"button",text:"Save",onclick:ok}),h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:()=>drawSave(false)})); name.focus(); };
      drawSave();
      queueMicrotask(()=>drawAdThumbs(thumbs,lang));
      return card(h("span",{class:"grow"},"Ad templates"),h("p",{class:"adm-intro",style:"margin:0",text:"Ready ad layouts. Pick one, then the carousel (or one of your own, flow, news slider or Testimonials) it shows: the template sets the look, the words and pictures come from your site. Change anything after."}),oneRow(grid,"ad-templates"),pick,saveRow);
    }
    let atok=0;
    async function drawAdThumbs(list,lang){
      const my=++atok, rtl=lang==="ar";
      const ids=[...v.slides.map(x=>x.image||(sources.find(y=>y.key===x.key)||{}).image),...(D.media||[]).filter(m=>m&&!m.hidden&&(m.kind==="image"||m.kind==="scene")).map(m=>m.id)].filter(Boolean);
      const [i1,i2]=[ids[0],ids.find(x=>x!==ids[0])||ids[0]];
      for (const {cv,t} of list){
        const S=t.set||{}, [,,W,H]=VIDEO_SIZES.find(z=>z[0]===S.size)||VIDEO_SIZES.find(z=>z[0]===v.size)||VIDEO_SIZES[0], k=Math.min(1,300/Math.max(W,H));
        const colors=styleColors(D,S.style||v.style,S.custom||v.custom); await loadFontsFor(colors);
        const logos=await loadLogos(D,S.logo||v.logo,{accent:colors.accent});
        const [img,img2]=await Promise.all([cachedDrawable(D,i1,W,H),cachedDrawable(D,i2,W,H)]); if (my!==atok) return;
        cv.width=Math.round(W*k); cv.height=Math.round(H*k); const g=cv.getContext("2d"); g.scale(k,k);
        const A=t.ad||{}, w=x=>x?(x[lang]||x.en||""):"", layout=S.layout||"full";
        const titles=v.slides.map(x=>(x.title[lang]||"").trim()).filter(Boolean), steps=(titles.length>1?titles:[1,2,3,4].map(n=>(rtl?"شريحة ":"Slide ")+n)).slice(0,6).map(x=>({title:x}));
        drawCard(g,W,H,{ layout, img, after:img2, fx:.5, fy:.5, rtl, logoSpot:S.logoSpot||"tr", title:layout==="quote"?(rtl?"اسم العميل":"Client's name"):(titles[0]||(rtl?"العنوان هنا":"Your title here")),
          text:layout==="quote"?(rtl?"كلمات العميل الحقيقية تظهر هنا.":"Your client's real words appear here."):"", cta:["steps","reveal"].includes(layout)?"":w(A.cta), badge:layout==="offer"?w(A.badge):"",
          beforeLabel:w(A.before||{en:"Before",ar:"قبل"}), afterLabel:w(A.after||{en:"After",ar:"بعد"}), steps, cur:1, stepsTitle:"" },lookFrom(colors,logos,S.logoSize||v.logoSize,S.edgeSpace||v.edgeSpace),{prog:.5});
      }
    }
    /* ---- start from a slider or flow ---- */
    function useStory(st,opts){
      const go=()=>{ v.slides=slidesFromStory(st,opts); v.from={ key:st.key, kind:st.kind, label:{...st.label}, text:opts.text, timing:opts.timing };
        if (st.kind==="flow"&&!v.slides.some(x=>x.image)) v.layout="steps";
        if (!v.name) v.name=st.label.en||st.label.ar||"";
        if (v.layout==="steps"&&!v.stepsTitle.en&&!v.stepsTitle.ar) v.stepsTitle={...st.label};
        VS.story=false; save(); redraw(); toast("Made "+v.slides.length+(v.slides.length===1?" slide":" slides")+" from "+(st.label.en||st.label.ar)+". Change any of them below."); };
      if (!v.slides.length) go();
      else askConfirm({ msg:"Replace the "+v.slides.length+" slides in this video with the "+st.slides.length+" from "+(st.label.en||st.label.ar)+"?", yes:go, yesLabel:"Replace", noLabel:"Keep mine" });
    }
    function storyCard(lang){
      const stories=storySources(D), box=h("div");
      const from=v.from&&stories.find(x=>x.key===v.from.key);
      if (VS.startFrom){ const st=stories.find(x=>x.key===VS.startFrom); VS.startFrom=""; if (st) setTimeout(()=>useStory(st,{text:"lede",timing:true})); } // from My carousels → Make a video
      const draw=()=>{ box.textContent="";
        if (v.from) box.append(h("div",{class:"mk-row mk-from"},h("span",{class:"grow"},"Made from ",h("b",{text:v.from.label[lang]||v.from.label.en||v.from.label.ar})),
          from?h("button",{class:"btn sm",type:"button",text:"Update from the site",title:"Takes the slides again from the site as they are now (your changes to these slides are replaced)",onclick:()=>useStory(from,{text:v.from.text,timing:v.from.timing})}):h("span",{class:"hint",text:"No longer on the site"})));
        if (!VS.story){ box.append(h("div",{class:"mk-row"},h("button",{class:"btn sm"+(v.slides.length?"":" primary"),type:"button",html:IC.plus+"Make it from a slider or flow",onclick:()=>{ VS.story=true; draw(); }}),
          h("span",{class:"hint",text:stories.length+" on the site: carousels, news sliders and flows"}))); return; }
        const opts={ text:(v.from&&v.from.text)||"lede", timing:v.from?v.from.timing:true };
        const list=h("div",{class:"mk-src"}); let grp="";
        if (!stories.length) list.append(h("p",{class:"hint",text:"No carousels, news sliders or flows on the site yet."}));
        if (stories.length) list.append(sourceSelect(stories.map(st=>({ key:st.key, group:st.group, label:(st.label[lang]||st.label.en||st.label.ar)+" · "+st.slides.length+(st.kind==="flow"?" steps":" slides") })),
          { label:"Make the video from a slider or flow", placeholder:"Pick a slider, news slider or flow…", onPick:k=>{ const st=stories.find(x=>x.key===k); if (st) useStory(st,opts); } }));
        box.append(h("div",{class:"fields"},
          h("div",{class:"field wide"},h("label",{text:"Words under each title"}),chips(opts,"text",STORY_TEXT.map(([k,l])=>[k,l]),()=>{})),
          h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:opts.timing,onchange:e=>{ opts.timing=e.target.checked; }}),"Keep each slide's seconds from the site"),h("span",{class:"hint",text:"Between "+LIMITS.slideMin+" and "+LIMITS.slideMax+" s each in a video."}))),
          h("div",{class:"mk-add-bar"},h("span",{class:"grow hint",text:"Pick one: each slide or step becomes a video slide, in the same order."}),h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:()=>{ VS.story=false; draw(); }})),list);
      };
      draw();
      return card(h("span",{class:"grow"},"Start from a slider or flow"),h("p",{class:"adm-intro",style:"margin:0",text:"Turn a carousel, the news slider or a flow into a video in one step. Flows without pictures use the \"Steps light up one by one\" layout, which tells the flow as a story."}),box);
    }

    function makeCard(){
      const box=card("7. Make the video");
      const name=h("input",{type:"text",value:v.name,placeholder:"Name (for the Library and the archive)","aria-label":"Video name"}); name.addEventListener("input",()=>{ v.name=name.value; save(); });
      const type=typeof MediaRecorder!=="undefined"?pickVideoType(t=>MediaRecorder.isTypeSupported(t)):null;
      const prog=h("div",{class:"mk-prog",hidden:true},h("i")), msg=h("p",{class:"hint",role:"status"}), out=h("div",{class:"mk-out"});
      const go=h("button",{class:"btn primary",type:"button",html:"● Make the video",disabled:!type&&!smoothOk()});
      const stop=h("button",{class:"btn sm",type:"button",text:"Stop",hidden:true});
      const hint=()=>{ msg.textContent=modeHint(modeOf(v),type,videoTimeline(v).total); };
      box.append(h("div",{class:"mk-row"},name),recordModeField(v,hint),h("div",{class:"mk-row"},go,stop),prog,msg,out);
      if (!type&&!smoothOk()){ msg.textContent="This browser can't record video. Use Chrome, Edge or Safari on a computer."; return box; }
      hint();
      if (VS.result) showResult(out,VS.result);
      const signal={aborted:false};
      stop.addEventListener("click",()=>{ signal.aborted=true; });
      go.addEventListener("click",async()=>{
        if (!v.slides.length&&!v.intro.on&&!v.outro.on){ toast("Add a service, the opening or the closing first."); return; }
        if (VS.player) VS.player.pause();
        go.disabled=true; stop.hidden=false; prog.hidden=false; signal.aborted=false; out.textContent="";
        try {
          msg.textContent="Getting everything ready…";
          const nv=normalizeVideo(v), R=await buildVideo(D,nv,sources);
          const sound=await soundOf(D,nv,R.tl,toast);
          const bitrate=videoBitrate(R.tl.total,{audio:!!sound.audio});
          let mode=modeOf(nv), word=mode==="smooth"?"Making it frame by frame…":"Recording…";
          msg.textContent=word;
          const r=await recordVideo(R,{ mode, ...sound, type, bitrate, signal,
            onNote:m=>{ toast(m); mode="live"; word="Recording…"; },
            onProgress:t=>{ prog.firstChild.style.width=(t/R.tl.total*100).toFixed(1)+"%"; msg.textContent=word+" "+fmtS(t)+" of "+fmtS(R.tl.total); } });
          if (!r){ msg.textContent="Stopped."; return; }
          VS.result={ ...r, w:R.w, h:R.h, seconds:R.tl.total, lang:nv.lang, settings:nv, name:v.name||defaultName(nv,sources) };
          msg.textContent="Done: "+(r.blob.size/1048576).toFixed(1)+" MB. Watch it below, then save it to the Library or download it.";
          showResult(out,VS.result);
        } catch(e){ msg.textContent="Couldn't make the video: "+(e&&e.message||"try again"); }
        finally { go.disabled=false; stop.hidden=true; prog.hidden=true; prog.firstChild.style.width="0"; }
      });
      return box;
    }
    function showResult(out,r){
      out.textContent="";
      const url=URL.createObjectURL(r.blob), vid=h("video",{src:url,controls:true,playsinline:true,class:"mk-video"});
      const file=makerFileName(["dorma",r.name,r.lang==="ar"?"ar":"",new Date().toISOString().slice(0,10)])+"."+r.ext;
      const saveB=h("button",{class:"btn primary",type:"button",html:IC.up+"Save to the Library and archive"});
      saveB.addEventListener("click",async()=>{ saveB.disabled=true;
        try { const m=await addToLibrary(new File([r.blob],file,{type:r.blob.type}),{kind:"video",label:r.name,category:MK().categories.video});
          if (!m){ saveB.disabled=false; return; }
          MK().archive.unshift(archiveItem({ kind:"video", name:r.name, media:m.id, format:r.settings.size, w:r.w, h:r.h, seconds:r.seconds, lang:r.lang, settings:r.settings }));
          save(); saveB.textContent="Saved ✓"; toast("Saved to the Library (Social media) and to Social › Saved.");
        } catch(e){ saveB.disabled=false; toast("Couldn't save: "+(e&&e.message||"try again")); } });
      out.append(vid,h("div",{class:"mk-row"},saveB,h("button",{class:"btn",type:"button",html:IC.down+"Download "+r.ext.toUpperCase(),onclick:()=>download(r.blob,file)}),h("span",{class:"hint",text:(r.blob.size/1048576).toFixed(1)+" MB · "+r.w+"×"+r.h+" · "+fmtS(r.seconds)})));
    }
    drawLeft(); preview();
  });
}
const defaultName = (v,sources) => { const first=v.slides.map(s=>(sources.find(x=>x.key===s.key)||{}).title).filter(Boolean)[0]; return "Video"+(first?" · "+(first[v.lang]||first.en||first.ar):""); };
/** The player draws full size off-screen and copies to the smaller preview canvas. */
function scaledPlayer(cv,off,R,opts){
  const g=cv.getContext("2d");
  const p=player(off,R,{...opts,onTime:t=>{ g.clearRect(0,0,cv.width,cv.height); g.drawImage(off,0,0,cv.width,cv.height); opts.onTime(t); }});
  return p;
}

/* ================= POST PICTURES ================= */
const PS = { q:"", picking:false, cache:new Map() };
function panelPostImages(body){
  withSocial(body,()=>{
    const D=Store.draft, P=MK().post, sources=makerSources(D), langs=siteLangs(), plan=SS();
    if (!langs.includes(P.lang)) P.lang=langs[0];
    body.append(h("p",{class:"adm-intro",text:"One design, a picture for each network at its own size. Pick something on the site to start from (or write your own words), choose the template, logo spot and size per network, and the colours. Captions are written from the site's text, or with AI. Save the pictures to the Library and they're kept in Social › Saved."}),saveNote());
    const left=h("div",{class:"mk-left"}), right=h("div",{class:"mk-right mk-posts"});
    body.append(h("div",{class:"mk-cols"},left,right));
    const refresh=debounce(()=>{ drawPreviews(); drawThumbs(); },250);

    function fillFrom(src){ const L=["en","ar"]; P.source=src.key; L.forEach(l=>{ P.title[l]=src.title[l]||""; P.text[l]=src.text[l]||""; }); P.image=src.image||""; P.name=src.title.en||src.title.ar||"";
      writeCaptions(src); save(); }
    /** Captions from the site's words (the same writer as Create posts), for each network and language. */
    function writeCaptions(src){
      const soc=src&&socialSources(D).find(x=>x.key===src.key)||captionSource(src); const L=["en","ar"];
      PLATFORMS.forEach(([n])=>{ L.forEach(l=>{ P.captions[n][l]=buildCaption(D,plan,soc,n,l).text; }); }); }
    /* a service item, or your own words, written as a post source */
    function captionSource(src){ const k=src?src.key:"", page=/^it:([^:]+):/.exec(k);
      return { key:k||"own", type:"section", topic:"service", title:{...P.title}, summary:{...P.text}, points:[], slides:[], link:page?page[1]:"", draft:false, label:P.title.en||P.title.ar||"Post" }; }

    function drawLeft(){
      left.textContent=""; const lang=P.lang, src=sources.find(s=>s.key===P.source);
      /* start from */
      const picker=h("div");
      const drawPicker=()=>{ picker.textContent="";
        if (!PS.picking){ picker.append(h("div",{class:"mk-row"},h("span",{class:"grow",text:src?"From: "+(src.title[lang]||src.title.en||src.title.ar):"Your own words (nothing picked from the site)"}),h("button",{class:"btn sm",type:"button",text:src?"Pick something else":"Pick from the site",onclick:()=>{ PS.picking=true; drawPicker(); }}))); return; }
        const q=h("input",{type:"search",placeholder:"Search services, pages and posts",value:PS.q,"aria-label":"Search"}), box=h("div",{class:"mk-src"});
        const fill=()=>{ box.textContent=""; const qq=PS.q.trim().toLowerCase();
          const found=sources.filter(s=>s.key===P.source||!qq||(s.title.en+" "+s.title.ar+" "+s.group).toLowerCase().includes(qq));
          box.append(sourceSelect(found.map(s=>({ key:s.key, group:s.group, label:s.title[lang]||s.title.en||s.title.ar })),
            { value:P.source, label:"Pick a service, page or post", placeholder:"Pick from the site…", onPick:k=>{ const s=sources.find(x=>x.key===k); if (s){ fillFrom(s); PS.picking=false; drawLeft(); refresh(); } } })); };
        q.addEventListener("input",()=>{ PS.q=q.value; fill(); });
        picker.append(h("div",{class:"mk-add-bar"},q,h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:()=>{ PS.picking=false; drawPicker(); }})),box); fill(); };
      drawPicker();
      left.append(card("1. Start from",picker),templatesCard());
      /* words */
      const pic={ image:P.image };
      left.append(card("3. Words and picture",h("div",{class:"fields"},
        langs.length>1?h("div",{class:"field wide"},h("label",{text:"Language on the picture"}),chips(P,"lang",langs.map(l=>[l,LANG_NAME[l]]),()=>{ drawLeft(); refresh(); })):null,
        line(P,"eyebrow",lang,"Small line above (optional)",{onChange:refresh,group:"Post picture",ai:false}),
        line(P,"title",lang,"Title",{onChange:refresh,group:"Post picture"}),
        line(P,"text",lang,"Text (optional)",{area:true,rows:3,onChange:refresh,group:"Post picture"}),
        line(P,"cta",lang,"Button text (optional)",{onChange:refresh,group:"Post picture",placeholder:lang==="ar"?"اطلب عرض سعر":"Request a quote"}),
        h("div",{class:"field wide"},h("label",{text:"Picture"}),mediaPicker(pic,"image",{allowNone:true},()=>{ P.image=pic.image; save(); refresh(); drawLeft(); }),P.image?h("button",{class:"btn sm",type:"button",text:"No picture",onclick:()=>{ P.image=""; save(); drawLeft(); refresh(); }}):null))));
      /* look */
      left.append(card("4. Colours and logo",h("div",{class:"fields"},
        choice(P,"style","Colours",STYLE_LIST,{onChange:()=>{ drawLeft(); refresh(); },hint:P.style==="site"?"From Design › Colours.":""}),
        P.style==="custom"?h("div",{class:"field wide"},colourRow(P.custom,refresh)):null,
        choice(P,"logo","Logo",logoOptions(D),{onChange:refresh}),
        slider(P,"edgeSpace","Space around the edges (logo and words)",{min:.5,max:2,step:.1,fmt:x=>Math.round(x*100)+"%",onChange:refresh}),
        slider(P,"logoSize","Logo size",{min:.4,max:2.5,step:.1,fmt:x=>Math.round(x*100)+"%",onChange:refresh}),
        h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:P.overlays,onchange:e=>{ P.overlays=e.target.checked; save(); refresh(); }}),"Use the Library's colour overlay")))));
      /* networks */
      const nets=h("div",{class:"chips"}); const drawNets=()=>{ nets.textContent=""; PLATFORMS.forEach(([n,l])=>{ const on=P.nets.includes(n); nets.append(h("button",{type:"button",class:"chip"+(on?" on":""),"aria-pressed":String(on),html:PLAT_IC[n]+esc(l),onclick:()=>{ P.nets=on?P.nets.filter(x=>x!==n):[...P.nets,n]; save(); drawNets(); refresh(); }})); }); };
      drawNets();
      const aiMsg=h("p",{class:"hint",role:"status"});
      const aiCapB=h("button",{class:"btn sm",type:"button",html:SPARK+"Write the captions with AI",title:"One AI request per network, in each network's style (Social settings), from the words above and the page they came from. Replaces what's in the caption boxes.",onclick:async()=>{
        if (!P.nets.length){ aiMsg.textContent="Pick at least one network."; return; }
        const why=await aiCaptionsReady(); if (why){ aiMsg.textContent=why; return; }
        aiCapB.disabled=true; aiMsg.textContent="Writing…";
        const s0=sources.find(x=>x.key===P.source), soc=s0&&socialSources(D).find(x=>x.key===s0.key)||captionSource(s0);
        const r=await writeAiCaptions(soc,{ plats:P.nets, langs, S:plan });
        Object.entries(r.caps).forEach(([n,v])=>langs.forEach(l=>{ if (v[l]) P.captions[n][l]=v[l]; }));
        save(); aiCapB.disabled=false;
        aiMsg.textContent=[Object.keys(r.caps).length?"Written with AI: read them over before posting.":"",...Object.entries(r.errors).map(([n,m])=>PLATFORM_NAME[n]+": "+m),...r.notes].filter(Boolean).join(" ");
        drawPreviews(); }});
      left.append(card("5. Networks",nets,h("div",{class:"mk-row",style:"margin-top:8px"},h("button",{class:"btn sm",type:"button",text:"Write the captions from these words",title:"Fills every caption from the title and text above, with each network's tone, hashtags and link (Social settings). Replaces what's in the caption boxes.",onclick:ev=>confirmInline(ev.currentTarget,"Replace the captions with new ones from the words above?",()=>{ writeCaptions(sources.find(x=>x.key===P.source)); save(); drawPreviews(); },"Replace")}),
        aiCapB),aiMsg,h("p",{class:"hint",text:"Each network gets its own picture on the right: change its template, size and logo spot there. These choices are remembered for next time."})));
    }

    /* ---- ready designs ---- */
    function templatesCard(){
      const grid=h("div",{class:"mk-tpls"}), net=P.nets[0]||"instagram", M=MK(); thumbs=[];
      const all=[...POST_TEMPLATES,...M.templates];
      const saveRow=h("div",{class:"mk-row"});
      const drawSave=(open=false)=>{ saveRow.textContent="";
        if (!open){ saveRow.append(h("button",{class:"btn sm",type:"button",html:IC.plus+"Save this design as a template",title:"Keeps the colours, logo and each network's template, size and logo spot, to use again with other words",onclick:()=>drawSave(true)})); return; }
        const name=h("input",{type:"text",placeholder:"Name, for example Monday service","aria-label":"Template name"});
        const ok=()=>{ const t=templateFrom(P,name.value.trim()||"My design"); M.templates.push(t); P.template=t.id; save(); toast("Saved the design "+t.name+"."); drawLeft(); };
        name.addEventListener("keydown",e=>{ if (e.key==="Enter") ok(); });
        saveRow.append(name,h("button",{class:"btn sm primary",type:"button",text:"Save",onclick:ok}),h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:()=>drawSave(false)})); name.focus(); };
      drawSave();
      all.forEach(t=>{
        const cv=h("canvas",{class:"mk-tpl-cv","aria-hidden":"true"});
        const b=h("button",{type:"button",class:"mk-tpl"+(P.template===t.id?" on":""),"aria-pressed":String(P.template===t.id),title:t.hint||t.name,onclick:()=>{ applyTemplate(P,t); save(); drawLeft(); refresh(); toast("Design "+t.name+" on every network. Change any part below."); }},
          h("span",{class:"mk-tpl-pv"},cv),h("b",{text:t.name}),t.hint?h("small",{text:t.hint}):h("small",{text:"Your design"}));
        const wrap=h("div",{class:"mk-tpl-w"},b);
        if (t.own) wrap.append(h("button",{class:"x mk-tpl-x",type:"button",title:"Delete this design","aria-label":"Delete the design "+t.name,html:IC.x,onclick:()=>askConfirm({ msg:"Delete the design "+t.name+"? Pictures made with it stay.", yesLabel:"Delete", yes:()=>{ M.templates=M.templates.filter(x=>x!==t); if (P.template===t.id) P.template=""; save(); drawLeft(); } })}));
        grid.append(wrap);
        thumbs.push({cv,t,net});
      });
      queueMicrotask(drawThumbs);
      return card(h("span",{class:"grow"},"2. Ready designs"),h("span",{class:"mono",text:"shown at "+PLATFORM_NAME[net]+" size"}),
        h("p",{class:"adm-intro",style:"margin:0",text:"Pick a design: it sets the colours and, for each network, the template, the right size and the logo spot. Your words and picture stay. Save your own mix to use again."}),grid,saveRow);
    }
    let thumbs=[], ttok=0;
    async function drawThumbs(){
      const my=++ttok, list=thumbs.slice();
      const img=P.image?await (PS.cache.get(P.image)||(PS.cache.set(P.image,drawableFor(D,P.image,2000,2000)),PS.cache.get(P.image))):null; if (my!==ttok) return;
      const f=focusOf(D,P.image), lang=P.lang, rtl=lang==="ar";
      for (const {cv,t,net} of list){
        const colors=styleColors(D,t.style,t.custom||P.custom); await loadFontsFor(colors);
        const logos=await loadLogos(D,t.logo||P.logo,{accent:colors.accent}); if (my!==ttok) return;
        const per=(t.per&&t.per[net])||P.per[net], [,,W,H]=formatOf(net,per.format), k=Math.min(1,360/Math.max(W,H));
        cv.width=Math.round(W*k); cv.height=Math.round(H*k);
        const g=cv.getContext("2d"); g.scale(k,k);
        const pick=key=>(P[key][lang]||"").trim()||(t[key]&&t[key][lang])||"";
        drawCard(g,W,H,{ layout:per.layout, img, fx:f.fx, fy:f.fy, overlay:overlayOf(D,P.image,t.overlays!==false&&P.overlays), eyebrow:pick("eyebrow"), title:(P.title[lang]||"").trim()||(lang==="ar"?"العنوان هنا":"Your title here"), text:(P.text[lang]||"").trim(), cta:pick("cta"), rtl, logoSpot:per.logoSpot },lookFrom(colors,logos,t.logoSize||P.logoSize));
      }
    }

    let tok=0;
    async function drawPreviews(){
      const my=++tok; right.textContent="";
      if (!P.nets.length){ right.append(h("p",{class:"hint",text:"Pick at least one network."})); return; }
      const colors=styleColors(D,P.style,P.custom); await loadFontsFor(colors);
      const logos=await loadLogos(D,P.logo,{accent:colors.accent}); if (my!==tok) return;
      const look=lookFrom(colors,logos,P.logoSize,P.edgeSpace);
      const img=P.image?await (PS.cache.get(P.image)||(PS.cache.set(P.image,drawableFor(D,P.image,2000,2000)),PS.cache.get(P.image))):null; if (my!==tok) return;
      const f=focusOf(D,P.image), lang=P.lang, rtl=lang==="ar";
      P.nets.forEach(n=>{
        const per=P.per[n], [,fl,W,H]=formatOf(n,per.format);
        const c={ layout:per.layout, img, fx:f.fx, fy:f.fy, overlay:overlayOf(D,P.image,P.overlays), eyebrow:(P.eyebrow[lang]||"").trim(), title:(P.title[lang]||"").trim(), text:(P.text[lang]||"").trim(), cta:(P.cta[lang]||"").trim(), rtl, logoSpot:per.logoSpot };
        const cv=h("canvas",{class:"mk-post-cv",width:W,height:H,"aria-label":PLATFORM_NAME[n]+" picture"}); drawCard(cv.getContext("2d"),W,H,c,look);
        const caps=h("div",{class:"soc-caps"+(langs.length>1?" two":"")});
        langs.forEach(l=>{ const wrap=line(P.captions,n,l,"Caption · "+LANG_NAME[l],{area:true,rows:6,group:PLATFORM_NAME[n]+" caption"}); wrap.append(h("div",{class:"mk-row"},h("button",{class:"btn sm",type:"button",html:IC.copy+"Copy",onclick:()=>copyText(P.captions[n][l]||"","Caption copied")}))); caps.append(wrap); });
        const fileName=ext=>makerFileName(["dorma",P.name||P.title.en||"post",n,W+"x"+H])+"."+ext;
        const saveB=h("button",{class:"btn primary sm",type:"button",html:IC.up+"Save to the Library and archive"});
        saveB.addEventListener("click",async()=>{ saveB.disabled=true;
          try { const blob=await canvasBlob(cv,"image/jpeg",.92); const m=await addToLibrary(new File([blob],fileName("jpg"),{type:"image/jpeg"}),{kind:"image",label:(P.name||P.title[lang]||"Post")+" · "+PLATFORM_NAME[n],category:MK().categories.image});
            if (!m){ saveB.disabled=false; return; } m.w=W; m.h=H;
            MK().archive.unshift(archiveItem({ kind:"image", name:P.name||P.title[lang]||"Post", media:m.id, net:n, format:per.format, w:W, h:H, lang, settings:JSON.parse(JSON.stringify(P)), caption:P.captions[n] }));
            save(); saveB.textContent="Saved ✓"; toast("Saved to the Library and Social › Saved."); }
          catch(e){ saveB.disabled=false; toast("Couldn't save: "+(e&&e.message||"try again")); } });
        right.append(card(h("span",{class:"grow soc-plat",html:PLAT_IC[n]+esc(PLATFORM_NAME[n])}),h("span",{class:"mono",text:fl+" · "+W+"×"+H}),
          h("div",{class:"mk-post"},h("div",{class:"mk-post-pv"},cv),
            h("div",{class:"fields mk-post-set"},
              choice(per,"layout","Template",LAYOUTS,{onChange:refresh}),
              choice(per,"format","Size",FORMATS[n].map(([k,l,w,hh])=>[k,l+" "+w+"×"+hh]),{onChange:refresh}),
              choice(per,"logoSpot","Logo spot",LOGO_SPOTS,{onChange:refresh}),
              h("div",{class:"field wide mk-row"},saveB,
                h("button",{class:"btn sm",type:"button",html:IC.down+"JPG",onclick:async()=>download(await canvasBlob(cv,"image/jpeg",.92),fileName("jpg"))}),
                h("button",{class:"btn sm",type:"button",html:IC.down+"PNG",title:"Sharpest text, bigger file",onclick:async()=>download(await canvasBlob(cv,"image/png"),fileName("png"))})))),
          caps));
      });
    }
    drawLeft(); drawPreviews();
  });
}

/* ================= SAVED ================= */
const AR = { kind:"", q:"" };
function panelSaved(body){
  withSocial(body,()=>{
    const D=Store.draft, M=MK(), plan=SS();
    body.append(h("p",{class:"adm-intro",text:"Every video and post picture you saved, newest first. Open one again to change it and make a new version, download it, copy its caption or plan it in the calendar. The files themselves are in the Library (Social media)."}),saveNote());
    const bar=h("div",{class:"soc-bar"}), grid=h("div",{class:"mk-arch"});
    body.append(bar,grid);
    const draw=()=>{ bar.textContent=""; grid.textContent="";
      const k=h("div",{class:"chips"}); [["","All",M.archive.length],["video","Videos",M.archive.filter(a=>a.kind==="video").length],["image","Pictures",M.archive.filter(a=>a.kind==="image").length],["carousel","Carousels",M.archive.filter(a=>a.kind==="carousel").length]].forEach(([v,l,n])=>k.append(h("button",{type:"button",class:"chip"+(AR.kind===v?" on":""),onclick:()=>{ AR.kind=v; draw(); }},l+" ",h("b",{text:String(n)}))));
      const q=h("input",{type:"search",placeholder:"Search",value:AR.q,"aria-label":"Search saved"}); q.addEventListener("input",()=>{ AR.q=q.value; drawGrid(); });
      bar.append(k,q); drawGrid(); };
    const drawGrid=()=>{ grid.textContent=""; const qq=AR.q.trim().toLowerCase();
      const list=M.archive.filter(a=>(!AR.kind||a.kind===AR.kind)&&(!qq||(a.name+" "+(a.net||"")).toLowerCase().includes(qq)));
      if (!list.length){ grid.append(h("p",{class:"hint",text:M.archive.length?"Nothing matches.":"Nothing saved yet. Make a video in Video maker or pictures in Post pictures, then press Save to the Library."})); return; }
      list.forEach(a=>grid.append(savedCard(D,M,plan,a,draw))); };
    draw();
  });
}
function savedCard(D,M,plan,a,redraw){
  const m=a.media?mediaItem(D,a.media):null, url=m?mediaUrl(m):"";
  const thumb=h("div",{class:"mk-arch-th",style:`aspect-ratio:${a.w||1}/${a.h||1}`});
  if (a.kind==="carousel"&&!m) thumb.append(h("span",{class:"hint",text:"Slides no longer in the Library"}));
  else if (m&&a.kind==="video"&&url) thumb.append(h("video",{src:url+"#t=0.5",preload:"metadata",muted:true,playsinline:true,controls:true}));
  else if (m) thumb.append(mediaThumb(m.id)); else if (a.kind!=="carousel") thumb.append(h("span",{class:"hint",text:"File no longer in the Library"}));
  const pdf=a.kind==="carousel"&&a.pdf?mediaItem(D,a.pdf):null;
  const when=new Date(a.created), meta=[a.kind==="video"?"Video · "+fmtS(a.seconds||0):a.kind==="carousel"?"Carousel · "+((a.files||[]).length)+" slides":"Picture"+(a.net?" · "+PLATFORM_NAME[a.net]:""),a.w&&a.h?a.w+"×"+a.h:"",a.lang==="ar"?"العربية":"",when.toLocaleDateString("en",{day:"numeric",month:"short",year:"numeric"})].filter(Boolean).join(" · ");
  const cap=a.caption&&(a.caption.en||a.caption.ar)?a.caption:null;
  const open=()=>{ if (!a.settings){ toast("This one was saved without its settings."); return; }
    if (a.kind==="video"&&typeof a.source==="string"&&a.source.startsWith("vt:")&&Array.isArray(M.vt&&M.vt.projects)&&M.vt.projects.some(x=>x&&x.id===a.source.slice(3))){ M.vt.cur=a.source.slice(3); save(); openPanel("socialTemplates"); }
    else if (a.kind==="video"){ M.video=normalizeVideo(a.settings); VS.result=null; save(); openPanel("socialVideo"); }
    else if (a.kind==="carousel"){ M.carousel={...a.settings}; save(); openPanel("socialCarousel"); }
    else { M.post=normalizePost(a.settings); save(); openPanel("socialImage"); } };
  const plan2=()=>{ const net=a.net||"instagram", date=nextRhythmDate(plan,a.kind==="video"?"service":"service");
    plan.posts.push(newEntry({ date, platform:net, label:a.name, topic:"service", en:cap?cap.en:"", ar:cap?cap.ar:"", image:a.media||"", format:a.format&&FORMATS[net]&&FORMATS[net].some(f=>f[0]===a.format)?a.format:"" }));
    save(); toast("Planned for "+date+" on "+PLATFORM_NAME[net]+". Open the calendar to change it."); };
  return h("div",{class:"mk-arch-card"},thumb,
    h("div",{class:"mk-arch-b"},
      (()=>{ const i=h("input",{type:"text",value:a.name,"aria-label":"Name"}); i.addEventListener("change",()=>{ a.name=i.value; save(); }); return i; })(),
      h("small",{class:"mono",text:meta}),
      cap?h("p",{class:"mk-arch-cap",text:(cap.en||cap.ar).slice(0,160)+((cap.en||cap.ar).length>160?"…":"")}):null,
      h("div",{class:"mk-row"},
        h("button",{class:"btn sm primary",type:"button",text:"Open again",onclick:open}),
        url?h("a",{class:"btn sm",href:url,target:"_blank",rel:"noopener",download:"",html:IC.down+(a.kind==="carousel"?"First slide":"Download")}):null,
        pdf&&mediaUrl(pdf)?h("a",{class:"btn sm",href:mediaUrl(pdf),target:"_blank",rel:"noopener",download:"",html:IC.down+"PDF"}):null,
        cap?h("button",{class:"btn sm",type:"button",html:IC.copy+"Caption",onclick:()=>copyText(cap.en||cap.ar,"Caption copied")}):null,
        h("button",{class:"btn sm",type:"button",html:IC.plus+"Plan it",title:"Adds it to the calendar on the next rhythm day",onclick:plan2}),
        h("button",{class:"btn sm danger",type:"button",text:"Remove",onclick:ev=>confirmInline(ev.currentTarget,"Remove from Saved? The file stays in the Library.",()=>{ M.archive.splice(M.archive.indexOf(a),1); save(); redraw(); },"Remove")}))));
}

export { videoFrom, musicCard, soundOf, audioType, modeOf, modeHint, recordModeField, panelVideo, panelPostImages, panelSaved, addToLibrary, musicUpload, buildVideo, scaledPlayer, musicBuffer, clipStartField, line, defaultName, MK, choice, chips, slider, colourRow, logoOptions, download, audioItems, fmtS };
