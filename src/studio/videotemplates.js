/* ================= SOCIAL › VIDEO TEMPLATES =================
   The simple way to make a video: pick a ready template, pick what it is about (all services, one service or a few),
   and the slides fill themselves: titles from the service names (Pages and content → Services and categories, English and Arabic) and
   pictures or video clips from each service's Library category, pictures not used on the site yet first.
   One "seconds per slide" for every slide (a slide can still have its own) or one total length shared by the slides,
   the scene change as one switch, a start time for each video clip, and one button that makes the wide (16:9) and
   portrait (9:16) files. A slide's picture can be swapped for another random one from its category; pictures picked
   by hand (p.kept) and words the editor typed stay when the slides fill again.
   This has nothing to do with the site's carousels: each video is kept on its own in the social plan
   (maker.vt.projects), never published. The video itself is a normal Video maker video (maker.js), so it can also be
   opened there for stickers, music and ad words.
   No DOM code here, so it is tested on its own (tests/videotemplates.test.ts). */
import { normalizeVideo, VIDEO_DEFAULTS, LIMITS, VIDEO_SIZES, videoTimeline } from './maker';
import { applyAdTemplate, addSampleTemplates } from './adtemplates';
import { makePicker } from './smartfill';
import { childCategories, catFamily, labelOf } from './libcats';
import { socialSources } from './social';
import { pickLine } from './sentencebank';
import { SHELF_VIDEOS } from './davincishelf';
import { voNeed } from './voiceover';
import { voiceUnits } from './voicerange';
import { ownVideoLooks } from './videoown';
import { depthOr, servicesAt, isFolder, folderCount } from './servicesource';

const isObj = v => v && typeof v==="object" && !Array.isArray(v);
const T = (en="",ar="") => ({en,ar});
const tx = v => isObj(v) ? { en:String(v.en??""), ar:String(v.ar??"") } : { en:typeof v==="string"?v:"", ar:"" };
const clamp = (v,lo,hi,d) => { const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d; };
const QUOTE = T("Request a quote","اطلب عرض سعر");
/** The sample subtitle when a service has no page text: plain words to change, no claims. */
const SUB_SAMPLE = T("Ask us about it","اسألنا عنه");

/* ---------- the ready templates ----------
   Same shape as the ad templates (adtemplates.js), so applyAdTemplate puts them on a video: set = the look (layout,
   scene change, picture motion, words animation, colours, logo opening, seconds per slide, opening and closing),
   ad = ad words. pair: each slide shows two pictures of the service (before, then a line wipes to after).
   scope: what it suits best (only a hint). Sample words only: no client names, results or numbers. */
const VT_TEMPLATES = [
  { id:"showcase", name:"Services showcase", hint:"Each service fills the screen with its picture and name. Good for all your services.", scope:"general",
    set:{ layout:"full", anim:"zoom", motion:"kenburns", textAnim:"fade", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3.5, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"closeup", name:"One service close-up", hint:"Several pictures of one service grow in a frame, its name below. Best for one service.", scope:"one",
    set:{ layout:"spotlight", anim:"slide", motion:"shine", textAnim:"pop", style:"blue", logoAnim:"grow", logoSpot:"tc", perSlide:3, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Ask us about it","اسألنا عنه"), line:QUOTE } }, ad:{ cta:QUOTE } },
  { id:"quick", name:"Quick tour", hint:"Fast slides with a colour band and the CMYK stripes. Short and lively.", scope:"general",
    set:{ layout:"band", anim:"stripes", motion:"auto", textAnim:"kinetic", style:"cmyk", logoAnim:"stripes", logoSpot:"tr", perSlide:2, showText:false,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3, title:T("All under one roof","كل ذلك تحت سقف واحد"), line:QUOTE } }, ad:{} },
  { id:"offer", name:"Offer", hint:"Counts down to the logo, then a badge, big title and a button on each slide. Add the end date in Video maker if you like.", scope:"several",
    set:{ layout:"offer", anim:"wipe", motion:"kenburns", textAnim:"kinetic", style:"yellow", logoAnim:"countdown", logoSpot:"tl", perSlide:4, showText:false,
      intro:{ on:true, seconds:4 }, outro:{ on:true, seconds:3.5, title:T("Don't miss it","لا تفوّت العرض"), line:T("Order now","اطلب الآن") } },
    ad:{ badge:T("Special offer","عرض خاص"), cta:T("Order now","اطلب الآن") } },
  { id:"beforeafter", name:"Before and after", hint:"Two pictures of each service: the first, then a line wipes across to the second.", scope:"several", pair:true,
    set:{ layout:"reveal", anim:"wipe", motion:"still", textAnim:"fade", style:"night", logoAnim:"wipe", logoSpot:"bc", perSlide:5, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Your project could be next","مشروعك قد يكون التالي"), line:QUOTE } },
    ad:{ before:T("Before","قبل"), after:T("After","بعد") } },
  { id:"list", name:"Services list", hint:"The logo opens, then your services in one list, each lighting up in turn over its picture.", scope:"general",
    set:{ layout:"steps", anim:"fade", motion:"kenburns", textAnim:"fade", style:"blue", logoAnim:"stripes", logoSpot:"br", perSlide:2.5, showText:false,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("All under one roof","كل ذلك تحت سقف واحد"), line:QUOTE } }, ad:{} },
  { id:"clean", name:"Clean and light", hint:"A framed picture on a light background, soft fades. Calm and simple.", scope:"general",
    set:{ layout:"frame", anim:"fade", motion:"zoomout", textAnim:"fade", style:"light", logoAnim:"wipe", logoSpot:"tl", perSlide:3.5, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"logoonly", name:"Logo only", hint:"Your pictures full screen with just your logo between them on your colour. No stripes.", scope:"general",
    set:{ layout:"full", anim:"logoonly", motion:"kenburns", textAnim:"mask", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"cinematic", name:"Cinematic", hint:"Warm light leaks, slow zooms and words rising gently.", scope:"general",
    set:{ layout:"full", anim:"leak", motion:"zoomout", textAnim:"mask", style:"night", logoAnim:"grow", logoSpot:"tl", perSlide:4.5, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"duo", name:"Split screen", hint:"Two pictures of each service side by side, opening like doors.", scope:"several", pair:true,
    set:{ layout:"duo", anim:"doors", motion:"kenburns", textAnim:"underline", style:"night", logoAnim:"grow", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"pip", name:"Picture in picture", hint:"A big picture of each service with a second one framed in a corner.", scope:"one", pair:true,
    set:{ layout:"pip", anim:"circle", motion:"kenburns", textAnim:"cascade", style:"site", logoAnim:"drop", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"energetic", name:"Fast and bold", hint:"Whip pans, glitches and letters dropping in. Short and punchy.", scope:"general",
    set:{ layout:"full", anim:"whip", motion:"kenburns", textAnim:"cascade", style:"cmyk", logoAnim:"drop", logoSpot:"tr", perSlide:2.5, showText:false,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3, title:T("All under one roof","كل ذلك تحت سقف واحد"), line:QUOTE } }, ad:{} },
  { id:"cube", name:"Cube tour", hint:"Works for one service or many.", scope:"general",
    set:{ layout:"full", anim:"cube", motion:"kenburns", textAnim:"flip3d", textX:"auto", textY:"auto", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"cards", name:"Flip cards", hint:"Centred words. Works for one service or many.", scope:"general",
    set:{ layout:"full", anim:"flip", motion:"zoomout", textAnim:"outline", textX:"center", textY:"middle", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"depthlook", name:"Deep focus", hint:"Centred words. Works for one service or many.", scope:"general",
    set:{ layout:"full", anim:"depth", motion:"parallax", textAnim:"depth", textX:"center", textY:"middle", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"pushlook", name:"Push gallery", hint:"Works for one service or many.", scope:"general",
    set:{ layout:"full", anim:"push", motion:"pan", textAnim:"mask", textX:"start", textY:"bottom", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"centred", name:"Centred statement", hint:"Centred words. Works for one service or many.", scope:"general",
    set:{ layout:"full", anim:"fade", motion:"still", textAnim:"none", textX:"center", textY:"middle", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"spotlight3d", name:"3D spotlight", hint:"Centred words. Works for one service or many.", scope:"general",
    set:{ layout:"full", anim:"cube", motion:"zoomout", textAnim:"depth", textX:"center", textY:"bottom", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} }
];
VT_TEMPLATES.push(...SHELF_VIDEOS); // the Da Vinci collection
addSampleTemplates(VT_TEMPLATES);
/** A ready look, or one kept with Da Vinci (cfg.davinci.videos). */
const templateOf = (id,cfg) => VT_TEMPLATES.find(t=>t.id===id)||ownVideoLooks(cfg).find(t=>t.id===id)||VT_TEMPLATES[0];
/** The look of one video. p.tpl: a look that is not in the list yet (Da Vinci's previews). */
const lookOfProject = (cfg,p) => p.tpl||templateOf(p.template,cfg);

/** What the video is about. */
const SCOPES = [["general","General: all services"],["one","One service or folder"],["several","A few services"]];
/** The sizes the one button can make (wide and portrait are ticked at first). */
const VT_SIZES = [["landscape","Wide 16:9"],["vertical","Portrait 9:16"],["portrait","Feed 4:5"],["square","Square 1:1"]];
const KINDS = [["both","Pictures and video clips"],["image","Pictures only"],["video","Video clips only"]];

/* ---------- the services (the category list) ---------- */
const kindOk = (m,kinds) => kinds==="video"?m.kind==="video"&&!m.embed:kinds==="image"?m.kind==="image":(m.kind==="image"||(m.kind==="video"&&!m.embed));
/** Pictures (and clips) in a category and its sub-categories. */
function picCount(cfg,id,kinds="both"){ const fam=catFamily(cfg,id); return (cfg.media||[]).filter(m=>m&&!m.hidden&&fam.has(m.category)&&kindOk(m,kinds)).length; }
/** A category's name in both languages: its own label, else its service page's title for the missing language. */
function serviceTitle(cfg,c){
  const l=c&&c.label, own=isObj(l)?tx(l):T(typeof l==="string"?l:"",""), page=c&&c.page?(cfg.pages||[]).find(p=>p&&p.id===c.page):null, pt=page?tx(page.title):T();
  return { en:own.en||pt.en||own.ar, ar:own.ar||pt.ar||own.en };
}
/** Every category that can be a service in a video: shown ones, with how many pictures and clips each has. */
function vtServices(cfg,kinds="both"){
  const postCats=new Set((cfg.posts||[]).map(p=>p&&p.category).filter(Boolean));
  return (cfg.categories||[]).filter(c=>c&&c.id&&!c.hidden).map(c=>{
    const kids=childCategories(cfg,c.id).filter(k=>!k.hidden);
    return { id:c.id, title:serviceTitle(cfg,c), name:labelOf(c)||c.id, parent:c.parent&&(cfg.categories||[]).some(x=>x&&x.id===c.parent)?c.parent:"",
      kids:kids.map(k=>k.id), count:picCount(cfg,c.id,kinds), page:c.page||"", posts:postCats.has(c.id) };
  });
}
/** Which services "General" takes when the editor hasn't chosen: the services (no sub-categories of their own) that have
    pictures and aren't blog post categories. When some have a service page, only those (and the ones under them). */
function generalDefault(cfg,kinds="both"){
  const all=vtServices(cfg,kinds), byId=new Map(all.map(s=>[s.id,s]));
  const leaf=all.filter(s=>!s.kids.length&&s.count>0&&!s.posts);
  const withPage=leaf.filter(s=>s.page||(s.parent&&byId.get(s.parent)&&byId.get(s.parent).page));
  return (withPage.length?withPage:leaf).map(s=>s.id);
}
/** The services the video shows, in order. */
function scopeIds(cfg,p){
  const ok=new Set((cfg.categories||[]).filter(c=>c&&c.id).map(c=>c.id));
  if (p.scope==="one") return ok.has(p.one)?[p.one]:[];
  if (p.scope==="several") return p.several.filter(id=>ok.has(id));
  return (Array.isArray(p.general)?p.general:generalDefault(cfg,p.kinds)).filter(id=>ok.has(id));
}
/** The short line under a title: the service's own short description, else its page's opening words. */
function serviceText(cfg,c){
  const own=tx(c.text); if (own.en||own.ar) return own;
  const byId=new Map((cfg.categories||[]).map(x=>[x&&x.id,x])), pg=c.page||(c.parent&&byId.get(c.parent)&&byId.get(c.parent).page)||"";
  if (!pg) return T(); const s=socialSources(cfg).find(x=>x.key==="page:"+pg); return s?tx(s.summary):T();
}

/** A slide's subtitle at first: a sentence from its category's sentence bank (sentencebank.js), else the service page's short text, else the sample line (both languages filled). */
function subtitleFor(cfg,c,n=0,seed=""){ const b=pickLine(cfg,c&&c.id,n,seed); if (b){ const v=tx(b); if (v.en||v.ar){ const t=serviceText(cfg,c); return { en:v.en||t.en||SUB_SAMPLE.en, ar:v.ar||t.ar||SUB_SAMPLE.ar }; } }
  const t=serviceText(cfg,c); return { en:firstSentence(t.en)||SUB_SAMPLE.en, ar:firstSentence(t.ar)||SUB_SAMPLE.ar }; }
/** Is this subtitle still the sample line (in the given language)? */
const isSampleSub = (s,lang) => !!s && !!s.text && s.text[lang]===SUB_SAMPLE[lang];
/** The Library category a slide's pictures come from (its key is "vt:<category>:<n>"). */
function slideCat(s){ const m=/^vt:(.+):\d+$/.exec(String(s&&s.key||"")); return m?m[1]:""; }

/* ---------- filling the slides ---------- */
/**
 * The slides for a video: one (or perService) per service, pictures from its Library category. One service with
 * sub-categories gets a slide per sub-category (round and round until oneCount), else oneCount pictures with its name.
 * Before and after takes two pictures per slide. A service without pictures still gets a slide (big words).
 * @param {any} cfg  @param {any} p a project (normalizeProject)  @param {{used?: Set<string>}} [o]
 */
function buildSlides(cfg,p,{ used }={}){
  const pick=makePicker(cfg,{ used }), t=lookOfProject(cfg,p), per=t.pair?2:1;
  const byId=new Map((cfg.categories||[]).map(c=>[c&&c.id,c]));
  const rule=id=>({ cats:[id], kinds:p.kinds==="both"?"both":p.kinds, order:p.seed?"shuffle":"newest", seed:p.seed, unusedFirst:p.unusedFirst });
  const take=(id,n)=>{ if (!picCount(cfg,id,p.kinds)) return []; const ids=pick.take(rule(id),n);
    return ids.filter(x=>{ const m=(cfg.media||[]).find(mm=>mm&&mm.id===x); return m&&kindOk(m,p.kinds); }); };
  const slide=(c,key,imgs)=>({ key, title:serviceTitle(cfg,c), text:p.showText?subtitleFor(cfg,c,+String(key).split(":").pop()||0,String(p.seed||"")):T(), showText:p.showText,
    image:imgs[0]||"", after:t.pair?imgs[1]||"":"", seconds:"", clipStart:0 });
  const out=[];
  scopeIds(cfg,p).forEach(id=>{
    const c=byId.get(id); if (!c) return;
    if (p.scope==="one"){
      if (isFolder(cfg,id)&&(cfg.categories||[]).some(x=>x&&x.kind==="service")){ // a folder gives its files; its name only when it has words of its own
        const own=tx(c.text), say=!!(own.en||own.ar), n=folderCount(cfg,id,p.oneCount);
        for (let i=0;i<n;i++){ const x=slide(c,"vt:"+id+":"+i,take(id,per)); if (!say){ x.title=T(); x.text=T(); } out.push(x); }
        return;
      }
      if (p.depth){ // how deep: this one alone (several pictures of it), or a slide for each service under it
        const deep=depthOr(cfg,id,p.depth), list=servicesAt(cfg,id,deep), n=deep==="self"?p.oneCount:p.perService;
        list.slice(0,20).forEach(k=>{ for (let i=0;i<n;i++) out.push(slide(k,"vt:"+k.id+":"+i,take(k.id,per))); });
        return;
      }
      const kids=childCategories(cfg,id).filter(k=>!k.hidden&&picCount(cfg,k.id,p.kinds)>0);
      for (let i=0;i<p.oneCount;i++){
        const k=kids.length?kids[i%kids.length]:c;
        out.push(slide(k,"vt:"+k.id+":"+i,take(k.id,per)));
      }
      return;
    }
    for (let i=0;i<p.perService;i++) out.push(slide(c,"vt:"+id+":"+i,take(id,per)));
  });
  /* the same picture twice in a row reads as a mistake: when a category ran out, leave the repeat empty (big words) */
  out.forEach((s,i)=>{ if (i&&s.image&&s.image===out[i-1].image&&p.scope!=="one") s.image=""; });
  return out;
}

/* ---------- a project: one video made from a template ---------- */
/** Ready speeds: seconds for every slide. A slide with its own seconds keeps them. */
const SPEEDS = [["fast","Fast",2],["medium","Medium",3],["slow","Slow",4.5]];
const speedSeconds = k => (SPEEDS.find(s=>s[0]===k)||[])[2];
function setSpeed(p,k){ const sec=speedSeconds(k); if (!sec) return p; p.speed=k; p.timeBy="slide"; p.video.perSlide=sec; p.video.auto=true; return p; }
/** The first sentence only: a slide has time for one. */
const firstSentence = s => (String(s||"").trim().match(/^[\s\S]*?[.!?؟](?=\s|$)/)||[String(s||"").trim()])[0];

const PROJECT_DEFAULTS = { id:"", name:"", created:"", template:"showcase", scope:"general", one:"", several:[], general:null,
  perService:1, oneCount:4, kinds:"both", unusedFirst:true, showText:true, seed:"", sizes:["landscape","vertical"], made:[], video:null,
  timeBy:"slide", total:20, kept:{}, speed:"" };
/** How the video's time is set: the same seconds for every slide, or one total length shared by the slides. */
const TIME_BY = [["slide","Seconds for every slide"],["total","Total length"]];
let seq=0;
const newId = () => "vt-"+Date.now().toString(36)+(seq++).toString(36);
function normalizeProject(p){
  p=isObj(p)?p:{}; const D=PROJECT_DEFAULTS, strs=a=>(Array.isArray(a)?a:[]).filter(x=>typeof x==="string"&&x);
  const sizes=strs(p.sizes).filter(s=>VT_SIZES.some(z=>z[0]===s));
  return { id:typeof p.id==="string"&&p.id?p.id:newId(), name:String(p.name||"").slice(0,80), created:typeof p.created==="string"?p.created:"",
    template:VT_TEMPLATES.some(t=>t.id===p.template)||/^dv[-\w]+$/.test(p.template||"")?p.template:D.template, scope:SCOPES.some(s=>s[0]===p.scope)?p.scope:D.scope,
    one:typeof p.one==="string"?p.one:"", depth:["self","1","all","1+","all+"].includes(p.depth)?p.depth:"", several:strs(p.several), general:Array.isArray(p.general)?strs(p.general):null,
    perService:Math.round(clamp(p.perService,1,4,1)), oneCount:Math.round(clamp(p.oneCount,1,12,4)), kinds:KINDS.some(k=>k[0]===p.kinds)?p.kinds:"both",
    unusedFirst:p.unusedFirst!==false, showText:p.showText!==false, seed:typeof p.seed==="string"?p.seed:"",
    timeBy:p.timeBy==="total"?"total":"slide", total:Math.round(clamp(p.total,LIMITS.min,LIMITS.max,D.total)),
    speed:speedSeconds(p.speed)?p.speed:"",
    kept:isObj(p.kept)?Object.fromEntries(Object.keys(p.kept).filter(k=>p.kept[k]===true).map(k=>[k,true])):{},
    sizes:sizes.length||Array.isArray(p.sizes)?sizes:[...D.sizes], made:strs(p.made).slice(0,12),
    video:normalizeVideo(isObj(p.video)?p.video:{}) };
}
/** Puts a template's look on the project's video. Sample words switch with the template; the editor's own stay. */
function applyVtTemplate(p,id,{ replaceWords=false, cfg=null }={}){
  const t=p.tpl||templateOf(id,cfg); p.template=t.id;
  const v=p.video; applyAdTemplate(v,t,{ replaceWords }); v.ad.template="vt:"+t.id;
  v.textX=t.set.textX||"auto"; v.textY=t.set.textY||"auto";
  if (speedSeconds(p.speed)) v.perSlide=speedSeconds(p.speed);
  v.slides.forEach(s=>{ s.showText=p.showText; });
  return p;
}
/**
 * Fills (or fills again) the slides from the template and what the video is about. Seconds per slide stay.
 * A slide that was there before (same key) keeps the words, seconds and effects the editor set; its picture stays too
 * when it was picked by hand (p.kept), unless all is true ("also replace the ones I picked"). Then the total length,
 * when it sets the time, is shared again.
 */
function fillSlides(cfg,p,o={}){
  const old=new Map((p.video.slides||[]).map(s=>[s.key,s])), all=!!o.all;
  if (all||!isObj(p.kept)) p.kept={};
  const fresh=normalizeVideo({ slides:buildSlides(cfg,p,o) }).slides;
  const kept=new Set();
  fresh.forEach(s=>{
    const was=old.get(s.key); if (!was||!s.key) return;
    if (was.title.en||was.title.ar) s.title={...was.title};
    if (p.showText&&(was.text.en||was.text.ar)) s.text={...was.text};
    ["seconds","anim","motion","textAnim","layout","sticker","vo"].forEach(k=>{ s[k]=was[k]; }); if (was.vid) s.vid=was.vid;
    if (p.kept[s.key]){ s.image=was.image; s.after=was.after; s.clipStart=was.clipStart; s.aim=was.aim; kept.add(s.key); }
  });
  /* forget hand picks of slides that are gone */
  Object.keys(p.kept).forEach(k=>{ if (!kept.has(k)) delete p.kept[k]; });
  p.video.slides=fresh;
  /* a picture kept by hand shouldn't show up again on another slide */
  const mine=new Set(fresh.filter(s=>kept.has(s.key)).flatMap(s=>[s.image,s.after]).filter(Boolean));
  if (mine.size) fresh.forEach((s,i)=>{ if (!kept.has(s.key)&&(mine.has(s.image)||mine.has(s.after))) swapSlide(cfg,p,i,{ rnd:seeded(p.seed+":"+i), mark:false }); });
  fitTotal(p);
  return p;
}
/** A small repeatable random number maker (the same seed gives the same choices). */
function seeded(str){ let h=2166136261; for (const ch of String(str)) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return ()=>{ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; return (h>>>0)/4294967296; }; }
/**
 * Swaps one slide's picture (and its second picture in two-picture templates) for another random one from the slide's
 * Library category, one not on the other slides first. Returns false when the category has nothing else.
 * mark (default true): remember it as picked by hand, so filling again keeps it.
 */
function swapSlide(cfg,p,i,{ rnd=Math.random, mark=true }={}){
  const s=p.video.slides[i]; if (!s) return false;
  const cat=slideCat(s); if (!cat) return false;
  const fam=catFamily(cfg,cat), t=lookOfProject(cfg,p);
  const pool=(cfg.media||[]).filter(m=>m&&!m.hidden&&fam.has(m.category)&&kindOk(m,p.kinds));
  const others=new Set(p.video.slides.filter((x,j)=>j!==i).flatMap(x=>[x.image,x.after]).filter(Boolean));
  const mineNow=new Set([s.image,s.after].filter(Boolean));
  const fresh=pool.filter(m=>!mineNow.has(m.id)&&!others.has(m.id)), spare=pool.filter(m=>!mineNow.has(m.id));
  const list=fresh.length?fresh:spare; if (!list.length) return false;
  const take=arr=>arr.splice(Math.floor(rnd()*arr.length)%arr.length,1)[0];
  const a=list.slice(), first=take(a);
  s.image=first.id; s.clipStart=0; s.aim=normalizeVideo({ slides:[{}] }).slides[0].aim;
  if (t.pair){ const rest=a.length?a:pool.filter(m=>m.id!==first.id); s.after=rest.length?take(rest.slice()).id:""; }
  if (mark) keepPick(p,s);
  return true;
}
/** Remembers a slide's picture as picked by hand (from the Library or "Another one"). */
function keepPick(p,s){ if (s&&s.key){ p.kept=p.kept||{}; p.kept[s.key]=true; } return p; }
/** Forgets that a slide's picture was picked by hand. */
function unkeepPick(p,s){ if (s&&s.key&&p.kept) delete p.kept[s.key]; return p; }
/**
 * When the video's time is set by its total length: shares the time left after the opening and closing (and slides with
 * their own seconds) evenly between the other slides, inside the per-slide limits. Returns the result:
 * { on, per, total, exact } (exact is false when the limits made it longer or shorter than asked).
 */
function fitTotal(p){
  const v=p.video, on=p.timeBy==="total";
  if (!on) return { on, per:v.perSlide, total:videoTimeline(v).total, exact:true };
  /* scenes with a voice last as long as the voice; only the others share the time */
  const ends=(v.intro.on?Math.max(v.intro.seconds,voNeed(v,v.intro)):0)+(v.outro.on?Math.max(v.outro.seconds,voNeed(v,v.outro)):0);
  const units=voiceUnits(v,LIMITS.slideMin), own=units.filter(u=>u.set).reduce((a,u)=>a+u.secs,0), free=units.filter(u=>!u.set).length;
  if (free){ const per=(p.total-ends-own)/free; v.perSlide=Math.round(clamp(per,LIMITS.slideMin,LIMITS.slideMax,v.perSlide)*10)/10; }
  v.auto=true;
  const total=videoTimeline(v).total;
  return { on, per:v.perSlide, total, exact:Math.abs(total-p.total)<.6 };
}
/** A new project: the template's look, the slides filled. */
function newProject(cfg,{ template="showcase", lang="en", name="" }={}){
  const p=normalizeProject({ template, name, created:new Date().toISOString() });
  p.video=normalizeVideo({ ...JSON.parse(JSON.stringify(VIDEO_DEFAULTS)), lang });
  applyVtTemplate(p,template,{ replaceWords:true, cfg });
  return fillSlides(cfg,p);
}
/** Sets every slide to the same seconds (and clears their own). */
function setAllSeconds(p,sec){ p.video.perSlide=clamp(sec,LIMITS.slideMin,LIMITS.slideMax,p.video.perSlide); p.video.auto=true; p.video.slides.forEach(s=>{ s.seconds=""; }); return p; }
/** Sets the total length (seconds) and shares it between the slides (their own seconds are cleared). */
function setTotal(p,sec){ p.timeBy="total"; p.total=Math.round(clamp(sec,LIMITS.min,LIMITS.max,p.total)); p.video.slides.forEach(s=>{ s.seconds=""; }); return fitTotal(p); }
/** Changes the scene change for the whole video (and clears slides' own). */
function setTransition(p,anim){ p.video.anim=anim; p.video.slides.forEach(s=>{ s.anim=""; }); return p; }
/** The video settings for one size. */
function videoForSize(p,size){ const v=normalizeVideo(p.video); v.size=VIDEO_SIZES.some(s=>s[0]===size)?size:v.size; v.name=p.name; return v; }
/** A name that reads well: "Services showcase · Printing" */
function projectName(cfg,p){
  if (p.name) return p.name;
  const t=lookOfProject(cfg,p), ids=scopeIds(cfg,p), byId=new Map((cfg.categories||[]).map(c=>[c&&c.id,c]));
  const first=ids[0]&&byId.get(ids[0]), lang=p.video&&p.video.lang||"en", nm=first?serviceTitle(cfg,first)[lang]||serviceTitle(cfg,first).en:"";
  return t.name+(p.scope==="general"?" · All services":nm?" · "+nm+(ids.length>1?" +"+(ids.length-1):""):"");
}

/** The saved videos (social plan maker.vt): { cur, projects[] }, newest first. */
function normalizeVt(x){
  x=isObj(x)?x:{}; const projects=(Array.isArray(x.projects)?x.projects:[]).filter(isObj).map(normalizeProject).slice(0,60);
  return { cur:typeof x.cur==="string"&&projects.some(p=>p.id===x.cur)?x.cur:(projects[0]?projects[0].id:""), projects };
}

export { SPEEDS, setSpeed, firstSentence, SUB_SAMPLE, TIME_BY, subtitleFor, isSampleSub, slideCat, swapSlide, keepPick, unkeepPick, fitTotal, setTotal, seeded,
  VT_TEMPLATES, SCOPES, VT_SIZES, KINDS, templateOf, vtServices, generalDefault, scopeIds, serviceTitle, serviceText, picCount, buildSlides,
  PROJECT_DEFAULTS, normalizeProject, applyVtTemplate, fillSlides, newProject, setAllSeconds, setTransition, videoForSize, projectName, normalizeVt };
