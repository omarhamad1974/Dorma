/* ================= STUDIO › SOCIAL =================
   Calendar: plan posts on the weekly rhythm and mark them drafted, scheduled or posted.
   Social settings: tones and templates per platform, hashtag sets, carousel slides and the weekly rhythm.
   Post now (postnowpanel.js) sends one calendar entry to its page through Buffer; nothing goes out by itself. */
import { phone } from './shortphone';
import { $$, h, esc, plain, mediaItem, mediaUrl, mediaNode, overlayEl } from './core';
import { Store, Social, loadSocial, scheduleSocialSave } from './store';
import { Site } from './site';
import { shownCategories, levelMark } from './libcats';
import { openPanel, IC, card, toast, mediaPicker, confirmInline } from './admin';
/* Topics: the Social ones plus the categories of the site's one list (Pages and content → Services and categories) */
const catTopics=()=>Store.draft?shownCategories(Store.draft).map(c=>[c.id,levelMark(Store.draft,c)+plain(c.label)]):[];
const allTopics=()=>[...TOPICS,...catTopics()];
const topicName=k=>TOPIC_NAME[k]||(catTopics().find(x=>x[0]===k)||[])[1]||k||"";
import { PLATFORMS, PLATFORM_NAME, FORMATS, formatOf, TOPICS, TOPIC_NAME, STATUSES, PLACEHOLDERS, TONES, SOCIAL_DEFAULTS, inLang, socialSources, buildCaption, buildSlides, slidesText, isoDay, parseDay, weekday, calendarDays, suggestSource, newEntry, weekStart } from './social';

import { PLATFORM_AI } from './socialai';
import { openPost, openEntry } from './postpanel';
import { openSwipeEntry, openPlannedCarousel } from './carouselpanel';
import { connectionsCard, postNowRow } from './postnowpanel';

const DAYS = ["","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const PLAT_IC = {
  linkedin:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg>',
  facebook:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M15 8h-1.5A2.5 2.5 0 0 0 11 10.5V21M9 13h5"/></svg>',
  instagram:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7v.01"/></svg>'
};
const S = () => Social.data;
const save = () => scheduleSocialSave();
const hasAr = () => { const l=Store.draft&&Store.draft.site.languages; return l==="both"||l==="ar"; };
const hasEn = () => { const l=Store.draft&&Store.draft.site.languages; return l!=="ar"; };
const langs = () => [hasEn()?"en":null,hasAr()?"ar":null].filter(Boolean);
const LANG_NAME = { en:"English", ar:"العربية" };

/* ---------- small fields that save the social plan (not the site draft) ---------- */
let fid=0;
function sField(obj,key,label,{kind="text",hint="",placeholder="",min,max,step,options,wide=false,rows=3,lang=null,onChange=()=>{}}={}){
  const id="sf-"+(++fid), wrap=h("div",{class:"field"+(wide?" wide":"")});
  const set=v=>{ obj[key]=v; onChange(v); save(); };
  if (kind==="toggle"){ const i=h("input",{id,type:"checkbox"}); i.checked=!!obj[key]; i.addEventListener("change",()=>set(i.checked)); wrap.append(h("label",{class:"toggle",for:id},i,label)); }
  else {
    wrap.append(h("label",{for:id,text:label}));
    if (kind==="select"){ const s=h("select",{id}); options.forEach(([v,l])=>{ const o=h("option",{value:String(v),text:l}); if (String(obj[key])===String(v)) o.selected=true; s.append(o); });
      s.addEventListener("change",()=>set(options.find(o=>String(o[0])===s.value)[0])); wrap.append(s); }
    else if (kind==="area"){ const t=h("textarea",{id,rows}); t.value=obj[key]??""; if (placeholder) t.placeholder=placeholder; t.addEventListener("input",()=>set(t.value)); wrap.append(t); if (lang==="ar"){ t.dir="rtl"; t.lang="ar"; } }
    else { const i=h("input",{id,type:kind==="number"?"number":"text",value:obj[key]??""}); if (placeholder) i.placeholder=placeholder; if (min!=null) i.min=min; if (max!=null) i.max=max; if (step!=null) i.step=step;
      i.addEventListener("input",()=>set(kind==="number"?(i.value===""?"":+i.value):i.value)); wrap.append(i); if (lang==="ar"){ i.dir="rtl"; i.lang="ar"; } }
  }
  if (hint) wrap.append(h("span",{class:"hint",text:hint}));
  return wrap;
}
/** English and Arabic side by side (only the site's languages). The value is {en,ar}. */
function sBi(obj,key,label,opts={}){
  if (!obj[key]||typeof obj[key]!=="object") obj[key]={en:typeof obj[key]==="string"?obj[key]:"",ar:""};
  const L=langs(); if (L.length===1) return sField(obj[key],L[0],label,{...opts,lang:L[0]});
  const row=h("div",{class:"bi-row"}); L.forEach(l=>{ const f=sField(obj[key],l,LANG_NAME[l],{...opts,wide:false,hint:"",lang:l,placeholder:typeof opts.placeholder==="object"?opts.placeholder[l]:opts.placeholder}); f.classList.add("bi-"+l); row.append(f); });
  const w=h("div",{class:"field bi wide"},h("span",{class:"bi-label",text:label}),row); if (opts.hint) w.append(h("span",{class:"hint",text:opts.hint})); return w;
}
function copyText(text,what="Copied"){
  const done=()=>toast(what+".");
  if (navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done,()=>fallbackCopy(text,done)); else fallbackCopy(text,done);
}
function fallbackCopy(text,done){ const t=h("textarea",{style:"position:fixed;opacity:0"}); t.value=text; document.body.append(t); t.select(); try { document.execCommand("copy"); done(); } catch { toast("Couldn't copy. Select the text and copy it."); } t.remove(); }
const copyBtn=(get,label="Copy",what="Copied to the clipboard")=>h("button",{class:"btn sm",type:"button",html:IC.copy+esc(label),onclick:()=>copyText(typeof get==="function"?get():get,what)});

/** Status line for the social plan: where it is saved and whether the last save worked. */
function saveNote(){
  const el=h("p",{class:"soc-save mono",role:"status"});
  const draw=()=>{ const st=Social.status, where=Social.where==="db"?"Saved in the studio database (editors only, never published)":"Saved in this browser only";
    el.textContent=(st==="saving"||st==="pending"?"Saving… · ":st==="error"?(Social.message||"Couldn't save to the database, kept in this browser")+" · ":"")+where; el.classList.toggle("err",st==="error"); };
  draw(); Social.listeners=[draw]; return el;
}
async function withSocial(body,fn){
  body.append(h("p",{class:"adm-intro",text:"Loading the social plan…"}));
  await loadSocial(); if (!body.isConnected) return; body.textContent=""; fn(); if (Social.watch) Social.watch("drawn");
}

/* ---------- picture cropped to a platform size ---------- */
const focusOf = m => ({ x:+(m&&m.fx)||.5, y:+(m&&m.fy)||.5 });
function cropPreview(D,id,plat,fmtKey){
  const [,label,w,hh]=formatOf(plat,fmtKey), m=id?mediaItem(D,id):null;
  const box=h("div",{class:"soc-crop",style:`aspect-ratio:${w}/${hh}`});
  if (!m) box.append(h("span",{class:"mp-empty",text:"No picture picked"}));
  else if (m.kind==="image"){ const u=mediaUrl(m); if (u){ const f=focusOf(m); box.append(h("img",{src:u,alt:"",loading:"lazy",style:`object-position:${f.x*100}% ${f.y*100}%`})); } }
  else { const n=mediaNode(D,id,{w:Math.round(w/3),hh:Math.round(hh/3)}); if (n) box.append(n); }
  if (m){ const ov=overlayEl(D,id); if (ov) box.append(ov); }
  box.append(h("span",{class:"soc-size mono",text:label+" · "+w+"×"+hh}));
  return box;
}
/** The picture drawn at the platform size, as a JPG blob. Throws when it can't be drawn. */
async function cropBlob(D,id,plat,fmtKey){
  const [,,w,hh]=formatOf(plat,fmtKey), m=mediaItem(D,id);
  const c=document.createElement("canvas"); c.width=w; c.height=hh; const g=c.getContext("2d");
  if (m.kind==="scene"){ const n=mediaNode(D,id,{w,hh}); g.drawImage(n,0,0); }
  else {
    const img=new Image(); img.crossOrigin="anonymous"; img.decoding="async";
    await new Promise((res,rej)=>{ img.onload=res; img.onerror=rej; img.src=mediaUrl(m); });
    const f=focusOf(m), k=Math.max(w/img.naturalWidth,hh/img.naturalHeight), sw=w/k, sh=hh/k;
    g.fillStyle="#fff"; g.fillRect(0,0,w,hh); // see-through pictures: white, not black
    g.drawImage(img,(img.naturalWidth-sw)*f.x,(img.naturalHeight-sh)*f.y,sw,sh,0,0,w,hh);
  }
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.9)); if (!blob) throw new Error("no blob");
  return blob;
}
/** Saves the picture at the platform size as a JPG. Library and uploaded pictures only. */
async function downloadCrop(D,id,plat,fmtKey,name){
  const [,,w,hh]=formatOf(plat,fmtKey), m=id?mediaItem(D,id):null;
  if (!m){ toast("Pick a picture first."); return; }
  if (m.kind==="video"||m.kind==="article"){ toast("Pick a picture: videos can't be cropped here."); return; }
  try {
    const blob=await cropBlob(D,id,plat,fmtKey);
    const a=h("a",{href:URL.createObjectURL(blob),download:(name||(Store.siteId||"dorma")+"-post")+"-"+plat+"-"+w+"x"+hh+".jpg"}); document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    toast("Picture saved at "+w+"×"+hh+".");
  } catch { toast("Couldn't make the picture. Try another one, or download it from the Library."); }
}
const slug = s => String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)||"post";

const dayName = iso => { if (!iso) return ""; const d=parseDay(iso); return DAYS[weekday(d)]+" "+d.getDate()+" "+d.toLocaleString("en",{month:"short"}); };

/* ================= CALENDAR ================= */
const CAL = { offset:0, status:"", view:"weeks", open:"" };
/** Opens the calendar on the week of this entry, with the entry open. */
function openCalendarAt(id){ const e=S().posts.find(x=>x.id===id);
  if (e){ CAL.open=id; CAL.view="weeks"; CAL.status=""; CAL.show=true; if (e.date) CAL.offset=Math.round((weekStart(parseDay(e.date)).getTime()-weekStart(new Date()).getTime())/6048e5); }
  openPanel("socialCal"); }
function panelSocialCal(body){
  withSocial(body,()=>{
    const SS=S(), D=Store.draft;
    body.append(h("p",{class:"adm-intro",text:"Your posting plan. The weekly rhythm (Social settings) marks the days; fill them with suggestions from the site, or add posts from Make a post. Mark each post drafted, scheduled or posted as you go."}),saveNote());
    const bar=h("div",{class:"soc-bar"}), wrap=h("div",{class:"soc-cal"});
    body.append(bar,wrap);
    const draw=()=>{ bar.textContent=""; wrap.textContent="";
      const from=new Date(); from.setDate(from.getDate()+CAL.offset*7);
      const counts=Object.fromEntries(STATUSES.map(([s])=>[s,SS.posts.filter(e=>e.status===s).length]));
      const st=h("div",{class:"chips"}); [["","All",SS.posts.length],...STATUSES.map(([s,l])=>[s,l,counts[s]])].forEach(([v,l,n])=>st.append(h("button",{type:"button",class:"chip"+(CAL.status===v?" on":""),onclick:()=>{ CAL.status=v; draw(); }},l+" ",h("b",{text:String(n)}))));
      const vw=h("div",{class:"chips"}); [["weeks","Weeks"],["list","Every post"]].forEach(([v,l])=>vw.append(h("button",{type:"button",class:"chip"+(CAL.view===v?" on":""),text:l,onclick:()=>{ CAL.view=v; draw(); }})));
      bar.append(vw,st);
      if (CAL.view==="weeks"){
        const ws=weekStart(from), we=new Date(ws); we.setDate(ws.getDate()+SS.weeks*7-1);
        bar.append(h("div",{class:"soc-nav"},
          h("button",{class:"btn sm",type:"button",text:"‹ Earlier",onclick:()=>{ CAL.offset-=SS.weeks; draw(); }}),
          h("span",{class:"mono",text:dayName(isoDay(ws))+" – "+dayName(isoDay(we))}),
          h("button",{class:"btn sm",type:"button",text:"Later ›",onclick:()=>{ CAL.offset+=SS.weeks; draw(); }}),
          CAL.offset?h("button",{class:"btn sm",type:"button",text:"This week",onclick:()=>{ CAL.offset=0; draw(); }}):null,
          h("button",{class:"btn sm primary",type:"button",html:IC.plus+"Fill empty rhythm days",title:"Adds a planned post on every empty rhythm day from today, for each platform, from site content not posted lately",onclick:()=>{ const n=fillRhythm(D,SS,from); draw(); toast(n?"Planned "+n+(n===1?" day":" days")+" with suggestions.":"Every rhythm day already has a post."); }})));
        const today=isoDay(new Date());
        calendarDays(SS,from).forEach(day=>{
          const posts=day.posts.filter(e=>!CAL.status||e.status===CAL.status);
          if (CAL.status&&!posts.length) return;
          const topics=[...new Set(day.slots.flatMap(r=>r.topics||[]))];
          const head=h("div",{class:"soc-day-head"},h("b",{text:dayName(day.iso)}),
            ...day.slots.map(r=>h("span",{class:"soc-slot",text:inLang(r.label,"en")||topics.map(topicName).join(", ")})),
            day.iso===today?h("span",{class:"soc-today mono",text:"Today"}):null,h("span",{class:"grow"}),
            h("button",{class:"btn sm",type:"button",html:IC.plus+(posts.length?"Another post":"Suggest a post"),onclick:()=>{ const s=suggestSource(socialSources(D),SS.posts,topics); openPost(s?s.key:"own",{date:day.iso}); }}));
          const box=h("div",{class:"soc-day"+(day.iso<today?" past":"")},head);
          if (!posts.length) box.append(h("p",{class:"hint",text:day.slots.length?"Nothing planned yet.":"No posts."}));
          posts.forEach(e=>box.append(entryRow(D,SS,e,draw)));
          wrap.append(box);
        });
      } else {
        const all=SS.posts.filter(e=>!CAL.status||e.status===CAL.status).slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
        if (!all.length) wrap.append(h("p",{class:"hint",text:"No posts yet. Add them from Make a post, or use Fill empty rhythm days."}));
        let cur=""; all.forEach(e=>{ if (e.date!==cur){ cur=e.date; wrap.append(h("p",{class:"soc-grp mono",text:dayName(e.date)})); } wrap.append(entryRow(D,SS,e,draw)); });
      }
    };
    draw(); if (CAL.show){ CAL.show=false; const at=$$(".soc-entry.open",wrap)[0]; if (at) at.scrollIntoView({block:"center"}); }
  });
}
/** Plans every empty rhythm day from today: one entry per switched-on platform, captions written from a suggested source. */
function fillRhythm(D,SS,from){
  const sources=socialSources(D), today=isoDay(new Date()), L=langs(); let n=0; const used=[];
  calendarDays(SS,from).forEach(day=>{ if (day.iso<today||day.posts.length||!day.slots.length) return;
    const topics=[...new Set(day.slots.flatMap(r=>r.topics||[]))], src=suggestSource(sources,SS.posts,topics,{skip:used}); if (!src) return;
    used.push(src.key); n++; const group="g-"+Date.now().toString(36)+n;
    PLATFORMS.filter(([p])=>SS.platforms[p].on).forEach(([p])=>{ const sl=Object.fromEntries(L.map(l=>[l,slidesText(buildSlides(SS,src,l))]));
      SS.posts.push(Object.assign(newEntry({ date:day.iso, platform:p, status:"planned", source:src.key, label:src.label, topic:src.topic, image:src.image||"", format:SS.platforms[p].format,
        en:L.includes("en")?buildCaption(D,SS,src,p,"en").text:"", ar:L.includes("ar")?buildCaption(D,SS,src,p,"ar").text:"", slides:Object.values(sl).some(Boolean)?sl:null }),{group})); });
  });
  if (n) save();
  return n;
}
/** Opens the entry where it was made, with the words it has now: Make a post, or Swipe pictures. */
function openButton(SS,e){
  const made=e.image&&((SS.maker&&SS.maker.archive)||[]).find(a=>a&&a.media===e.image&&a.settings), planned=!made&&Array.isArray(e.slides)&&e.slides.length>0, swipe=planned||(made&&made.kind==="carousel");
  if (!swipe&&!e.source&&!(made&&made.kind==="image")) return null;
  return h("button",{class:"btn sm",type:"button",text:swipe?"Open in Swipe pictures":"Open in Make a post",title:"Opens with these words. Update the calendar there changes this entry, it adds no copy.",onclick:()=>planned?openPlannedCarousel(e):swipe?openSwipeEntry(e,made.settings):openEntry(e)});
}
function entryRow(D,SS,e,redraw){
  const open=CAL.open===e.id, row=h("div",{class:"soc-entry"+(open?" open":"")+" st-"+e.status});
  const stSel=h("select",{class:"soc-st","aria-label":"Status"}); STATUSES.forEach(([v,l])=>stSel.append(h("option",{value:v,text:l,selected:e.status===v})));
  stSel.addEventListener("change",()=>{ e.status=stSel.value; if (e.status==="posted"&&!e.postedAt) e.postedAt=new Date().toISOString(); save(); redraw(); });
  const L=langs(), firstLang=L.find(l=>e[l])||L[0];
  row.append(h("div",{class:"soc-entry-head"},
    h("span",{class:"soc-plat-ic",title:PLATFORM_NAME[e.platform],html:PLAT_IC[e.platform]||""}),
    h("button",{class:"soc-entry-t",type:"button","aria-expanded":String(open),onclick:()=>{ CAL.open=open?"":e.id; redraw(); }},h("b",{text:e.label||"Post"}),h("small",{text:PLATFORM_NAME[e.platform]+(e.time?" · "+e.time:"")+" · "+(topicName(e.topic)||"")})),
    e[firstLang]?copyBtn(()=>e[firstLang],L.length>1?"Copy "+firstLang.toUpperCase():"Copy","Post copied"):null,stSel));
  if (!open) return row;
  const ed=h("div",{class:"soc-entry-body"});
  const caps=h("div",{class:"soc-caps"+(L.length>1?" two":"")});
  L.forEach(l=>{ const t=h("textarea",{class:"soc-text",rows:10,"aria-label":LANG_NAME[l]}); t.value=e[l]||""; if (l==="ar"){ t.dir="rtl"; t.lang="ar"; }
    const max=+SS.platforms[e.platform].max||2200, count=h("span",{class:"soc-count mono"}); const sync=()=>{ const n=[...t.value].length; count.textContent=n+" / "+max; count.classList.toggle("over",n>max); };
    t.addEventListener("input",()=>{ e[l]=t.value; sync(); save(); }); sync();
    caps.append(h("div",{class:"soc-cap"},h("div",{class:"soc-cap-head"},h("b",{text:LANG_NAME[l]}),count,h("span",{class:"grow"}),copyBtn(()=>t.value)),t)); });
  const meta=h("div",{class:"fields"},
    sField(e,"date","Day",{kind:"text",onChange:()=>{}}), sField(e,"time","Time (optional)",{placeholder:"09:00"}),
    sField(e,"platform","Platform",{kind:"select",options:PLATFORMS,onChange:()=>{ e.format=formatOf(e.platform,e.format)[0]; }}),
    sField(e,"url","Link to the live post (after posting)",{placeholder:"https://…"}),
    sField(e,"note","Note",{kind:"area",wide:true,rows:2}));
  const dateIn=$$("input",meta)[0]; if (dateIn){ dateIn.type="date"; dateIn.addEventListener("change",()=>redraw()); }
  const pic=h("div",{class:"soc-pic"}); const drawPic=()=>{ pic.textContent=""; const fm=h("div",{class:"chips"});
    (FORMATS[e.platform]||[]).forEach(([fk,fl,w,hh])=>fm.append(h("button",{type:"button",class:"chip"+(formatOf(e.platform,e.format)[0]===fk?" on":""),title:w+"×"+hh,text:fl,onclick:()=>{ e.format=fk; save(); drawPic(); }})));
    pic.append(h("div",{class:"field"},h("label",{text:"Picture"}),mediaPicker(e,"image",{},()=>{ save(); drawPic(); }),h("label",{text:"Size",style:"margin-top:8px"}),fm),
      h("div",{class:"soc-crop-wrap"},cropPreview(D,e.image,e.platform,e.format),h("button",{class:"btn sm",type:"button",html:IC.down+"Save picture",onclick:()=>downloadCrop(D,e.image,e.platform,e.format,slug(e.label))}))); };
  drawPic();
  ed.append(caps);
  if (e.slides&&Object.values(e.slides).some(Boolean)){ const sc=h("div",{class:"soc-caps"+(L.length>1?" two":"")});
    L.forEach(l=>{ if (!e.slides[l]) return; const t=h("textarea",{class:"soc-text",rows:6}); t.value=e.slides[l]; if (l==="ar"){ t.dir="rtl"; t.lang="ar"; } t.addEventListener("input",()=>{ e.slides[l]=t.value; save(); });
      sc.append(h("div",{class:"soc-cap"},h("div",{class:"soc-cap-head"},h("b",{text:"Swipe pictures · "+LANG_NAME[l]}),h("span",{class:"grow"}),copyBtn(()=>t.value)),t)); });
    ed.append(sc); }
  ed.append(pic,meta,Store.siteId?h("p",{class:"hint",text:"Save the picture, copy the text and post it from the company's own page, then set the status to Posted."}):postNowRow(e,{ langs:L, redraw, makePicture:x=>cropBlob(D,x.image,x.platform,x.format) }),h("div",{class:"soc-actions"},
    openButton(SS,e),
    h("button",{class:"btn sm",type:"button",html:IC.copy+"Duplicate",onclick:()=>{ const c={...JSON.parse(JSON.stringify(e)),id:newEntry({date:e.date,platform:e.platform}).id,status:"planned",group:"",externalId:"",postedAt:"",url:"",send:null}; SS.posts.push(c); CAL.open=c.id; save(); redraw(); }}),
    h("button",{class:"btn danger sm",type:"button",text:"Delete",onclick:ev=>confirmInline(ev.currentTarget,"Delete this planned post?",()=>{ SS.posts.splice(SS.posts.indexOf(e),1); save(); redraw(); },"Delete")})));
  row.append(ed); return row;
}

/* ================= SETTINGS ================= */
function panelSocialSet(body){
  withSocial(body,()=>{
    const SS=S();
    body.append(h("p",{class:"adm-intro",text:"How posts are written: the tone and template of each platform, the call to action, hashtags, swipe pictures and the weekly rhythm. Arabic boxes appear when the site has Arabic (Pages and content → Site basics)."}),saveNote());
    body.append(card("Link back to the site",h("div",{class:"fields"},
      sField(SS,"siteUrl","Site address",{wide:true,placeholder:SOCIAL_DEFAULTS.siteUrl,hint:"Every post links to its page on this address. Change it when the site moves to its own domain."}),
      sField(SS,"utm","Add tracking to links (utm_source = platform), to see visits from each platform in analytics",{kind:"toggle"}),
      sField(SS,"bullet","Bullet for points",{placeholder:"•"}))));
    if (!Store.siteId) body.append(connectionsCard()); // Buffer holds Dorma's pages only
    PLATFORMS.forEach(([p,name])=>{
      const P=SS.platforms[p];
      const tplBox=h("div",{class:"field wide"});
      const drawTpl=()=>{ tplBox.textContent=""; const ph2=(TONES[P.tone]||TONES.professional).tpl; tplBox.append(sBi(P,"template","Own template (empty uses the tone)",{kind:"area",rows:7,placeholder:{en:ph2,ar:ph2},
        hint:"Placeholders: "+PLACEHOLDERS.map(([k,l])=>"{"+k+"} "+l.toLowerCase()).join(" · ")+". Empty lines left by empty parts are removed."})); };
      body.append(card(h("span",{class:"grow soc-plat",html:PLAT_IC[p]+esc(name)}),
        h("div",{class:"fields"},
          sField(P,"on","Make posts for "+name,{kind:"toggle"}),
          sField(P,"tone","Tone",{kind:"select",options:Object.entries(TONES).map(([k,v])=>[k,v.label]),onChange:drawTpl}),
          sField(P,"max","Most characters",{kind:"number",min:100,step:50,hint:p==="linkedin"?"LinkedIn allows 3,000.":p==="facebook"?"Facebook allows much more, but short posts read better.":"Instagram allows 2,200."}),
          sField(P,"tags","Most hashtags",{kind:"number",min:0,max:30,step:1}),
          sField(P,"link","Put the page link in the post",{kind:"toggle",hint:p==="instagram"?"Links in Instagram captions can't be tapped, so the call to action points to the link in your bio.":""}),
          sField(P,"points","List the page's points",{kind:"toggle"}),
          sField(P,"format","Picture size to start with",{kind:"select",options:FORMATS[p].map(([k,l,w,hh])=>[k,l+" "+w+"×"+hh])}),
          sBi(P,"cta","Call to action",{}),
          sField(P,"ai","How the AI writes for "+name+" (empty: the suggested style)",{kind:"area",rows:3,wide:true,placeholder:PLATFORM_AI[p],
            hint:"Used wherever AI writes captions. Write it in plain English; the AI follows it in both languages."}),
          tplBox)));
      drawTpl();
    });
    /* hashtag sets */
    const setsBox=h("div",{class:"soc-sets"});
    const drawSets=()=>{ setsBox.textContent="";
      SS.hashtags.forEach((x,i)=>{ x.tags=x.tags&&typeof x.tags==="object"?x.tags:{en:String(x.tags||""),ar:""};
        setsBox.append(h("div",{class:"soc-set"},h("div",{class:"fields"},
          sField(x,"name","Name"),
          sField(x,"topic","Used on",{kind:"select",options:[["all","Every post"],...allTopics().map(([k,l])=>[k,"Posts about: "+l.replace(/^› /,"")])]}),
          sBi(x,"tags","Hashtags (space between them)",{})),
          h("button",{class:"btn danger sm",type:"button",text:"Remove set",onclick:ev=>confirmInline(ev.currentTarget,"Remove this hashtag set?",()=>{ SS.hashtags.splice(i,1); save(); drawSets(); })}))); });
      setsBox.append(h("div",{class:"soc-actions"},
        h("button",{class:"btn sm",type:"button",html:IC.plus+"Add a set",onclick:()=>{ SS.hashtags.push({id:"h-"+Date.now().toString(36),name:"New set",topic:"all",tags:{en:"",ar:""}}); save(); drawSets(); }}),
        h("button",{class:"btn sm",type:"button",text:"Back to the suggested sets",onclick:ev=>confirmInline(ev.currentTarget,"Replace your sets with the suggested ones?",()=>{ SS.hashtags=JSON.parse(JSON.stringify(SOCIAL_DEFAULTS.hashtags)); save(); drawSets(); },"Replace")})));
    };
    drawSets();
    body.append(card("Hashtag sets",h("p",{class:"adm-intro",style:"margin:0",text:"Sets used on every post go first, then the set for the post's topic. Each platform keeps only its most hashtags. Arabic posts use the Arabic tags (or the English ones when a set has none)."}),setsBox));
    if (!SS.aiCaptions||typeof SS.aiCaptions!=="object") SS.aiCaptions={...SOCIAL_DEFAULTS.aiCaptions};
    body.append(card("Captions with AI",h("p",{class:"adm-intro",style:"margin:0",text:"AI captions (Make a post and Swipe pictures) ask the AI for each platform's post in English and Arabic at once, in that platform's style above. It only uses the words on the site, follows Writing help › Approved wording, and never makes up clients, results or numbers. The call to action, the link and your hashtag sets are added after its words."}),
      h("div",{class:"fields"},
        sField(SS.aiCaptions,"tags","Extra hashtags the AI may suggest (0: only your sets)",{kind:"number",min:0,max:10,step:1,hint:"Added after your hashtag sets."}),
        sField(SS.aiCaptions,"general","Use general industry knowledge (how printing or branding works)",{kind:"toggle",hint:"Facts about the company still come only from the site."}),
        sField(SS.aiCaptions,"words","Anything else the AI should always do (optional)",{kind:"area",rows:2,wide:true,placeholder:"For example: keep sentences short and end with a question."}))));
    body.append(card("Swipe pictures",h("div",{class:"fields"},
      sField(SS.carousel,"cover","Start with a cover slide (title and first sentence)",{kind:"toggle"}),
      sField(SS.carousel,"max","Most slides",{kind:"number",min:2,max:20,step:1,hint:"Instagram and LinkedIn take up to 10 or more; 10 is a safe default."}),
      sBi(SS.carousel,"end","End slide (empty: no end slide)",{}))));
    /* weekly rhythm */
    const rh=h("div",{class:"soc-sets"});
    const OPEN_DAYS=new Set();
    const drawRh=()=>{ rh.textContent="";
      SS.rhythm.slice().sort((a,b)=>a.day-b.day).forEach(r=>{ r.topics=Array.isArray(r.topics)?r.topics:[];
        const tps=h("div",{class:"chips"}); const drawT=()=>{ tps.textContent=""; allTopics().forEach(([k,l])=>{ const on=r.topics.includes(k); tps.append(h("button",{type:"button",class:"chip"+(on?" on":""),"aria-pressed":String(on),text:l,onclick:()=>{ if (on) r.topics=r.topics.filter(x=>x!==k); else r.topics.push(k); save(); drawT(); }})); }); };
        drawT();
        /* on a phone each day is one line until it is opened: the topics alone fill two screens */
        const day=h("details",{class:"soc-set soc-day",open:!phone()||OPEN_DAYS.has(r.id)||null},h("summary",{text:DAYS[r.day]+(plain(r.label)?" · "+plain(r.label):"")+" · "+r.topics.length+(r.topics.length===1?" topic":" topics")}),h("div",{class:"fields"},
          sField(r,"day","Day",{kind:"select",options:DAYS.slice(1).map((d,i)=>[i+1,d]),onChange:drawRh}),
          sBi(r,"label","Name",{}),
          h("div",{class:"field wide"},h("label",{text:"Topics suggested on this day"}),tps)),
          h("button",{class:"btn danger sm",type:"button",text:"Remove day",onclick:()=>{ SS.rhythm.splice(SS.rhythm.indexOf(r),1); save(); drawRh(); }}));
        day.addEventListener("toggle",()=>{ if (day.open) OPEN_DAYS.add(r.id); else OPEN_DAYS.delete(r.id); }); rh.append(day); });
      rh.append(h("div",{class:"soc-actions"},
        h("button",{class:"btn sm",type:"button",html:IC.plus+"Add a day",onclick:()=>{ SS.rhythm.push({id:"r-"+Date.now().toString(36),day:2,label:{en:"",ar:""},topics:[]}); save(); drawRh(); }}),
        h("button",{class:"btn sm",type:"button",text:"Back to the suggested rhythm",onclick:ev=>confirmInline(ev.currentTarget,"Replace your rhythm with Monday service, Wednesday project or process, Friday gift or print idea?",()=>{ SS.rhythm=JSON.parse(JSON.stringify(SOCIAL_DEFAULTS.rhythm)); save(); drawRh(); },"Replace")})));
    };
    drawRh();
    body.append(card("Weekly rhythm",h("p",{class:"adm-intro",style:"margin:0",text:"The days you post on and what each day is about. The calendar marks these days and suggests site content with these topics, starting with what hasn't been posted lately."}),
      sField(SS,"weeks","Weeks the calendar shows",{kind:"number",min:1,max:12,step:1}),rh));
    body.append(card("Where this is kept",h("p",{class:"adm-intro",style:"margin:0",text:Social.where==="db"
      ?"In the studio database, in its own editors-only table. It is never published with the site and Publish doesn't touch it. Each entry is one post on one platform: press Post now on it, or copy the text, save the picture and post it yourself."
      :Store.mode==="db"?"In this browser for now: the database table for the social plan arrives when this update is merged. Everything here moves to the database automatically the next time the studio opens after that."
      :"In this browser only (offline studio)."})));
  });
}

export { panelSocialCal, openCalendarAt, panelSocialSet, PLAT_IC, sField, sBi, copyText, saveNote, withSocial, langs, LANG_NAME, dayName };
